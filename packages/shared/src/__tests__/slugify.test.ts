import { describe, expect, it } from 'vitest';
import {
  buildCanonicalPostUrl,
  buildPostPath,
  isValidSlug,
  normalizeTargetKeyword,
  slugify,
  slugifyVietnamese,
} from '../index.js';

describe('slugifyVietnamese', () => {
  it('converts all 15 target keywords from docs/specs/keywords.md to exact proposed slugs', () => {
    const cases: Array<[string, string]> = [
      ['review homestay đà nẵng', 'review-homestay-da-nang'],
      ['homestay đà nẵng gần biển', 'homestay-da-nang-gan-bien'],
      ['homestay đà nẵng giá rẻ', 'homestay-da-nang-gia-re'],
      ['homestay gần biển mỹ khê đà nẵng', 'homestay-gan-bien-my-khe-da-nang'],
      ['homestay quận sơn trà đà nẵng', 'homestay-quan-son-tra-da-nang'],
      ['homestay gần cầu rồng đà nẵng', 'homestay-gan-cau-rong-da-nang'],
      ['homestay đà nẵng cho cặp đôi', 'homestay-da-nang-cho-cap-doi'],
      ['homestay đà nẵng cho nhóm bạn', 'homestay-da-nang-cho-nhom-ban'],
      ['homestay đà nẵng view biển đẹp', 'homestay-da-nang-view-bien-dep'],
      [
        'review homestay gần biển mỹ khê dưới 500k',
        'review-homestay-gan-bien-my-khe-duoi-500k',
      ],
      [
        'homestay khu an thượng đà nẵng đi bộ ra biển',
        'homestay-khu-an-thuong-da-nang-di-bo-ra-bien',
      ],
      [
        'homestay đà nẵng có bếp tự nấu cho gia đình',
        'homestay-da-nang-co-bep-tu-nau-cho-gia-dinh',
      ],
      [
        'homestay đà nẵng có bồn tắm chill cho 2 người',
        'homestay-da-nang-co-bon-tam-chill-cho-2-nguoi',
      ],
      [
        'homestay nguyên căn đà nẵng cho nhóm 8 10 người',
        'homestay-nguyen-can-da-nang-cho-nhom-8-10-nguoi',
      ],
      [
        'kinh nghiệm đặt homestay đà nẵng không bị hớ',
        'kinh-nghiem-dat-homestay-da-nang-khong-bi-ho',
      ],
    ];

    for (const [keyword, expectedSlug] of cases) {
      expect(slugifyVietnamese(keyword)).toBe(expectedSlug);
      expect(slugify(keyword)).toBe(expectedSlug);
      expect(isValidSlug(expectedSlug)).toBe(true);
    }
  });

  it('handles uppercase Đ/đ, punctuation, NFD decomposed accents, and extra whitespace', () => {
    expect(slugifyVietnamese('  ĐÀ NẴNG — Biển Mỹ Khê (2026)!  ')).toBe(
      'da-nang-bien-my-khe-2026',
    );
    expect(slugifyVietnamese('Đường Điện Biên Phủ, Quận Thanh Khê')).toBe(
      'duong-dien-bien-phu-quan-thanh-khe',
    );
    expect(slugifyVietnamese('da\u0300 na\u0306\u0303ng')).toBe('da-nang');
    expect(slugifyVietnamese('homestay___view---bien///dep')).toBe('homestay-view-bien-dep');
    expect(slugifyVietnamese('   ---   ')).toBe('');
  });

  it('validates slug format and builds /bai-viet/{slug} paths cleanly', () => {
    expect(isValidSlug('review-homestay-da-nang')).toBe(true);
    expect(isValidSlug('Review-Homestay')).toBe(false);
    expect(isValidSlug('homestay-đà-nẵng')).toBe(false);
    expect(isValidSlug('-leading-dash')).toBe(false);
    expect(isValidSlug('double--dash')).toBe(false);
    expect(isValidSlug('')).toBe(false);

    expect(buildPostPath('review-homestay-da-nang')).toBe('/bai-viet/review-homestay-da-nang');
    expect(buildCanonicalPostUrl('https://dananghomestay.vn/', 'review-homestay-da-nang')).toBe(
      'https://dananghomestay.vn/bai-viet/review-homestay-da-nang',
    );
    expect(normalizeTargetKeyword('  Review   Homestay Đà Nẵng  ')).toBe(
      'review homestay đà nẵng',
    );
  });
});
