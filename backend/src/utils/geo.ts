export function toGeoPoint(latitude: number, longitude: number) {
  return {
    type: 'Point' as const,
    coordinates: [longitude, latitude] as [number, number],
  };
}

export function fromGeoPoint(point?: { coordinates?: number[] } | null) {
  if (!point?.coordinates || point.coordinates.length < 2) {
    return { latitude: null, longitude: null };
  }
  return {
    longitude: point.coordinates[0],
    latitude: point.coordinates[1],
  };
}

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function roundCoord(value: number, decimals = 3): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function weatherCacheKey(latitude: number, longitude: number): string {
  return `${latitude.toFixed(2)}:${longitude.toFixed(2)}`;
}
