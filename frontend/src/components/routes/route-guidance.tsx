'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ErrorState } from '@/components/shared/states';
import { PageHeader } from '@/components/shared/page-header';
import RouteMap from '@/components/maps/route-map-loader';
import { KARACHI_AREAS } from '@/lib/constants';
import { requestCurrentPosition } from '@/lib/geolocation';
import { reverseGeocode, resolvePlace, type ResolvedPlace } from '@/lib/geocode';
import { impactService } from '@/services/impact.service';
import { getErrorMessage } from '@/services/api';
import { cn } from '@/lib/utils';

type RouteResult = Awaited<ReturnType<typeof impactService.planRoute>>;

export function RouteGuidance({ inDashboard = false }: { inDashboard?: boolean }) {
  const [start, setStart] = useState('Saddar');
  const [end, setEnd] = useState('Gulshan-e-Iqbal');
  const [startPlace, setStartPlace] = useState<ResolvedPlace | null>(null);
  const [endPlace, setEndPlace] = useState<ResolvedPlace | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RouteResult | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const selectedRoute = useMemo(
    () => result?.routes.find((route) => route.id === selectedRouteId) ?? result?.routes[0] ?? null,
    [result, selectedRouteId]
  );

  const plan = async (origin: ResolvedPlace, dest: ResolvedPlace) => {
    setLoading(true);
    setError(null);
    try {
      const planned = await impactService.planRoute({
        latitude: origin.latitude,
        longitude: origin.longitude,
        destLatitude: dest.latitude,
        destLongitude: dest.longitude,
      });
      setStartPlace(origin);
      setEndPlace(dest);
      setResult(planned);
      setSelectedRouteId(planned.routes[0]?.id ?? null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const planFromInputs = async () => {
    try {
      const origin = startPlace && start === startPlace.label ? startPlace : await resolvePlace(start);
      const dest = await resolvePlace(end);
      setStart(origin.label);
      setEnd(dest.label);
      await plan(origin, dest);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const planFromCurrentLocation = async () => {
    try {
      setLoading(true);
      setError(null);
      const position = await requestCurrentPosition();
      const origin = {
        latitude: position.latitude,
        longitude: position.longitude,
        label: await reverseGeocode(position.latitude, position.longitude),
      };
      const dest = await resolvePlace(end);
      setStart(origin.label);
      setStartPlace(origin);
      setEnd(dest.label);
      await plan(origin, dest);
    } catch (err) {
      setError(getErrorMessage(err));
      setLoading(false);
    }
  };

  const hazards = (selectedRoute?.hazards ?? [])
    .map((hazard) => ({
      id: String(hazard.id),
      latitude: Number(hazard.latitude),
      longitude: Number(hazard.longitude),
      title: String(hazard.title || 'Nearby report'),
      subtitle: `${String(hazard.status || '')} · ${String(hazard.distanceMeters || '')} m from route`,
    }))
    .filter((hazard) => Number.isFinite(hazard.latitude) && Number.isFinite(hazard.longitude));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={inDashboard ? 'Citizen workspace' : undefined}
        title="Flood-aware route guidance"
        description="Routes come from OpenStreetMap. Warnings use recent waterlogging and drainage reports. A route is never guaranteed flood-safe."
      />
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <Label htmlFor="route-start">Start</Label>
          <Input id="route-start" list="areas" value={start} onChange={(event) => { setStart(event.target.value); setStartPlace(null); }} />
        </div>
        <div>
          <Label htmlFor="route-end">Destination</Label>
          <Input id="route-end" list="areas" value={end} onChange={(event) => setEnd(event.target.value)} />
        </div>
        <datalist id="areas">{KARACHI_AREAS.map((item) => <option key={item.name} value={item.name} />)}</datalist>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void planFromInputs()} disabled={loading}>{loading ? 'Planning…' : 'Plan route'}</Button>
        <Button variant="outline" onClick={() => void planFromCurrentLocation()} disabled={loading}>Use current location</Button>
      </div>
      {error ? <ErrorState message={error} /> : null}
      {result && selectedRoute && startPlace && endPlace ? (
        <div className="space-y-4">
          <p className="text-sm text-muted">
            Showing {startPlace.label} to {endPlace.label}. {result.disclaimer}
          </p>
          <RouteMap start={startPlace} end={endPlace} geometry={selectedRoute.geometry} hazards={hazards} />
          {result.routes.map((route) => (
            <button
              key={route.id}
              type="button"
              onClick={() => setSelectedRouteId(route.id)}
              className="block w-full text-left"
            >
              <Card className={cn(selectedRoute.id === route.id ? 'ring-2 ring-cyan' : '')}>
                <CardContent className="space-y-2">
                  <p className="font-semibold text-navy">{route.label} · {route.riskLabel}</p>
                  <p className="text-sm text-muted">{Math.round(route.distanceMeters / 100) / 10} km · {Math.round(route.durationSeconds / 60)} min</p>
                  {route.hazards.length ? route.hazards.map((hazard) => (
                    <p key={String(hazard.id)} className="text-xs text-muted">
                      {String(hazard.title)} · {String(hazard.status)} · {String(hazard.source)} · {String(hazard.distanceMeters)} m from route
                    </p>
                  )) : <p className="text-xs text-muted">No nearby waterlogging or drainage reports on this path.</p>}
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent>
            <p className="text-sm text-muted">Plan a route to see the path from your start or current location to the destination on the map.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
