'use client';

import { useState } from 'react';
import { PublicFooter, PublicHeader } from '@/components/layout/public-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ErrorState } from '@/components/shared/states';
import { KARACHI_AREAS } from '@/lib/constants';
import { requestCurrentPosition } from '@/lib/geolocation';
import { impactService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';

export default function RoutesPage() {
  const [start, setStart] = useState('Saddar');
  const [end, setEnd] = useState('Gulshan-e-Iqbal');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Awaited<ReturnType<typeof impactService.planRoute>> | null>(null);
  const [loading, setLoading] = useState(false);

  const resolve = (value: string) => KARACHI_AREAS.find((item) => item.name.toLowerCase() === value.toLowerCase());

  const plan = async (from = start, to = end) => {
    const origin = resolve(from);
    const dest = resolve(to);
    if (!origin || !dest) {
      setError('Choose Karachi area names from the list, such as Saddar or Malir.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setResult(await impactService.planRoute({
        latitude: origin.latitude,
        longitude: origin.longitude,
        destLatitude: dest.latitude,
        destLongitude: dest.longitude,
      }));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-10">
        <h1 className="text-3xl font-semibold text-navy">Flood-aware route guidance</h1>
        <p className="text-sm text-muted">Routes come from OSRM. Warnings use recent waterlogging and drainage reports. A route is never guaranteed flood-safe.</p>
        <div className="grid gap-3 md:grid-cols-2">
          <Input list="areas" value={start} onChange={(event) => setStart(event.target.value)} />
          <Input list="areas" value={end} onChange={(event) => setEnd(event.target.value)} />
          <datalist id="areas">{KARACHI_AREAS.map((item) => <option key={item.name} value={item.name} />)}</datalist>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void plan()} disabled={loading}>{loading ? 'Planning…' : 'Plan route'}</Button>
          <Button variant="outline" onClick={async () => {
            try {
              const position = await requestCurrentPosition();
              const dest = resolve(end) || KARACHI_AREAS[3];
              setLoading(true);
              setResult(await impactService.planRoute({
                latitude: position.latitude,
                longitude: position.longitude,
                destLatitude: dest.latitude,
                destLongitude: dest.longitude,
              }));
            } catch (err) {
              setError(getErrorMessage(err));
            } finally {
              setLoading(false);
            }
          }}>Use current location</Button>
        </div>
        {error ? <ErrorState message={error} /> : null}
        {result ? (
          <div className="space-y-4">
            <p className="text-sm text-muted">{result.disclaimer}</p>
            {result.routes.map((route) => (
              <Card key={route.id}>
                <CardContent className="space-y-2">
                  <p className="font-semibold text-navy">{route.label} · {route.riskLabel}</p>
                  <p className="text-sm text-muted">{Math.round(route.distanceMeters / 100) / 10} km · {Math.round(route.durationSeconds / 60)} min</p>
                  {route.hazards.map((hazard) => (
                    <p key={String(hazard.id)} className="text-xs text-muted">
                      {String(hazard.title)} · {String(hazard.status)} · {String(hazard.source)} · {String(hazard.distanceMeters)} m from route
                    </p>
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : null}
      </main>
      <PublicFooter />
    </div>
  );
}
