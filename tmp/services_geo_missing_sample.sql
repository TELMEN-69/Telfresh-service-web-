SELECT
  s.id AS "serviceId",
  s."businessId" AS "serviceBusinessId",
  s."locationId" AS "serviceLocationId",
  l.latitude AS "locationLat",
  l.longitude AS "locationLng",
  b.latitude AS "businessLat",
  b.longitude AS "businessLng",
  b."googleMapsUrl" AS "businessGoogleMapsUrl"
FROM services s
LEFT JOIN locations l ON l.id = s."locationId"
LEFT JOIN businesses b ON b."locationId" = s."locationId"
WHERE
  (l.latitude IS NULL OR l.longitude IS NULL)
  AND (b.latitude IS NULL OR b.longitude IS NULL)
ORDER BY s.createdAt DESC
LIMIT 25;
