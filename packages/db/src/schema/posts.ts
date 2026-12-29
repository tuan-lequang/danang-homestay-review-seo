import {
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { categories } from './categories.js';
import { postStatusEnum } from './enums.js';
import { users } from './users.js';

export const posts = pgTable(
  'posts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    title: varchar('title', { length: 255 }).notNull(),
    slug: varchar('slug', { length: 255 }).notNull(),
    excerpt: text('excerpt'),
    content: text('content'),
    coverImageUrl: text('cover_image_url'),
    coverImageAlt: varchar('cover_image_alt', { length: 255 }),
    status: postStatusEnum('status').notNull().default('DRAFT'),
    authorId: uuid('author_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    categoryId: uuid('category_id').references(() => categories.id, {
      onDelete: 'set null',
    }),
    metaTitle: varchar('meta_title', { length: 120 }),
    metaDescription: varchar('meta_description', { length: 320 }),
    targetKeyword: varchar('target_keyword', { length: 160 }),
    canonicalUrl: text('canonical_url'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('posts_slug_uidx').on(table.slug),
    index('posts_status_published_at_idx').on(table.status, table.publishedAt.desc()),
    index('posts_category_id_idx').on(table.categoryId),
    index('posts_author_id_idx').on(table.authorId),
    index('posts_target_keyword_idx').on(table.targetKeyword),
  ],
);

export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;
