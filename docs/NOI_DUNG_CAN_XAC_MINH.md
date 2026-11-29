# Nội dung cần xác minh

Danh sách các chỗ đang để `CAN_XAC_MINH`, hiện "Đang cập nhật" trên giao diện, hoặc nội dung sinh tự động chưa được người có chuyên môn duyệt.
Không ai được tự điền số liệu/khoa học khi chưa có nguồn. Khi xác minh xong: sửa dữ liệu, ghi ngày vào `lastVerified`, xóa dòng ở đây.

## 1. Có từ trước giai đoạn 1

| Loài / mục | Trường | Lý do |
|---|---|---|
| 10 loài có `needsVerification: true` trong `src/themes/bien-viet/species.json` (xem `npm run validate:data`) | nhiều trường | Đội dự án đã đánh dấu cần kiểm chứng từ trước. |
| Mọi loài | `redBookVN` | `DU_LIEU_BAO_TON.json` ghi rõ giá trị là "dự kiến", phải tra Sách Đỏ Việt Nam (2007). |
| Rùa da, ốc anh vũ, hải sâm vú | `iucn`, `redBookVN` | Loài thêm sau, chưa tra lại (REPORT.md). |
| Mọi loài | `activeTime` (ngày/đêm) | Chưa có dữ liệu → để mặc định `"both"` (xuất hiện cả ngày lẫn đêm). |
| Mọi loài | `sources` riêng, `lastVerified` | Chưa có nguồn riêng từng loài → hiện danh sách nguồn chung của dự án; ngày thẩm định = chưa có. |

## 2. Phát sinh trong giai đoạn 1

Gộp từ ghi chép của từng luồng (`docs/luong/CAN_XAC_MINH_<X>.md`). Tóm tắt việc lớn nhất:
- ~~41 ảnh thật chưa có người duyệt~~ → **nhóm đã duyệt ngày 27/11/2026** (`verifiedByHuman: true`).
- **5 loài chưa có ảnh thật** (mực ống; 2 tên mới tới bậc giống; 2 tên cấp họ) → hiện "Chưa có ảnh thật – đang cập nhật".
- **10 câu kiểm tra trước/sau** và câu hỏi chiếu chung `reviewed: false` → giáo viên duyệt.
- **Tài liệu giáo viên** `docs/giao-vien/` là bản nháp → giáo viên bộ môn duyệt.
- **Người thẩm định** `src/themes/bien-viet/reviewers.json` trống → mọi loài hiện "Đang chờ thẩm định".

<!-- BEGIN CAC_LUONG -->

### Luồng A – Lõi (sao lưu, nhiệm vụ, chuỗi ngày, huy hiệu, cửa hàng Xanh)

_(gộp từ `docs/luong/CAN_XAC_MINH_A.md`)_

Luồng A không thêm kiến thức khoa học mới. Mọi nội dung về loài đều lấy từ `src/themes/bien-viet/species.json` / `ecosystems.json` sẵn có. Những chỗ **phụ thuộc** vào dữ liệu chưa xác minh:

| Chỗ dùng | Trường dữ liệu | Lý do cần xác minh |
|---|---|---|
| Huy hiệu "Bạn của loài cần bảo vệ" (5 loài), "Người đồng hành bảo tồn" (10 loài) | `redBookVN`, `iucn` (qua `isProtected` có sẵn: IUCN VU/EN/CR hoặc Sách Đỏ VN) – hiện 19/46 loài | Nhiều giá trị `redBookVN` đang là "dự kiến" (xem `DU_LIEU_BAO_TON.json`, rủi ro R4 trong `docs/KHAO_SAT_BAN_DAU.md`). Nếu danh sách đổi, số loài của nhóm đổi theo; mốc 5 và 10 vẫn đạt được khi nhóm còn ≥ 10 loài (có test kiểm tra). |
| 4 huy hiệu hệ sinh thái ("Ghi nhận cả N loài sống ở …") | `ecosystem` của từng loài (16 rạn san hô, 15 cỏ biển, 9 biển khơi, 6 biển sâu) | Việc xếp loài vào hệ sinh thái là của dữ liệu gốc; số N trong mô tả tự tính theo dữ liệu. |
| "Tin đồn hôm nay" (gợi ý vùng, tầng, hệ sinh thái của loài hiếm) | `region`, `tier`, `ecosystem`, `rarity = "hiem"` | Lấy nguyên từ dữ liệu; không thêm mô tả nào khác. |

Không gắn nhận định khoa học cho đồ trang trí rạn san hô (mô tả chỉ là "Đồ trang trí cho rạn của bạn."), cũng không cho hình vẽ rạn (cá, san hô vẽ cách điệu).

### Luồng C – Sổ tay 3 lớp, ảnh thật

_(gộp từ `docs/luong/CAN_XAC_MINH_C.md`)_

Không có chữ nào về loài do luồng C tự viết: Sổ tay, thẻ nhanh, manh mối và màn so sánh chỉ lấy từ `src/themes/bien-viet/species.json`. Chỗ thiếu dữ liệu hiện **"Đang cập nhật"** (`t('common.updating')`).

#### 1. Ảnh thật

| Loài (id) | Tên khoa học | Vấn đề | Cần làm |
|---|---|---|---|
| `muc_ong` | *Uroteuthis chinensis* | **Chưa có ảnh**: iNaturalist chỉ có ảnh CC BY-NC (bị loại); Commons chỉ có ảnh mực ở chợ/món ăn/mẫu vật. | Tìm ảnh CC0/CC BY/CC BY-SA mực sống, hoặc nhờ tác giả cấp phép; chạy lại `npx tsx scripts/images/fetch-species-images.ts --only muc_ong`. |
| `bach_tuoc_dom_xanh` | *Hapalochlaena sp.* | Tên chưa tới bậc loài → không tìm ảnh (không đoán loài). | Chuyên gia xác định loài cụ thể có ở Việt Nam rồi sửa `nameSci` (luồng sở hữu `species.json`); luồng C không đoán. |
| `sua_hop` | *Chironex sp.* | Như trên. | Như trên. |
| `ca_den_long` | Myctophidae (họ) | Tên cấp họ. | Nếu muốn có ảnh: chuyên gia chọn một loài đại diện có ở Biển Đông và sửa `nameSci`. |
| `ca_riu_bien` | Sternoptychidae (họ) | Tên cấp họ. | Như trên. |

Nhóm dự án đã duyệt 41 ảnh chính ngày 27/11/2026 qua `docs/DUYET_ANH.html` (đúng loài, phù hợp học sinh) → `verifiedByHuman: true` trong `src/themes/bien-viet/image-credits.json`.

