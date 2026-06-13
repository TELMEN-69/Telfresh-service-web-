SELECT
  (SELECT COUNT(*) FROM locations) AS locations_total,
  (SELECT COUNT(*) FROM locations WHERE latitude IS NOT NULL AND longitude IS NOT NULL) AS locations_with_coords,
  (SELECT COUNT(*) FROM businesses) AS businesses_total,
  (SELECT COUNT(*) FROM businesses WHERE latitude IS NOT NULL AND longitude IS NOT NULL) AS businesses_with_coords;
