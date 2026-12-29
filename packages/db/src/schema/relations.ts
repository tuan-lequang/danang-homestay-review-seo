import { relations } from 'drizzle-orm';
import { categories } from './categories.js';
import { media } from './media.js';
import { postTags } from './post-tags.js';
import { posts } from './posts.js';
import { redirects } from './redirects.js';
import { tags } from './tags.js';
import { users } from './users.js';

export const usersRelations = relations(users, ({ many }) => ({
  posts: many(posts),
  media: many(media),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  posts: many(posts),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  postTags: many(postTags),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  author: one(users, {
    fields: [posts.authorId],
    references: [users.id],
  }),
  category: one(categories, {
    fields: [posts.categoryId],
    references: [categories.id],
  }),
  postTags: many(postTags),
  redirects: many(redirects),
}));

export const postTagsRelations = relations(postTags, ({ one }) => ({
  post: one(posts, {
    fields: [postTags.postId],
    references: [posts.id],
  }),
  tag: one(tags, {
    fields: [postTags.tagId],
    references: [tags.id],
  }),
}));

export const mediaRelations = relations(media, ({ one }) => ({
  uploader: one(users, {
    fields: [media.uploadedBy],
    references: [users.id],
  }),
}));

export const redirectsRelations = relations(redirects, ({ one }) => ({
  post: one(posts, {
    fields: [redirects.postId],
    references: [posts.id],
  }),
}));