#### 2. Thông tin loài hiển thị "Đang cập nhật"

| Phạm vi | Trường | Hiển thị | Lý do |
|---|---|---|---|
| 34 loài có `redBookVN: false` | Sách Đỏ VN | "Sách Đỏ VN: Đang cập nhật" | `docs/NOI_DUNG_CAN_XAC_MINH.md`: giá trị Sách Đỏ của mọi loài là "dự kiến"; chưa tra thì không khẳng định "không có trong Sách Đỏ". |
| 12 loài có `redBookVN: true` | Sách Đỏ VN | "Sách Đỏ VN · dự kiến" | Như trên – cần tra Sách Đỏ Việt Nam (2007), thêm `lastVerified` thì sẽ hiện "Có"/"Không". |
| Cả 46 loài | Nguồn riêng của loài | Nguồn chung của dự án (IUCN Red List, FishBase, WoRMS, Sách Đỏ Việt Nam) | `species.json` chưa có trường `sources`. |
| Cả 46 loài | Ngày kiểm chứng | "Ngày kiểm chứng: Đang cập nhật" | `species.json` chưa có `lastVerified`. |

Khi luồng sở hữu dữ liệu thêm `sources` / `lastVerified` (trường tùy chọn) vào `species.json`, `toSpeciesView` (`src/core/species.ts`) tự dùng – không cần sửa giao diện.

### Luồng E – Đo lường, trang Nguồn/Các gói, tài liệu giáo viên

_(gộp từ `docs/luong/CAN_XAC_MINH_E.md`)_

Không ai tự điền nội dung khoa học/người thẩm định khi chưa có nguồn. Khi xác minh xong: sửa dữ liệu, xóa dòng ở đây.

#### 1. Bộ 10 câu bài kiểm tra trước/sau – `src/themes/bien-viet/prepost-questions.json` (tất cả `reviewed: false`)

Câu sinh tự động bằng mẫu câu của Chế độ lớp học (`src/systems/Quiz.ts`) từ `species.json`. Giáo viên bộ môn duyệt từng câu (bản dễ đọc + ô đánh dấu: `docs/giao-vien/bai-kiem-tra-truoc-sau.md`), sửa trực tiếp file JSON (giữ `id`, nên giữ số lựa chọn), đặt `"reviewed": true`, rồi chạy `npx tsx scripts/prepost/build-prepost.ts --doc`. **Duyệt xong trước đợt thử nghiệm, không sửa giữa chừng.**

| Mã câu | Cần xem lại |
|---|---|
| `pp-iucn-ca_map_vay_den`, `pp-iucn-rua_xanh` | (1) Câu dẫn "Theo **Sách Đỏ IUCN**…" là mẫu câu cũ – tên đúng là "Danh sách Đỏ IUCN" (IUCN Red List); dễ nhầm với Sách Đỏ Việt Nam. (2) Đối chiếu tình trạng IUCN hiện hành: cá mập vây đen = VU, rùa xanh = EN (theo `species.json`). |
| `pp-fact-ca_buom_chi` | 2 đáp án nhiễu nhắc tên loài khác ("Napoleon…", "…cá cần câu…") → học sinh loại trừ dễ. Nên thay bằng đáp án nhiễu không nêu tên loài. |
| `pp-habitat-sam_bien` | Hỏi "Trong game, … sống ở vùng biển nào?" – là thông tin **trong game** (vùng game xếp loài), giáo viên quyết định có dùng để đo kiến thức không. |
| `pp-behavior-ran_bien_khoanh` | Đáp án là gợi ý cách tìm **trong game** ("Bơi lượn quanh rạn – kiên nhẫn quan sát"), một số lựa chọn nhắc thiết bị trong game. Cân nhắc thay bằng câu khác. |
| `pp-danger-sua_ro`, `pp-danger-ca_mao_tien` | Mức "Cẩn thận" / "Nguy hiểm" là thang phân loại của game; đối chiếu với mô tả nguy hiểm thực tế (`dangerNote`). |
| `pp-name-rua_doi_moi`, `pp-name-ca_co` | Hình là hình **vẽ bằng mã** trong game – kiểm tra hình đủ đặc điểm nhận dạng. |
| `pp-safety` | Nội dung an toàn (không chạm, lên bờ, báo người lớn, gọi 115) – giáo viên xác nhận phù hợp. |

#### 2. Người thẩm định – `src/themes/bien-viet/reviewers.json`

| Mục | Trường | Lý do |
|---|---|---|
| Toàn bộ nội dung + 46 loài | `global`, `species` | Chưa có người thẩm định → trang "Nguồn và thẩm định" hiện "Đang chờ thẩm định". Chỉ điền khi người thẩm định thật đồng ý ghi tên. |

#### 3. Tài liệu giáo viên – `docs/giao-vien/*`

| Mục | Lý do |
|---|---|
| Toàn bộ 7 file | Bản nháp do nhóm/AI soạn từ nội dung trong game – cần giáo viên bộ môn duyệt; các ô *(GV điền)* để trống có chủ đích (tên bài, yêu cầu cần đạt, câu hỏi đánh giá, nguồn số liệu rác thải). |
| `giao-an-mau-2.md` – cột tình trạng bảo tồn | Ghi "có trong Sách Đỏ Việt Nam" theo trường `redBookVN` – giá trị này còn "dự kiến" (`DU_LIEU_BAO_TON.json`), cần tra Sách Đỏ Việt Nam. |
| `huong-dan-nhanh.md` – mô tả màn "⏱️ Tạo tiết học", chế độ chiếu chung, offline | Viết theo kế hoạch giai đoạn 1 (luồng D làm song song) – kiểm lại đúng giao diện thật sau khi gộp. |
| Nhiệm vụ `khoi_xa_ran_vong` (chụp 3 loài, Vùng khơi xa – Tầng 1) | Dữ liệu hiện chỉ có **2 loài** ở Vùng khơi xa – Tầng 1 (cá bướm chỉ, cá Napoleon) → có thể không hoàn thành được. Đã ghi chú trong tài liệu; báo luồng D / agent chính. |

#### 4. Trang "Các gói"

| Mục | Lý do |
|---|---|
| Các tính năng ghi "Đã có" của luồng A, C, D | Trang mô tả bản sau khi gộp giai đoạn 1; nếu tính năng nào không vào bản gộp thì đổi sang `planned` trong `src/ui/pages/model.ts`. |

<!-- END CAC_LUONG -->

## 3. Phát sinh trong giai đoạn 2

<!-- BEGIN CAC_LUONG_GD2 -->

