export interface SeedCategoryFixture {
  slug: string;
  name: string;
  description: string;
}

export interface SeedTagFixture {
  slug: string;
  name: string;
}

export interface SeedPostFixture {
  title: string;
  slug: string;
  categorySlug: string;
  tagSlugs: readonly string[];
  excerpt: string;
  content: string;
  coverImageUrl: string;
  coverImageAlt: string;
  metaTitle: string;
  metaDescription: string;
  targetKeyword: string;
  publishedAt: Date;
}

export const SEED_CATEGORIES: readonly SeedCategoryFixture[] = [
  {
    slug: 'review-khu-vuc',
    name: 'Review theo khu vực',
    description:
      'Tổng hợp và đánh giá homestay theo từng khu vực nổi bật tại Đà Nẵng (Mỹ Khê, An Thượng, Sơn Trà, Hải Châu).',
  },
  {
    slug: 'theo-nhu-cau',
    name: 'Homestay theo nhu cầu',
    description:
      'Gợi ý homestay phù hợp cho cặp đôi, nhóm bạn đông người và gia đình tự nấu ăn.',
  },
  {
    slug: 'gia-re-view-dep',
    name: 'Giá rẻ & View biển',
    description:
      'Chọn lọc homestay gần biển, view đẹp và các lựa chọn tiết kiệm chi phí dưới 500k.',
  },
  {
    slug: 'cam-nang-review',
    name: 'Tổng hợp & Kinh nghiệm',
    description:
      'Danh sách tổng hợp homestay nổi bật và kinh nghiệm đặt phòng thực tế tại Đà Nẵng.',
  },
];

export const SEED_TAGS: readonly SeedTagFixture[] = [
  { slug: 'tong-hop', name: 'Tổng hợp' },
  { slug: 'da-nang', name: 'Đà Nẵng' },
  { slug: 'gan-bien', name: 'Gần biển' },
  { slug: 'gia-re', name: 'Giá rẻ' },
  { slug: 'tiet-kiem', name: 'Tiết kiệm' },
  { slug: 'my-khe', name: 'Mỹ Khê' },
  { slug: 'son-tra', name: 'Sơn Trà' },
  { slug: 'hai-chau', name: 'Hải Châu' },
  { slug: 'trung-tam', name: 'Trung tâm' },
  { slug: 'an-thuong', name: 'An Thượng' },
  { slug: 'cap-doi', name: 'Cặp đôi' },
  { slug: 'lang-man', name: 'Lãng mạn' },
  { slug: 'nhom-ban', name: 'Nhóm bạn' },
  { slug: 'nguyen-can', name: 'Nguyên căn' },
  { slug: 'view-bien', name: 'View biển' },
  { slug: 'gia-dinh', name: 'Gia đình' },
  { slug: 'co-bep', name: 'Có bếp' },
  { slug: 'bon-tam', name: 'Bồn tắm' },
  { slug: 'kinh-nghiem', name: 'Kinh nghiệm' },
];

