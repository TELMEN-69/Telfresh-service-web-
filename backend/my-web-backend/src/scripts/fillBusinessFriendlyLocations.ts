import 'reflect-metadata';
import { AppDataSource } from '../../data-source';
import { Business } from '../entities/Business';
import { Location } from '../entities/Location';
import { resolveCoordinatePair } from '../utils/businessLocation';

type BusinessFriendlyLocation = {
  latitude: number;
  longitude: number;
  address: string;
};

const BUSINESS_FRIENDLY_UB_LOCATIONS: BusinessFriendlyLocation[] = [
  { latitude: 47.91385, longitude: 106.9211, address: 'Shangri-La Mall орчим, Сүхбаатар дүүрэг, Улаанбаатар' },
  { latitude: 47.91632, longitude: 106.91558, address: 'Central Tower орчим, Сүхбаатар дүүрэг, Улаанбаатар' },
  { latitude: 47.92012, longitude: 106.91896, address: 'Blue Sky Tower орчим, Сүхбаатар дүүрэг, Улаанбаатар' },
  { latitude: 47.91995, longitude: 106.91176, address: 'Улсын их дэлгүүр орчим, Чингэлтэй дүүрэг, Улаанбаатар' },
  { latitude: 47.91472, longitude: 106.90985, address: 'Сөүлийн гудамж, Сүхбаатар дүүрэг, Улаанбаатар' },
  { latitude: 47.92336, longitude: 106.90542, address: 'Тэнгис кино театр орчим, Чингэлтэй дүүрэг, Улаанбаатар' },
  { latitude: 47.92508, longitude: 106.91523, address: 'Бага тойруу, Чингэлтэй дүүрэг, Улаанбаатар' },
  { latitude: 47.91702, longitude: 106.92788, address: 'Бөхийн өргөө орчим, Баянзүрх дүүрэг, Улаанбаатар' },
  { latitude: 47.92165, longitude: 106.9412, address: '13-р хороолол, Баянзүрх дүүрэг, Улаанбаатар' },
  { latitude: 47.92682, longitude: 106.93255, address: 'Баянзүрх худалдаа үйлчилгээний бүс, Улаанбаатар' },
  { latitude: 47.91152, longitude: 106.9314, address: 'Нарны зам дагуух үйлчилгээний бүс, Баянзүрх дүүрэг' },
  { latitude: 47.90897, longitude: 106.91733, address: '120 мянгат үйлчилгээний бүс, Хан-Уул дүүрэг' },
  { latitude: 47.90095, longitude: 106.91562, address: 'Хан-Уул, Home Plaza орчим, Улаанбаатар' },
  { latitude: 47.89748, longitude: 106.90592, address: 'Зайсан үйлчилгээний бүс, Хан-Уул дүүрэг' },
  { latitude: 47.8943, longitude: 106.8859, address: 'Хүннү Mall орчим, Хан-Уул дүүрэг' },
  { latitude: 47.90574, longitude: 106.89464, address: 'River Garden үйлчилгээний бүс, Хан-Уул дүүрэг' },
  { latitude: 47.91324, longitude: 106.89982, address: 'Баянгол худалдаа үйлчилгээний төв бүс, Улаанбаатар' },
  { latitude: 47.91587, longitude: 106.88942, address: 'Баруун 4 зам орчим, Баянгол дүүрэг' },
  { latitude: 47.9169, longitude: 106.8787, address: '3, 4-р хороолол үйлчилгээний бүс, Баянгол дүүрэг' },
  { latitude: 47.91862, longitude: 106.87025, address: 'Өргөө кино театр орчим, Баянгол дүүрэг' },
  { latitude: 47.93012, longitude: 106.91347, address: 'Чингэлтэй төв үйлчилгээний бүс, Улаанбаатар' },
  { latitude: 47.93254, longitude: 106.90912, address: 'Их тойруу худалдаа үйлчилгээний бүс, Чингэлтэй дүүрэг' },
  { latitude: 47.91946, longitude: 106.93568, address: 'Сансар үйлчилгээний бүс, Баянзүрх дүүрэг' },
  { latitude: 47.9229, longitude: 106.9467, address: 'Офицеруудын ордон орчим, Баянзүрх дүүрэг' },
  { latitude: 47.9125, longitude: 106.9438, address: 'Нарантуул орчим худалдааны бүс, Баянзүрх дүүрэг' },
  { latitude: 47.9065, longitude: 106.9283, address: 'Дүнжингарав худалдааны төв орчим, Баянзүрх дүүрэг' },
  { latitude: 47.9293, longitude: 106.8866, address: 'Гандан орчим үйлчилгээний бүс, Баянгол дүүрэг' },
  { latitude: 47.9145, longitude: 106.8538, address: 'Москва хороолол үйлчилгээний бүс, Сонгинохайрхан дүүрэг' },
  { latitude: 47.9119, longitude: 106.8357, address: 'Саппоро худалдаа үйлчилгээний бүс, Сонгинохайрхан дүүрэг' },
  { latitude: 47.9053, longitude: 106.8655, address: 'Төмөр зам орчим үйлчилгээний бүс, Баянгол дүүрэг' },
  { latitude: 47.9026, longitude: 106.8824, address: 'Гранд Плаза орчим, Баянгол дүүрэг' },
  { latitude: 47.9221, longitude: 106.8989, address: 'Peace Avenue дагуух үйлчилгээний бүс, Улаанбаатар' },
  { latitude: 47.9184, longitude: 106.9046, address: 'Цирк орчим үйлчилгээний бүс, Сүхбаатар дүүрэг' },
  { latitude: 47.9209, longitude: 106.9255, address: 'МУИС орчим үйлчилгээний бүс, Сүхбаатар дүүрэг' },
  { latitude: 47.9247, longitude: 106.9219, address: 'Их тойруу оффис үйлчилгээний бүс, Сүхбаатар дүүрэг' },
  { latitude: 47.9161, longitude: 106.9349, address: 'East Center үйлчилгээний бүс, Баянзүрх дүүрэг' },
  { latitude: 47.9081, longitude: 106.9059, address: 'Нарны хороолол үйлчилгээний бүс, Хан-Уул дүүрэг' },
  { latitude: 47.8999, longitude: 106.9289, address: 'Olympic Residence орчим үйлчилгээний бүс, Хан-Уул дүүрэг' },
  { latitude: 47.9018, longitude: 106.9385, address: 'Park View үйлчилгээний бүс, Хан-Уул дүүрэг' },
];

