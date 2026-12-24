'use client';

import { CloudRain, Droplets, Thermometer, Waves } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate } from '@/lib/utils';
import type { WeatherSnapshot } from '@/types/api';

export function PublicWeatherPanel({
  weather,
  error,
  locationLabel,
}: {
  weather: WeatherSnapshot | null;
  error?: string | null;
  locationLabel: string;
}) {
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Weather intelligence unavailable</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted">{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (!weather) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Select a location to load live weather</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted">
            Use the map search, current location, or a map click. Forecast values will appear here when the weather service responds.
          </p>
        </CardContent>
      </Card>
    );
  }

  const chartData = (weather.hourlyPreview || []).map((item) => ({
    time: item.time.slice(11, 16),
    precipitation: item.precipitation ?? 0,
    probability: item.precipitationProbability ?? 0,
  }));

  const rainAlert = (weather.precipitationProbability ?? 0) >= 60 || (weather.precipitation ?? 0) > 0;

  return (
    <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Current conditions · {locationLabel}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Metric icon={Thermometer} label="Temperature" value={`${weather.temperature ?? '—'} ${weather.units?.temperature ?? '°C'}`} />
            <Metric icon={Droplets} label="Rain probability" value={`${weather.precipitationProbability ?? '—'}%`} />
            <Metric icon={CloudRain} label="Precipitation" value={`${weather.precipitation ?? '—'} ${weather.units?.precipitation ?? 'mm'}`} />
            <Metric icon={Waves} label="Humidity" value={`${weather.humidity ?? '—'}${weather.units?.humidity ?? '%'}`} />
          </div>
          {rainAlert ? (
            <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Rainfall alert: forecast data shows rain or elevated rain probability for this location. This is not a confirmed flood report.
            </p>
          ) : (
            <p className="rounded-xl bg-slate-50 px-3 py-2 text-sm text-muted">
              No elevated rainfall alert is indicated by the current forecast for this location.
            </p>
          )}
          <p className="text-xs text-muted">
            Source: {weather.provider} · Fetched {formatDate(weather.fetchedAt)}
            {weather.forecastTime ? ` · Forecast time ${formatDate(weather.forecastTime)}` : ''}
          </p>
          <p className="text-xs text-muted">{weather.disclaimer}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Rainfall forecast</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          {chartData.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="probability" name="Rain probability %" stroke="#1d6f8a" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="precipitation" name="Precipitation mm" stroke="#0f766e" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-sm text-muted">Hourly rainfall forecast is unavailable for this location.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Thermometer;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-slate-50 p-3">
      <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted">
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <p className="mt-2 text-lg font-semibold text-navy">{value}</p>
    </div>
  );
}