### Luồng F – Thử thách khi lặn

_(gộp từ `docs/luong/CAN_XAC_MINH_F.md`)_

**Kết luận: luồng F không thêm nội dung khoa học mới.** Không có chỗ nào phải đánh dấu `CAN_XAC_MINH` trong code hay dữ liệu.

Danh sách dưới đây ghi lại những chỗ có dính tới kiến thức, để nhóm nội dung biết nguồn gốc và tự quyết định có cần soát lại không.

| Chỗ | Nội dung | Nguồn gốc | Cần làm |
|---|---|---|---|
| `controls.coral.hit` | "Đừng chạm san hô – san hô cần hàng chục năm để phục hồi" | Dùng lại câu đã có: MASTER_PROMPT dòng 148, màn tổng kết trong `App.ts`, `lesson.json` (`coralSome`) | Không. Nếu nhóm nội dung sửa câu gốc thì sửa luôn khóa này cho khớp |
| Vùng dòng chảy (`controls.current.enter`) | "Nước đang đẩy bạn trôi theo hướng các vệt sáng – bơi ngược dòng sẽ chậm hơn" | **Cơ chế trò chơi.** Vị trí và lực đẩy sinh ngẫu nhiên theo seed, không mô tả dòng hải lưu thật của vùng biển nào | Không. Đừng gắn tên hải lưu thật vào câu này khi chưa có nguồn |
| Oxy tốn hơn khi bơi nhanh / tăng tốc | Chỉ là số cân bằng trong `src/config.ts`. Không có câu chữ nào trong game nói tới con số cụ thể | Ý chung "gắng sức thì tốn khí hơn". Các hệ số 2,2 / 35 % là số chơi, không phải số đo | Không. Nếu sau này muốn đưa thành kiến thức (vd. "lượng khí tiêu thụ tăng X lần") thì phải có nguồn rồi mới viết |
| Loài nhút nhát bỏ chạy khi lại gần nhanh | Áp dụng cho loài có `behavior: "shy"` trong `species.json` (dữ liệu sẵn có, luồng F không sửa) | Bán kính 320 px và ngưỡng 160 px/s là số chơi | Không |
| Tầng 3 tối, vòng sáng theo cấp đèn | Giữ nguyên ý của giai đoạn 1 ("Tầng 3 tối"). Chỉ thêm bán kính vòng sáng tăng theo cấp đèn | Cơ chế trò chơi | Không |
| Loài bí ẩn | Chỉ hiện tên loài (từ `species.json`) trong lời chúc mừng. Không thêm mô tả | Dữ liệu sẵn có | Không |

### Luồng G – Máy chủ lớp học (Firebase), Security Rules, bộ lọc biệt danh

_(gộp từ `docs/luong/CAN_XAC_MINH_G.md`)_

Các điểm dưới đây luồng G chưa tự kiểm chứng được. Mục 1 là nội dung; các mục còn lại phải xem trên dự án Firebase thật, mà dự án đó chưa có (người dùng sẽ tạo).

| # | Nội dung | Vì sao chưa chắc | Ai xác minh, bằng cách nào |
|---|---|---|---|
| 1 | Danh sách từ cấm cho biệt danh (`src/data/blocked-words.json`) | Nhóm tự soạn từ những từ tục và xúc phạm phổ biến. Danh sách chưa đầy đủ: tiếng lóng của học sinh thay đổi nhanh. Một số từ chặn được hay không còn tùy cách hiểu (ví dụ "súc vật", "đái", "cc"). | Giáo viên chủ nhiệm hoặc Ngữ văn rà lại danh sách và thêm từ hay gặp ở trường, theo HDKT_G mục 5. Chạy `npx vitest run src/core/filter.test.ts` để chắc không chặn nhầm. |
| 2 | Hạn mức tạo tài khoản: 100 tài khoản/giờ/IP; mức tối đa và thời hạn khi xin tăng tạm thời ("Sign-up quota") | Tài liệu Firebase không nói rõ giới hạn này có tính tài khoản ẩn danh hay không. Mức tăng tối đa và số ngày thì chỉ thấy trong console. | Người tạo dự án mở Authentication → Settings → Sign-up quota và ghi lại số liệu vào `docs/QUYET_DINH_KY_THUAT.md`. |
| 3 | Hạn mức người dùng hoạt động của Authentication trên gói Spark (3000 DAU hay 50K MAU) | Hai trang tài liệu ghi khác nhau (agent chính đã ghi CAN_XAC_MINH). | Xem Authentication → Usage sau vài buổi dùng thử. |
| 4 | Giới hạn khóa API theo trang web (HDKT_G mục 6 bước 11) không làm hỏng đăng nhập Google | Chưa thử được trên dự án thật. | Làm bước 11 rồi thử đăng nhập giáo viên trên `hotankhoi.github.io`; hỏng thì bỏ giới hạn. |
| 5 | Ngân sách biểu thức của rules trên máy chủ thật | Giới hạn đã đo trên emulator (1000 biểu thức, chuỗi `&&` dài). Firebase ghi đúng giới hạn này cho bản thật, nhưng chưa thử trên máy chủ thật. | Sau khi deploy, nộp một bài 40 câu và lưu một đề 40 câu tự soạn dài nhất trên bản thật. Bị từ chối thì báo luồng G. |
| 6 | Thời gian luật mới có hiệu lực sau `firebase deploy` | Tài liệu Firebase nói có thể mất vài phút. | Deploy xong chờ vài phút rồi mới thử. |

### Luồng H – Ngân hàng câu hỏi, trình làm bài, trang giáo viên

_(gộp từ `docs/luong/CAN_XAC_MINH_H.md`)_

Mọi câu trong `src/themes/bien-viet/questions.json` do script `scripts/questions/` **sinh tự động** từ dữ liệu có sẵn của game (`src/themes/bien-viet/species.json`, `src/themes/bien-viet/ecosystems.json`, chữ an toàn trong `src/systems/Quiz.ts` và `src/data/i18n/vi/controls.json`). Không có kiến thức mới; mọi câu `reviewed: false` và hiện nhãn **"Câu tự động – chờ giáo viên duyệt"** cho tới khi giáo viên bộ môn duyệt.

#### 1. Những gì KHÔNG dùng để sinh câu

