# SEO Keyword & Taxonomy Spec — Da Nang Homestay Review

## 1. Mục tiêu SEO
- Hệ thống hướng tới tối ưu SEO On-page và Technical SEO cho **15 từ khóa mục tiêu** về review homestay tại Đà Nẵng nhằm tăng Organic Traffic từ Google Search.
- **Quy tắc chống Keyword Cannibalization:** Mỗi `target_keyword` chỉ gắn làm từ khóa chính cho **1 bài viết `PUBLISHED`** duy nhất. Admin CMS phải cảnh báo nếu biên tập viên chọn trùng từ khóa đã có bài xuất bản.
- **Quy tắc Internal Linking:** Cuối mỗi bài viết luôn hiển thị tối đa **3 bài viết `PUBLISHED` liên quan** (ưu tiên cùng `category` hoặc trùng nhiều `tag` nhất, bù bằng bài mới nhất nếu chưa đủ 3). Các bài Long-tail ưu tiên liên kết ngược về bài Mid-tail và Pillar cùng nhóm.

## 2. Danh mục (`categories`)
| Slug | Tên hiển thị | Mô tả ngắn |
| :--- | :--- | :--- |
| `review-khu-vuc` | Review theo khu vực | Tổng hợp và đánh giá homestay theo từng khu vực nổi bật tại Đà Nẵng (Mỹ Khê, An Thượng, Sơn Trà, Hải Châu). |
| `theo-nhu-cau` | Homestay theo nhu cầu | Gợi ý homestay phù hợp cho cặp đôi, nhóm bạn đông người và gia đình tự nấu ăn. |
| `gia-re-view-dep` | Giá rẻ & View biển | Chọn lọc homestay gần biển, view đẹp và các lựa chọn tiết kiệm chi phí dưới 500k. |
| `cam-nang-review` | Tổng hợp & Kinh nghiệm | Danh sách tổng hợp homestay nổi bật và kinh nghiệm đặt phòng thực tế tại Đà Nẵng. |

## 3. Thẻ cốt lõi (`tags`)
`tong-hop`, `da-nang`, `gan-bien`, `gia-re`, `tiet-kiem`, `my-khe`, `son-tra`, `hai-chau`, `trung-tam`, `an-thuong`, `cap-doi`, `lang-man`, `nhom-ban`, `nguyen-can`, `view-bien`, `gia-dinh`, `co-bep`, `bon-tam`, `kinh-nghiem`

## 4. Danh sách 15 từ khóa mục tiêu

| # | Từ khóa mục tiêu (`target_keyword`) | Tầng | Danh mục (`category`) | Tags | URL Slug đề xuất | Seed Pha 0 |
| :---: | :--- | :--- | :--- | :--- | :--- | :---: |
| 1 | `review homestay đà nẵng` | Pillar | `cam-nang-review` | `tong-hop`, `da-nang` | `review-homestay-da-nang` | Có |
| 2 | `homestay đà nẵng gần biển` | Pillar | `gia-re-view-dep` | `gan-bien`, `tong-hop` | `homestay-da-nang-gan-bien` | Có |
| 3 | `homestay đà nẵng giá rẻ` | Pillar | `gia-re-view-dep` | `gia-re`, `tiet-kiem` | `homestay-da-nang-gia-re` | Không |
| 4 | `homestay gần biển mỹ khê đà nẵng` | Mid-tail | `review-khu-vuc` | `my-khe`, `gan-bien` | `homestay-gan-bien-my-khe-da-nang` | Có |
| 5 | `homestay quận sơn trà đà nẵng` | Mid-tail | `review-khu-vuc` | `son-tra`, `gan-bien` | `homestay-quan-son-tra-da-nang` | Không |
| 6 | `homestay gần cầu rồng đà nẵng` | Mid-tail | `review-khu-vuc` | `hai-chau`, `trung-tam` | `homestay-gan-cau-rong-da-nang` | Không |
| 7 | `homestay đà nẵng cho cặp đôi` | Mid-tail | `theo-nhu-cau` | `cap-doi`, `lang-man` | `homestay-da-nang-cho-cap-doi` | Có |
| 8 | `homestay đà nẵng cho nhóm bạn` | Mid-tail | `theo-nhu-cau` | `nhom-ban`, `nguyen-can` | `homestay-da-nang-cho-nhom-ban` | Không |
| 9 | `homestay đà nẵng view biển đẹp` | Mid-tail | `gia-re-view-dep` | `view-bien`, `gan-bien` | `homestay-da-nang-view-bien-dep` | Không |
| 10 | `review homestay gần biển mỹ khê dưới 500k` | Long-tail | `gia-re-view-dep` | `my-khe`, `gia-re` | `review-homestay-gan-bien-my-khe-duoi-500k` | Có |
| 11 | `homestay khu an thượng đà nẵng đi bộ ra biển` | Long-tail | `review-khu-vuc` | `an-thuong`, `my-khe` | `homestay-khu-an-thuong-da-nang-di-bo-ra-bien` | Có |
| 12 | `homestay đà nẵng có bếp tự nấu cho gia đình` | Long-tail | `theo-nhu-cau` | `gia-dinh`, `co-bep` | `homestay-da-nang-co-bep-tu-nau-cho-gia-dinh` | Không |
| 13 | `homestay đà nẵng có bồn tắm chill cho 2 người` | Long-tail | `theo-nhu-cau` | `cap-doi`, `bon-tam` | `homestay-da-nang-co-bon-tam-chill-cho-2-nguoi` | Không |
| 14 | `homestay nguyên căn đà nẵng cho nhóm 8 10 người` | Long-tail | `theo-nhu-cau` | `nhom-ban`, `nguyen-can` | `homestay-nguyen-can-da-nang-cho-nhom-8-10-nguoi` | Không |
| 15 | `kinh nghiệm đặt homestay đà nẵng không bị hớ` | Long-tail | `cam-nang-review` | `kinh-nghiem`, `tong-hop` | `kinh-nghiem-dat-homestay-da-nang-khong-bi-ho` | Không |

## 5. Yêu cầu Seed dữ liệu mẫu ở Pha 0 (`packages/db`)
- Seed đủ **4 danh mục**, toàn bộ **19 tags** và **6 bài viết `PUBLISHED`** (#1, #2, #4, #7, #10, #11) trải đều 4 danh mục.
- Mỗi bài seed phải có đủ: `title`, `slug`, `excerpt`, nội dung HTML sạch có cấu trúc `h2`/`h3`, `cover_image_url`, `cover_image_alt`, `meta_title` (50–60 ký tự), `meta_description` (140–160 ký tự), `target_keyword`, `published_at`.
- Seed thêm **1 tài khoản `ADMIN`** (đọc email/mật khẩu từ biến môi trường hoặc dùng mật khẩu mẫu rõ ràng chỉ cho môi trường dev) để phục vụ Pha 1.
