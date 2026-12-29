import {
  index,
  pgTable,
  smallint,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { posts } from './posts.js';

export const redirects = pgTable(
  'redirects',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    fromPath: varchar('from_path', { length: 512 }).notNull(),
    toPath: varchar('to_path', { length: 512 }).notNull(),
    statusCode: smallint('status_code').notNull().default(301),
    postId: uuid('post_id').references(() => posts.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('redirects_from_path_uidx').on(table.fromPath),
    index('redirects_post_id_idx').on(table.postId),
  ],
);

export type Redirect = typeof redirects.$inferSelect;
export type NewRedirect = typeof redirects.$inferInsert;