- **10 loài `needsVerification: true`** (không làm câu hỏi, không làm đáp án nhiễu): `ca_heo_trang` (Cá heo trắng Trung Hoa), `ca_duoi_bong` (Cá đuối bồng), `trai_tai_tuong` (Trai tai tượng vảy), `bach_tuoc_dom_xanh` (Bạch tuộc đốm xanh), `sua_hop` (Sứa hộp), `bo_bien_khong_lo` (Bọ biển khổng lồ), `ca_map_sau_mang` (Cá mập sáu mang), `rua_da` (Rùa da), `oc_anh_vu` (Ốc anh vũ), `hai_sam_vu` (Hải sâm vú).
- Trường **`redBookVN`** (Sách Đỏ Việt Nam – giá trị còn "dự kiến", đội dự án cần kiểm chứng) và mọi chuỗi `CAN_XAC_MINH` – test `scripts/questions/generate.test.ts` chặn.
- `activeTime` (chưa có dữ liệu).

#### 2. Cần giáo viên bộ môn kiểm tra (toàn ngân hàng)

1. **Bậc IUCN** (`q_iucn_*`, `q_iucncode_*`, `q_tf_iucn_*`, `q_buy_*`): lấy từ trường `iucn` của `species.json`. Danh sách Đỏ IUCN được cập nhật định kỳ – cần đối chiếu lại với bản hiện hành trước khi giao đề.
2. **Mức nguy hiểm** (`q_danger_*`, `q_tf_danger_*`): là thang 4 mức **của game** (an toàn / cần thận trọng / nguy hiểm / cực kỳ nguy hiểm), không phải phân loại khoa học chính thức. Câu dẫn có ghi "theo Sổ tay".
3. **Hệ sinh thái** (`q_eco_*`, `q_threat_*`, `q_ecosum_*`): "được xếp vào" là cách xếp của game (mỗi loài một hệ sinh thái chính); ngoài đời nhiều loài sống ở nhiều hệ sinh thái.
4. **Câu Đúng/Sai về loài** (`q_tf_<loài>`): mệnh đề đúng trích nguyên văn từ mô tả/vai trò/"Bạn có biết?"; mệnh đề sai lấy từ loài khác nhóm – cần đọc lại để chắc mệnh đề "sai" không vô tình cũng đúng với loài được hỏi.
5. **Đáp án nhiễu** của câu nhận dạng/vai trò/"Bạn có biết?" lấy nguyên văn từ loài **khác nhóm** và không nhắc tên loài được hỏi (test kiểm tra) – vẫn nên đọc lại.

#### 3. Câu vận dụng (tình huống) – 44 câu, cần duyệt từng câu

Lý do theo mẫu câu:

| Mẫu | Số câu | Vì sao cần duyệt |
|---|---|---|
| `q_sting_*` (trắc nghiệm) | 9 | Đáp án đúng luôn là "Lên bờ ngay, báo người lớn và gọi cấp cứu 115" (chữ an toàn có sẵn trong game). Với loài gây hại nhẹ (ví dụ Sứa rô: "ngứa rát da") giáo viên cân nhắc có cần gọi 115 hay chỉ cần báo người lớn/sơ cứu. Ba đáp án sai lấy nguyên văn từ `src/systems/Quiz.ts`. |
| `q_buy_*` (trắc nghiệm) | 10 | Đáp án đúng từ `CONSERVATION_FALLBACK`; **ba đáp án sai do script viết** (hành vi sai rõ ràng: mua làm quà, mua một ít, mua giúp người bán) – không phải kiến thức khoa học nhưng là câu chữ mới. Câu trích "Sổ tay ghi" lấy từ trường `conservation`. Chỉ loài IUCN VU/EN/CR có ghi chú bị khai thác. |
| `q_help_*` (trắc nghiệm) | 11 | Tình huống "loài nào giúp…" (tảo phủ san hô, bọt biển lan rộng, sao biển gai ăn san hô, lọc cát, gặm cỏ biển, "làm vườn" cỏ biển, chỉ thị cỏ biển/rạn san hô, nước giàu dinh dưỡng, nước sạch) do script dựng từ câu trích trong `ecoRole`/`description`/`funFact` (test kiểm tra câu trích có thật). Đáp án nhiễu là loài khác **không có từ khóa** của vấn đề – nhưng ngoài đời một loài nhiễu vẫn có thể có vai trò tương tự, cần giáo viên xác nhận. |
| `q_helpshort_*` (trả lời ngắn) | 10 | Cùng tình huống như trên; chỉ chấp nhận tên các loài có câu trích (học sinh nêu loài khác đúng ngoài đời sẽ bị chấm sai). |
| `q_tf_an_toan_1..3` (Đúng/Sai) | 3 | Mệnh đề hành vi khi đi biển **diễn đạt lại** (không nguyên văn) từ các câu trích ghi trong `BEHAVIORS` của `scripts/questions/generate.ts`. |
| `q_sos_115` (trả lời ngắn) | 1 | Số cấp cứu 115 lấy từ `controls.json` (`touch.realLife`). |

Danh sách đầy đủ (sinh bằng `npx tsx scripts/questions/build-questions.ts --list-vd`):

