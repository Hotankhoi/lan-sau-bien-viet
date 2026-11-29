# Nội dung cần xác minh – luồng J (cốt truyện + sự kiện)

Agent chính gộp vào `docs/NOI_DUNG_CAN_XAC_MINH.md`. Mọi chương/sự kiện đều `"reviewed": false`, `"scienceStatus": "CAN_XAC_MINH"`, `"sources": []`. Trong game: thẻ chương/sự kiện có dòng "🔎 Nội dung khoa học … đang chờ chuyên gia kiểm tra"; từng câu chưa có nguồn có dấu 🔎 (`"status": "CAN_XAC_MINH"` trong JSON). Không có con số, năm hay tỉ lệ nào mới.

File: `src/themes/bien-viet/story/chapters/ch1-tay-trang-san-ho.json`, `ch2-dong-co-bien.json`, `story/characters.json`, `src/themes/bien-viet/events.json`.

## 1. Câu khoa học CHƯA có nguồn trong repo (`status: "CAN_XAC_MINH"`) – cần chuyên gia duyệt

| # | Chương / bước | Câu (tiếng Việt) | Ghi chú cho người duyệt |
|---|---|---|---|
| 1 | Ch1 · `manh_moi_tao` · dialog[1] | "Nhiều loài san hô cũng sống chung với tảo cộng sinh theo cách gần giống như vậy, và màu của san hô một phần đến từ lớp tảo này." | Repo chỉ có câu về tảo cộng sinh ở **trai tai tượng** (species.json `trai_tai_tuong.funFact`). Quan hệ san hô – tảo cộng sinh và nguồn gốc màu san hô chưa có nguồn. |
| 2 | Ch1 · `manh_moi_tao` · doneDialog[0] | "Khi nước biển nóng lên bất thường, san hô có thể mất lớp tảo cộng sinh và trắng bệch ra. Đó là hiện tượng tẩy trắng san hô." | Repo có "nước biển nóng lên gây tẩy trắng san hô" (ecosystems.json `ran_san_ho.threats`), **chưa có** cơ chế "mất tảo cộng sinh". |
| 3 | Ch1 · `manh_moi_tao` · doneDialog[1] | "San hô bị tẩy trắng chưa chết ngay, nhưng nếu tình trạng kéo dài, san hô có thể chết." | Không ghi thời gian cụ thể – vẫn cần nguồn. |
| 4 | Ch1 · `don_rac` · doneDialog[0] | "Báo cáo điều tra đã xong: san hô có thể trắng đi vì nhiều nguyên nhân, trong đó có nước biển nóng lên. Ta không tự làm biển mát lại được, nhưng có thể giúp rạn khỏe hơn bằng cách lặn nhẹ nhàng, không xả rác và bảo vệ các loài sống trên rạn." | "San hô trắng đi vì nhiều nguyên nhân" và "giảm áp lực tại chỗ giúp rạn khỏe hơn" là suy luận chung, chưa có nguồn. |
| 5 | Ch2 · `cu_dan_dong_co` · doneDialog[0] | "Cỏ biển còn giữ đáy cát và hấp thụ nhiều khí CO₂. Một đồng cỏ khỏe giúp ích cho cả vùng biển." | Câu đầu từ ecosystems.json `co_bien.summary`; câu sau là suy luận. |

## 2. Câu suy ra từ dữ liệu của game hoặc lời khuyên hành vi (không đánh dấu 🔎 – nên đọc lại)

