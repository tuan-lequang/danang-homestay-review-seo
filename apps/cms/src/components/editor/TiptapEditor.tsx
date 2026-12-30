'use client';

import { isSafeHttpOrRelativeUrl } from '@danang/shared';
import ImageExtension from '@tiptap/extension-image';
import LinkExtension from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Undo2,
  Unlink,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  MediaPickerModal,
  type SelectedMediaPayload,
} from '@/components/media/MediaPickerModal';

interface TiptapEditorProps {
  value: string;
  onChange: (html: string) => void;
}

export function buildLinkRel(options: {
  openInNewTab: boolean;
  isAffiliate: boolean;
}): string | null {
  const tokens: string[] = [];
  if (options.openInNewTab) {
    tokens.push('noopener', 'noreferrer');
  }
  if (options.isAffiliate) {
    tokens.push('nofollow', 'sponsored');
  }
  return tokens.length > 0 ? tokens.join(' ') : null;
}

export function TiptapEditor({ value, onChange }: TiptapEditorProps) {
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [openInNewTab, setOpenInNewTab] = useState(false);
  const [isAffiliate, setIsAffiliate] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [2, 3],
        },
        codeBlock: false,
        code: false,
        strike: false,
      }),
      LinkExtension.configure({
        openOnClick: false,
        autolink: false,
        linkOnPaste: true,
        HTMLAttributes: {
          target: null,
          rel: null,
        },
        isAllowedUri: (url) => isSafeHttpOrRelativeUrl(url),
      }),
      ImageExtension.configure({
        inline: false,
        allowBase64: false,
      }),
      Placeholder.configure({
        placeholder:
          'Bắt đầu viết bài review homestay tại đây... Dùng H2, H3 chia rõ vị trí, tiện ích, mức giá và đánh giá thực tế.',
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: 'cms-prose min-h-[380px] px-5 py-4 focus:outline-none',
      },
    },
    onUpdate: ({ editor: current }) => {
      onChange(current.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value || '', false);
    }
  }, [editor, value]);

  function openLinkEditor() {
    if (!editor) return;
    const attrs = editor.getAttributes('link') as {
      href?: string;
      target?: string | null;
      rel?: string | null;
    };
    setLinkUrl(attrs.href ?? '');
    setOpenInNewTab(attrs.target === '_blank');
    const relStr = attrs.rel ?? '';
    setIsAffiliate(relStr.includes('sponsored') || relStr.includes('nofollow'));
    setLinkError(null);
    setLinkDialogOpen(true);
  }

  function handleApplyLink(event: FormEvent) {
    event.preventDefault();
    if (!editor) return;

    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      setLinkDialogOpen(false);
      return;
    }

    if (!isSafeHttpOrRelativeUrl(trimmed)) {
      setLinkError(
        'Liên kết không hợp lệ. Chỉ chấp nhận đường dẫn nội bộ (/bai-viet/...) hoặc URL https:// / http://.',
      );
      return;
    }

    const rel = buildLinkRel({ openInNewTab, isAffiliate });
    const target = openInNewTab ? '_blank' : null;

    editor
      .chain()
      .focus()
      .extendMarkRange('link')
      .setLink({
        href: trimmed,
        target,
        rel,
      })
      .run();

    setLinkDialogOpen(false);
  }

  function handleInsertImage(media: SelectedMediaPayload) {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .setImage({
        src: media.url,
        alt: media.altText,
      })
      .run();
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-[var(--cms-shadow-sm)]">
      {/* Toolbar */}
      <div
        role="toolbar"
        aria-label="Thanh công cụ soạn thảo bài viết"
        className="flex flex-wrap items-center gap-1 border-b border-cms-border bg-cms-bg px-3 py-2"
      >
        <ToolbarButton
          label="Tiêu đề mục H2"
          active={Boolean(editor?.isActive('heading', { level: 2 }))}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarButton
          label="Tiêu đề phụ H3"
          active={Boolean(editor?.isActive('heading', { level: 3 }))}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>

        <span className="mx-1 h-5 w-px bg-cms-border" aria-hidden="true" />

        <ToolbarButton
          label="In đậm"
          active={Boolean(editor?.isActive('bold'))}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        >
          <Bold className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarButton
          label="In nghiêng"
          active={Boolean(editor?.isActive('italic'))}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>

        <span className="mx-1 h-5 w-px bg-cms-border" aria-hidden="true" />

        <ToolbarButton
          label="Danh sách gạch đầu dòng"
          active={Boolean(editor?.isActive('bulletList'))}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        >
          <List className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarButton
          label="Danh sách đánh số"
          active={Boolean(editor?.isActive('orderedList'))}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>

        <ToolbarButton
          label="Trích dẫn (Blockquote)"
          active={Boolean(editor?.isActive('blockquote'))}
          disabled={!editor}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>

        <span className="mx-1 h-5 w-px bg-cms-border" aria-hidden="true" />

        <ToolbarButton
          label="Chèn hoặc sửa liên kết"
          active={Boolean(editor?.isActive('link'))}
          disabled={!editor}
          onClick={openLinkEditor}
        >
          <Link2 className="h-4 w-4" aria-hidden="true" />
        </ToolbarButton>

        {editor?.isActive('link') ? (
          <ToolbarButton
            label="Gỡ liên kết"
            active={false}
            disabled={!editor}
            onClick={() => editor.chain().focus().extendMarkRange('link').unsetLink().run()}
          >
            <Unlink className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>
        ) : null}

        <button
          type="button"
          disabled={!editor}
          onClick={() => setImageModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-cms-brand-border bg-cms-brand-soft px-2.5 py-1.5 text-xs font-semibold text-cms-brand transition hover:bg-teal-100 disabled:opacity-50"
        >
          <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Chèn ảnh</span>
        </button>

        <div className="ml-auto flex items-center gap-1">
          <ToolbarButton
            label="Hoàn tác"
            active={false}
            disabled={!editor || !editor.can().undo()}
            onClick={() => editor?.chain().focus().undo().run()}
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>
          <ToolbarButton
            label="Làm lại"
            active={false}
            disabled={!editor || !editor.can().redo()}
            onClick={() => editor?.chain().focus().redo().run()}
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </ToolbarButton>
        </div>
      </div>

      {/* Inline Link Configuration Bar */}
      {linkDialogOpen ? (
        <form
          onSubmit={handleApplyLink}
          className="border-b border-cms-brand-border bg-cms-brand-soft/60 px-4 py-3.5"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-cms-ink">Chèn / Chỉnh sửa liên kết</p>
            <button
              type="button"
              onClick={() => setLinkDialogOpen(false)}
              aria-label="Đóng khung liên kết"
              className="rounded p-1 text-cms-muted hover:text-cms-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-2 flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => {
                setLinkUrl(e.target.value);
                setLinkError(null);
              }}
              placeholder="/bai-viet/homestay-da-nang-gan-bien hoặc https://booking.com/..."
              className="min-w-0 flex-1 rounded-xl border border-cms-border bg-white px-3 py-2 text-xs text-cms-ink focus:border-cms-brand focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-cms-brand px-4 py-2 text-xs font-semibold text-white hover:bg-cms-brand-hover"
            >
              Áp dụng link
            </button>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-4 text-xs text-cms-ink">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={openInNewTab}
                onChange={(e) => setOpenInNewTab(e.target.checked)}
                className="rounded border-cms-border text-cms-brand focus:ring-cms-brand"
              />
              <span>Mở ở tab mới (target=&quot;_blank&quot;)</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isAffiliate}
                onChange={(e) => setIsAffiliate(e.target.checked)}
                className="rounded border-cms-border text-cms-brand focus:ring-cms-brand"
              />
              <span>Link đặt phòng / Affiliate (rel=&quot;nofollow sponsored&quot;)</span>
            </label>
          </div>
          {linkError ? <p className="mt-2 text-xs text-cms-danger">{linkError}</p> : null}
        </form>
      ) : null}

      {/* Editable Area */}
      <EditorContent editor={editor} />

      {/* Inline Image Picker Modal */}
      <MediaPickerModal
        open={imageModalOpen}
        title="Chèn ảnh vào nội dung bài viết"
        confirmLabel="Chèn vào bài"
        onClose={() => setImageModalOpen(false)}
        onSelect={handleInsertImage}
      />
    </div>
  );
}

function ToolbarButton({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={`rounded-lg p-1.5 transition focus-visible:outline-2 focus-visible:outline-cms-brand disabled:opacity-40 ${
        active
          ? 'bg-cms-brand text-white'
          : 'text-cms-ink hover:bg-cms-surface-subtle'
      }`}
    >
      {children}
    </button>
  );
}
