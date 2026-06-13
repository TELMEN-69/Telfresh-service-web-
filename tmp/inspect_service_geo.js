const { Client } = require('pg');

(async () => {
  const serviceId = '661f139b-3b74-4074-a358-01551d1c0ccb';

  const c = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: '1234',
    database: 'telfresh',
  });

  await c.connect();

  const rows = await c.query(
    `
    SELECT
      s.id AS "serviceId",
      s."businessId" AS "serviceBusinessId",
      s."locationId" AS "serviceLocationId",
      s.address AS "serviceAddress",
      l.latitude AS "locationLatitude",
      l.longitude AS "locationLongitude",
      b.id AS "businessId",
      b."locationId" AS "businessLocationId",
      b.latitude AS "businessLatitude",
      b.longitude AS "businessLongitude",
      b."googleMapsUrl" AS "businessGoogleMapsUrl",
      b.address AS "businessAddress",
      b.city AS "businessCity"
    FROM services s
    LEFT JOIN locations l ON l.id = s."locationId"
    LEFT JOIN businesses b ON b."locationId" = s."locationId"
    WHERE s.id = $1
    `,
    [serviceId],
  );

  console.log('service_geo_join_rows:', rows.rowCount);
  console.log(rows.rows[0]);

  // Also show whether a business exists for the service location
  const bizCount = await c.query(
    `
    SELECT COUNT(*)::int AS cnt
    FROM businesses
    WHERE "locationId" = (SELECT "locationId" FROM services WHERE id=$1)
    `,
    [serviceId],
  );
  console.log('businesses_for_service_location_count:', bizCount.rows[0].cnt);

  await c.end();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
