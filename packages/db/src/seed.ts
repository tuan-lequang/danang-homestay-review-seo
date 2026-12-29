import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config as loadEnv } from 'dotenv';
import { buildCanonicalPostUrl, publishedPostSchema } from '@danang/shared';
import { eq } from 'drizzle-orm';
import { createDb } from './client.js';
import { hashPassword } from './password.js';
import { categories } from './schema/categories.js';
import { postTags } from './schema/post-tags.js';
import { posts } from './schema/posts.js';
import { tags } from './schema/tags.js';
import { users } from './schema/users.js';
import { SEED_CATEGORIES, SEED_POSTS, SEED_TAGS } from './seed-data.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.resolve(currentDir, '../../../.env') });
loadEnv();

function readAdminSeedConfig(): { email: string; name: string; password: string } {
  const email = process.env.SEED_ADMIN_EMAIL?.trim();
  const password = process.env.SEED_ADMIN_PASSWORD?.trim();
  const name = process.env.SEED_ADMIN_NAME?.trim() || 'Admin Da Nang Homestay';

  if (!email || !password) {
    throw new Error(
      'Missing SEED_ADMIN_EMAIL or SEED_ADMIN_PASSWORD environment variables. Copy .env.example to .env and configure dev credentials before running db:seed.',
    );
  }

  return { email, name, password };
}

async function seed(): Promise<void> {
  const adminConfig = readAdminSeedConfig();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000';
  const { db, pool } = createDb();

  try {
    await db.transaction(async (tx) => {
      // 1. Seed 1 ADMIN account (idempotent by email)
      const [existingAdmin] = await tx
        .select()
        .from(users)
        .where(eq(users.email, adminConfig.email))
        .limit(1);

      let adminId: string;
      if (existingAdmin) {
        const [updatedAdmin] = await tx
          .update(users)
          .set({
            name: adminConfig.name,
            role: 'ADMIN',
            isActive: true,
            updatedAt: new Date(),
          })
          .where(eq(users.id, existingAdmin.id))
          .returning({ id: users.id });

        if (!updatedAdmin) {
          throw new Error('Failed to update existing ADMIN user.');
        }
        adminId = updatedAdmin.id;
      } else {
        const [createdAdmin] = await tx
          .insert(users)
          .values({
            email: adminConfig.email,
            name: adminConfig.name,
            passwordHash: hashPassword(adminConfig.password),
            role: 'ADMIN',
            isActive: true,
          })
          .returning({ id: users.id });

        if (!createdAdmin) {
          throw new Error('Failed to create ADMIN user.');
        }
        adminId = createdAdmin.id;
      }

      // 2. Seed 4 categories (idempotent by slug)
      const categoryIdBySlug = new Map<string, string>();
      for (const item of SEED_CATEGORIES) {
        const [saved] = await tx
          .insert(categories)
          .values({
            name: item.name,
            slug: item.slug,
            description: item.description,
          })
          .onConflictDoUpdate({
            target: categories.slug,
            set: {
              name: item.name,
              description: item.description,
              updatedAt: new Date(),
            },
          })
          .returning({ id: categories.id, slug: categories.slug });

        if (!saved) {
          throw new Error(`Failed to upsert category: ${item.slug}`);
        }
        categoryIdBySlug.set(saved.slug, saved.id);
      }

      // 3. Seed 19 tags (idempotent by slug)
      const tagIdBySlug = new Map<string, string>();
      for (const item of SEED_TAGS) {
        const [saved] = await tx
          .insert(tags)
          .values({
            name: item.name,
            slug: item.slug,
          })
          .onConflictDoUpdate({
            target: tags.slug,
            set: {
              name: item.name,
            },
          })
          .returning({ id: tags.id, slug: tags.slug });

        if (!saved) {
          throw new Error(`Failed to upsert tag: ${item.slug}`);
        }
        tagIdBySlug.set(saved.slug, saved.id);
      }

      // 4. Seed 6 PUBLISHED homestay review posts + post_tags
      for (const item of SEED_POSTS) {
        const categoryId = categoryIdBySlug.get(item.categorySlug);
        if (!categoryId) {
          throw new Error(`Category not found for seed post "${item.slug}": ${item.categorySlug}`);
        }

        const tagIds = item.tagSlugs.map((tagSlug) => {
          const id = tagIdBySlug.get(tagSlug);
          if (!id) {
            throw new Error(`Tag not found for seed post "${item.slug}": ${tagSlug}`);
          }
          return id;
        });

        const canonicalUrl = buildCanonicalPostUrl(siteUrl, item.slug);

        // Validate every seeded post against the strict PUBLISHED Zod schema before writing.
        const validated = publishedPostSchema.parse({
          status: 'PUBLISHED',
          title: item.title,
          slug: item.slug,
          excerpt: item.excerpt,
          content: item.content,
          coverImageUrl: item.coverImageUrl,
          coverImageAlt: item.coverImageAlt,
          categoryId,
          tagIds,
          metaTitle: item.metaTitle,
          metaDescription: item.metaDescription,
          targetKeyword: item.targetKeyword,
          canonicalUrl,
          publishedAt: item.publishedAt,
        });

        const [savedPost] = await tx
          .insert(posts)
          .values({
            title: validated.title,
            slug: validated.slug,
            excerpt: validated.excerpt,
            content: validated.content,
            coverImageUrl: validated.coverImageUrl,
            coverImageAlt: validated.coverImageAlt,
            status: validated.status,
            authorId: adminId,
            categoryId: validated.categoryId,
            metaTitle: validated.metaTitle,
            metaDescription: validated.metaDescription,
            targetKeyword: validated.targetKeyword ?? null,
            canonicalUrl: validated.canonicalUrl ?? null,
            publishedAt: validated.publishedAt ?? item.publishedAt,
          })
          .onConflictDoUpdate({
            target: posts.slug,
            set: {
              title: validated.title,
              excerpt: validated.excerpt,
              content: validated.content,
              coverImageUrl: validated.coverImageUrl,
              coverImageAlt: validated.coverImageAlt,
              status: validated.status,
              categoryId: validated.categoryId,
              metaTitle: validated.metaTitle,
              metaDescription: validated.metaDescription,
              targetKeyword: validated.targetKeyword ?? null,
              canonicalUrl: validated.canonicalUrl ?? null,
              publishedAt: validated.publishedAt ?? item.publishedAt,
              updatedAt: new Date(),
            },
          })
          .returning({ id: posts.id });

        if (!savedPost) {
          throw new Error(`Failed to upsert post: ${item.slug}`);
        }

        await tx.delete(postTags).where(eq(postTags.postId, savedPost.id));
        if (validated.tagIds.length > 0) {
          await tx
            .insert(postTags)
            .values(
              validated.tagIds.map((tagId) => ({
                postId: savedPost.id,
                tagId,
              })),
            )
            .onConflictDoNothing();
        }
      }
    });

    console.log(
      `Seed completed: 1 ADMIN, ${SEED_CATEGORIES.length} categories, ${SEED_TAGS.length} tags, ${SEED_POSTS.length} PUBLISHED posts.`,
    );
  } finally {
    await pool.end();
  }
}

seed().catch((error: unknown) => {
  console.error('Seed failed:', error instanceof Error ? error.message : 'Unknown error');
  process.exitCode = 1;
});
