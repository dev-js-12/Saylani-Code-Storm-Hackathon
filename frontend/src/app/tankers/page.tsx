'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { MapPin, Navigation } from 'lucide-react';
import { PublicFooter, PublicHeader } from '@/components/layout/public-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState, ErrorState, LoadingState } from '@/components/shared/states';
import { requestCurrentPosition, GeolocationRequestError } from '@/lib/geolocation';
import { impactService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

function formatDistance(meters: unknown) {
  if (meters === null || meters === undefined || meters === '') return null;
  const value = Number(meters);
  if (!Number.isFinite(value)) return null;
  if (value < 1000) return `${Math.round(value)} m away`;
  return `${(value / 1000).toFixed(1)} km away`;
}

export default function TankersPage() {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [capacity, setCapacity] = useState('2000');
  const [area, setArea] = useState('');
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [nearby, setNearby] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async (coords?: { latitude: number; longitude: number }) => {
    setLoading(true);
    setError(null);
    try {
      const data = await impactService.tankers({
        capacityGallons: Number(capacity) || undefined,
        area: area || undefined,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
      });
      setItems(coords ? data.filter((item) => Number(item.availableTankers) > 0) : data);
      setNearby(Boolean(coords));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const searchNearby = async () => {
    setLocating(true);
    setError(null);
    try {
      const position = await requestCurrentPosition();
      await load({ latitude: position.latitude, longitude: position.longitude });
    } catch (err) {
      setError(err instanceof GeolocationRequestError ? err.message : getErrorMessage(err));
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold text-navy">Water tanker providers</h1>
            <p className="mt-2 text-sm text-muted">Compare listed rates and availability. Live GPS tracking is not shown.</p>
          </div>
          <Button asChild variant="outline"><Link href="/register/tanker">Register as a tanker provider</Link></Button>
        </div>

        <Card className="mt-6 border-water/20 bg-white">
          <CardContent className="flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-water">Live location search</p>
              <h2 className="mt-1 text-xl font-semibold text-navy">Search tanker near your area</h2>
              <p className="mt-1 text-sm text-muted">Use your current location to list the nearest available verified tankers.</p>
            </div>
            <Button size="lg" onClick={() => void searchNearby()} disabled={locating || loading}>
              <Navigation className="h-4 w-4" />
              {locating ? 'Finding your location…' : 'Search tanker near your area'}
            </Button>
          </CardContent>
        </Card>

        <div className="mt-6 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          <Input value={capacity} onChange={(event) => setCapacity(event.target.value)} placeholder="Required gallons" />
          <Input value={area} onChange={(event) => setArea(event.target.value)} placeholder="Service area" />
          <Button variant="outline" onClick={() => void load()}>Filter</Button>
        </div>
        {nearby ? <p className="mt-3 text-sm text-teal">Showing available tankers nearest to your live location.</p> : null}
        {loading ? <div className="mt-8"><LoadingState /></div> : null}
        {error ? <div className="mt-8"><ErrorState message={error} onRetry={() => void (nearby ? searchNearby() : load())} /></div> : null}
        {!loading && !items.length ? <div className="mt-8"><EmptyState title="No available providers" description="Providers appear after administrator approval and when a tanker is marked available." /></div> : null}
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <Card key={String(item.id)}>
              <CardContent className="space-y-2">
                <h2 className="font-semibold text-navy">{String(item.name)}</h2>
                <p className="text-sm text-muted">{(item.serviceAreas as string[] | undefined)?.join(', ')}</p>
                <p className="text-sm text-muted">Rate {Number(item.ratePerDelivery).toLocaleString()} PKR · Available tankers {String(item.availableTankers)}</p>
                {formatDistance(item.distanceMeters) ? (
                  <p className="inline-flex items-center gap-1 text-sm font-medium text-water">
                    <MapPin className="h-4 w-4" />
                    {formatDistance(item.distanceMeters)}
                  </p>
                ) : null}
                <Button asChild size="sm"><Link href={`/tankers/${String(item.id)}`}>View provider</Link></Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
