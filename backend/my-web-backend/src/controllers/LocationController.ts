import { Request, Response } from 'express';
import { AppDataSource } from '../../data-source';
import { Location } from '../entities/Location';
import { User } from '../entities/User';
import { Category } from '../entities/Category';
import { isGmailAddress } from '../utils/emailValidation';

type LocationCreateBody = {
  name?: string;
  address?: string;
  city?: string;
  latitude?: string | number | null;
  longitude?: string | number | null;

  // Required business criteria
  employeesCount?: number | null;
  googleMapsUrl?: string | null;

  // Optional business category selection from the frontend
  categoryId?: string | null;
  categorySlug?: string | null;
  category?: string | null;
};

export class LocationController {
  private getLocationRepository() {
    return AppDataSource.getRepository(Location);
  }

  private getCategoryRepository() {
    return AppDataSource.getRepository(Category);
  }

  private normalizeText(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
  }

  private normalizeNullableText(value: unknown): string | null {
    const normalized = this.normalizeText(value);
    return normalized.length > 0 ? normalized : null;
  }

  private toSlug(value: string): string {
    return value
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9а-яөүө\s-]/gi, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  private parseGoogleMapsCoords(value?: string | null): { latitude: number | null; longitude: number | null } {
    if (!value) return { latitude: null, longitude: null };

    const text = String(value).replace(/%2C/gi, ',');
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

      const latitude = Number(String(match[1]).replace(',', '.'));
      const longitude = Number(String(match[2]).replace(',', '.'));

      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;
      if (latitude < -90 || latitude > 90) continue;
      if (longitude < -180 || longitude > 180) continue;

      return { latitude, longitude };
    }

