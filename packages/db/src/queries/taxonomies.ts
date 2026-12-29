import { asc } from 'drizzle-orm';
import type { Database } from '../client.js';
import { categories, type Category } from '../schema/categories.js';
import { tags, type Tag } from '../schema/tags.js';

export async function getAllCategories(db: Database): Promise<Category[]> {
  return db.select().from(categories).orderBy(asc(categories.name));
}

export async function getAllTags(db: Database): Promise<Tag[]> {
  return db.select().from(tags).orderBy(asc(tags.name));
}
