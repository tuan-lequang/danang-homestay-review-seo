import { describe, expect, it } from 'vitest';
import { sanitizeArticleHtml } from '../html-sanitizer';

describe('sanitizeArticleHtml', () => {
  it('preserves all allowed Tiptap tags and safe attributes', () => {
    const input = [
      '<h2>Tổng quan Mỹ Khê</h2>',
      '<p>Nội dung <strong>nổi bật</strong> và <em>chi tiết</em>.<br>Dòng kế tiếp.</p>',
      '<h3>Tiện ích</h3>',
      '<ul><li>Gần biển</li></ul>',
      '<ol><li>Đặt sớm</li></ol>',
      '<blockquote><p>Trải nghiệm thực tế rất yên tĩnh.</p></blockquote>',
      '<p><a href="https://example.com/homestay" target="_blank" rel="nofollow">Xem homestay</a></p>',
      '<p><img src="https://res.cloudinary.com/demo/image/upload/sample.jpg" alt="Phòng gần biển Mỹ Khê" /></p>',
    ].join('');

    const { html, toc } = sanitizeArticleHtml(input);

    expect(html).toContain('<h2 id="tong-quan-my-khe">Tổng quan Mỹ Khê</h2>');
    expect(html).toContain('<h3 id="tien-ich">Tiện ích</h3>');
    expect(html).toContain('<strong>nổi bật</strong>');
    expect(html).toContain('<em>chi tiết</em>');
    expect(html).toContain('<br />');
    expect(html).toContain('<ul><li>Gần biển</li></ul>');
    expect(html).toContain('<ol><li>Đặt sớm</li></ol>');
    expect(html).toContain('<blockquote><p>Trải nghiệm thực tế rất yên tĩnh.</p></blockquote>');
    expect(html).toContain('href="https://example.com/homestay"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="nofollow noopener noreferrer"');
    expect(html).toContain(
      '<img src="https://res.cloudinary.com/demo/image/upload/sample.jpg" alt="Phòng gần biển Mỹ Khê" />',
    );
    expect(toc).toEqual([
      { id: 'tong-quan-my-khe', text: 'Tổng quan Mỹ Khê', level: 2 },
      { id: 'tien-ich', text: 'Tiện ích', level: 3 },
    ]);
  });

  it('merges noopener noreferrer into affiliate rel tokens without dropping nofollow sponsored', () => {
    const input =
      '<p><a href="https://partner.example/dat-phong" target="_blank" rel="nofollow sponsored custom-bad-token">Đặt phòng ưu đãi</a></p>';

    const { html } = sanitizeArticleHtml(input);

    expect(html).toContain('href="https://partner.example/dat-phong"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="nofollow sponsored noopener noreferrer"');
    expect(html).not.toContain('custom-bad-token');
  });

  it('keeps target only when value is _blank and filters rel by allowlist', () => {
    const input = [
      '<p><a href="https://example.com/a" target="_self" rel="ugc badrel">Link A</a></p>',
      '<p><a href="https://example.com/b" target="topFrame" rel="sponsored">Link B</a></p>',
    ].join('');

    const { html } = sanitizeArticleHtml(input);

    expect(html).toContain('<a href="https://example.com/a" rel="ugc">Link A</a>');
    expect(html).toContain('<a href="https://example.com/b" rel="sponsored">Link B</a>');
    expect(html).not.toContain('target=');
    expect(html).not.toContain('badrel');
  });

  it('blocks script tags, inline events, javascript:/data: URIs, and unsafe tags', () => {
    const malicious = [
      '<h1>Không được giữ H1</h1>',
      '<script>alert("xss")</script>',
      '<style>body { display: none; }</style>',
      '<iframe src="https://evil.example/embed"></iframe>',
      '<svg onload="alert(1)"><circle cx="5" cy="5" r="4"></circle></svg>',
      '<p onclick="evil()" style="color:red">Đoạn văn an toàn</p>',
      '<p><a href="javascript:alert(1)" onmouseover="evil()">Bad JS</a></p>',
      '<p><a href="  JaVaScRiPt:alert(2)">Bad Mixed Case</a></p>',
      '<p><a href="&#106;avascript:alert(3)">Bad Entity</a></p>',
      '<p><a href="data:text/html,<script>alert(4)</script>">Bad Data Link</a></p>',
      '<p><a href="//evil.example/phish">Protocol Relative</a></p>',
      '<p><img src="javascript:alert(5)" onerror="alert(6)" alt="Bad img JS" /></p>',
      '<p><img src="data:image/svg+xml;base64,PHN2Zy8+" alt="Bad img data" /></p>',
      '<p><img src="//evil.example/a.png" alt="Bad protocol relative img" /></p>',
      '<p><img src="x" onerror="alert(7)" alt="Broken src img" /></p>',
    ].join('');

    const { html } = sanitizeArticleHtml(malicious);

    expect(html).not.toMatch(/<script/i);
    expect(html).not.toContain('alert(');
    expect(html).not.toMatch(/<style/i);
    expect(html).not.toMatch(/<iframe/i);
    expect(html).not.toMatch(/<svg/i);
    expect(html).not.toMatch(/<h1/i);
    expect(html).not.toMatch(/on[a-z]+=/i);
    expect(html).not.toMatch(/style=/i);
    expect(html).not.toMatch(/javascript:/i);
    expect(html).not.toMatch(/data:/i);
    expect(html).not.toContain('//evil.example');
    expect(html).not.toMatch(/<img/i);
    expect(html).toContain('<p>Đoạn văn an toàn</p>');
  });

  it('generates unique Vietnamese slug IDs for duplicate headings, inline markup, and strips untrusted IDs', () => {
    const input = [
      '<h2 id="location" onclick="evil()"><strong>Khu Mỹ Khê</strong> &amp; <em>An Thượng</em></h2>',
      '<h3>Ưu điểm</h3>',
      '<h3>Ưu điểm</h3>',
      '<h2>location</h2>',
      '<h2>   </h2>',
      '<p><img src="https://res.cloudinary.com/demo/room.jpg" alt="<h2>Không phải tiêu đề</h2>" /></p>',
    ].join('');

    const { html, toc } = sanitizeArticleHtml(input);

    expect(toc).toEqual([
      { id: 'khu-my-khe-an-thuong', text: 'Khu Mỹ Khê & An Thượng', level: 2 },
      { id: 'uu-diem', text: 'Ưu điểm', level: 3 },
      { id: 'uu-diem-2', text: 'Ưu điểm', level: 3 },
      { id: 'location-heading', text: 'location', level: 2 },
    ]);

    expect(html).toContain(
      '<h2 id="khu-my-khe-an-thuong"><strong>Khu Mỹ Khê</strong> &amp; <em>An Thượng</em></h2>',
    );
    expect(html).toContain('<h3 id="uu-diem">Ưu điểm</h3>');
    expect(html).toContain('<h3 id="uu-diem-2">Ưu điểm</h3>');
    expect(html).toContain('<h2 id="location-heading">location</h2>');
    expect(html).not.toContain('id="location"');
  });

  it('returns empty html and toc for null or blank input and ignores out-of-range numeric entities', () => {
    expect(sanitizeArticleHtml(null)).toEqual({ html: '', toc: [] });
    expect(sanitizeArticleHtml('   ')).toEqual({ html: '', toc: [] });

    const { toc } = sanitizeArticleHtml('<h2>Kinh nghiệm &#999999999; đặt phòng</h2>');
    expect(toc).toHaveLength(1);
    expect(toc[0]?.text).toContain('Kinh nghiệm');
  });
});
