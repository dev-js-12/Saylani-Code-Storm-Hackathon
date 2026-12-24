'use client';

import { useEffect } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { DEFAULT_MAP_CENTER, MAP_TILES } from '@/lib/constants';
import { categoryMarkerIcon } from '@/lib/map-icons';
import { ClusteredMarkers } from '@/components/maps/clustered-markers';
import type { ReportCategory, ReportStatus } from '@/types/api';

function markerIcon(status?: string, category?: string) {
  return categoryMarkerIcon(category, status);
}

function Recenter({ lat, lng, zoom }: { lat: number; lng: number; zoom?: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], zoom ?? map.getZoom());
  }, [lat, lng, zoom, map]);
  return null;
}

function ClickPicker({ onPick }: { onPick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      onPick?.(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

export interface MapMarker {
  id: string;
  latitude: number;
  longitude: number;
  status?: ReportStatus | string;
  category?: ReportCategory | string;
  title: string;
  subtitle?: string;
}

export default function IssueMap({
  markers = [],
  selected,
  onPick,
  height = 360,
  zoom = 12,
}: {
  markers?: MapMarker[];
  selected?: { latitude: number; longitude: number } | null;
  onPick?: (lat: number, lng: number) => void;
  height?: number;
  zoom?: number;
}) {
  const center = selected
    ? ([selected.latitude, selected.longitude] as [number, number])
    : DEFAULT_MAP_CENTER;

  return (
    <div style={{ height }} className="overflow-hidden rounded-2xl border border-border">
      <MapContainer center={center} zoom={zoom} scrollWheelZoom className="h-full w-full">
        <TileLayer attribution={MAP_TILES.attribution} url={MAP_TILES.url} />
        {selected ? <Recenter lat={center[0]} lng={center[1]} /> : null}
        {onPick ? <ClickPicker onPick={onPick} /> : null}
        {selected ? (
          <Marker position={[selected.latitude, selected.longitude]} icon={markerIcon('ASSIGNED')} />
        ) : null}
        <ClusteredMarkers
          points={markers.map((marker) => ({
            id: marker.id,
            latitude: marker.latitude,
            longitude: marker.longitude,
            title: marker.title,
            subtitle: marker.subtitle,
            icon: markerIcon(marker.status, marker.category),
          }))}
        />
      </MapContainer>
    </div>
  );
}
