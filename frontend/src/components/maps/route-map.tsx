'use client';

import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import { DEFAULT_MAP_CENTER, MAP_TILES } from '@/lib/constants';
import { pinIcon } from '@/lib/map-icons';

export type RouteMapPoint = { latitude: number; longitude: number };

export type RouteHazard = {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  subtitle?: string;
};

function FitRoute({ points }: { points: Array<[number, number]> }) {
  const map = useMap();
  useEffect(() => {
    if (points.length < 2) return;
    map.fitBounds(L.latLngBounds(points), { padding: [36, 36] });
  }, [map, points]);
  return null;
}

export default function RouteMap({
  start,
  end,
  geometry,
  hazards = [],
  height = 420,
}: {
  start: RouteMapPoint;
  end: RouteMapPoint;
  geometry: RouteMapPoint[];
  hazards?: RouteHazard[];
  height?: number;
}) {
  const line = useMemo(
    () => geometry.map((point) => [point.latitude, point.longitude] as [number, number]),
    [geometry]
  );
  const center = line[0] ?? ([start.latitude, start.longitude] as [number, number]);

  return (
    <div style={{ height }} className="overflow-hidden rounded-2xl border border-border">
      <MapContainer center={center} zoom={13} scrollWheelZoom className="h-full w-full">
        <TileLayer attribution={MAP_TILES.attribution} url={MAP_TILES.url} />
        <FitRoute points={line.length ? line : [[start.latitude, start.longitude], [end.latitude, end.longitude]]} />
        {line.length ? <Polyline positions={line} pathOptions={{ color: '#1d6f8a', weight: 5, opacity: 0.9 }} /> : null}
        <Marker position={[start.latitude, start.longitude]} icon={pinIcon('#0f766e', 'A')}>
          <Popup>Start</Popup>
        </Marker>
        <Marker position={[end.latitude, end.longitude]} icon={pinIcon('#0b1f3a', 'B')}>
          <Popup>Destination</Popup>
        </Marker>
        {hazards.map((hazard) => (
          <Marker key={hazard.id} position={[hazard.latitude, hazard.longitude]} icon={pinIcon('#dc2626', '!')}>
            <Popup>
              <p className="font-medium">{hazard.title}</p>
              {hazard.subtitle ? <p>{hazard.subtitle}</p> : null}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
