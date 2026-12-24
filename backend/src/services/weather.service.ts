import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';
import { weatherCacheKey } from '../utils/geo';
import { logger } from '../utils/logger';

export interface NormalizedWeather {
  provider: string;
  fetchedAt: Date;
  forecastTime?: Date;
  latitude: number;
  longitude: number;
  precipitation?: number;
  precipitationProbability?: number;
  rain?: number;
  temperature?: number;
  humidity?: number;
  weatherCode?: number;
  units: {
    precipitation: string;
    precipitationProbability: string;
    temperature: string;
    humidity: string;
  };
  hourlyPreview: Array<{
    time: string;
    precipitation?: number;
    precipitationProbability?: number;
  }>;
  label: string;
  disclaimer: string;
}

interface CacheEntry {
  expiresAt: number;
  data: NormalizedWeather;
}

const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 30 * 60 * 1000;
const FETCH_TIMEOUT_MS = 20000;

function defaultUnits() {
  return {
    precipitation: 'mm',
    precipitationProbability: '%',
    temperature: '°C',
    humidity: '%',
  };
}

function disclaimer() {
  return {
    label: 'Weather forecast context — not a confirmed flood prediction',
    disclaimer:
      'Forecast values come from an external weather provider. They do not prove that a street will flood or that an incident is verified.',
  };
}

export function clearWeatherCache(): void {
  cache.clear();
}

export async function fetchWeatherForecast(
  latitude: number,
  longitude: number,
  options?: { skipCache?: boolean }
): Promise<NormalizedWeather> {
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    throw new ApiError(400, 'Invalid coordinates');
  }

  const key = weatherCacheKey(latitude, longitude);
  const cached = cache.get(key);
  if (!options?.skipCache && cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const url = new URL(env.OPEN_METEO_BASE_URL);
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  url.searchParams.set(
    'current',
    'precipitation,rain,showers,weather_code,temperature_2m,relative_humidity_2m'
  );
  url.searchParams.set('hourly', 'precipitation,precipitation_probability,rain');
  url.searchParams.set('forecast_days', '2');
  url.searchParams.set('timezone', 'auto');

  const fetchOnce = async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) {
        throw new ApiError(502, 'Weather provider returned an error');
      }
      return response;
    } finally {
      clearTimeout(timeout);
    }
  };

  try {
    let response: Response;
    try {
      response = await fetchOnce();
    } catch (firstError) {
      logger.warn('Weather fetch retrying', firstError);
      response = await fetchOnce();
    }

    const payload = (await response.json()) as {
      current?: {
        time?: string;
        precipitation?: number;
        rain?: number;
        weather_code?: number;
        temperature_2m?: number;
        relative_humidity_2m?: number;
      };
      hourly?: {
        time?: string[];
        precipitation?: number[];
        precipitation_probability?: number[];
      };
      current_units?: Record<string, string>;
    };

    const current = payload.current ?? {};
    const hourlyTimes = payload.hourly?.time ?? [];
    const hourlyPreview = hourlyTimes.slice(0, 12).map((time, index) => ({
      time,
      precipitation: payload.hourly?.precipitation?.[index],
      precipitationProbability: payload.hourly?.precipitation_probability?.[index],
    }));

    const nextHourProbability = hourlyPreview.find(
      (item) => item.precipitationProbability !== undefined
    )?.precipitationProbability;

    const data: NormalizedWeather = {
      provider: env.WEATHER_PROVIDER || 'open-meteo',
      fetchedAt: new Date(),
      forecastTime: current.time ? new Date(current.time) : undefined,
      latitude,
      longitude,
      precipitation: current.precipitation,
      precipitationProbability: nextHourProbability,
      rain: current.rain,
      temperature: current.temperature_2m,
      humidity: current.relative_humidity_2m,
      weatherCode: current.weather_code,
      units: {
        precipitation: payload.current_units?.precipitation ?? 'mm',
        precipitationProbability: '%',
        temperature: payload.current_units?.temperature_2m ?? '°C',
        humidity: payload.current_units?.relative_humidity_2m ?? '%',
      },
      hourlyPreview,
      ...disclaimer(),
    };

    cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data });
    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    logger.warn('Weather fetch failed', error);
    throw new ApiError(502, 'Unable to fetch weather forecast at this time');
  }
}

export function fallbackWeather(latitude: number, longitude: number, errorMessage: string) {
  return {
    provider: env.WEATHER_PROVIDER || 'open-meteo',
    fetchedAt: new Date(),
    latitude,
    longitude,
    units: defaultUnits(),
    hourlyPreview: [],
    errorMessage,
    ...disclaimer(),
  };
}
