import { ApiError } from '../../utils/ApiError';
import { haversineMeters } from '../../utils/geo';
import { logger } from '../../utils/logger';

const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];
const TIMEOUT_MS = 45000;
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map<string, { expiresAt: number; items: NearbyBusiness[] }>();

export type EssentialsCategory =
  | 'ALL'
  | 'HARDWARE'
  | 'CLOTHING'
  | 'FOOTWEAR'
  | 'BAGS'
  | 'OUTDOOR'
  | 'GENERAL';

interface OverpassPayload {
  elements?: Array<{
    id: number;
    type: string;
    lat?: number;
    lon?: number;
    center?: { lat: number; lon: number };
    tags?: Record<string, string>;
  }>;
}

export interface NearbyBusiness {
  id: string;
  name: string;
  category: EssentialsCategory;
  osmCategory: string;
  address: string | null;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  phone: string | null;
  openingHours: string | null;
  website: string | null;
  source: 'openstreetmap';
}

const SHOP_TAGS: Record<string, EssentialsCategory> = {
  hardware: 'HARDWARE',
  doityourself: 'HARDWARE',
  trade: 'HARDWARE',
  garden_centre: 'HARDWARE',
  clothes: 'CLOTHING',
  fashion: 'CLOTHING',
  shoes: 'FOOTWEAR',
  bag: 'BAGS',
  outdoor: 'OUTDOOR',
  sports: 'OUTDOOR',
  variety_store: 'GENERAL',
  department_store: 'GENERAL',
  convenience: 'GENERAL',
  supermarket: 'GENERAL',
};

function mapCategory(tags: Record<string, string>): EssentialsCategory {
  if (tags.shop && SHOP_TAGS[tags.shop]) return SHOP_TAGS[tags.shop];
  return 'GENERAL';
}

function buildAddress(tags: Record<string, string>): string | null {
  const parts = [tags['addr:housenumber'], tags['addr:street'], tags['addr:suburb'], tags['addr:city']].filter(Boolean);
  return parts.length ? parts.join(', ') : tags['addr:full'] || null;
}

export async function findNearbyEssentials(params: {
  latitude: number;
  longitude: number;
  radiusMeters: number;
  category?: EssentialsCategory;
  query?: string;
}): Promise<NearbyBusiness[]> {
  const radius = Math.min(Math.max(params.radiusMeters, 250), 8000);
  const cacheKey = `${params.latitude.toFixed(3)}:${params.longitude.toFixed(3)}:${radius}:${params.category || 'ALL'}:${params.query || ''}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.items;
  }
  const overpass = `
    [out:json][timeout:25];
    (
      nwr["shop"~"^(hardware|doityourself|trade|garden_centre|clothes|fashion|shoes|bag|outdoor|sports|variety_store|department_store|convenience|supermarket)$"](around:${radius},${params.latitude},${params.longitude});
    );
    out center tags 80;
  `;

  try {
    let payload: OverpassPayload | null = null;
    let lastError: unknown;

    for (const overpassUrl of OVERPASS_URLS) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
      try {
        const response = await fetch(overpassUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            Accept: 'application/json',
            'User-Agent': 'WaterWatchAI/1.0 (civic rain essentials lookup)',
          },
          body: `data=${encodeURIComponent(overpass)}`,
          signal: controller.signal,
        });
        if (!response.ok) {
          lastError = new ApiError(502, 'Nearby business provider returned an error');
          continue;
        }
        payload = (await response.json()) as OverpassPayload;
        break;
      } catch (error) {
        lastError = error;
        logger.warn('Overpass nearby search failed', overpassUrl, error);
      } finally {
        clearTimeout(timeout);
      }
    }

    if (!payload) {
      throw lastError instanceof ApiError
        ? lastError
        : new ApiError(502, 'Unable to fetch nearby rain essentials at this time');
    }

    const elements = payload.elements ?? [];
    const businesses = elements
      .map((element) => {
        const tags = element.tags ?? {};
        const latitude = element.lat ?? element.center?.lat;
        const longitude = element.lon ?? element.center?.lon;
        if (!tags.name || latitude === undefined || longitude === undefined) return null;
        const category = mapCategory(tags);
        return {
          id: `${element.type}/${element.id}`,
          name: tags.name,
          category,
          osmCategory: tags.shop || 'shop',
          address: buildAddress(tags),
          latitude,
          longitude,
          distanceMeters: Math.round(haversineMeters(params.latitude, params.longitude, latitude, longitude)),
          phone: tags.phone || tags['contact:phone'] || null,
          openingHours: tags.opening_hours || null,
          website: tags.website || tags['contact:website'] || null,
          source: 'openstreetmap' as const,
        };
      })
      .filter((item): item is NearbyBusiness => Boolean(item));

    const query = params.query?.trim().toLowerCase();
    const items = businesses
      .filter((item) => (params.category && params.category !== 'ALL' ? item.category === params.category : true))
      .filter((item) => (query ? `${item.name} ${item.address ?? ''} ${item.osmCategory}`.toLowerCase().includes(query) : true))
      .sort((a, b) => a.distanceMeters - b.distanceMeters)
      .slice(0, 60);
    cache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, items });
    return items;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    logger.warn('Overpass nearby search failed', error);
    throw new ApiError(502, 'Unable to fetch nearby rain essentials at this time');
  }
}
