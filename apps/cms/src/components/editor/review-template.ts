/**
 * Standard Da Nang Homestay Review editorial template (Vietnam Coracle + Sun Paradise Land rhythm).
 * Strictly uses only tags within apps/blog's 12-tag HTML sanitizer whitelist
 * (`p`, `br`, `h2`, `h3`, `strong`, `em`, `ul`, `ol`, `li`, `blockquote`, `a`, `img`)
 * and never emits `<h1>`.
 */
export const REVIEW_TEMPLATE_ALLOWED_TAGS = [
  'h2',
  'h3',
  'p',
  'strong',
  'ul',
  'li',
  'blockquote',
] as const;

export const REVIEW_TEMPLATE_HTML = [
  '<blockquote>',
  '<p><strong>Thông tin nhanh</strong></p>',
  '<ul>',
  '<li><strong>Địa chỉ:</strong> [Số nhà, đường, quận — Đà Nẵng]</li>',
  '<li><strong>Khoảng giá tham khảo:</strong> [VD: 450.000đ – 850.000đ / đêm]</li>',
  '<li><strong>Vị trí / Google Maps:</strong> [Khoảng cách ra biển Mỹ Khê hoặc cầu Rồng + chèn link Google Maps]</li>',
  '<li><strong>Phù hợp với:</strong> [Cặp đôi / Nhóm bạn / Gia đình tự nấu ăn]</li>',
  '</ul>',
  '</blockquote>',
  '<h2>Tiêu chí lựa chọn &amp; Tổng quan khu vực</h2>',
  '<p>Tóm tắt nhanh lý do khu vực này đáng ở (khoảng cách ra biển, quán ăn cà phê quanh đó, mức độ yên tĩnh) và các tiêu chí thực tế bạn dùng để chấm điểm homestay.</p>',
  '<h2>Đánh giá chi tiết từng homestay</h2>',
  '<h3>1. [Tên Homestay nổi bật nhất]</h3>',
  '<p><strong>Địa chỉ:</strong> [Đường, phường, quận, Đà Nẵng] · <strong>Giá tham khảo:</strong> [Từ ...đ / đêm]</p>',
  '<p>Nhận xét thực tế về thiết kế phòng, độ sạch sẽ, ánh sáng tự nhiên, view biển/thành phố và các tiện ích nổi bật như ban công, bếp riêng, bồn tắm hoặc chỗ đậu xe.</p>',
  '<blockquote>',
  '<p><strong>Điểm ấn tượng (We love):</strong> [1–2 điểm đáng tiền nhất khiến bạn gợi ý homestay này cho người đọc.]</p>',
  '</blockquote>',
  '<h2>Kinh nghiệm đặt phòng &amp; Lưu ý thực tế</h2>',
  '<ul>',
  '<li><strong>Thời điểm nên đặt:</strong> [Nên đặt trước bao lâu vào cuối tuần hoặc mùa cao điểm hè.]</li>',
  '<li><strong>Lưu ý trước khi cọc:</strong> [Hỏi rõ phụ thu cuối tuần, thang máy, cách âm và giờ nhận/trả phòng.]</li>',
  '</ul>',
].join('');
