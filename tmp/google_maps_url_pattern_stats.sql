SELECT
  COUNT(*) AS businesses_total,

  SUM(CASE WHEN "googleMapsUrl" IS NULL OR LENGTH(TRIM("googleMapsUrl")) = 0 THEN 1 ELSE 0 END) AS google_missing,
  SUM(CASE WHEN "googleMapsUrl" IS NOT NULL AND LENGTH(TRIM("googleMapsUrl")) > 0 THEN 1 ELSE 0 END) AS google_present,

  SUM(CASE WHEN "googleMapsUrl" LIKE '%!3d%' THEN 1 ELSE 0 END) AS has_bang_3d,
  SUM(CASE WHEN "googleMapsUrl" LIKE '%!4d%' THEN 1 ELSE 0 END) AS has_bang_4d,
  SUM(CASE WHEN "googleMapsUrl" LIKE '%!1d%' THEN 1 ELSE 0 END) AS has_bang_1d,
  SUM(CASE WHEN "googleMapsUrl" LIKE '%!2d%' THEN 1 ELSE 0 END) AS has_bang_2d,

  SUM(CASE WHEN "googleMapsUrl" LIKE '%@%' THEN 1 ELSE 0 END) AS has_at_symbol,
  SUM(CASE WHEN "googleMapsUrl" LIKE '%?ll=%' OR "googleMapsUrl" LIKE '%&ll=%' THEN 1 ELSE 0 END) AS has_ll_params,
  SUM(CASE WHEN "googleMapsUrl" LIKE '%?q=%' OR "googleMapsUrl" LIKE '%&q=%' THEN 1 ELSE 0 END) AS has_q_params,
  SUM(CASE WHEN "googleMapsUrl" LIKE '%center=%' THEN 1 ELSE 0 END) AS has_center_param
FROM businesses;
