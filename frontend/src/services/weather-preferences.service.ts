import { api, unwrap } from './api';

export interface WeatherPreference {
  alertsEnabled: boolean;
  locationEnabled: boolean;
  latitude?: number;
  longitude?: number;
  areaLabel?: string;
}

export const weatherPreferencesService = {
  get() {
    return unwrap<WeatherPreference>(api.get('/citizen/weather-preferences'));
  },
  update(payload: WeatherPreference) {
    return unwrap<WeatherPreference>(api.put('/citizen/weather-preferences', payload));
  },
  testAlert() {
    return unwrap<Record<string, unknown>>(api.post('/citizen/weather-preferences/test-alert'));
  },
};