| id | dạng | loài / chủ đề | câu dẫn |
|---|---|---|---|
| `q_sting_sua_ro` | mcq4 | sua_ro | Tình huống: Khi đi biển, một bạn chạm phải Sứa rô và bị thương. Sổ tay ghi: "Tế bào châm trên tay miệng có thể gây ngứa rát da." Bạn ấy nên làm gì ngay? |
| `q_buy_ca_ngua_den` | mcq4 | ca_ngua_den | Tình huống: Ở một khu chợ ven biển, có người mời em mua sản phẩm làm từ Cá ngựa đen. Sổ tay ghi: "Bị khai thác quá mức để làm thuốc và cá cảnh. Thảm cỏ biển, nhà của cá ngựa, đang bị thu hẹp." Em nên làm gì? |
| `q_buy_sam_bien` | mcq4 | sam_bien | Tình huống: Ở một khu chợ ven biển, có người mời em mua sản phẩm làm từ Sam biển. Sổ tay ghi: "Bị bắt làm thực phẩm và mất bãi đẻ. Số lượng giảm mạnh ở khắp châu Á." Em nên làm gì? |
| `q_sting_sao_bien_gai` | mcq4 | sao_bien_gai | Tình huống: Khi đi biển, một bạn chạm phải Sao biển gai và bị thương. Sổ tay ghi: "Gai có nọc, đâm vào da gây đau, sưng và buồn nôn." Bạn ấy nên làm gì ngay? |
| `q_sting_ca_mao_tien` | mcq4 | ca_mao_tien | Tình huống: Khi đi biển, một bạn chạm phải Cá mao tiên và bị thương. Sổ tay ghi: "Gai vây lưng, vây bụng và vây hậu môn có nọc độc gây đau dữ dội." Bạn ấy nên làm gì ngay? |
| `q_sting_ca_mat_quy` | mcq4 | ca_mat_quy | Tình huống: Khi đi biển, một bạn chạm phải Cá mặt quỷ và bị thương. Sổ tay ghi: "13 gai vây lưng chứa nọc cực mạnh, giẫm phải có thể nguy hiểm đến tính mạng. Luôn mang giày khi đi trên rạn." Bạn ấy nên làm gì ngay? |
| `q_sting_oc_coi_dia_ly` | mcq4 | oc_coi_dia_ly | Tình huống: Khi đi biển, một bạn chạm phải Ốc cối địa lý và bị thương. Sổ tay ghi: "Răng như kim tiêm có nọc độc, đã ghi nhận trường hợp tử vong ở người. Không bao giờ nhặt vỏ ốc hình nón còn sống." Bạn ấy nên làm gì ngay? |
| `q_buy_ca_map_vay_den` | mcq4 | ca_map_vay_den | Tình huống: Ở một khu chợ ven biển, có người mời em mua sản phẩm làm từ Cá mập vây đen. Sổ tay ghi: "Bị đánh bắt lấy vây. Mỗi rạn san hô khỏe đều cần cá mập để giữ cân bằng sinh thái." Em nên làm gì? |
| `q_buy_rua_doi_moi` | mcq4 | rua_doi_moi | Tình huống: Ở một khu chợ ven biển, có người mời em mua sản phẩm làm từ Rùa đồi mồi. Sổ tay ghi: "Cực kỳ nguy cấp. Từng bị săn để lấy mai làm đồ mỹ nghệ. Mua bán sản phẩm từ đồi mồi là vi phạm pháp luật." Em nên làm gì? |
| `q_buy_ca_vet_dau_gu` | mcq4 | ca_vet_dau_gu | Tình huống: Ở một khu chợ ven biển, có người mời em mua sản phẩm làm từ Cá vẹt đầu gù. Sổ tay ghi: "Lớn chậm, ngủ theo đàn ở chỗ cố định nên rất dễ bị săn bắt bằng súng bắn cá ban đêm." Em nên làm gì? |
| `q_sting_duoi_o_dom` | mcq4 | duoi_o_dom | Tình huống: Khi đi biển, một bạn chạm phải Cá đuối ó đốm và bị thương. Sổ tay ghi: "Có gai độc ở gốc đuôi. Giữ khoảng cách." Bạn ấy nên làm gì ngay? |
| `q_buy_duoi_o_dom` | mcq4 | duoi_o_dom | Tình huống: Ở một khu chợ ven biển, có người mời em mua sản phẩm làm từ Cá đuối ó đốm. Sổ tay ghi: "Bị đánh bắt nhiều, sinh sản chậm (mỗi lần chỉ vài con)." Em nên làm gì? |
| `q_sting_ca_dia` | mcq4 | ca_dia | Tình huống: Khi đi biển, một bạn chạm phải Cá dìa và bị thương. Sổ tay ghi: "Gai vây có nọc nhẹ, chích phải gây đau buốt." Bạn ấy nên làm gì ngay? |
| `q_sting_ran_bien_khoanh` | mcq4 | ran_bien_khoanh | Tình huống: Khi đi biển, một bạn chạm phải Rắn biển khoanh và bị thương. Sổ tay ghi: "Nọc độc rất mạnh, nhưng rắn biển hiếm khi cắn nếu không bị bắt hay dồn ép." Bạn ấy nên làm gì ngay? |
| `q_buy_ca_napoleon` | mcq4 | ca_napoleon | Tình huống: Ở một khu chợ ven biển, có người mời em mua sản phẩm làm từ Cá Napoleon. Sổ tay ghi: "Bị săn bắt để bán làm món ăn đắt tiền và cá cảnh. Sinh sản chậm nên rất khó phục hồi." Em nên làm gì? |
| `q_sting_ca_co` | mcq4 | ca_co | Tình huống: Khi đi biển, một bạn chạm phải Cá cờ và bị thương. Sổ tay ghi: "Mỏ nhọn có thể gây thương tích khi cá phóng nhanh. Giữ khoảng cách." Bạn ấy nên làm gì ngay? |
| `q_buy_duoi_manta` | mcq4 | duoi_manta | Tình huống: Ở một khu chợ ven biển, có người mời em mua sản phẩm làm từ Cá đuối manta. Sổ tay ghi: "Bị săn để lấy tấm mang. Mỗi con cái chỉ sinh một con non sau vài năm." Em nên làm gì? |
| `q_buy_ca_map_dau_bua` | mcq4 | ca_map_dau_bua | Tình huống: Ở một khu chợ ven biển, có người mời em mua sản phẩm làm từ Cá mập đầu búa vây vòm. Sổ tay ghi: "Cực kỳ nguy cấp vì bị cắt vây. Số lượng đã giảm hơn 80% trong vài thập kỷ." Em nên làm gì? |
| `q_buy_ca_nham_voi` | mcq4 | ca_nham_voi | Tình huống: Ở một khu chợ ven biển, có người mời em mua sản phẩm làm từ Cá nhám voi. Sổ tay ghi: "Bị va chạm tàu, mắc lưới và săn bắt. Cần được bảo vệ ở mọi vùng biển." Em nên làm gì? |
| `q_help_tao_1` | mcq4 | ca_vet_dau_gu | Tình huống: Ở một rạn san hô, tảo mọc dày đang phủ kín san hô. Theo Sổ tay, loài nào sau đây giúp san hô không bị tảo phủ kín? |
| `q_help_tao_2` | mcq4 | ca_dia | Tình huống: Ở một rạn san hô, tảo mọc dày đang phủ kín san hô. Theo Sổ tay, loài nào sau đây giúp san hô không bị tảo phủ kín? |
| `q_helpshort_tao` | short_answer | ca_vet_dau_gu | Tình huống: Ở một rạn san hô, tảo mọc dày đang phủ kín san hô. Theo Sổ tay, hãy ghi tên một loài giúp san hô không bị tảo phủ kín. |
| `q_help_bot_bien` | mcq4 | rua_doi_moi | Tình huống: Ở một rạn san hô, bọt biển mọc lan rộng, chiếm chỗ sống của san hô. Theo Sổ tay, bảo vệ loài nào sau đây giúp san hô có chỗ phát triển? |
| `q_helpshort_bot_bien` | short_answer | rua_doi_moi | Tình huống: Ở một rạn san hô, bọt biển mọc lan rộng, chiếm chỗ sống của san hô. Theo Sổ tay, loài nào ăn bọt biển, giúp san hô có chỗ phát triển? |
| `q_help_sao_bien_gai` | mcq4 | ca_napoleon | Tình huống: Sao biển gai bùng phát và đang ăn trụi san hô ở một rạn. Theo Sổ tay, loài nào sau đây là một trong số ít loài ăn sao biển gai? |
| `q_helpshort_sao_bien_gai` | short_answer | ca_napoleon | Tình huống: Sao biển gai bùng phát và đang ăn trụi san hô ở một rạn. Theo Sổ tay, loài cá nào là một trong số ít loài ăn sao biển gai? |
| `q_help_loc_cat` | mcq4 | hai_sam_den | Tình huống: Đáy cát ở một vùng biển nông tích nhiều chất hữu cơ. Theo Sổ tay, loài nào sau đây được ví như "máy lọc cát", nuốt cát rồi thải ra cát sạch? |
| `q_helpshort_loc_cat` | short_answer | hai_sam_den | Tình huống: Đáy cát ở một vùng biển nông tích nhiều chất hữu cơ. Theo Sổ tay, loài nào được ví như "máy lọc cát" của đại dương? |
| `q_help_cat_co` | mcq4 | rua_xanh | Tình huống: Một thảm cỏ biển cần được giữ cho mọc khỏe. Theo Sổ tay, loài nào sau đây gặm cỏ biển như "người cắt cỏ", giúp thảm cỏ mọc khỏe? |
| `q_helpshort_cat_co` | short_answer | rua_xanh | Tình huống: Một thảm cỏ biển cần được giữ cho mọc khỏe. Theo Sổ tay, loài rùa biển nào gặm cỏ biển như "người cắt cỏ"? |
| `q_help_lam_vuon_co` | mcq4 | bo_bien | Tình huống: Ở một vùng biển, cỏ non trên thảm cỏ biển mọc kém. Theo Sổ tay, loài thú biển nào sau đây vừa gặm vừa xới đáy, kích thích cỏ non mọc lên? |
| `q_helpshort_lam_vuon_co` | short_answer | bo_bien | Tình huống: Ở một vùng biển, cỏ non trên thảm cỏ biển mọc kém. Theo Sổ tay, loài thú biển ăn cỏ nào vừa gặm vừa xới đáy, kích thích cỏ non mọc lên? |
| `q_help_chi_thi_co` | mcq4 | ca_ngua_den | Tình huống: Nhóm em muốn biết một thảm cỏ biển còn khỏe hay không. Theo Sổ tay, nơi nào còn loài nào sau đây thì thảm cỏ biển ở đó còn khỏe? |
| `q_helpshort_chi_thi_co` | short_answer | ca_ngua_den | Tình huống: Nhóm em muốn biết một thảm cỏ biển còn khỏe hay không. Theo Sổ tay, "loài chỉ thị" nào cho biết thảm cỏ biển còn khỏe? |
| `q_help_chi_thi_ran` | mcq4 | ca_buom_chi | Tình huống: Nhóm em khảo sát một rạn san hô. Theo Sổ tay, thấy nhiều loài nào sau đây nghĩa là san hô ở đó còn khỏe? |
| `q_helpshort_chi_thi_ran` | short_answer | ca_buom_chi | Tình huống: Nhóm em khảo sát một rạn san hô. Theo Sổ tay, thấy nhiều loài cá nào nghĩa là san hô ở đó còn khỏe? |
| `q_help_giau_dinh_duong` | mcq4 | duoi_manta | Tình huống: Thợ lặn muốn tìm vùng biển giàu dinh dưỡng. Theo Sổ tay, gặp loài nào sau đây là dấu hiệu của vùng biển giàu dinh dưỡng? |
| `q_helpshort_giau_dinh_duong` | short_answer | duoi_manta | Tình huống: Thợ lặn muốn tìm vùng biển giàu dinh dưỡng. Theo Sổ tay, loài đuối nào là dấu hiệu của vùng biển giàu dinh dưỡng? |
| `q_help_nuoc_sach` | mcq4 | ca_heo_irrawaddy | Tình huống: Người dân ở một cửa sông muốn biết nước nơi đây còn sạch không. Theo Sổ tay, loài nào sau đây chỉ sống được ở nơi nước còn sạch và nhiều cá? |
| `q_helpshort_nuoc_sach` | short_answer | ca_heo_irrawaddy | Tình huống: Người dân ở một cửa sông muốn biết nước nơi đây còn sạch không. Theo Sổ tay, loài cá heo nào chỉ sống được ở nơi nước còn sạch và nhiều cá? |
| `q_tf_an_toan_1` | true_false_4 | an_toan | Tình huống: Lớp em đi tham quan biển và lặn ngắm san hô. Theo Sổ tay, mỗi việc làm sau đúng hay sai? |
| `q_tf_an_toan_2` | true_false_4 | an_toan | Tình huống: Lớp em đi tham quan biển và lặn ngắm san hô. Theo Sổ tay, mỗi việc làm sau đúng hay sai? |
| `q_tf_an_toan_3` | true_false_4 | an_toan | Tình huống: Lớp em đi tham quan biển và lặn ngắm san hô. Theo Sổ tay, mỗi việc làm sau đúng hay sai? |
| `q_sos_115` | short_answer | an_toan | Tình huống: Một bạn bị sinh vật biển chích, đau dữ dội. Sau khi lên bờ và báo người lớn, cần gọi số điện thoại cấp cứu nào? |

