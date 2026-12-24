'use client';

import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Crosshair, LocateFixed, RotateCcw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PriorityBadge, StatusBadge } from '@/components/ui/badge';
import { ErrorState, LoadingState } from '@/components/shared/states';
import {
  CATEGORY_LABELS,
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
  KARACHI_AREAS,
  MAP_LEGEND,
  MAP_TILES,
  PRIORITY_LABELS,
} from '@/lib/constants';
import { ngoMarkerIcon, rainMarkerIcon, reportMarkerIcon, shopMarkerIcon, tankerMarkerIcon } from '@/lib/map-icons';
import { impactService } from '@/services/impact.service';
import { formatDate } from '@/lib/utils';
import { requestCurrentPosition } from '@/lib/geolocation';
import { ClusteredMarkers } from '@/components/maps/clustered-markers';
import { reportsService } from '@/services/reports.service';
import { weatherService } from '@/services/weather.service';
import { essentialsService, type NearbyBusiness } from '@/services/essentials.service';
import { ngoService } from '@/services/ngo.service';
import { getErrorMessage } from '@/services/api';
import type { PublicReport, PublicStats, ReportCategory, WeatherSnapshot } from '@/types/api';

type FilterKey = 'ALL' | ReportCategory | 'RAIN' | 'RESOLVED' | 'SHOPS' | 'NGO' | 'TANKER' | 'PROJECT';

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'WATERLOGGING', label: 'Flooding / Waterlogging' },
  { key: 'WATER_LEAKAGE', label: 'Water Leakage' },
  { key: 'BLOCKED_DRAIN', label: 'Blocked Drainage' },
  { key: 'WATER_SHORTAGE', label: 'Water Shortage' },
  { key: 'RAIN', label: 'Rainfall Alerts' },
  { key: 'RESOLVED', label: 'Resolved Reports' },
  { key: 'SHOPS', label: 'Nearby Rain Essentials' },
  { key: 'NGO', label: 'NGO Response Locations' },
  { key: 'PROJECT', label: 'NGO Projects' },
  { key: 'TANKER', label: 'Water Tankers' },
];

