-- Admin requests + user current role/status/type
SELECT
  ar."id" AS request_id,
  ar."type" AS request_type,
  ar."status",
  ar."adminReply",
  ar."createdAt" AS request_createdAt,
  ar."userId" AS user_id,
  u."email",
  u."role" AS user_role
FROM admin_requests ar
JOIN users u
  ON u."id" = ar."userId"
ORDER BY ar."createdAt" DESC;

-- Pending specifically
SELECT
  ar."id" AS request_id,
  ar."type" AS request_type,
  ar."status",
  u."role" AS user_role,
  ar."adminReply",
  ar."createdAt" AS request_createdAt
FROM admin_requests ar
JOIN users u
  ON u."id" = ar."userId"
WHERE ar."status" = 'pending'
ORDER BY ar."createdAt" DESC;