#### 4. Câu nhập từ CSV / câu giáo viên tự soạn

Không nằm trong ngân hàng chung, chỉ lưu trong đề của lớp (`QuizDoc.customQuestions`). Câu nhập CSV có nhãn "Câu nhập từ file – chờ giáo viên duyệt" cho tới khi giáo viên bấm "Đánh dấu đã duyệt"; nội dung do giáo viên chịu trách nhiệm.

### Luồng I – Lớp của em, bài về nhà, thách đấu, chứng nhận, trang tin cậy

_(gộp từ `docs/luong/CAN_XAC_MINH_I.md`)_

Những điều luồng I **không tự khẳng định** trong game; cần nhóm dự án / nhà trường / giáo viên bộ môn xác nhận trước khi dùng chính thức.

| # | Nội dung | Ở đâu trong game | Vì sao cần xác minh | Đề xuất |
|---|---|---|---|---|
| 1 | **Thời hạn lưu trữ** dữ liệu lớp trên Firebase | Trang Quyền riêng tư (`trust.privacy.keep`), thư phụ huynh | Nhóm chưa có chính sách lưu trữ; trang chỉ ghi "game không tự xóa theo lịch – còn đến khi em rời lớp hoặc giáo viên xóa lớp" | Nhóm quyết định (ví dụ xóa lớp sau mỗi năm học) rồi sửa `trust.json` |
| 2 | **Nhật ký kỹ thuật** của GitHub Pages / Firebase / Google Fonts (IP, thời điểm) | `trust.privacy.whereLogs`, `trust.privacy.noTrack` | Luồng không biết chính xác các dịch vụ này ghi gì, giữ bao lâu – chỉ ghi "có thể tự ghi nhật ký kỹ thuật, ví dụ địa chỉ IP" | Đọc điều khoản của từng dịch vụ; cân nhắc tự lưu phông chữ trong `public/` để bỏ Google Fonts |
| 3 | **Yêu cầu pháp lý về dữ liệu của trẻ em** (đồng ý của cha mẹ, thông báo xử lý dữ liệu) theo quy định bảo vệ dữ liệu cá nhân của Việt Nam | Thư phụ huynh, trang Quyền riêng tư | Biệt danh + mã ẩn danh + kết quả học tập có thể được coi là dữ liệu cá nhân; luồng không khẳng định game đã đáp ứng quy định | Nhà trường / người có chuyên môn pháp lý xem lại thư và trang trước khi dùng; nếu cần, thêm phiếu đồng ý của phụ huynh |
| 4 | **"15–20 phút mỗi lần chơi"** | Thư phụ huynh (`trust.parents.time`) | Đây là gợi ý của nhóm, không có nguồn khoa học – trong thư đã ghi rõ "không phải khuyến nghị y khoa" | Giáo viên/nhà trường sửa theo quy định của trường nếu có |
| 5 | **Tiêu chí chứng nhận 15 loài** (`CERT_MIN_SPECIES`) | Chứng nhận "Nhà nghiên cứu biển nhí" | Con số do luồng chọn (xem `QUYET_DINH_I.md` mục 24) | Giáo viên bộ môn duyệt, đổi hằng số nếu cần |
| 6 | **"Thông tin loài được tổng hợp từ nguồn công khai và ghi rõ nguồn trong game"** | Thư phụ huynh (`trust.parents.purpose`) | Đúng với trang Nguồn của giai đoạn 1, nhưng nhiều loài còn "Đang chờ thẩm định" | Giữ câu này; khi có người thẩm định, có thể thêm "đã được … thẩm định" |
| 7 | **Firebase Anonymous Auth trên máy dùng chung** (máy phòng tin học) | Vào lớp | Nhiều em dùng chung một trình duyệt → cùng một mã ẩn danh; em sau vào lớp sẽ ghi đè biệt danh của em trước trên máy đó | Hướng dẫn giáo viên: mỗi em một máy/trình duyệt, hoặc em trước bấm "Rời lớp" trước khi đổi người (ghi vào hướng dẫn lớp học của luồng H) |

