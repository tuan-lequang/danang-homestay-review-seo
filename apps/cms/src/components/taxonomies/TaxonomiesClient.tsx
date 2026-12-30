'use client';

import { slugifyVietnamese, type UserRole } from '@danang/shared';
import {
  AlertCircle,
  CheckCircle2,
  FolderTree,
  Pencil,
  Plus,
  Tag as TagIcon,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import type { CategoryWithCount, TagWithCount } from '@/lib/services/taxonomies';

interface TaxonomiesClientProps {
  initialCategories: CategoryWithCount[];
  initialTags: TagWithCount[];
  userRole: UserRole;
}

export function TaxonomiesClient({
  initialCategories,
  initialTags,
  userRole,
}: TaxonomiesClientProps) {
  const isAdmin = userRole === 'ADMIN';
  const [activeTab, setActiveTab] = useState<'categories' | 'tags'>('categories');
  const [categories, setCategories] = useState(initialCategories);
  const [tags, setTags] = useState(initialTags);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Category form state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catSlugTouched, setCatSlugTouched] = useState(false);
  const [catDesc, setCatDesc] = useState('');
  const [savingCat, setSavingCat] = useState(false);

  // Tag form state
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [tagName, setTagName] = useState('');
  const [tagSlug, setTagSlug] = useState('');
  const [tagSlugTouched, setTagSlugTouched] = useState(false);
  const [savingTag, setSavingTag] = useState(false);

  // Delete confirm state
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'category' | 'tag';
    id: string;
    name: string;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  function resetCategoryForm() {
    setEditingCatId(null);
    setCatName('');
    setCatSlug('');
    setCatSlugTouched(false);
    setCatDesc('');
  }

  function resetTagForm() {
    setEditingTagId(null);
    setTagName('');
    setTagSlug('');
    setTagSlugTouched(false);
  }

  async function refreshTaxonomies() {
    const [catRes, tagRes] = await Promise.all([fetch('/api/categories'), fetch('/api/tags')]);
    if (catRes.ok) {
      const catJson = (await catRes.json()) as { categories?: CategoryWithCount[] };
      if (catJson.categories) setCategories(catJson.categories);
    }
    if (tagRes.ok) {
      const tagJson = (await tagRes.json()) as { tags?: TagWithCount[] };
      if (tagJson.tags) setTags(tagJson.tags);
    }
  }

  async function handleSaveCategory(event: FormEvent) {
    event.preventDefault();
    if (!isAdmin) return;
    setError(null);
    setSuccess(null);
    setSavingCat(true);
    try {
      const url = editingCatId ? `/api/categories/${editingCatId}` : '/api/categories';
      const method = editingCatId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: catName,
          slug: catSlug.trim() || undefined,
          description: catDesc,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Không thể lưu danh mục.');
        return;
      }
      setSuccess(editingCatId ? 'Đã cập nhật danh mục.' : 'Đã tạo danh mục mới.');
      resetCategoryForm();
      await refreshTaxonomies();
    } catch {
      setError('Lỗi kết nối khi lưu danh mục.');
    } finally {
      setSavingCat(false);
    }
  }

  async function handleSaveTag(event: FormEvent) {
    event.preventDefault();
    if (editingTagId && !isAdmin) return;
    setError(null);
    setSuccess(null);
    setSavingTag(true);
    try {
      const url = editingTagId ? `/api/tags/${editingTagId}` : '/api/tags';
      const method = editingTagId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: tagName,
          slug: tagSlug.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Không thể lưu tag.');
        return;
      }
      setSuccess(editingTagId ? 'Đã cập nhật tag.' : 'Đã tạo tag mới.');
      resetTagForm();
      await refreshTaxonomies();
    } catch {
      setError('Lỗi kết nối khi lưu tag.');
    } finally {
      setSavingTag(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || !isAdmin) return;
    setDeleting(true);
    setError(null);
    setSuccess(null);
    try {
      const endpoint =
        deleteTarget.kind === 'category'
          ? `/api/categories/${deleteTarget.id}`
          : `/api/tags/${deleteTarget.id}`;
      const res = await fetch(endpoint, { method: 'DELETE' });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Không thể xóa mục này.');
        return;
      }
      setSuccess(
        `Đã xóa ${deleteTarget.kind === 'category' ? 'danh mục' : 'tag'} "${deleteTarget.name}".`,
      );
      setDeleteTarget(null);
      await refreshTaxonomies();
    } catch {
      setError('Lỗi kết nối khi xóa.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-cms-ink">Danh mục &amp; Tags</h1>
        <p className="mt-1 text-sm text-cms-muted">
          Tổ chức chuyên mục và thẻ để tối ưu internal linking 3 bài viết liên quan trên Blog.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-cms-border">
        <button
          type="button"
          onClick={() => setActiveTab('categories')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === 'categories'
              ? 'border-cms-brand text-cms-brand'
              : 'border-transparent text-cms-muted hover:text-cms-ink'
          }`}
        >
          <FolderTree className="h-4 w-4" aria-hidden="true" />
          <span>Danh mục ({categories.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('tags')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === 'tags'
              ? 'border-cms-brand text-cms-brand'
              : 'border-transparent text-cms-muted hover:text-cms-ink'
          }`}
        >
          <TagIcon className="h-4 w-4" aria-hidden="true" />
          <span>Tags ({tags.length})</span>
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-2xl border border-red-200 bg-cms-danger-soft px-4 py-3 text-sm text-cms-danger"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {success ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-cms-success-soft px-4 py-3 text-sm text-cms-success"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{success}</span>
        </div>
      ) : null}

      {activeTab === 'categories' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Category Form (ADMIN only) */}
          {isAdmin ? (
            <form
              onSubmit={handleSaveCategory}
              className="space-y-4 rounded-2xl border border-cms-border bg-cms-surface p-5 shadow-[var(--cms-shadow-sm)] lg:col-span-4 lg:self-start"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-cms-ink">
                  {editingCatId ? 'Sửa danh mục' : 'Thêm danh mục mới'}
                </h2>
                {editingCatId ? (
                  <button
                    type="button"
                    onClick={resetCategoryForm}
                    aria-label="Hủy sửa danh mục"
                    className="rounded-lg p-1 text-cms-soft hover:bg-cms-surface-subtle hover:text-cms-ink"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              <div>
                <label htmlFor="cat-name" className="block text-xs font-semibold text-cms-ink">
                  Tên danh mục <span className="text-cms-danger">*</span>
                </label>
                <input
                  id="cat-name"
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setCatName(val);
                    if (!catSlugTouched) {
                      setCatSlug(slugifyVietnamese(val));
                    }
                  }}
                  placeholder="VD: Review theo khu vực"
                  className="mt-1 w-full rounded-xl border border-cms-border px-3 py-2 text-sm text-cms-ink focus:border-cms-brand focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cat-slug" className="block text-xs font-semibold text-cms-ink">
                  Slug
                </label>
                <input
                  id="cat-slug"
                  type="text"
                  value={catSlug}
                  onChange={(e) => {
                    setCatSlugTouched(true);
                    setCatSlug(e.target.value);
                  }}
                  placeholder="review-khu-vuc"
                  className="mt-1 w-full rounded-xl border border-cms-border px-3 py-2 font-mono text-xs text-cms-ink focus:border-cms-brand focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="cat-desc" className="block text-xs font-semibold text-cms-ink">
                  Mô tả ngắn
                </label>
                <textarea
                  id="cat-desc"
                  rows={3}
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Mô tả ngắn hiển thị trên trang chuyên mục..."
                  className="mt-1 w-full rounded-xl border border-cms-border px-3 py-2 text-sm text-cms-ink focus:border-cms-brand focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingCat || !catName.trim()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-cms-brand px-4 py-2 text-sm font-semibold text-white hover:bg-cms-brand-hover disabled:opacity-60"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {savingCat ? 'Đang lưu...' : editingCatId ? 'Cập nhật danh mục' : 'Tạo danh mục'}
                </span>
              </button>
            </form>
          ) : null}

          {/* Categories List */}
          <div
            className={`overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-[var(--cms-shadow-sm)] ${
              isAdmin ? 'lg:col-span-8' : 'lg:col-span-12'
            }`}
          >
            {categories.length === 0 ? (
              <div className="p-10 text-center text-sm text-cms-muted">Chưa có danh mục nào.</div>
            ) : (
              <div className="divide-y divide-cms-border">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-cms-ink">{cat.name}</h3>
                        <span className="rounded-full bg-cms-surface-subtle px-2 py-0.5 text-xs text-cms-muted">
                          {cat.postCount} bài
                        </span>
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-cms-soft">/{cat.slug}</p>
                      {cat.description ? (
                        <p className="mt-1 text-xs leading-relaxed text-cms-muted">
                          {cat.description}
                        </p>
                      ) : null}
                    </div>
                    {isAdmin ? (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(cat.id);
                            setCatName(cat.name);
                            setCatSlug(cat.slug);
                            setCatSlugTouched(true);
                            setCatDesc(cat.description ?? '');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-cms-border px-2.5 py-1.5 text-xs font-medium text-cms-ink hover:border-cms-brand hover:text-cms-brand"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({ kind: 'category', id: cat.id, name: cat.name })
                          }
                          aria-label={`Xóa danh mục ${cat.name}`}
                          className="rounded-lg border border-red-200 p-1.5 text-cms-danger hover:bg-cms-danger-soft"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Tag Create/Edit Form (ADMIN full, EDITOR create only) */}
          <form
            onSubmit={handleSaveTag}
            className="space-y-4 rounded-2xl border border-cms-border bg-cms-surface p-5 shadow-[var(--cms-shadow-sm)] lg:col-span-4 lg:self-start"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-cms-ink">
                {editingTagId ? 'Sửa tag' : 'Thêm tag mới'}
              </h2>
              {editingTagId ? (
                <button
                  type="button"
                  onClick={resetTagForm}
                  aria-label="Hủy sửa tag"
                  className="rounded-lg p-1 text-cms-soft hover:bg-cms-surface-subtle hover:text-cms-ink"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div>
              <label htmlFor="tag-name" className="block text-xs font-semibold text-cms-ink">
                Tên thẻ (Tag) <span className="text-cms-danger">*</span>
              </label>
              <input
                id="tag-name"
                type="text"
                required
                value={tagName}
                onChange={(e) => {
                  const val = e.target.value;
                  setTagName(val);
                  if (!tagSlugTouched) {
                    setTagSlug(slugifyVietnamese(val));
                  }
                }}
                placeholder="VD: Gần biển Mỹ Khê"
                className="mt-1 w-full rounded-xl border border-cms-border px-3 py-2 text-sm text-cms-ink focus:border-cms-brand focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="tag-slug" className="block text-xs font-semibold text-cms-ink">
                Slug
              </label>
              <input
                id="tag-slug"
                type="text"
                value={tagSlug}
                onChange={(e) => {
                  setTagSlugTouched(true);
                  setTagSlug(e.target.value);
                }}
                placeholder="gan-bien-my-khe"
                className="mt-1 w-full rounded-xl border border-cms-border px-3 py-2 font-mono text-xs text-cms-ink focus:border-cms-brand focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingTag || !tagName.trim()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-cms-brand px-4 py-2 text-sm font-semibold text-white hover:bg-cms-brand-hover disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{savingTag ? 'Đang lưu...' : editingTagId ? 'Cập nhật tag' : 'Tạo tag mới'}</span>
            </button>
          </form>

          {/* Tags List */}
          <div className="overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-[var(--cms-shadow-sm)] lg:col-span-8">
            {tags.length === 0 ? (
              <div className="p-10 text-center text-sm text-cms-muted">Chưa có tag nào.</div>
            ) : (
              <div className="divide-y divide-cms-border">
                {tags.map((tag) => (
                  <div
                    key={tag.id}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-cms-ink">#{tag.name}</span>
                        <span className="rounded-full bg-cms-surface-subtle px-2 py-0.5 text-xs text-cms-muted">
                          {tag.postCount} bài
                        </span>
                      </div>
                      <p className="font-mono text-xs text-cms-soft">{tag.slug}</p>
                    </div>

                    {isAdmin ? (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTagId(tag.id);
                            setTagName(tag.name);
                            setTagSlug(tag.slug);
                            setTagSlugTouched(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-cms-border px-2.5 py-1.5 text-xs font-medium text-cms-ink hover:border-cms-brand hover:text-cms-brand"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ kind: 'tag', id: tag.id, name: tag.name })}
                          aria-label={`Xóa tag ${tag.name}`}
                          className="rounded-lg border border-red-200 p-1.5 text-cms-danger hover:bg-cms-danger-soft"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Xóa ${deleteTarget?.kind === 'category' ? 'danh mục' : 'tag'}?`}
        description={
          deleteTarget?.kind === 'category'
            ? `Danh mục "${deleteTarget.name}" sẽ bị xóa. Các bài viết thuộc danh mục này sẽ chuyển về chưa phân loại.`
            : `Tag "${deleteTarget?.name ?? ''}" sẽ bị gỡ khỏi tất cả bài viết đang gắn.`
        }
        confirmLabel="Xóa"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
