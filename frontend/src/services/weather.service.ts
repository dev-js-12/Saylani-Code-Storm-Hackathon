import { api, unwrap } from './api';
import type { WeatherSnapshot } from '@/types/api';

export const weatherService = {
  forecast(latitude: number, longitude: number) {
    return unwrap<WeatherSnapshot>(api.get('/weather/forecast', { params: { latitude, longitude } }));
  },
  publicForecast(latitude: number, longitude: number) {
    return unwrap<WeatherSnapshot>(api.get('/public/weather', { params: { latitude, longitude } }));
  },
};