export const SEED_POSTS: readonly SeedPostFixture[] = [
  {
    title: 'Review Homestay Đà Nẵng 2026: 12 Chỗ Ở Đáng Tiền Theo Từng Khu Vực',
    slug: 'review-homestay-da-nang',
    categorySlug: 'cam-nang-review',
    tagSlugs: ['tong-hop', 'da-nang'],
    excerpt:
      'Bức tranh tổng quan về homestay tại Đà Nẵng: nên ở Mỹ Khê, An Thượng, Sơn Trà hay trung tâm Hải Châu cùng mức giá thực tế và kinh nghiệm chọn phòng.',
    content: [
      '<h2>Tổng quan thị trường homestay Đà Nẵng 2026</h2>',
      '<p>Đà Nẵng sở hữu hệ thống homestay đa dạng từ phòng studio tối giản gần biển Mỹ Khê đến căn hộ nguyên căn có bếp riêng cho nhóm bạn và gia đình. Mức giá phổ biến dao động từ 380.000đ đến 1.200.000đ mỗi đêm tùy vị trí và mùa du lịch.</p>',
      '<h2>Nên chọn homestay Đà Nẵng ở khu vực nào?</h2>',
      '<h3>Khu biển Mỹ Khê và An Thượng</h3>',
      '<p>Phù hợp với du khách ưu tiên tắm biển sáng sớm, đi bộ ra phố Tây An Thượng thưởng thức cà phê và ẩm thực quốc tế. Đường sá thoáng, dễ gọi xe công nghệ vào trung tâm trong 10 phút.</p>',
      '<h3>Khu Sơn Trà và trung tâm Hải Châu</h3>',
      '<p>Sơn Trà yên tĩnh hơn, gần bán đảo và bãi Phạm Văn Đồng; trong khi Hải Châu thuận tiện di chuyển ra cầu Rồng, chợ Hàn và sân bay quốc tế Đà Nẵng.</p>',
      '<h2>Kinh nghiệm kiểm tra phòng trước khi đặt cọc</h2>',
      '<p>Luôn hỏi rõ khoảng cách đi bộ ra biển tính bằng phút, tình trạng cách âm, thang máy nếu đi cùng người lớn tuổi và chính sách phụ thu cuối tuần mùa cao điểm hè.</p>',
    ].join('\n'),
    coverImageUrl: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80',
    coverImageAlt: 'Không gian phòng homestay sáng thoáng mang phong cách nghỉ dưỡng biển Đà Nẵng',
    metaTitle: 'Review Homestay Đà Nẵng 2026: Top 12 Chỗ Ở Đáng Tiền Nhất',
    metaDescription:
      'Review homestay Đà Nẵng chi tiết từ Mỹ Khê, An Thượng đến Sơn Trà: bảng giá thực tế, ưu nhược điểm từng khu vực và kinh nghiệm chọn phòng ưng ý.',
    targetKeyword: 'review homestay đà nẵng',
    publishedAt: new Date('2026-12-01T08:00:00.000Z'),
  },
  {
    title: 'Homestay Đà Nẵng Gần Biển: Top 10 Chỗ Ở Đi Bộ 3–5 Phút Ra Bãi Tắm',
    slug: 'homestay-da-nang-gan-bien',
    categorySlug: 'gia-re-view-dep',
    tagSlugs: ['gan-bien', 'tong-hop'],
    excerpt:
      'Danh sách chọn lọc các homestay gần biển dọc tuyến Võ Nguyên Giáp, Mỹ Khê và Phạm Văn Đồng giúp bạn tắm biển dễ dàng mà không cần thuê xe mỗi sáng.',
    content: [
      '<h2>Tiêu chí đánh giá homestay gần biển đúng nghĩa</h2>',
      '<p>Nhiều nơi gắn nhãn gần biển nhưng thực tế cách bãi tắm hơn 1,5 km. Trong danh sách này, toàn bộ homestay đều có khoảng cách đi bộ từ 150 m đến 500 m qua các trục nhánh nối ra đường Võ Nguyên Giáp.</p>',
      '<h2>Gợi ý nổi bật theo phân khúc giá</h2>',
      '<h3>Phân khúc 450.000đ – 700.000đ/đêm</h3>',
      '<p>Phòng studio cửa sổ lớn, ánh sáng tự nhiên tốt, có khu phơi đồ riêng cho khách đi tắm biển và hỗ trợ gửi hành lý sớm miễn phí.</p>',
      '<h3>Phân khúc 800.000đ – 1.300.000đ/đêm</h3>',
      '<p>Các căn hộ ban công rộng hướng biển chéo, nội thất gỗ sáng, trang bị bếp từ cơ bản và máy giặt tiện cho chuyến đi 3–5 ngày.</p>',
      '<h2>Lưu ý mùa cao điểm biển Đà Nẵng</h2>',
      '<p>Từ tháng 4 đến tháng 8, phòng gần biển thường kín trước 2–3 tuần vào dịp cuối tuần. Đặt sớm giúp giữ phòng tầng cao thoáng gió và tránh bị tăng giá sát ngày.</p>',
    ].join('\n'),
    coverImageUrl: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80',
    coverImageAlt: 'Phòng homestay gần biển Đà Nẵng có cửa kính lớn đón nắng sáng',
    metaTitle: 'Homestay Đà Nẵng Gần Biển: Top 10 Chỗ Ở Đi Bộ Ra Bãi Tắm',
    metaDescription:
      'Tổng hợp homestay Đà Nẵng gần biển Mỹ Khê và Phạm Văn Đồng chỉ 3–5 phút đi bộ ra bãi tắm, phòng thoáng sạch, đầy đủ tiện nghi và giá hợp lý 2026.',
    targetKeyword: 'homestay đà nẵng gần biển',
    publishedAt: new Date('2026-12-05T08:00:00.000Z'),
  },
  {
    title: 'Homestay Gần Biển Mỹ Khê Đà Nẵng: 8 Địa Chỉ Sạch Đẹp, Đúng Hình',
    slug: 'homestay-gan-bien-my-khe-da-nang',
    categorySlug: 'review-khu-vuc',
    tagSlugs: ['my-khe', 'gan-bien'],
    excerpt:
      'Trải nghiệm thực tế 8 homestay quanh bãi biển Mỹ Khê: đánh giá độ sạch phòng tắm, áp lực nước, tiện ích xung quanh và khoảng cách đi bộ ra cát.',
    content: [
      '<h2>Vì sao khu Mỹ Khê luôn là lựa chọn số 1 khi đến Đà Nẵng?</h2>',
      '<p>Bãi biển Mỹ Khê có dải cát mịn, sóng êm và hệ thống dịch vụ ăn uống, thuê xe, siêu thị mini dày đặc quanh các tuyến đường Hồ Nghinh, Hà Bổng và Dương Đình Nghệ.</p>',
      '<h2>Điểm mạnh và điểm cần cân nhắc của từng tuyến phố</h2>',
      '<h3>Trục Hà Bổng – Đỗ Bí</h3>',
      '<p>Rất gần công viên Biển Đông và bãi tắm chính, đi bộ chỉ 3 phút. Ban đêm nhộn nhịp nên nếu thích yên tĩnh tuyệt đối, bạn nên yêu cầu phòng mặt sau hoặc từ tầng 3 trở lên.</p>',
      '<h3>Trục Châu Thị Vĩnh Tế – Mỹ An</h3>',
      '<p>Mức giá mềm hơn từ 15–20%, nhiều quán ăn địa phương ngon rẻ nhưng vẫn chỉ mất 5–7 phút đi bộ ra bãi tắm Mỹ An liền kề Mỹ Khê.</p>',
      '<h2>Checklist nhận phòng nhanh cho du khách</h2>',
      '<p>Kiểm tra điều hòa, khóa từ ban công, rèm cản nắng hai lớp và xác nhận giờ check-out trễ nếu bạn bay chuyến tối.</p>',
    ].join('\n'),
    coverImageUrl: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80',
    coverImageAlt: 'Nội thất phòng homestay gần biển Mỹ Khê Đà Nẵng gọn gàng với tông gỗ ấm',
    metaTitle: 'Homestay Gần Biển Mỹ Khê Đà Nẵng: 8 Địa Chỉ Sạch Đẹp 2026',
    metaDescription:
      'Review 8 homestay gần biển Mỹ Khê Đà Nẵng có vị trí sát đường Võ Nguyên Giáp, dễ đi bộ tắm biển sáng sớm, phòng sáng thoáng cùng bảng giá mới nhất.',
    targetKeyword: 'homestay gần biển mỹ khê đà nẵng',
    publishedAt: new Date('2026-12-10T08:00:00.000Z'),
  },
  {
    title: 'Homestay Đà Nẵng Cho Cặp Đôi: 9 Không Gian Riêng Tư, Lãng Mạn',
    slug: 'homestay-da-nang-cho-cap-doi',
    categorySlug: 'theo-nhu-cau',
    tagSlugs: ['cap-doi', 'lang-man'],
    excerpt:
      'Gợi ý những căn homestay tinh tế cho 2 người tại Đà Nẵng có ban công cây xanh, bồn tắm ngâm mình, máy chiếu xem phim và tự nhận phòng riêng tư.',
    content: [
      '<h2>Điều gì tạo nên một homestay đáng nhớ cho cặp đôi?</h2>',
      '<p>Thay vì chỉ nhìn vào ảnh góc rộng, các cặp đôi nên ưu tiên độ cách âm tường, ánh sáng đèn vàng ấm, khóa cửa tự động check-in riêng tư và khu vực ban công đủ thoáng để ngồi trò chuyện buổi tối.</p>',
      '<h2>Hai phong cách homestay cặp đôi được yêu thích nhất</h2>',
      '<h3>Phong cách Địa Trung Hải & tối giản gần biển</h3>',
      '<p>Tông trắng kem kết hợp mây tre tự nhiên, cửa vòm đón nắng và bồn tắm đặt gần cửa kính có rèm che kín đáo. Phù hợp với lịch trình nghỉ dưỡng nhẹ nhàng ở Mỹ Khê và Sơn Trà.</p>',
      '<h3>Studio có máy chiếu & bếp nhỏ gần cầu Rồng</h3>',
      '<p>Thuận tiện dạo bờ sông Hàn buổi tối, ghé chợ đêm Sơn Trà và trở về nấu bữa tối nhẹ nhàng trong không gian riêng tư.</p>',
      '<h2>Mẹo đặt phòng cặp đôi dịp lễ và cuối tuần</h2>',
      '<p>Những phòng có bồn tắm hoặc ban công đẹp thường chỉ có 1–2 căn mỗi nhà. Bạn nên xác nhận đúng mã phòng cụ thể thay vì đặt theo hạng phòng ngẫu nhiên.</p>',
    ].join('\n'),
    coverImageUrl: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1200&q=80',
    coverImageAlt: 'Phòng ngủ homestay lãng mạn cho cặp đôi tại Đà Nẵng với đèn ấm và rèm trắng',
    metaTitle: 'Homestay Đà Nẵng Cho Cặp Đôi: 9 Không Gian Riêng Tư Chill',
    metaDescription:
      'Gợi ý 9 homestay Đà Nẵng cho cặp đôi thiết kế lãng mạn, riêng tư, có ban công ngắm biển hoặc bồn tắm thư giãn cùng mức giá thực tế để bạn dễ chọn.',
    targetKeyword: 'homestay đà nẵng cho cặp đôi',
    publishedAt: new Date('2026-12-13T08:00:00.000Z'),
  },
  {
    title: 'Review Homestay Gần Biển Mỹ Khê Dưới 500k: Sạch Sẽ, Tiết Kiệm',
    slug: 'review-homestay-gan-bien-my-khe-duoi-500k',
    categorySlug: 'gia-re-view-dep',
    tagSlugs: ['my-khe', 'gia-re'],
    excerpt:
      'Khảo sát thực tế các phòng homestay dưới 500.000đ/đêm quanh biển Mỹ Khê: phòng nào sạch, thoáng, không ẩm mùi và đáng tiền cho chuyến đi tiết kiệm.',
    content: [
      '<h2>Có thể tìm homestay gần biển Mỹ Khê dưới 500k chất lượng không?</h2>',
      '<p>Câu trả lời là có, đặc biệt ở các tuyến đường nhánh cách biển 400–650 m như Lê Quang Đạo, Trần Bạch Đằng hoặc khu vực gần chợ Bắc Mỹ An. Mức giá 350.000đ – 490.000đ/đêm hoàn toàn đủ cho phòng đôi sạch sẽ, có điều hòa và wifi ổn định.</p>',
      '<h2>Những điểm đánh đổi cần biết ở phân khúc dưới 500k</h2>',
      '<h3>Diện tích phòng và tầm nhìn</h3>',
      '<p>Phòng thường rộng khoảng 18–22 m² và không có view trực diện biển. Đổi lại, nhiều căn được cải tạo mới, nệm êm và phòng vệ sinh khép kín sạch sẽ.</p>',
      '<h3>Tiện ích dùng chung</h3>',
      '<p>Một số homestay bố trí bếp chung và máy giặt ở tầng thượng, giúp du khách đi dài ngày tiết kiệm đáng kể chi phí ăn uống và giặt ủi.</p>',
      '<h2>Kinh nghiệm săn giá dưới 500k không gặp phòng kém chất lượng</h2>',
      '<p>Ưu tiên đọc đánh giá trong 3 tháng gần nhất, xem ảnh chụp thật phòng tắm từ khách trước và tránh đặt các tin đăng không công khai địa chỉ cụ thể.</p>',
    ].join('\n'),
    coverImageUrl: 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1200&q=80',
    coverImageAlt: 'Phòng homestay giá tiết kiệm dưới 500k gần biển Mỹ Khê tối giản và sạch sẽ',
    metaTitle: 'Review Homestay Gần Biển Mỹ Khê Dưới 500k: Sạch, Tiết Kiệm',
    metaDescription:
      'Review homestay gần biển Mỹ Khê dưới 500k cho chuyến đi tiết kiệm: so sánh khoảng cách ra biển, độ sạch sẽ, tiện ích phòng và mẹo săn giá tốt nhất.',
    targetKeyword: 'review homestay gần biển mỹ khê dưới 500k',
    publishedAt: new Date('2026-12-17T08:00:00.000Z'),
  },
  {
    title: 'Homestay Khu An Thượng Đà Nẵng Đi Bộ Ra Biển: Review Chi Tiết 2026',
    slug: 'homestay-khu-an-thuong-da-nang-di-bo-ra-bien',
    categorySlug: 'review-khu-vuc',
    tagSlugs: ['an-thuong', 'my-khe'],
    excerpt:
      'Đánh giá khu phố Tây An Thượng — tọa độ lưu trú cực tiện để đi bộ ra biển Mỹ Khê, thưởng thức cà phê specialty và ăn uống suốt cả ngày.',
    content: [
      '<h2>Khu An Thượng có gì hấp dẫn du khách trẻ và khách làm việc từ xa?</h2>',
      '<p>Nằm ngay phía nam bãi biển Mỹ Khê, các tuyến An Thượng 1 đến An Thượng 32 tập trung dày đặc quán cà phê đẹp, tiệm bánh, nhà hàng Á – Âu và các cửa hàng tiện lợi mở cửa muộn. Từ hầu hết homestay trong khu, bạn chỉ mất 3–6 phút đi bộ là chạm cát biển.</p>',
      '<h2>Phân loại homestay phổ biến tại phố Tây An Thượng</h2>',
      '<h3>Căn hộ studio có bàn làm việc</h3>',
      '<p>Wifi tốc độ cao, ánh sáng tự nhiên tốt, rất được ưa chuộng bởi nhóm khách kết hợp du lịch và làm việc từ xa (workation) lưu trú 1–2 tuần.</p>',
      '<h3>Boutique homestay sân vườn nhỏ</h3>',
      '<p>Nằm trong các nhánh An Thượng yên tĩnh hơn, có khoảng sân nhiều cây xanh và góc ngồi uống trà buổi sáng mát mẻ.</p>',
      '<h2>Lưu ý nhỏ khi chọn phòng khu An Thượng</h2>',
      '<p>Các tuyến sát quán pub trên trục Trần Bạch Đằng có thể hơi ồn sau 22h. Nếu ngủ nhạy cảm, hãy chọn các tuyến từ An Thượng 15 trở vào để giữ trọn sự yên tĩnh mà vẫn đi bộ ra biển dễ dàng.</p>',
    ].join('\n'),
    coverImageUrl: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
    coverImageAlt: 'Căn hộ homestay hiện đại khu An Thượng Đà Nẵng nhiều ánh sáng tự nhiên',
    metaTitle: 'Homestay Khu An Thượng Đà Nẵng Đi Bộ Ra Biển Cực Tiện Lợi',
    metaDescription:
      'Khám phá homestay khu An Thượng Đà Nẵng đi bộ ra biển Mỹ Khê dưới 5 phút, sát phố Tây nhiều quán ngon, không gian trẻ trung và đánh giá chi tiết.',
    targetKeyword: 'homestay khu an thượng đà nẵng đi bộ ra biển',
    publishedAt: new Date('2026-12-21T08:00:00.000Z'),
  },
];
