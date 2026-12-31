import { hasNonEmptyHtmlText } from '@danang/shared';
import { describe, expect, it } from 'vitest';
import {
  REVIEW_TEMPLATE_ALLOWED_TAGS,
  REVIEW_TEMPLATE_HTML,
} from '@/components/editor/review-template';

const BLOG_HTML_WHITELIST = new Set([
  'p',
  'br',
  'h2',
  'h3',
  'strong',
  'em',
  'ul',
  'ol',
  'li',
  'blockquote',
  'a',
  'img',
]);

describe('Tiptap standard review editorial template', () => {
  it('uses only tags inside the Blog 12-tag whitelist and never contains h1 or unsafe markup', () => {
    expect(hasNonEmptyHtmlText(REVIEW_TEMPLATE_HTML)).toBe(true);

    const tagMatches = Array.from(REVIEW_TEMPLATE_HTML.matchAll(/<\/?([a-z0-9]+)(?:\s[^>]*)?>/gi));
    expect(tagMatches.length).toBeGreaterThan(10);

    const allowedSubset = new Set<string>(REVIEW_TEMPLATE_ALLOWED_TAGS);
    for (const match of tagMatches) {
      const tagName = (match[1] ?? '').toLowerCase();
      expect(BLOG_HTML_WHITELIST.has(tagName), `Unexpected tag outside Blog whitelist: <${tagName}>`).toBe(true);
      expect(allowedSubset.has(tagName), `Unexpected tag outside template subset: <${tagName}>`).toBe(true);
    }

    expect(REVIEW_TEMPLATE_HTML).not.toMatch(/<h1\b/i);
    expect(REVIEW_TEMPLATE_HTML).not.toMatch(/<script\b|<iframe\b|style=|on\w+=/i);
  });

  it('includes all required editorial sections (Quick Info, Criteria, Detailed Review + We love, Tips)', () => {
    expect(REVIEW_TEMPLATE_HTML).toContain('Thông tin nhanh');
    expect(REVIEW_TEMPLATE_HTML).toContain('Địa chỉ:');
    expect(REVIEW_TEMPLATE_HTML).toContain('Khoảng giá tham khảo:');
    expect(REVIEW_TEMPLATE_HTML).toContain('Google Maps:');
    expect(REVIEW_TEMPLATE_HTML).toContain('Phù hợp với:');
    expect(REVIEW_TEMPLATE_HTML).toContain('<h2>Tiêu chí lựa chọn &amp; Tổng quan khu vực</h2>');
    expect(REVIEW_TEMPLATE_HTML).toContain('<h2>Đánh giá chi tiết từng homestay</h2>');
    expect(REVIEW_TEMPLATE_HTML).toContain('<h3>');
    expect(REVIEW_TEMPLATE_HTML).toContain('Điểm ấn tượng (We love):');
    expect(REVIEW_TEMPLATE_HTML).toContain('<h2>Kinh nghiệm đặt phòng &amp; Lưu ý thực tế</h2>');
  });
});
