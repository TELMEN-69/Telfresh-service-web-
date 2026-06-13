const path = require('path');
const fs = require('fs');

function loadEnvFile(envFilePath) {
  if (!fs.existsSync(envFilePath)) {
    console.warn('ENV file not found:', envFilePath);
    return;
  }

  const content = fs.readFileSync(envFilePath, 'utf8');
  const lines = content.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;

    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();

    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }

    process.env[key] = val;
  }
}

const envPath = path.join(__dirname, '../backend/my-web-backend/.env');
loadEnvFile(envPath);

const { AppDataSource } = require('../backend/my-web-backend/dist/data-source');
const { Business } = require('../backend/my-web-backend/dist/src/entities/Business');
const { Service } = require('../backend/my-web-backend/dist/src/entities/Service');

async function main() {
  const dbPassword = process.env.DB_PASSWORD;
  console.log(
    'ENV_CHECK: DB_PASSWORD_TYPE=',
    typeof dbPassword,
    'DB_PASSWORD_SET=',
    typeof dbPassword === 'string' && dbPassword.length > 0
  );

  await AppDataSource.initialize();

  const businessRepo = AppDataSource.getRepository(Business);
  const serviceRepo = AppDataSource.getRepository(Service);

  const q = 'grand';
  const businesses = await businessRepo
    .createQueryBuilder('b')
    .where('LOWER(b.name) = :name OR LOWER(b.name) LIKE :like', { name: q, like: `%${q}%` })
    .getMany();

  console.log('BUSINESSES_FOUND=', businesses.length);

  for (const b of businesses) {
    const approvedCount = await serviceRepo
      .createQueryBuilder('s')
      .where('s.isApproved = :approved', { approved: true })
      .andWhere('(s.businessId = :id OR s.locationId = :id)', { id: b.id })
      .getCount();

    const pendingCount = await serviceRepo
      .createQueryBuilder('s')
      .where('s.isApproved = :approved', { approved: false })
      .andWhere('(s.businessId = :id OR s.locationId = :id)', { id: b.id })
      .getCount();

    console.log(
      JSON.stringify({
        business: {
          id: b.id,
          ownerId: b.ownerId,
          name: b.name,
          address: b.address,
          employeesCount: b.employeesCount ?? null,
          googleMapsUrl: b.googleMapsUrl ?? null,
        },
        services: {
          approved: approvedCount,
          pending: pendingCount,
        },
      })
    );
  }

  await AppDataSource.destroy();
}

main().catch((e) => {
  console.error('ERROR:', e && (e.stack || e.message) ? (e.stack || e.message) : e);
  process.exit(1);
});
