import { Report } from '../../models/Report';
import { ReportCategory, ReportStatus } from '../../types/enums';
import { ApiError } from '../../utils/ApiError';
import { haversineMeters } from '../../utils/geo';
import { logger } from '../../utils/logger';

type LatLng = { latitude: number; longitude: number };

function sampleCoordinates(coords: Array<[number, number]>, step = 8) {
  const points: LatLng[] = [];
  for (let i = 0; i < coords.length; i += step) {
    points.push({ longitude: coords[i][0], latitude: coords[i][1] });
  }
  const last = coords[coords.length - 1];
  if (last) points.push({ longitude: last[0], latitude: last[1] });
  return points;
}

function riskFromHazards(
  hazards: Array<{ verified: boolean; ageHours: number; distanceMeters: number }>
) {
  if (!hazards.length) return 'LOW_RISK' as const;
  const verifiedRecent = hazards.filter((item) => item.verified && item.ageHours <= 72);
  if (verifiedRecent.length >= 2) return 'REPORTED_HAZARD' as const;
  return 'CAUTION' as const;
}

async function fetchOsrm(start: LatLng, end: LatLng) {
  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${start.longitude},${start.latitude};${end.longitude},${end.latitude}` +
    `?overview=full&geometries=geojson&alternatives=true`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`OSRM status ${response.status}`);
    return (await response.json()) as {
      routes?: Array<{ distance: number; duration: number; geometry: { coordinates: Array<[number, number]> } }>;
    };
  } catch (error) {
    logger.warn('OSRM route request failed', error instanceof Error ? error.message : error);
    throw new ApiError(502, 'Route guidance is temporarily unavailable');
  } finally {
    clearTimeout(timeout);
  }
}

export async function analyzeRoute(input: LatLng & { destLatitude: number; destLongitude: number }) {
  const start = { latitude: input.latitude, longitude: input.longitude };
  const end = { latitude: input.destLatitude, longitude: input.destLongitude };
  const payload = await fetchOsrm(start, end);
  const reports = await Report.find({
    category: { $in: [ReportCategory.WATERLOGGING, ReportCategory.BLOCKED_DRAIN] },
    status: { $nin: [ReportStatus.REJECTED, ReportStatus.DUPLICATE] },
    createdAt: { $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
  }).select('title landmark category status priority latitude longitude createdAt isDemo');

  const routes = (payload.routes ?? []).map((route, index) => {
    const samples = sampleCoordinates(route.geometry.coordinates);
    const hazards = reports
      .map((report) => {
        const nearest = Math.min(
          ...samples.map((point) => haversineMeters(point.latitude, point.longitude, report.latitude, report.longitude))
        );
        return {
          id: report.id,
          title: report.title || report.landmark || report.category,
          category: report.category,
          status: report.status,
          latitude: report.latitude,
          longitude: report.longitude,
          verified: report.status === ReportStatus.RESOLVED || report.status === ReportStatus.IN_PROGRESS || report.status === ReportStatus.ASSIGNED,
          createdAt: report.createdAt,
          isDemo: report.isDemo,
          distanceMeters: Math.round(nearest),
          ageHours: Math.round((Date.now() - report.createdAt.getTime()) / 36e5),
          source: 'Citizen report',
        };
      })
      .filter((item) => item.distanceMeters <= 250);

    const risk = riskFromHazards(hazards);
    return {
      id: `route-${index + 1}`,
      label: index === 0 ? 'Primary route' : `Alternative ${index}`,
      distanceMeters: Math.round(route.distance),
      durationSeconds: Math.round(route.duration),
      geometry: route.geometry.coordinates.map(([longitude, latitude]) => ({ latitude, longitude })),
      risk,
      riskLabel: risk === 'LOW_RISK' ? 'Low Risk' : risk === 'CAUTION' ? 'Caution' : 'Reported Hazard',
      hazards,
    };
  });

  if (!routes.length) throw new ApiError(404, 'No driving route was found between those locations');

  return {
    disclaimer:
      'Route warnings are based on available waterlogging and drainage reports. They do not guarantee a flood-safe road, and a single unverified report does not close a street.',
    start,
    end,
    routes,
  };
}