const LAT_MIN = -90;
const LAT_MAX = 90;
const LNG_MIN = -180;
const LNG_MAX = 180;

function isBlank(value: unknown): boolean {
  return value === null || value === undefined || (typeof value === 'string' && value.trim().length === 0);
}

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().replace(',', '.');
    if (!normalized) return null;

    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function isValidCoordinatePair(latitude: number | null, longitude: number | null): boolean {
  return (
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= LAT_MIN &&
    latitude <= LAT_MAX &&
    longitude >= LNG_MIN &&
    longitude <= LNG_MAX &&
    !(latitude === 0 && longitude === 0)
  );
}

function buildMapsUrl(latitude: number, longitude: number): string {
  return `https://www.google.com/maps?q=${latitude},${longitude}`;
}

function getMockLocationForIndex(index: number): BusinessFriendlyLocation {
  const base = BUSINESS_FRIENDLY_UB_LOCATIONS[index % BUSINESS_FRIENDLY_UB_LOCATIONS.length]!;
  const repeatGroup = Math.floor(index / BUSINESS_FRIENDLY_UB_LOCATIONS.length);
  const offset = repeatGroup * 0.00035;

  return {
    latitude: base.latitude + offset,
    longitude: base.longitude + offset,
    address: base.address,
  };
}

function getPersistableNumber(value: unknown): number | null {
  const parsed = toNumber(value);
  return parsed === null ? null : parsed;
}

async function fillBusinessFriendlyLocations(): Promise<void> {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }

  const businessRepository = AppDataSource.getRepository(Business);
  const locationRepository = AppDataSource.getRepository(Location);

  const businesses = await businessRepository.find({
    relations: ['location'],
    order: {
      createdAt: 'ASC',
      id: 'ASC',
    },
  });

  const totalBusinesses = businesses.length;
  let missingCoordinatesBefore = 0;
  let updatedBusinesses = 0;

  for (const [index, business] of businesses.entries()) {
    const currentCoordinates = resolveCoordinatePair({
      latitude: business.latitude,
      longitude: business.longitude,
      location: business.location
        ? {
            latitude: business.location.latitude,
            longitude: business.location.longitude,
          }
        : null,
      googleMapsUrl: business.googleMapsUrl,
    });

    if (!isValidCoordinatePair(currentCoordinates.latitude, currentCoordinates.longitude)) {
      missingCoordinatesBefore += 1;
    }

    const mockLocation = getMockLocationForIndex(index);
    const nextLatitude = mockLocation.latitude;
    const nextLongitude = mockLocation.longitude;
    const nextAddress = mockLocation.address;
    const nextCity = 'Улаанбаатар';
    const nextGoogleMapsUrl = buildMapsUrl(nextLatitude, nextLongitude);

    const businessUpdates: Partial<Business> = {
      latitude: nextLatitude,
      longitude: nextLongitude,
      address: nextAddress,
      city: nextCity,
      googleMapsUrl: nextGoogleMapsUrl,
    };

    await businessRepository.update({ id: business.id }, businessUpdates);
    updatedBusinesses += 1;

    if (business.location) {
      const locationUpdates: Partial<Location> = {
        latitude: nextLatitude,
        longitude: nextLongitude,
        address: nextAddress,
        city: nextCity,
      };

      await locationRepository.update({ id: business.location.id }, locationUpdates);
    }
  }

  const refreshedBusinesses = await businessRepository.find({
    relations: ['location'],
    order: {
      createdAt: 'ASC',
      id: 'ASC',
    },
  });

  const validCoordinatesAfter = refreshedBusinesses.filter((business) => {
    const coordinates = resolveCoordinatePair({
      latitude: business.latitude,
      longitude: business.longitude,
      location: business.location
        ? {
            latitude: business.location.latitude,
            longitude: business.location.longitude,
          }
        : null,
      googleMapsUrl: business.googleMapsUrl,
    });

    return isValidCoordinatePair(coordinates.latitude, coordinates.longitude);
  }).length;

  console.log(`Total businesses: ${totalBusinesses}`);
  console.log(`Missing coordinates before update: ${missingCoordinatesBefore}`);
  console.log(`Updated businesses: ${updatedBusinesses}`);
  console.log(`Valid coordinates after update: ${validCoordinatesAfter}`);
}

fillBusinessFriendlyLocations()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('fillBusinessFriendlyLocations failed:', message);
    process.exit(1);
  });
