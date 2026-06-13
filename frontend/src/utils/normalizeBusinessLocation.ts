import { PublicBusiness } from '../types';

export type BusinessCoordinates = {
  latitude: number;
  longitude: number;
};

export type NormalizedBusinessLocation = {
  id: string;
  ownerId?: string;
  name: string;
  description?: string | null;
  category: string;
  address: string;
  city: string;
  phone?: string;
  employeesCount?: number | null;
  googleMapsUrl?: string | null;
  latitude: number | null;
  longitude: number | null;
  status?: string;
  isApproved?: boolean;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  ratingAvg?: number;
  reviewsCountTotal?: number;
  serviceCount?: number;
  imageUrl?: string | null;
  coverImage?: string | null;
  photo?: string | null;
  thumbnail?: string;
  location?: {
    address?: string;
    city?: string;
    googleMapsUrl?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    lat?: number | null;
    lng?: number | null;
    coordinates?: [number, number] | null;
  };
};

type CoordinateBounds = { min: number; max: number };

type CoordinateRecord = Record<string, unknown>;

type CoordinateLike = {
  latitude?: unknown;
  longitude?: unknown;
  lat?: unknown;
  lng?: unknown;
  coordinates?: unknown;
  location?: unknown;
  googleMapsUrl?: unknown;
  googleMapUrl?: unknown;
};

const LAT_MIN = -90;
const LAT_MAX = 90;
const LNG_MIN = -180;
const LNG_MAX = 180;

function isRecord(value: unknown): value is CoordinateRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseNumber(value: unknown, bounds: CoordinateBounds): number | null {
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

  return null;
}

function readFirstNumber(record: CoordinateRecord, keys: string[], bounds: CoordinateBounds): number | null {
  for (const key of keys) {
    const parsed = parseNumber(record[key], bounds);
    if (parsed !== null) return parsed;
  }

  return null;
}

function parseCoordinateTuple(value: unknown): BusinessCoordinates | null {
  if (!Array.isArray(value) || value.length < 2) return null;

  const first = parseNumber(value[0], { min: LNG_MIN, max: LNG_MAX });
  const second = parseNumber(value[1], { min: LAT_MIN, max: LAT_MAX });
  if (first !== null && second !== null) {
    return { latitude: second, longitude: first };
  }

  const altFirst = parseNumber(value[0], { min: LAT_MIN, max: LAT_MAX });
  const altSecond = parseNumber(value[1], { min: LNG_MIN, max: LNG_MAX });
  if (altFirst !== null && altSecond !== null) {
    return { latitude: altFirst, longitude: altSecond };
  }

  return null;
}

function parseGoogleMapsCoordinates(value: unknown): BusinessCoordinates | null {
  if (typeof value !== 'string') return null;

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

    const latitude = parseNumber(match[1], { min: LAT_MIN, max: LAT_MAX });
    const longitude = parseNumber(match[2], { min: LNG_MIN, max: LNG_MAX });

    if (latitude !== null && longitude !== null) {
      return { latitude, longitude };
    }
  }

  return null;
}

function parseCoordinateRecord(value: unknown): BusinessCoordinates | null {
  if (!isRecord(value)) return null;

  const lat = parseNumber(value.latitude ?? value.lat, { min: LAT_MIN, max: LAT_MAX });
  const lng = parseNumber(value.longitude ?? value.lng, { min: LNG_MIN, max: LNG_MAX });

  if (lat !== null && lng !== null) {
    return { latitude: lat, longitude: lng };
  }

  const tuple = parseCoordinateTuple(value.coordinates);
  if (tuple) return tuple;

  return null;
}

function resolveCoordinates(record: CoordinateRecord, nestedLocation: unknown): BusinessCoordinates | null {
  const nestedRecord = isRecord(nestedLocation) ? nestedLocation : null;

  const directLatitude = parseNumber(record.latitude, { min: LAT_MIN, max: LAT_MAX });
  const directLongitude = parseNumber(record.longitude, { min: LNG_MIN, max: LNG_MAX });
  const aliasLatitude = parseNumber(record.lat, { min: LAT_MIN, max: LAT_MAX });
  const aliasLongitude = parseNumber(record.lng, { min: LNG_MIN, max: LNG_MAX });

  const nestedLatitude = nestedRecord
    ? readFirstNumber(nestedRecord, ['latitude', 'lat'], { min: LAT_MIN, max: LAT_MAX })
    : null;
  const nestedLongitude = nestedRecord
    ? readFirstNumber(nestedRecord, ['longitude', 'lng'], { min: LNG_MIN, max: LNG_MAX })
    : null;

  const directCoordinates = parseCoordinateTuple(record.coordinates) ?? parseCoordinateRecord(record.coordinates);
  const nestedCoordinates = parseCoordinateTuple(nestedRecord?.coordinates) ?? parseCoordinateRecord(nestedRecord?.coordinates);

  const googleMapsCoordinates =
    parseGoogleMapsCoordinates(record.googleMapsUrl) ??
    parseGoogleMapsCoordinates(record.googleMapUrl) ??
    parseGoogleMapsCoordinates(nestedRecord?.googleMapsUrl) ??
    parseGoogleMapsCoordinates(nestedRecord?.googleMapUrl) ??
    null;

  const latitude =
    directLatitude ??
    aliasLatitude ??
    nestedLatitude ??
    directCoordinates?.latitude ??
    nestedCoordinates?.latitude ??
    googleMapsCoordinates?.latitude ??
    null;

  const longitude =
    directLongitude ??
    aliasLongitude ??
    nestedLongitude ??
    directCoordinates?.longitude ??
    nestedCoordinates?.longitude ??
    googleMapsCoordinates?.longitude ??
    null;

  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return null;
  }

  if (latitude < LAT_MIN || latitude > LAT_MAX) return null;
  if (longitude < LNG_MIN || longitude > LNG_MAX) return null;
  if (latitude === 0 && longitude === 0) return null;

  return { latitude, longitude };
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function resolveAddress(record: CoordinateRecord, nestedLocation: CoordinateRecord | null): string {
  return readString(record.address) ?? (nestedLocation ? readString(nestedLocation.address) : undefined) ?? '';
}