<!-- END CAC_LUONG_GD2 -->

## Giai đoạn 3 – các luồng

<!-- BEGIN CAC_LUONG_GD3 -->

### Luồng J – Cốt truyện theo chương, sự kiện theo lịch

_(gộp từ `docs/luong/NOI_DUNG_J.md`)_

Agent chính gộp vào `docs/NOI_DUNG_CAN_XAC_MINH.md`. Mọi chương/sự kiện đều `"reviewed": false`, `"scienceStatus": "CAN_XAC_MINH"`, `"sources": []`. Trong game: thẻ chương/sự kiện có dòng "🔎 Nội dung khoa học … đang chờ chuyên gia kiểm tra"; từng câu chưa có nguồn có dấu 🔎 (`"status": "CAN_XAC_MINH"` trong JSON). Không có con số, năm hay tỉ lệ nào mới.

File: `src/themes/bien-viet/story/chapters/ch1-tay-trang-san-ho.json`, `ch2-dong-co-bien.json`, `story/characters.json`, `src/themes/bien-viet/events.json`.

#### 1. Câu khoa học CHƯA có nguồn trong repo (`status: "CAN_XAC_MINH"`) – cần chuyên gia duyệt

| # | Chương / bước | Câu (tiếng Việt) | Ghi chú cho người duyệt |
|---|---|---|---|
| 1 | Ch1 · `manh_moi_tao` · dialog[1] | "Nhiều loài san hô cũng sống chung với tảo cộng sinh theo cách gần giống như vậy, và màu của san hô một phần đến từ lớp tảo này." | Repo chỉ có câu về tảo cộng sinh ở **trai tai tượng** (species.json `trai_tai_tuong.funFact`). Quan hệ san hô – tảo cộng sinh và nguồn gốc màu san hô chưa có nguồn. |
| 2 | Ch1 · `manh_moi_tao` · doneDialog[0] | "Khi nước biển nóng lên bất thường, san hô có thể mất lớp tảo cộng sinh và trắng bệch ra. Đó là hiện tượng tẩy trắng san hô." | Repo có "nước biển nóng lên gây tẩy trắng san hô" (ecosystems.json `ran_san_ho.threats`), **chưa có** cơ chế "mất tảo cộng sinh". |
| 3 | Ch1 · `manh_moi_tao` · doneDialog[1] | "San hô bị tẩy trắng chưa chết ngay, nhưng nếu tình trạng kéo dài, san hô có thể chết." | Không ghi thời gian cụ thể – vẫn cần nguồn. |
| 4 | Ch1 · `don_rac` · doneDialog[0] | "Báo cáo điều tra đã xong: san hô có thể trắng đi vì nhiều nguyên nhân, trong đó có nước biển nóng lên. Ta không tự làm biển mát lại được, nhưng có thể giúp rạn khỏe hơn bằng cách lặn nhẹ nhàng, không xả rác và bảo vệ các loài sống trên rạn." | "San hô trắng đi vì nhiều nguyên nhân" và "giảm áp lực tại chỗ giúp rạn khỏe hơn" là suy luận chung, chưa có nguồn. |
| 5 | Ch2 · `cu_dan_dong_co` · doneDialog[0] | "Cỏ biển còn giữ đáy cát và hấp thụ nhiều khí CO₂. Một đồng cỏ khỏe giúp ích cho cả vùng biển." | Câu đầu từ ecosystems.json `co_bien.summary`; câu sau là suy luận. |

#### 2. Câu suy ra từ dữ liệu của game hoặc lời khuyên hành vi (không đánh dấu 🔎 – nên đọc lại)

