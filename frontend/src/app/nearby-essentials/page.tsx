'use client';

import { useState } from 'react';
import { PublicFooter, PublicHeader } from '@/components/layout/public-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { DEFAULT_MAP_CENTER, KARACHI_AREAS } from '@/lib/constants';
import { requestCurrentPosition } from '@/lib/geolocation';
import { getErrorMessage } from '@/services/api';
import { essentialsService, type NearbyBusiness } from '@/services/essentials.service';

export default function NearbyEssentialsPage() {
  const [latitude, setLatitude] = useState(DEFAULT_MAP_CENTER[0]);
  const [longitude, setLongitude] = useState(DEFAULT_MAP_CENTER[1]);
  const [category, setCategory] = useState('ALL');
  const [query, setQuery] = useState('');
  const [radius, setRadius] = useState(3000);
  const [items, setItems] = useState<NearbyBusiness[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<NearbyBusiness | null>(null);

  const load = async (lat = latitude, lng = longitude) => {
    setLoading(true);
    setError(null);
    try {
      const data = await essentialsService.nearby({
        latitude: lat,
        longitude: lng,
        radiusMeters: radius,
        category,
        query: query || undefined,
      });
      setItems(data);
      setSelected(data[0] || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-3xl font-semibold text-navy">Nearby rain essentials</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted">
          Businesses come from OpenStreetMap. Inventory, prices, and opening hours are shown only when the source provides them.
        </p>
        <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <Select
            defaultValue="Karachi"
            onChange={(event) => {
              const area = KARACHI_AREAS.find((item) => item.name === event.target.value);
              if (!area) return;
              setLatitude(area.latitude);
              setLongitude(area.longitude);
            }}
          >
            {KARACHI_AREAS.map((area) => (
              <option key={area.name}>{area.name}</option>
            ))}
          </Select>
          <Select value={category} onChange={(event) => setCategory(event.target.value)}>
            {['ALL', 'HARDWARE', 'CLOTHING', 'FOOTWEAR', 'BAGS', 'OUTDOOR', 'GENERAL'].map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </Select>
          <Select value={String(radius)} onChange={(event) => setRadius(Number(event.target.value))}>
            <option value="1500">Within 1.5 km</option>
            <option value="3000">Within 3 km</option>
            <option value="5000">Within 5 km</option>
          </Select>
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search shop name" />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={() => void load()}>Find nearby shops</Button>
          <Button
            variant="outline"
            onClick={async () => {
              try {
                const position = await requestCurrentPosition();
                setLatitude(position.latitude);
                setLongitude(position.longitude);
                await load(position.latitude, position.longitude);
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Location unavailable');
              }
            }}
          >
            Use current location
          </Button>
        </div>
        <div className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-3">
            {loading ? <LoadingState /> : null}
            {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
            {!loading && !items.length ? <EmptyState title="No shops loaded" description="Search a Karachi area to load OpenStreetMap businesses." /> : null}
            {items.map((item) => (
              <button key={item.id} className="w-full rounded-2xl border border-border bg-white p-4 text-left" onClick={() => setSelected(item)}>
                <p className="font-semibold text-navy">{item.name}</p>
                <p className="text-sm text-muted">{item.category} · {Math.round(item.distanceMeters)} m</p>
                <p className="text-xs text-muted">{item.address || 'Address not listed'}</p>
              </button>
            ))}
          </div>
          <Card>
            <CardContent className="space-y-2">
              {selected ? (
                <>
                  <p className="text-lg font-semibold text-navy">{selected.name}</p>
                  <p className="text-sm text-muted">{selected.address || 'Address not listed in OpenStreetMap'}</p>
                  <p className="text-sm">Phone: {selected.phone || 'Not listed'}</p>
                  <p className="text-sm">Opening hours: {selected.openingHours || 'Not listed'}</p>
                  <p className="text-sm">Distance: {Math.round(selected.distanceMeters)} m</p>
                  <a
                    className="inline-block text-sm text-water"
                    href={`https://www.openstreetmap.org/directions?to=${selected.latitude}%2C${selected.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open directions
                  </a>
                </>
              ) : (
                <p className="text-sm text-muted">Select a business to view details.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
