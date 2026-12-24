'use client';

import { useMemo, useState } from 'react';
import { Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import type { DivIcon } from 'leaflet';
import L from 'leaflet';

export interface ClusterPoint {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  subtitle?: string;
  icon: DivIcon;
}

function cellSize(zoom: number) {
  if (zoom >= 15) return 0;
  if (zoom >= 13) return 0.01;
  if (zoom >= 11) return 0.03;
  return 0.06;
}

function clusterIcon(count: number) {
  const size = count >= 10 ? 42 : count >= 5 ? 36 : 32;
  const color = count >= 10 ? '#9f1239' : count >= 5 ? '#c2410c' : '#0b1f3a';
  return L.divIcon({
    className: '',
    html: `<span style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:999px;background:${color};color:#fff;font-size:12px;font-weight:700;border:2px solid #fff;box-shadow:0 8px 18px rgba(11,31,58,.28)">${count}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

export function ClusteredMarkers({
  points,
  onSelect,
}: {
  points: ClusterPoint[];
  onSelect?: (id: string) => void;
}) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({
    zoomend: () => setZoom(map.getZoom()),
  });

  const groups = useMemo(() => {
    const size = cellSize(zoom);
    if (!size) {
      return points.map((point) => ({ key: point.id, latitude: point.latitude, longitude: point.longitude, items: [point] }));
    }
    const buckets = new Map<string, ClusterPoint[]>();
    for (const point of points) {
      const key = `${Math.round(point.latitude / size)}:${Math.round(point.longitude / size)}`;
      const current = buckets.get(key) ?? [];
      current.push(point);
      buckets.set(key, current);
    }
    return Array.from(buckets.entries()).map(([key, items]) => ({
      key,
      latitude: items.reduce((sum, item) => sum + item.latitude, 0) / items.length,
      longitude: items.reduce((sum, item) => sum + item.longitude, 0) / items.length,
      items,
    }));
  }, [points, zoom]);

  return (
    <>
      {groups.map((group) => {
        if (group.items.length === 1) {
          const point = group.items[0];
          return (
            <Marker
              key={point.id}
              position={[point.latitude, point.longitude]}
              icon={point.icon}
              eventHandlers={{
                click: () => onSelect?.(point.id),
              }}
            >
              <Popup>
                <strong>{point.title}</strong>
                {point.subtitle ? <div>{point.subtitle}</div> : null}
              </Popup>
            </Marker>
          );
        }

        return (
          <Marker
            key={group.key}
            position={[group.latitude, group.longitude]}
            icon={clusterIcon(group.items.length)}
            eventHandlers={{
              click: () => {
                map.setView([group.latitude, group.longitude], Math.min(map.getZoom() + 2, 16));
              },
            }}
          >
            <Popup>{group.items.length} nearby reports. Zoom in to inspect each marker.</Popup>
          </Marker>
        );
      })}
    </>
  );
}