function inspectIcon() {
  return L.divIcon({
    className: '',
    html: `<span style="display:block;width:14px;height:14px;border-radius:999px;background:#0b1f3a;border:2px solid #fff"></span>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

function MapController({
  center,
  zoom,
}: {
  center: [number, number];
  zoom: number;
}) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
}

function ClickInspect({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

export default function PublicExploreMap({
  onInspect,
}: {
  onInspect?: (coords: { latitude: number; longitude: number }, weather: WeatherSnapshot | null) => void;
}) {
  const [reports, setReports] = useState<PublicReport[]>([]);
  const [filter, setFilter] = useState<FilterKey>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [center, setCenter] = useState<[number, number]>(DEFAULT_MAP_CENTER);
  const [zoom, setZoom] = useState(DEFAULT_MAP_ZOOM);
  const [inspected, setInspected] = useState<{ latitude: number; longitude: number } | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [selected, setSelected] = useState<PublicReport | null>(null);
  const [shops, setShops] = useState<NearbyBusiness[]>([]);
  const [ngos, setNgos] = useState<Array<{ id: string; slug: string; name: string; publicLatitude: number; publicLongitude: number }>>([]);
  const [tankers, setTankers] = useState<Array<{ id: string; name: string; latitude: number; longitude: number; isDemo?: boolean }>>([]);
  const [projects, setProjects] = useState<Array<{ id: string; title: string; latitude: number; longitude: number; isDemo?: boolean }>>([]);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [locating, setLocating] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number | undefined> = { limit: 200 };
      if (filter === 'RESOLVED') params.status = 'RESOLVED';
      else if (filter !== 'ALL' && filter !== 'RAIN' && filter !== 'SHOPS' && filter !== 'NGO' && filter !== 'TANKER' && filter !== 'PROJECT') params.category = filter;
      const result = await reportsService.publicList(params);
      setReports(result.data);
      if (filter === 'SHOPS') {
        try {
          setShops(await essentialsService.nearby({ latitude: center[0], longitude: center[1], radiusMeters: 4000 }));
        } catch {
          setShops([]);
        }
      } else {
        setShops([]);
      }
      if (filter === 'NGO' || filter === 'ALL') {
        try {
          const directory = await ngoService.publicList();
          setNgos(
            directory
              .filter((item) => item.publicLatitude && item.publicLongitude)
              .map((item) => ({
                id: String(item.id),
                slug: String(item.slug),
                name: String(item.name),
                publicLatitude: Number(item.publicLatitude),
                publicLongitude: Number(item.publicLongitude),
              }))
          );
        } catch {
          setNgos([]);
        }
      } else {
        setNgos([]);
      }
      if (filter === 'TANKER' || filter === 'ALL') {
        try {
          const providers = await impactService.tankers();
          setTankers(
            providers
              .filter((item) => item.latitude && item.longitude)
              .map((item) => ({
                id: String(item.id),
                name: String(item.name),
                latitude: Number(item.latitude),
                longitude: Number(item.longitude),
                isDemo: Boolean(item.isDemo),
              }))
          );
        } catch {
          setTankers([]);
        }
      } else {
        setTankers([]);
      }
      if (filter === 'PROJECT' || filter === 'ALL') {
        try {
          const result = await impactService.projects({ limit: 50 });
          setProjects(
            result.data
              .filter((item) => item.latitude && item.longitude)
              .map((item) => ({
                id: String(item.id),
                title: String(item.title),
                latitude: Number(item.latitude),
                longitude: Number(item.longitude),
                isDemo: Boolean(item.isDemo),
              }))
          );
        } catch {
          setProjects([]);
        }
      } else {
        setProjects([]);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [filter]);

  useEffect(() => {
    reportsService.publicStats().then(setStats).catch(() => setStats(null));
  }, []);

  const visibleReports = useMemo(() => {
    if (filter === 'RAIN' || filter === 'SHOPS' || filter === 'NGO' || filter === 'TANKER' || filter === 'PROJECT') return [];
    if (filter === 'RESOLVED') return reports.filter((item) => item.status === 'RESOLVED');
    if (filter === 'ALL') return reports;
    return reports.filter((item) => item.category === filter && item.status !== 'RESOLVED');
  }, [reports, filter]);

  const inspectLocation = async (latitude: number, longitude: number) => {
    setInspected({ latitude, longitude });
    setCenter([latitude, longitude]);
    setWeatherError(null);
    try {
      const forecast = await weatherService.publicForecast(latitude, longitude);
      setWeather(forecast);
      onInspect?.({ latitude, longitude }, forecast);
    } catch (err) {
      setWeather(null);
      setWeatherError(getErrorMessage(err));
      onInspect?.({ latitude, longitude }, null);
    }
  };

  const searchArea = async () => {
    const value = query.trim();
    if (!value) return;
    const local = KARACHI_AREAS.find((area) => area.name.toLowerCase() === value.toLowerCase());
    if (local) {
      setZoom(13);
      await inspectLocation(local.latitude, local.longitude);
      return;
    }
    setSearching(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=pk&q=${encodeURIComponent(value)}`
      );
      const results = (await response.json()) as Array<{ lat: string; lon: string }>;
      if (!results[0]) {
        setError('No matching location was found. Try a Karachi area name.');
        return;
      }
      setZoom(13);
      await inspectLocation(Number(results[0].lat), Number(results[0].lon));
    } catch {
      setError('Location search is unavailable right now.');
    } finally {
      setSearching(false);
    }
  };

  const locateCurrentPosition = async () => {
    setLocating(true);
    try {
      const position = await requestCurrentPosition();
      setZoom(14);
      await inspectLocation(position.latitude, position.longitude);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'You can still search or click the map.');
    } finally {
      setLocating(false);
    }
  };

  const resetView = () => {
    setCenter(DEFAULT_MAP_CENTER);
    setZoom(DEFAULT_MAP_ZOOM);
    setInspected(null);
    setSelected(null);
    setQuery('');
  };

  const rainAlert =
    weather &&
    ((weather.precipitationProbability ?? 0) >= 60 || (weather.precipitation ?? 0) > 0 || (weather.rain ?? 0) > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                void searchArea();
              }
            }}
            placeholder="Search Karachi or another area"
            className="pl-9"
            aria-label="Search for an area or location"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={() => void searchArea()} disabled={searching}>
            {searching ? 'Searching…' : 'Search'}
          </Button>
          <Button type="button" variant="outline" onClick={() => void locateCurrentPosition()} disabled={locating}>
            <LocateFixed className="h-4 w-4" />
            {locating ? 'Locating…' : 'Current location'}
          </Button>
          <Button type="button" variant="ghost" onClick={resetView}>
            <RotateCcw className="h-4 w-4" />
            Reset to Karachi
          </Button>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              setFilter(item.key);
              setSelected(null);
            }}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              filter === item.key ? 'bg-navy text-white' : 'bg-white text-navy ring-1 ring-border hover:bg-slate-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 rounded-2xl bg-white/80 p-3 text-xs text-navy ring-1 ring-border">
        {MAP_LEGEND.map((item) => (
          <span key={item.key} className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
            {item.label}
          </span>
        ))}
      </div>

      {error ? <ErrorState message={error} onRetry={load} /> : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.8fr)]">
        <div className="relative h-[460px] overflow-hidden rounded-[1.75rem] border border-border shadow-lg md:h-[620px]">
          {loading ? (
            <div className="absolute inset-0 z-10 bg-white/70">
              <LoadingState label="Loading public map…" />
            </div>
          ) : null}
          <MapContainer center={DEFAULT_MAP_CENTER} zoom={DEFAULT_MAP_ZOOM} scrollWheelZoom className="h-full w-full">
            <TileLayer attribution={MAP_TILES.attribution} url={MAP_TILES.url} />
            <MapController center={center} zoom={zoom} />
            <ClickInspect onPick={(lat, lng) => void inspectLocation(lat, lng)} />
            <ClusteredMarkers
              points={visibleReports.map((report) => ({
                id: report.id,
                latitude: report.latitude,
                longitude: report.longitude,
                title: report.title || report.landmark || report.referenceCode,
                subtitle: CATEGORY_LABELS[report.category],
                icon: reportMarkerIcon(report),
              }))}
              onSelect={(id) => {
                const report = visibleReports.find((item) => item.id === id);
                if (!report) return;
                setSelected(report);
                void inspectLocation(report.latitude, report.longitude);
              }}
            />
            {inspected ? <Marker position={[inspected.latitude, inspected.longitude]} icon={inspectIcon()} /> : null}
            {(filter === 'SHOPS' ? shops : []).map((shop) => (
              <Marker key={shop.id} position={[shop.latitude, shop.longitude]} icon={shopMarkerIcon()}>
                <Popup>
                  <strong>{shop.name}</strong>
                  <div>{shop.address || 'Address not listed in OpenStreetMap'}</div>
                  <div>{Math.round(shop.distanceMeters)} m away</div>
                </Popup>
              </Marker>
            ))}
            {(filter === 'NGO' || filter === 'ALL' ? ngos : []).map((ngo) => (
              <Marker key={ngo.id} position={[ngo.publicLatitude, ngo.publicLongitude]} icon={ngoMarkerIcon()}>
                <Popup>
                  <strong>{ngo.name}</strong>
                  <div>Verified NGO public location</div>
                </Popup>
              </Marker>
            ))}
            {(filter === 'TANKER' || filter === 'ALL' ? tankers : []).map((tanker) => (
              <Marker key={tanker.id} position={[tanker.latitude, tanker.longitude]} icon={tankerMarkerIcon()}>
                <Popup>
                  <strong>{tanker.name}</strong>
                  <div>Verified tanker provider</div>
                </Popup>
              </Marker>
            ))}
            {(filter === 'PROJECT' || filter === 'ALL' ? projects : []).map((project) => (
              <Marker key={project.id} position={[project.latitude, project.longitude]} icon={ngoMarkerIcon()}>
                <Popup>
                  <strong>{project.title}</strong>
                  <div>Published NGO project</div>
                </Popup>
              </Marker>
            ))}
            {rainAlert && inspected ? (
              <Marker position={[inspected.latitude, inspected.longitude]} icon={rainMarkerIcon()}>
                <Popup>
                  Rainfall forecast context for this inspected location. This is not a flood confirmation.
                </Popup>
              </Marker>
            ) : null}
          </MapContainer>
        </div>

        <aside className="rounded-3xl border border-border bg-white p-5 shadow-sm">
          {selected ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-water">Citizen report</p>
              <h3 className="text-lg font-semibold text-navy">{selected.title || selected.landmark || selected.referenceCode}</h3>
              <p className="text-sm text-muted">{CATEGORY_LABELS[selected.category]}</p>
              {selected.description ? <p className="text-sm text-muted">{selected.description}</p> : null}
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={selected.status} />
                <PriorityBadge priority={selected.priority} />
              </div>
              <p className="text-sm text-muted">
                Area: {selected.latitude.toFixed(3)}, {selected.longitude.toFixed(3)}
              </p>
              <p className="text-sm text-muted">Reported {formatDate(selected.createdAt)}</p>
              {selected.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={selected.imageUrl} alt="Public report evidence" className="max-h-40 w-full rounded-xl object-cover" />
              ) : (
                <p className="text-xs text-muted">No public image is available for this report.</p>
              )}
              {weather ? (
                <div className="rounded-xl bg-slate-50 p-3 text-xs text-muted">
                  Weather context: {weather.temperature ?? '—'}°C, rain probability {weather.precipitationProbability ?? '—'}%.
                  Forecast data is not proof of flooding.
                </div>
              ) : null}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-navy">
                <Crosshair className="h-4 w-4" />
                <h3 className="font-semibold">Inspect a location</h3>
              </div>
              <p className="text-sm text-muted">
                Click the map, search an area, or use current location to view rainfall context. Citizen reports stay on a separate layer.
              </p>
              {stats ? (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-slate-50 p-2">
                    <p className="text-lg font-semibold text-navy">{stats.totalPublicReports}</p>
                    <p className="text-[11px] text-muted">Public reports</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2">
                    <p className="text-lg font-semibold text-navy">{stats.openReports}</p>
                    <p className="text-[11px] text-muted">Open</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2">
                    <p className="text-lg font-semibold text-navy">{stats.resolvedReports}</p>
                    <p className="text-[11px] text-muted">Resolved</p>
                  </div>
                </div>
              ) : null}
              {stats?.byCategory ? (
                <div className="space-y-1 text-xs text-muted">
                  {Object.entries(stats.byCategory).map(([category, count]) => (
                    <p key={category}>
                      {CATEGORY_LABELS[category as ReportCategory] || category}: {count}
                    </p>
                  ))}
                </div>
              ) : null}
              {filter === 'RAIN' ? (
                <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                  Rainfall Alerts shows forecast context for the inspected location only. It does not create flood markers.
                </p>
              ) : null}
              {!visibleReports.length && filter !== 'RAIN' && !loading ? (
                <p className="text-sm text-muted">No public reports match this filter.</p>
              ) : null}
              {weatherError ? <p className="text-sm text-red-700">{weatherError}</p> : null}
              {weather ? (
                <div className="rounded-xl bg-slate-50 p-3 text-sm">
                  <p className="font-medium text-navy">Forecast for inspected location</p>
                  <p className="mt-1 text-muted">
                    {weather.temperature ?? '—'}°C · precipitation {weather.precipitation ?? '—'} mm · rain probability{' '}
                    {weather.precipitationProbability ?? '—'}%
                  </p>
                  <p className="mt-2 text-xs text-muted">{weather.disclaimer}</p>
                </div>
              ) : null}
              {inspected ? (
                <p className="text-xs text-muted">
                  Inspecting {inspected.latitude.toFixed(4)}, {inspected.longitude.toFixed(4)}
                </p>
              ) : null}
              <p className="text-xs text-muted">Priority labels use {Object.values(PRIORITY_LABELS).join(', ')} from public report data.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
