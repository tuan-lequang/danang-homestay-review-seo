-- Rollback script for initial Phase 0 migration (0000_init)
-- WARNING: Destructive — only use when reverting a fresh environment before production data exists.

DROP TABLE IF EXISTS "redirects";
DROP TABLE IF EXISTS "media";
DROP TABLE IF EXISTS "post_tags";
DROP TABLE IF EXISTS "posts";
DROP TABLE IF EXISTS "tags";
DROP TABLE IF EXISTS "categories";
DROP TABLE IF EXISTS "users";

DROP TYPE IF EXISTS "public"."post_status";
DROP TYPE IF EXISTS "public"."user_role";
