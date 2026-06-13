export type CoordinateInput = unknown;

export type CoordinatePair = {
  latitude: number | null;
  longitude: number | null;
};

type CoordinateSource = {
  latitude?: CoordinateInput;
  longitude?: CoordinateInput;
  lat?: CoordinateInput;
  lng?: CoordinateInput;
  coordinates?: CoordinateInput;
  location?: {
    latitude?: CoordinateInput;
    longitude?: CoordinateInput;
    lat?: CoordinateInput;
    lng?: CoordinateInput;
    coordinates?: CoordinateInput;
    googleMapsUrl?: CoordinateInput;
    googleMapUrl?: CoordinateInput;
  } | null;
  googleMapsUrl?: CoordinateInput;
  googleMapUrl?: CoordinateInput;
};

const LAT_MIN = -90;
const LAT_MAX = 90;
const LNG_MIN = -180;
const LNG_MAX = 180;

export function normalizeNumber(value: CoordinateInput, bounds: { min: number; max: number }): number | null {
  if (value === null || value === undefined) return null;

  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= bounds.min && value <= bounds.max ? value : null;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().replace(',', '.');
    if (!normalized) return null;

    const parsed = Number(normalized);
    return Number.isFinite(parsed) && parsed >= bounds.min && parsed <= bounds.max ? parsed : null;
  }

  if (typeof value === 'object') {
    const raw = String(value);
    if (!raw || raw === '[object Object]') return null;

    const parsed = Number(raw.trim().replace(',', '.'));
    return Number.isFinite(parsed) && parsed >= bounds.min && parsed <= bounds.max ? parsed : null;
  }

  return null;
}

export function parseGoogleMapsCoordinates(value?: CoordinateInput): CoordinatePair {
  if (!value || typeof value !== 'string') return { latitude: null, longitude: null };

  const text = value.replace(/%2C/gi, ',');
  const patterns = [
    /@(-?\d+(?:[.,]\d+)?),\s*(-?\d+(?:[.,]\d+)?)/,
    /[?&]ll=(-?\d+(?:[.,]\d+)?),\s*(-?\d+(?:[.,]\d+)?)/,
    /[?&](?:q|query)=(-?\d+(?:[.,]\d+)?),\s*(-?\d+(?:[.,]\d+)?)/,
    /!3d(-?\d+(?:[.,]\d+)?).*?!4d(-?\d+(?:[.,]\d+)?)/,
    /[?&]center=(-?\d+(?:[.,]\d+)?),\s*(-?\d+(?:[.,]\d+)?)/,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;

    const latitude = normalizeNumber(match[1], { min: LAT_MIN, max: LAT_MAX });
    const longitude = normalizeNumber(match[2], { min: LNG_MIN, max: LNG_MAX });

    if (latitude === null || longitude === null) continue;

    return { latitude, longitude };
  }

  return { latitude: null, longitude: null };
}

function parseCoordinatesArray(value: CoordinateInput): CoordinatePair {
  if (!Array.isArray(value) || value.length < 2) return { latitude: null, longitude: null };

  const [first, second] = value;
  const longitude = normalizeNumber(first, { min: LNG_MIN, max: LNG_MAX });
  const latitude = normalizeNumber(second, { min: LAT_MIN, max: LAT_MAX });

  if (latitude === null || longitude === null) {
    return { latitude: null, longitude: null };
  }

  return { latitude, longitude };
}

function isRenderableCoordinatePair(pair: CoordinatePair): boolean {
  if (pair.latitude === null || pair.longitude === null) return false;
  if (!Number.isFinite(pair.latitude) || !Number.isFinite(pair.longitude)) return false;
  if (pair.latitude === 0 && pair.longitude === 0) return false;
  return true;
}

export function resolveCoordinatePair(source: CoordinateSource): CoordinatePair {
  const locationCoords =
    source.location?.coordinates !== undefined
      ? parseCoordinatesArray(source.location.coordinates)
      : { latitude: null, longitude: null };

  const directLat = normalizeNumber(source.latitude, { min: LAT_MIN, max: LAT_MAX });
  const directLng = normalizeNumber(source.longitude, { min: LNG_MIN, max: LNG_MAX });
  const aliasLat = normalizeNumber(source.lat, { min: LAT_MIN, max: LAT_MAX });
  const aliasLng = normalizeNumber(source.lng, { min: LNG_MIN, max: LNG_MAX });

  const directPair =
    directLat !== null && directLng !== null
      ? { latitude: directLat, longitude: directLng }
      : { latitude: null, longitude: null };

  const aliasPair =
    aliasLat !== null && aliasLng !== null
      ? { latitude: aliasLat, longitude: aliasLng }
      : { latitude: null, longitude: null };

  const locationPair =
    normalizeNumber(source.location?.latitude, { min: LAT_MIN, max: LAT_MAX }) !== null &&
    normalizeNumber(source.location?.longitude, { min: LNG_MIN, max: LNG_MAX }) !== null
      ? {
          latitude: normalizeNumber(source.location?.latitude, { min: LAT_MIN, max: LAT_MAX }),
          longitude: normalizeNumber(source.location?.longitude, { min: LNG_MIN, max: LNG_MAX }),
        }
      : { latitude: null, longitude: null };

  const googleMapsPair =
    parseGoogleMapsCoordinates(source.googleMapsUrl).latitude !== null
      ? parseGoogleMapsCoordinates(source.googleMapsUrl)
      : parseGoogleMapsCoordinates(source.googleMapUrl);

  return (
    (isRenderableCoordinatePair(directPair) ? directPair : null) ||
    (isRenderableCoordinatePair(aliasPair) ? aliasPair : null) ||
    (isRenderableCoordinatePair(locationPair) ? locationPair : null) ||
    (isRenderableCoordinatePair(locationCoords) ? locationCoords : null) ||
    (isRenderableCoordinatePair(googleMapsPair) ? googleMapsPair : null) ||
    { latitude: null, longitude: null }
  );
}

export function hasValidCoordinates(source: CoordinateSource): boolean {
  const pair = resolveCoordinatePair(source);
  return isRenderableCoordinatePair(pair);
}

export function isPubliclyVisibleBusiness(source: { status?: unknown } & CoordinateSource): boolean {
  const status = typeof source.status === 'string' ? source.status.trim().toLowerCase() : '';
  return status === 'active' && hasValidCoordinates(source);
}

export function resolveBusinessMapPayload<T extends CoordinateSource & { id: string; name: string }>(
  business: T,
) {
  const coordinates = resolveCoordinatePair(business);

  return {
    ...business,
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
  };
}
