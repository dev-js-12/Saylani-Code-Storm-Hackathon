export type GeoFailureCode = 'unsupported' | 'insecure' | 'denied' | 'unavailable' | 'timeout' | 'unknown';

export class GeolocationRequestError extends Error {
  code: GeoFailureCode;

  constructor(code: GeoFailureCode, message: string) {
    super(message);
    this.code = code;
  }
}

export function geolocationMessage(code: GeoFailureCode) {
  switch (code) {
    case 'unsupported':
      return 'This browser does not support location. Search an area or place a pin on the map.';
    case 'insecure':
      return 'Location needs localhost or HTTPS. Open WaterWatch on a secure address, or select a location on the map.';
    case 'denied':
      return 'Location permission is blocked for this site. Allow location in the browser settings, or select a location on the map.';
    case 'unavailable':
      return 'Your current location could not be determined. Try again, search an area, or place a pin on the map.';
    case 'timeout':
      return 'The location request timed out. Try again, or select a location on the map.';
    default:
      return 'Location could not be read. Select a location on the map.';
  }
}

function readPosition(options: PositionOptions) {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

function watchPosition(options: PositionOptions, waitMs: number) {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    let settled = false;
    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        if (settled) return;
        settled = true;
        navigator.geolocation.clearWatch(watchId);
        resolve(position);
      },
      (error) => {
        if (settled) return;
        settled = true;
        navigator.geolocation.clearWatch(watchId);
        reject(error);
      },
      options
    );

    window.setTimeout(() => {
      if (settled) return;
      settled = true;
      navigator.geolocation.clearWatch(watchId);
      reject({ code: 3, message: 'Timeout expired' });
    }, waitMs);
  });
}

function mapBrowserError(error: GeolocationPositionError | unknown): GeolocationRequestError {
  const code = typeof error === 'object' && error && 'code' in error ? Number((error as GeolocationPositionError).code) : 0;
  if (code === 1) return new GeolocationRequestError('denied', geolocationMessage('denied'));
  if (code === 2) return new GeolocationRequestError('unavailable', geolocationMessage('unavailable'));
  if (code === 3) return new GeolocationRequestError('timeout', geolocationMessage('timeout'));
  return new GeolocationRequestError('unknown', geolocationMessage('unknown'));
}

export async function requestCurrentPosition() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined' || !navigator.geolocation) {
    throw new GeolocationRequestError('unsupported', geolocationMessage('unsupported'));
  }
  if (!window.isSecureContext) {
    throw new GeolocationRequestError('insecure', geolocationMessage('insecure'));
  }

  const attempts: Array<() => Promise<GeolocationPosition>> = [
    () => readPosition({ enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 }),
    () => watchPosition({ enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 }, 15000),
    () => readPosition({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }),
  ];

  let lastError: GeolocationRequestError | null = null;
  for (const attempt of attempts) {
    try {
      const position = await attempt();
      return {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy,
      };
    } catch (error) {
      lastError = mapBrowserError(error);
      if (lastError.code === 'denied' || lastError.code === 'unsupported') {
        throw lastError;
      }
    }
  }

  throw lastError ?? new GeolocationRequestError('unknown', geolocationMessage('unknown'));
}
