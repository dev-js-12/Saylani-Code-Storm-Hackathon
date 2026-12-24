import { env } from '../../config/env';
import { WeatherPreference } from '../../models/WeatherPreference';
import { fetchWeatherForecast } from '../../services/weather.service';
import { roundCoord } from '../../utils/geo';
import { logger } from '../../utils/logger';
import { createNotification } from '../notifications/notification.service';

export async function getWeatherPreference(userId: string) {
  return (
    (await WeatherPreference.findOne({ userId })) ||
    WeatherPreference.create({ userId, alertsEnabled: false, locationEnabled: false })
  );
}

export async function updateWeatherPreference(
  userId: string,
  input: {
    alertsEnabled?: boolean;
    locationEnabled?: boolean;
    latitude?: number;
    longitude?: number;
    areaLabel?: string;
  }
) {
  const update: Record<string, unknown> = { ...input };
  if (input.latitude !== undefined) update.latitude = roundCoord(input.latitude);
  if (input.longitude !== undefined) update.longitude = roundCoord(input.longitude);
  if (input.locationEnabled === false) {
    update.latitude = undefined;
    update.longitude = undefined;
  }
  return WeatherPreference.findOneAndUpdate({ userId }, update, { upsert: true, new: true, setDefaultsOnInsert: true });
}

function forecastMatches(forecast: { precipitationProbability?: number; precipitation?: number; rain?: number; hourlyPreview: Array<{ precipitation?: number; precipitationProbability?: number }> }) {
  const hourly = forecast.hourlyPreview.slice(0, 6);
  const maxProbability = Math.max(
    forecast.precipitationProbability ?? 0,
    ...hourly.map((item) => item.precipitationProbability ?? 0)
  );
  const maxPrecip = Math.max(
    forecast.precipitation ?? 0,
    forecast.rain ?? 0,
    ...hourly.map((item) => item.precipitation ?? 0)
  );
  return {
    matches: maxProbability >= env.RAIN_ALERT_PROBABILITY_THRESHOLD || maxPrecip >= env.RAIN_ALERT_PRECIP_MM,
    maxProbability,
    maxPrecip,
    heavy: maxProbability >= 80 || maxPrecip >= 8,
  };
}

export async function maybeCreateRainAlert(userId: string, latitude: number, longitude: number, areaLabel?: string) {
  const preference = await getWeatherPreference(userId);
  if (!preference.alertsEnabled || !preference.locationEnabled) {
    return null;
  }
  const forecast = await fetchWeatherForecast(latitude, longitude);
  const match = forecastMatches(forecast);
  if (!match.matches) return { created: false, forecast, match };

  const cooldownMs = env.RAIN_ALERT_COOLDOWN_HOURS * 60 * 60 * 1000;
  if (preference.lastAlertAt && Date.now() - preference.lastAlertAt.getTime() < cooldownMs) {
    return { created: false, forecast, match, cooldown: true };
  }

  const hourKey = new Date().toISOString().slice(0, 13);
  const dedupeKey = `rain:${userId}:${roundCoord(latitude)}:${roundCoord(longitude)}:${hourKey}`;
  const notification = await createNotification({
    userId,
    type: 'RAIN_ALERT',
    title: match.heavy ? 'Heavy rain expected near you' : 'Rain expected near you',
    body: `Rain is forecast${areaLabel ? ` near ${areaLabel}` : ' in your selected area'}. Prepare ahead of time by checking nearby rain essentials and local water conditions. This is a forecast, not a confirmed flood.`,
    data: {
      latitude,
      longitude,
      areaLabel,
      maxProbability: match.maxProbability,
      maxPrecip: match.maxPrecip,
      actions: ['/nearby-essentials', '/map'],
    },
    dedupeKey,
  });

  preference.lastAlertAt = new Date();
  preference.lastAlertKey = dedupeKey;
  await preference.save();
  return { created: true, notification, forecast, match };
}

export async function runRainAlertCheck() {
  const preferences = await WeatherPreference.find({
    alertsEnabled: true,
    locationEnabled: true,
    latitude: { $ne: null },
    longitude: { $ne: null },
  });

  for (const preference of preferences) {
    try {
      await maybeCreateRainAlert(
        preference.userId.toString(),
        preference.latitude as number,
        preference.longitude as number,
        preference.areaLabel
      );
    } catch (error) {
      logger.warn('Rain alert check failed for user', preference.userId.toString(), error);
    }
  }
}

export function startRainAlertScheduler() {
  if (env.NODE_ENV === 'test') return;
  const intervalMs = env.RAIN_ALERT_INTERVAL_MINUTES * 60 * 1000;
  setTimeout(() => {
    void runRainAlertCheck();
  }, 20_000);
  setInterval(() => {
    void runRainAlertCheck();
  }, intervalMs);
  logger.info(`Rain alert scheduler started; interval ${env.RAIN_ALERT_INTERVAL_MINUTES} minutes`);
}
