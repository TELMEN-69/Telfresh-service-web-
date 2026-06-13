import 'reflect-metadata';
import { AppDataSource } from '../backend/my-web-backend/data-source';
import { Business } from '../backend/my-web-backend/src/entities/Business';

async function main() {
  try {
    await AppDataSource.initialize();
    const repo = AppDataSource.getRepository(Business);
    const total = await repo.count();
    const active = await repo.count({ where: { status: 'active' } });
    const flagged = await repo.count({ where: { status: 'flagged' } });
    const inactive = await repo.count({ where: { status: 'inactive' } });
    const sample = await repo.find({ take: 5, order: { createdAt: 'DESC' }, relations: ['location'] });

    console.log(JSON.stringify({
      total,
      active,
      flagged,
      inactive,
      sample: sample.map((b) => ({
        id: b.id,
        name: b.name,
        status: b.status,
        locationId: b.locationId,
        latitude: b.latitude,
        longitude: b.longitude,
        locationLatitude: b.location?.latitude ?? null,
        locationLongitude: b.location?.longitude ?? null,
      })),
    }, null, 2));
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

void main();
