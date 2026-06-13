-- 1) admin_requests status counts
SELECT
  ar."status" AS status,
  COUNT(*)::int AS count
FROM admin_requests ar
GROUP BY ar."status"
ORDER BY ar."status";

-- 2) become_businessman counts by status
SELECT
  ar."status" AS status,
  COUNT(*)::int AS count
FROM admin_requests ar
WHERE ar."type" = 'become_businessman'
GROUP BY ar."status"
ORDER BY ar."status";

-- 3) approved become_businessman requests + current user roles
SELECT
  ar."id" AS request_id,
  ar."userId" AS user_id,
  u."email",
  u."role",
  ar."status",
  ar."adminReply",
  ar."createdAt" AS request_createdAt
FROM admin_requests ar
JOIN users u
  ON u."id" = ar."userId"
WHERE ar."type" = 'become_businessman'
  AND ar."status" = 'approved'
ORDER BY ar."createdAt" DESC
LIMIT 50;
