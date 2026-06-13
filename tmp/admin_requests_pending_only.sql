SELECT
  ar."id" AS request_id,
  ar."type" AS request_type,
  ar."status",
  ar."adminReply",
  ar."createdAt" AS request_createdAt,
  u."email",
  u."role" AS user_role
FROM admin_requests ar
JOIN users u ON u."id" = ar."userId"
WHERE ar."status" = 'pending'
ORDER BY ar."createdAt" DESC;