| Chương / bước | Câu | Dựa trên |
|---|---|---|
| Ch1 · `nguoi_lam_vuon` · dialog[0] | "Trên rạn, tảo có thể mọc phủ kín cả san hô." | species.json `ca_vet_dau_gu.ecoRole` ("giúp san hô sống không bị tảo phủ kín") |
| Ch1 · `nguoi_lam_vuon` · doneDialog[0] | "Bảo vệ những 'người làm vườn' như cá vẹt cũng là bảo vệ rạn san hô." | suy ra từ `ca_vet_dau_gu.ecoRole` |
| Ch1 · `lan_nhe_nhang` · dialog[0] | "Chúng ta không thể làm nước biển mát lại trong một ngày." | nhận định chung |
| Ch1 · `lan_nhe_nhang` · dialog[1] | "Thợ lặn có trách nhiệm luôn giữ khoảng cách và không chạm vào san hô." | lời khuyên hành vi; luật Điểm Xanh của game (chạm san hô bị trừ điểm) |
| Ch1 · `nghi_pham_sao_bien` · dialog[2] | "sao biển gai phủ đầy gai nhọn. Chỉ chụp ảnh thôi, đừng chạm vào!" | species.json `sao_bien_gai.appearance`, `danger: nguy_hiem` |
| Ch2 · `vuon_uom_ca_ngua` · dialog[1], `khach_quen` · dialog[1] | "tiến lại thật nhẹ nhàng", "Rùa xanh nhút nhát lắm" | hành vi `shy` trong game (luật chơi, không phải nhận định khoa học) |

#### 3. Câu lấy nguyên ý từ dữ liệu sẵn có (trường `"from"` trong JSON)

Các câu này chỉ chắc chắn bằng dữ liệu gốc (species.json / ecosystems.json – bản thân dữ liệu đó còn chờ thẩm định ở nhiều loài): ch1 – `ecosystems.json: ran_san_ho.summary`, `ran_san_ho.threats`; `sao_bien_gai.description`, `sao_bien_gai.ecoRole`; `trai_tai_tuong.funFact`; `ca_vet_dau_gu.description/ecoRole`. Ch2 – `co_bien.summary`, `co_bien.threats`; `ca_ngua_den.ecoRole/funFact`; `hai_sam_den.ecoRole`; `rua_xanh.description/ecoRole/funFact`. Khi dữ liệu gốc được sửa, cần sửa theo câu tương ứng trong chương.

#### 4. Tình tiết hư cấu (không phải khoa học)

- Nhân vật **Tiến sĩ Lam** (nhà sinh học biển, 👩‍🔬) và **Ông Tư** (ngư dân về hưu, 👴) là hư cấu (`"fictional": true`); giao diện ghi "Nhân vật và tình tiết trong truyện là hư cấu". Nên kiểm tra lại không trùng tên một người thật nổi tiếng trong ngành.
- Ông Tư thấy mảng san hô trắng gần làng; "hôm nay em chỉ gặp vài con sao biển gai"; rác trôi dạt về rạn sau sóng to – là cốt truyện, không phải số liệu.

#### 5. Sự kiện theo lịch (`events.json`)

| Sự kiện | Câu | Trạng thái |
|---|---|---|
| Tuần lễ Biển và Hải đảo Việt Nam | Ngày **1–8/6** | Lấy từ đề bài (MASTER PROMPT mục 7) – nhóm xác nhận lại |
| | "Đây là dịp để mọi người cùng tìm hiểu về biển, đảo quê hương và chung tay giữ gìn biển sạch." | CAN_XAC_MINH (mô tả mục đích, chưa có nguồn) |
| | Tên tiếng Anh "Vietnam Sea and Islands Week" | CAN_XAC_MINH (chưa đối chiếu tên chính thức) |
| Ngày Đại dương Thế giới | Ngày **8/6** | Lấy từ đề bài |
| | "Một ngày để mọi người trên thế giới cùng nghĩ về đại dương và cách bảo vệ đại dương." | CAN_XAC_MINH |
| | Tên tiếng Anh "World Oceans Day" | CAN_XAC_MINH (đối chiếu cách viết chính thức) |

Không ghi năm bắt đầu, cơ quan tổ chức hay chủ đề từng năm.

#### 6. Bản tiếng Anh (luồng J tự viết – cần người duyệt)

Toàn bộ trường `"en"` của 2 chương, 2 nhân vật, 2 sự kiện và `src/data/i18n/en/story.json`. Tên loài tiếng Anh lấy theo `nameEn` trong species.json (spotted seahorse, fluted giant clam, green humphead parrotfish, crown-of-thorns starfish, green sea turtle, chocolate chip sea star, black sea cucumber, spinefoot). Tên vùng viết "Central / Northern / Southern Vietnam (waters)" – cần khớp với bản dịch tên vùng của luồng M (`theme.region.*.name`).

### Luồng M – Bản dịch tiếng Anh

_(gộp từ `docs/luong/NOI_DUNG_M.md`)_

Để agent chính gộp vào `docs/NOI_DUNG_CAN_XAC_MINH.md`. Chi tiết, danh sách từng loài và cách duyệt: **`docs/BAN_DICH_CAN_DUYET.md`**.

- **Toàn bộ bản dịch nội dung khoa học tiếng Anh chưa được người duyệt** (do AI dịch): 46 loài (`src/themes/bien-viet/i18n/en/species.json`, 265 trường), 4 hệ sinh thái (`ecosystems.json`), 18 thành tựu, mô tả 4 vùng biển và 3 tầng (`theme.json`). Mỗi mục loài/hệ sinh thái/thành tựu có `"_reviewed": false`.
- Ưu tiên duyệt: 15 cảnh báo nguy hiểm (`dangerNote`) và chuỗi sơ cứu `controls.danger.realLife`; 20 thông điệp bảo tồn (`conservation`, có một câu khẳng định pháp lý về mua bán sản phẩm đồi mồi); bản tiếng Anh của trang Quyền riêng tư và Thư gửi phụ huynh.
- Bản dịch không thêm kiến thức và giữ nguyên mọi số liệu (test tự động so các con số). Mọi điểm chưa chắc của bản gốc (10 loài `needsVerification`, Sách Đỏ "dự kiến", "cần tra lại Sách Đỏ" của trai tai tượng) vẫn còn nguyên trong bản dịch.
- Câu gốc tiếng Việt nên xem lại (được dịch sát, chưa sửa): `ca_den_long.ecoRole` ("mang theo carbon xuống đáy biển"), `ca_map_vay_den.funFact` (khái quát cho mọi cá mập), `ca_song_cham_nau.funFact` (khái quát cho mọi cá song). Xem `docs/BAN_DICH_CAN_DUYET.md` mục 4.

<!-- END CAC_LUONG_GD3 -->
