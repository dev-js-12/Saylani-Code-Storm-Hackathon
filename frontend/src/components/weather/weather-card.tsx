import { CloudRain, Droplets, Thermometer } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';
import type { WeatherSnapshot } from '@/types/api';

export function WeatherCard({ weather }: { weather?: WeatherSnapshot | null }) {
  if (!weather) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Weather and rainfall context</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted">Weather context is unavailable for this location.</p>
        </CardContent>
      </Card>
    );
  }

  if (weather.errorMessage) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Weather and rainfall context</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted">{weather.errorMessage}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Weather and rainfall context</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted">
              <Thermometer className="h-4 w-4" /> Temperature
            </div>
            <p className="mt-1 text-lg font-semibold text-navy">
              {weather.temperature ?? '—'}
              {weather.units?.temperature ?? '°C'}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted">
              <CloudRain className="h-4 w-4" /> Precipitation
            </div>
            <p className="mt-1 text-lg font-semibold text-navy">
              {weather.precipitation ?? '—'} {weather.units?.precipitation ?? 'mm'}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted">
              <Droplets className="h-4 w-4" /> Rain probability
            </div>
            <p className="mt-1 text-lg font-semibold text-navy">
              {weather.precipitationProbability ?? '—'}
              {weather.units?.precipitationProbability ?? '%'}
            </p>
          </div>
        </div>
        <p className="text-xs text-muted">
          Source: {weather.provider} · Fetched {formatDate(weather.fetchedAt)}
          {weather.forecastTime ? ` · Forecast time ${formatDate(weather.forecastTime)}` : ''}
        </p>
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">{weather.label}</p>
        <p className="text-xs text-muted">{weather.disclaimer}</p>
      </CardContent>
    </Card>
  );
}
