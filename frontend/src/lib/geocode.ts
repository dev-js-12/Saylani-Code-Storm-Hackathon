import { KARACHI_AREAS } from '@/lib/constants';

export type ResolvedPlace = {
  latitude: number;
  longitude: number;
  label: string;
};

export function matchKarachiArea(value: string) {
  const query = value.trim().toLowerCase();
  if (!query) return null;
  return KARACHI_AREAS.find((item) => item.name.toLowerCase() === query) ?? null;
}

export async function resolvePlace(value: string): Promise<ResolvedPlace> {
  const known = matchKarachiArea(value);
  if (known) return { latitude: known.latitude, longitude: known.longitude, label: known.name };

  const query = value.trim();
  if (query.length < 2) {
    throw new Error('Enter a start or destination such as Saddar, Clifton, or a street name.');
  }

  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=pk&q=${encodeURIComponent(`${query}, Karachi, Pakistan`)}`;
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error('Location search is temporarily unavailable.');
  const results = (await response.json()) as Array<{ lat: string; lon: string; display_name: string }>;
  const match = results[0];
  if (!match) throw new Error(`Could not find “${query}” in Karachi. Try a nearby area name.`);
  return {
    latitude: Number(match.lat),
    longitude: Number(match.lon),
    label: match.display_name.split(',')[0] || query,
  };
}

export async function reverseGeocode(latitude: number, longitude: number) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`;
    const response = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!response.ok) return 'Current location';
    const result = (await response.json()) as { display_name?: string };
    return result.display_name?.split(',').slice(0, 2).join(',').trim() || 'Current location';
  } catch {
    return 'Current location';
  }
}
