-- Presence stats for business.googleMapsUrl and common pattern detection
SELECT
  COUNT(*) AS businesses_total,
  SUM(CASE WHEN "googleMapsUrl" IS NULL OR LENGTH(TRIM("googleMapsUrl")) = 0 THEN 1 ELSE 0 END) AS google_missing,
  SUM(CASE WHEN "googleMapsUrl" IS NOT NULL AND LENGTH(TRIM("googleMapsUrl")) > 0 THEN 1 ELSE 0 END) AS google_present,

  SUM(CASE WHEN "googleMapsUrl" LIKE '%!3d%' AND "googleMapsUrl" LIKE '%!4d%' THEN 1 ELSE 0 END) AS google_has_embed_3d_4d,
  SUM(CASE WHEN "googleMapsUrl" LIKE '%@%' THEN 1 ELSE 0 END) AS google_has_at_pattern,
  SUM(CASE WHEN "googleMapsUrl" LIKE '%?ll=%' OR "googleMapsUrl" LIKE '%&ll=%' THEN 1 ELSE 0 END) AS google_has_ll_params,
  SUM(CASE WHEN "googleMapsUrl" LIKE '%?q=%' OR "googleMapsUrl" LIKE '%&q=%' THEN 1 ELSE 0 END) AS google_has_q_params,
  SUM(CASE WHEN "googleMapsUrl" LIKE '%goo.gl/maps%' OR "googleMapsUrl" LIKE '%maps.app.goo.gl%' THEN 1 ELSE 0 END) AS google_has_short_links
FROM businesses;

-- Sample formats (so we can improve the regex parser)
SELECT
  id,
  "locationId",
  SUBSTRING("googleMapsUrl" FROM 1 FOR 160) AS googleMapsUrl_prefix,
  "googleMapsUrl"
FROM businesses
WHERE "googleMapsUrl" IS NOT NULL AND LENGTH(TRIM("googleMapsUrl")) > 0
ORDER BY createdAt DESC
LIMIT 8;