| Chương / bước | Câu | Dựa trên |
|---|---|---|
| Ch1 · `nguoi_lam_vuon` · dialog[0] | "Trên rạn, tảo có thể mọc phủ kín cả san hô." | species.json `ca_vet_dau_gu.ecoRole` ("giúp san hô sống không bị tảo phủ kín") |
| Ch1 · `nguoi_lam_vuon` · doneDialog[0] | "Bảo vệ những 'người làm vườn' như cá vẹt cũng là bảo vệ rạn san hô." | suy ra từ `ca_vet_dau_gu.ecoRole` |
| Ch1 · `lan_nhe_nhang` · dialog[0] | "Chúng ta không thể làm nước biển mát lại trong một ngày." | nhận định chung |
| Ch1 · `lan_nhe_nhang` · dialog[1] | "Thợ lặn có trách nhiệm luôn giữ khoảng cách và không chạm vào san hô." | lời khuyên hành vi; luật Điểm Xanh của game (chạm san hô bị trừ điểm) |
| Ch1 · `nghi_pham_sao_bien` · dialog[2] | "sao biển gai phủ đầy gai nhọn. Chỉ chụp ảnh thôi, đừng chạm vào!" | species.json `sao_bien_gai.appearance`, `danger: nguy_hiem` |
| Ch2 · `vuon_uom_ca_ngua` · dialog[1], `khach_quen` · dialog[1] | "tiến lại thật nhẹ nhàng", "Rùa xanh nhút nhát lắm" | hành vi `shy` trong game (luật chơi, không phải nhận định khoa học) |

## 3. Câu lấy nguyên ý từ dữ liệu sẵn có (trường `"from"` trong JSON)

Các câu này chỉ chắc chắn bằng dữ liệu gốc (species.json / ecosystems.json – bản thân dữ liệu đó còn chờ thẩm định ở nhiều loài): ch1 – `ecosystems.json: ran_san_ho.summary`, `ran_san_ho.threats`; `sao_bien_gai.description`, `sao_bien_gai.ecoRole`; `trai_tai_tuong.funFact`; `ca_vet_dau_gu.description/ecoRole`. Ch2 – `co_bien.summary`, `co_bien.threats`; `ca_ngua_den.ecoRole/funFact`; `hai_sam_den.ecoRole`; `rua_xanh.description/ecoRole/funFact`. Khi dữ liệu gốc được sửa, cần sửa theo câu tương ứng trong chương.

## 4. Tình tiết hư cấu (không phải khoa học)

- Nhân vật **Tiến sĩ Lam** (nhà sinh học biển, 👩‍🔬) và **Ông Tư** (ngư dân về hưu, 👴) là hư cấu (`"fictional": true`); giao diện ghi "Nhân vật và tình tiết trong truyện là hư cấu". Nên kiểm tra lại không trùng tên một người thật nổi tiếng trong ngành.
- Ông Tư thấy mảng san hô trắng gần làng; "hôm nay em chỉ gặp vài con sao biển gai"; rác trôi dạt về rạn sau sóng to – là cốt truyện, không phải số liệu.

## 5. Sự kiện theo lịch (`events.json`)

| Sự kiện | Câu | Trạng thái |
|---|---|---|
| Tuần lễ Biển và Hải đảo Việt Nam | Ngày **1–8/6** | Lấy từ đề bài (MASTER PROMPT mục 7) – nhóm xác nhận lại |
| | "Đây là dịp để mọi người cùng tìm hiểu về biển, đảo quê hương và chung tay giữ gìn biển sạch." | CAN_XAC_MINH (mô tả mục đích, chưa có nguồn) |
| | Tên tiếng Anh "Vietnam Sea and Islands Week" | CAN_XAC_MINH (chưa đối chiếu tên chính thức) |
| Ngày Đại dương Thế giới | Ngày **8/6** | Lấy từ đề bài |
| | "Một ngày để mọi người trên thế giới cùng nghĩ về đại dương và cách bảo vệ đại dương." | CAN_XAC_MINH |
| | Tên tiếng Anh "World Oceans Day" | CAN_XAC_MINH (đối chiếu cách viết chính thức) |

Không ghi năm bắt đầu, cơ quan tổ chức hay chủ đề từng năm.

## 6. Bản tiếng Anh (luồng J tự viết – cần người duyệt)

Toàn bộ trường `"en"` của 2 chương, 2 nhân vật, 2 sự kiện và `src/data/i18n/en/story.json`. Tên loài tiếng Anh lấy theo `nameEn` trong species.json (spotted seahorse, fluted giant clam, green humphead parrotfish, crown-of-thorns starfish, green sea turtle, chocolate chip sea star, black sea cucumber, spinefoot). Tên vùng viết "Central / Northern / Southern Vietnam (waters)" – cần khớp với bản dịch tên vùng của luồng M (`theme.region.*.name`).
