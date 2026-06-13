SELECT
  id,
  "locationId",
  SUBSTRING("googleMapsUrl" FROM 1 FOR 220) AS "googleMapsUrl_prefix",
  CASE WHEN "googleMapsUrl" LIKE '%!3d%' AND "googleMapsUrl" LIKE '%!4d%' THEN 1 ELSE 0 END AS has_embed_3d_4d,
  CASE WHEN "googleMapsUrl" LIKE '%@%' THEN 1 ELSE 0 END AS has_at_pattern,
  CASE WHEN "googleMapsUrl" LIKE '%?ll=%' OR "googleMapsUrl" LIKE '%&ll=%' THEN 1 ELSE 0 END AS has_ll_params,
  CASE WHEN "googleMapsUrl" LIKE '%?q=%' OR "googleMapsUrl" LIKE '%&q=%' THEN 1 ELSE 0 END AS has_q_params,
  CASE WHEN "googleMapsUrl" LIKE '%center=' THEN 1 ELSE 0 END AS has_center_param,
  "googleMapsUrl" AS "googleMapsUrl_full"
FROM businesses
WHERE "googleMapsUrl" IS NOT NULL AND LENGTH(TRIM("googleMapsUrl")) > 0
LIMIT 10;
