import { api, unwrap } from './api';

export interface NearbyBusiness {
  id: string;
  name: string;
  category: string;
  osmCategory: string;
  address: string | null;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  phone: string | null;
  openingHours: string | null;
  website: string | null;
  source: string;
}

export const essentialsService = {
  nearby(params: {
    latitude: number;
    longitude: number;
    radiusMeters?: number;
    category?: string;
    query?: string;
  }) {
    return unwrap<NearbyBusiness[]>(api.get('/public/essentials', { params, timeout: 50000 }));
  },
};