function resolveCity(record: CoordinateRecord, nestedLocation: CoordinateRecord | null): string {
  return readString(record.city) ?? (nestedLocation ? readString(nestedLocation.city) : undefined) ?? '';
}

function resolveGoogleMapsUrl(record: CoordinateRecord, nestedLocation: CoordinateRecord | null): string | null | undefined {
  const direct = typeof record.googleMapsUrl === 'string' ? record.googleMapsUrl : undefined;
  if (typeof record.googleMapsUrl === 'string') return direct;
  if (record.googleMapsUrl === null) return null;

  const nested = nestedLocation
    ? readString(nestedLocation.googleMapsUrl) ?? readString(nestedLocation.googleMapUrl)
    : undefined;

  return nested ?? undefined;
}

export function getValidCoordinates(
  business:
    | PublicBusiness
    | Partial<
        CoordinateLike &
          NormalizedBusinessLocation & {
            location?: CoordinateLike['location'] | null;
          }
      >,
): BusinessCoordinates | null {
  const record = business as CoordinateRecord;
  return resolveCoordinates(record, record.location);
}

export function normalizeBusinessLocation(
  business: PublicBusiness | Partial<CoordinateLike & NormalizedBusinessLocation>,
): NormalizedBusinessLocation {
  const record = business as CoordinateRecord;
  const nestedLocation = isRecord(record.location) ? record.location : null;
  const coordinates = getValidCoordinates(business);

  const category =
    typeof record.category === 'string' && record.category.trim().length > 0
      ? record.category.trim().toLowerCase()
      : 'gym';

  const address = resolveAddress(record, nestedLocation);
  const city = resolveCity(record, nestedLocation);
  const googleMapsUrl = resolveGoogleMapsUrl(record, nestedLocation);

  return {
    id: String(record.id ?? ''),
    ownerId: typeof record.ownerId === 'string' ? record.ownerId : undefined,
    name: typeof record.name === 'string' ? record.name : 'Бизнес',
    description: typeof record.description === 'string' ? record.description : null,
    category,
    address,
    city,
    phone: typeof record.phone === 'string' ? record.phone : undefined,
    employeesCount:
      typeof record.employeesCount === 'number'
        ? record.employeesCount
        : record.employeesCount === null
          ? null
          : undefined,
    googleMapsUrl,
    latitude: coordinates?.latitude ?? null,
    longitude: coordinates?.longitude ?? null,
    status: typeof record.status === 'string' ? record.status : undefined,
    isApproved: typeof record.isApproved === 'boolean' ? record.isApproved : undefined,
    createdAt:
      typeof record.createdAt === 'string' || record.createdAt instanceof Date
        ? (record.createdAt as string | Date)
        : undefined,
    updatedAt:
      typeof record.updatedAt === 'string' || record.updatedAt instanceof Date
        ? (record.updatedAt as string | Date)
        : undefined,
    ratingAvg: parseNumber(record.ratingAvg, { min: -Infinity, max: Infinity }),
    reviewsCountTotal: parseNumber(record.reviewsCountTotal, { min: -Infinity, max: Infinity }),
    serviceCount: parseNumber(record.serviceCount, { min: -Infinity, max: Infinity }),
    imageUrl: typeof record.imageUrl === 'string' ? record.imageUrl : null,
    coverImage: typeof record.coverImage === 'string' ? record.coverImage : null,
    photo: typeof record.photo === 'string' ? record.photo : null,
    thumbnail: typeof record.thumbnail === 'string' ? record.thumbnail : undefined,
    location: {
      address,
      city,
      googleMapsUrl: googleMapsUrl ?? null,
      latitude: coordinates?.latitude ?? null,
      longitude: coordinates?.longitude ?? null,
      lat: coordinates?.latitude ?? null,
      lng: coordinates?.longitude ?? null,
      coordinates: coordinates ? [coordinates.longitude, coordinates.latitude] : null,
    },
  };
}

export function hasNormalizedCoordinates(
  business: Pick<NormalizedBusinessLocation, 'latitude' | 'longitude'>,
): boolean {
  return getValidCoordinates(business) !== null;
}

export function isMapVisibleBusiness(
  business: Pick<NormalizedBusinessLocation, 'status' | 'latitude' | 'longitude'>,
): boolean {
  return business.status === 'active' && hasNormalizedCoordinates(business);
}
