const { AppDataSource } = require('../backend/my-web-backend/dist/data-source');
const { Business } = require('../backend/my-web-backend/dist/src/entities/Business');
const { User } = require('../backend/my-web-backend/dist/src/entities/User');

async function main() {
  await AppDataSource.initialize();

  const businessRepo = AppDataSource.getRepository(Business);

  const rows = await businessRepo
    .createQueryBuilder('b')
    .leftJoin(User, 'u', 'u.id = b.ownerId')
    .select([
      'b.id AS businessId',
      'b.ownerId AS ownerId',
      'b.name AS businessName',
      'u.email AS ownerEmail',
      'u.role AS ownerRole',
      'u.name AS ownerName',
    ])
    .orderBy('b.createdAt', 'DESC')
    .getRawMany();

  console.log('BUSINESS_OWNERS_COUNT=' + rows.length);

  if (rows.length === 0) {
    await AppDataSource.destroy();
    return;
  }

  for (let i = 0; i < Math.min(rows.length, 10); i += 1) {
    const r = rows[i];
    console.log('--- ROW ' + i + ' ---');
    console.log('RAW_KEYS:', Object.keys(r));
    console.log('RAW_ROW:', r);
  }

  await AppDataSource.destroy();
}

main().catch((e) => {
  console.error('ERROR:', e && (e.stack || e.message) ? (e.stack || e.message) : e);
  process.exit(1);
});