    return { latitude: null, longitude: null };
  }

  private async resolveCategoryValue(body: LocationCreateBody): Promise<string | null> {
    const rawInputs = [body.categorySlug, body.category, body.categoryId]
      .map((value) => this.normalizeNullableText(value))
      .filter((value): value is string => Boolean(value));

    if (rawInputs.length === 0) return null;

    const categoryRepository = this.getCategoryRepository();
    const looksLikeUuid = (value: string): boolean =>
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

    for (const raw of rawInputs) {
      if (looksLikeUuid(raw)) {
        const foundById = await categoryRepository.findOne({
          where: { id: raw, isActive: true },
          select: ['id', 'slug', 'name', 'isActive'],
        });

        if (foundById) return foundById.slug || foundById.name;
      }

      const normalized = this.toSlug(raw);

      const foundBySlug = await categoryRepository.findOne({
        where: { slug: normalized, isActive: true },
        select: ['id', 'slug', 'name', 'isActive'],
      });

      if (foundBySlug) return foundBySlug.slug || foundBySlug.name;

      const foundByName = await categoryRepository.findOne({
        where: { name: raw, isActive: true },
        select: ['id', 'slug', 'name', 'isActive'],
      });

      if (foundByName) return foundByName.slug || foundByName.name;
    }

    return null;
  }

  /**
   * POST /api/locations
   * Body: { name: string, address: string, city: string, latitude?: number | null, longitude?: number | null }
   */
  async createLocation(req: Request, res: Response) {
    try {
      const body = req.body as LocationCreateBody;

      const name = typeof body?.name === 'string' ? body.name.trim() : '';
      const address = typeof body?.address === 'string' ? body.address.trim() : '';
      const city = typeof body?.city === 'string' ? body.city.trim() : '';

      if (!name || !address || !city) {
        return res.status(400).json({
          success: false,
          message: 'name, address, and city are required',
        });
      }

      const employeesCount =
        typeof body?.employeesCount === 'number' && Number.isFinite(body.employeesCount)
          ? body.employeesCount
          : null;

      if (employeesCount === null || !Number.isInteger(employeesCount) || employeesCount <= 0) {
        return res.status(400).json({
          success: false,
          message: 'employeesCount is required and must be a positive integer',
        });
      }

      // Entity columns are nullable; default to null when not provided.
      // Frontend sometimes sends lat/lng as strings (e.g. "47.9203" or "47,9203"),
      // so we parse them to numbers here.
      const parseNullableNumber = (
        input: unknown,
        bounds: { min: number; max: number },
      ): number | null => {
        if (input === null || input === undefined || input === '') return null;

        if (typeof input === 'number') {
          return Number.isFinite(input) && input >= bounds.min && input <= bounds.max ? input : null;
        }

        if (typeof input === 'string') {
          const normalized = input.trim().replace(',', '.');
          if (!normalized) return null;

          const n = Number(normalized);
          return Number.isFinite(n) && n >= bounds.min && n <= bounds.max ? n : null;
        }

        return null;
      };

      const googleMapsUrl = typeof body?.googleMapsUrl === 'string' ? body.googleMapsUrl.trim() : '';
      const parsedCoords = this.parseGoogleMapsCoords(googleMapsUrl);

      const rawLatitude = body?.latitude;
      const rawLongitude = body?.longitude;
      const latitude = parseNullableNumber(rawLatitude, { min: -90, max: 90 }) ?? parsedCoords.latitude;
      const longitude = parseNullableNumber(rawLongitude, { min: -180, max: 180 }) ?? parsedCoords.longitude;

      const hasLatitudeInput = rawLatitude !== undefined && rawLatitude !== null && rawLatitude !== '';
      const hasLongitudeInput = rawLongitude !== undefined && rawLongitude !== null && rawLongitude !== '';

      if ((hasLatitudeInput || hasLongitudeInput) && (latitude === null || longitude === null)) {
        return res.status(400).json({
          success: false,
          message: 'Latitude and longitude must be valid coordinates when provided',
        });
      }

      const ownerId = (req as any).user?.id ?? null;

      if (!ownerId) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      const owner = await AppDataSource.getRepository(User).findOne({
        where: { id: ownerId },
        select: ['id', 'email'],
      });

      if (!owner) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized',
        });
      }

      if (!owner.email || !isGmailAddress(owner.email)) {
        return res.status(403).json({
          success: false,
          message: 'Бизнесийн данс үүсгэхэд Gmail хаяг шаардлагатай (ж: name@gmail.com).',
        });
      }

      const categoryValue = await this.resolveCategoryValue(body);

      // If user creates their business, ensure they can manage it immediately.
      // This makes the "owner business user" exist and unblocks business routes/services.
      await AppDataSource.getRepository(User).update(
        { id: ownerId },
        { role: 'businessman' },
      );

      const location = this.getLocationRepository().create({
        name,
        address,
        city,
        latitude,
        longitude,
        ownerId,
      });

      const saved = await this.getLocationRepository().save(location);

      // Create a corresponding Business row (Business.id == Location.id for backward compatibility)
      // TypeORM Business metadata is not registered in this runtime, so we must insert with raw SQL.
      await AppDataSource.query(
        `
        INSERT INTO businesses
          ("id","ownerId","name","description","category","address","city","latitude","longitude","phone","employeesCount","googleMapsUrl","locationId")
        VALUES
          ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
        ON CONFLICT ("locationId") DO UPDATE SET
          "ownerId" = EXCLUDED."ownerId",
          "name" = EXCLUDED."name",
          "description" = EXCLUDED."description",
          "category" = EXCLUDED."category",
          "address" = EXCLUDED."address",
          "city" = EXCLUDED."city",
          "latitude" = EXCLUDED."latitude",
          "longitude" = EXCLUDED."longitude",
          "phone" = EXCLUDED."phone",
          "employeesCount" = EXCLUDED."employeesCount",
          "googleMapsUrl" = EXCLUDED."googleMapsUrl",
          "locationId" = EXCLUDED."locationId";
        `,
        [
          saved.id,
          String(ownerId),
          saved.name,
          null,
          categoryValue,
          saved.address,
          saved.city,
          saved.latitude ?? null,
          saved.longitude ?? null,
          null,
          employeesCount,
          googleMapsUrl,
          saved.id,
        ]
      );

      return res.status(201).json({
        success: true,
        message: 'Location created successfully',
        data: { location: saved },
      });
    } catch (error: any) {
      const baseMessage = error?.message || 'Failed to create location';
      const name = error?.name ? String(error.name) : undefined;
      const code = error?.code ? String(error.code) : undefined;
      const detail = error?.detail ? String(error.detail) : undefined;

      const extra = [name ? `name=${name}` : null, code ? `code=${code}` : null, detail ? `detail=${detail}` : null]
        .filter(Boolean)
        .join(' | ');

      const finalMessage = extra ? `${baseMessage} (${extra})` : baseMessage;

      console.error('❌ createLocation failed:', error);

      return res.status(500).json({
        success: false,
        message: finalMessage,
      });
    }
  }
}
