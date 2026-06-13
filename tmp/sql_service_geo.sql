SELECT
  s.id AS "serviceId",
  s."businessId" AS "serviceBusinessId",
  s."locationId" AS "serviceLocationId",
  l.latitude AS "locationLat",
  l.longitude AS "locationLng",
  b.id AS "businessId",
  b."locationId" AS "businessLocationId",
  b.latitude AS "businessLat",
  b.longitude AS "businessLng",
  b."googleMapsUrl" AS "businessGoogleMapsUrl"
FROM services s
LEFT JOIN locations l ON l.id = s."locationId"
LEFT JOIN businesses b ON b."locationId" = s."locationId"
WHERE s.id = '661f139b-3b74-4074-a358-01551d1c0ccb';
