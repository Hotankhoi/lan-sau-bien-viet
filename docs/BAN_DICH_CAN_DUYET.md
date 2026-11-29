# Bản dịch tiếng Anh – cần người duyệt

> **Tình trạng: CHƯA DUYỆT.** Toàn bộ bản tiếng Anh trong game (giai đoạn 3, luồng M) do công cụ AI (Claude) dịch từ bản tiếng Việt, **chưa có người có chuyên môn kiểm tra**. Bản tiếng Việt là bản chính; khi hai bản khác nhau, theo bản tiếng Việt.
> Nguyên tắc đã theo: dịch trung thành, **không thêm kiến thức mới**, không đổi số liệu (test tự động kiểm tra mọi con số trong bản dịch trùng với bản gốc), chỗ bản gốc ghi "Đang cập nhật"/"cần tra lại" thì bản dịch giữ nguyên ý.

Xem bản tiếng Anh: mở **bản tiếng Anh riêng** `…/lan-sau-bien-viet/en/` (ví dụ `http://127.0.0.1:4173/lan-sau-bien-viet/en/` sau `npm run build && npm run preview`; khi đã đưa lên mạng: https://hotankhoi.github.io/lan-sau-bien-viet/en/), hoặc thêm `?lang=en` vào bản tiếng Việt.

## 1. Phạm vi đã dịch

| Nhóm | File | Số chuỗi | Có trường `_reviewed`? |
|---|---|---|---|
| Chuỗi giao diện (14 mảng) | `src/data/i18n/en/{about,backend,class,common,compare,controls,journal,lesson,pages,progress,settings,teacher,title,trust}.json` | 1282 | Không (khóa phải trùng bản `vi/`) – đánh dấu duyệt ở mục 6 |
| Vùng biển, tầng nước | `src/themes/bien-viet/i18n/en/theme.json` | 26 | Không – đánh dấu ở mục 6 |
| **Loài (nội dung khoa học)** | `src/themes/bien-viet/i18n/en/species.json` | 46 loài · 265 trường | **Có**, mỗi loài `"_reviewed": false` |
| **Hệ sinh thái** | `src/themes/bien-viet/i18n/en/ecosystems.json` | 4 hệ · 12 trường | **Có** |
| Thành tựu | `src/themes/bien-viet/i18n/en/achievements.json` | 18 · 36 trường | **Có** |

Trường đã dịch của loài: `visual` (mô tả hình cho người vẽ), `appearance` (nhận dạng), `description`, `funFact`, `ecoRole`, `dangerNote`, `conservation`. **Không dịch** `nameSci`, `id`, mã IUCN/độ hiếm/nguy hiểm. Tên hiển thị tiếng Anh của loài lấy từ trường `nameEn` sẵn có trong `species.json` (không có `nameVi` trong bản dịch); nếu người duyệt thấy `nameEn` nào sai, thêm `"nameVi": "<tên tiếng Anh đúng>"` vào mục của loài đó.

**Ngoài phạm vi luồng M, đã dịch ở bước sau:** bảng chữ trong code (luồng K, mục 7), cốt truyện/sự kiện (luồng J, mục 8), ngân hàng câu hỏi và bài kiểm tra trước/sau (mục 9). **Chưa dịch:** tài liệu giáo viên `docs/giao-vien/` (tài liệu cho giáo viên Việt Nam, không nằm trong game).

## 2. Thứ tự ưu tiên duyệt

1. **An toàn (ưu tiên cao nhất):** 15 trường `dangerNote` (bảng mục 3, cột "Cảnh báo"), chuỗi `controls.danger.realLife` (sơ cứu: rời nước, báo người lớn, gọi cấp cứu 115), `controls.onboarding.*`, `controls.tutorial.calm`. Sai ở đây có thể khiến người đọc hiểu sai mức nguy hiểm.
2. **Bảo tồn và pháp lý:** 20 trường `conservation` (có câu khẳng định về luật – rùa đồi mồi: "Buying or selling hawksbill products is against the law"; về bậc IUCN; về số liệu suy giảm), tên bậc IUCN (mục 5), trang **Quyền riêng tư** và **Thư gửi phụ huynh** (`trust.json` – cần người đọc kỹ để chắc chắn không đổi nghĩa cam kết dữ liệu; hai trang đã ghi rõ bản tiếng Anh chỉ để tham khảo).
3. **10 loài bản gốc đã đánh dấu `needsVerification`** (cột "Gốc cần kiểm chứng"): bản dịch thừa hưởng mọi điểm chưa chắc của bản gốc – duyệt bản tiếng Việt trước, rồi sửa bản tiếng Anh theo.
4. Các loài còn lại, 4 hệ sinh thái (`summary`, `threats`), mô tả vùng biển (`theme.json`).
5. Giao diện, thành tựu, huy hiệu, nhiệm vụ (ít rủi ro – chỉ cần người đọc tiếng Anh tốt soát văn phong).

## 3. Danh sách loài cần duyệt

Cột "Cảnh báo" = có `dangerNote`; "Bảo tồn" = có `conservation`; "Gốc cần kiểm chứng" = bản gốc có `needsVerification: true`; "Sách Đỏ" = `redBookVN: true` (dự kiến, đang chờ tra Sách Đỏ Việt Nam 2007). Cột "Đã duyệt" để người duyệt đánh dấu (đồng thời đổi `_reviewed` trong JSON).

| id | Tên tiếng Việt | Tên tiếng Anh (`nameEn`) | IUCN | Nguy hiểm | Cảnh báo | Bảo tồn | Gốc cần kiểm chứng | Sách Đỏ | Đã duyệt |
|---|---|---|---|---|---|---|---|---|---|
| `sa_sung` | Sá sùng | Peanut worm | NE | an_toan | – | – | – | – | ☐ |
| `sua_ro` | Sứa rô | Flame jellyfish | NE | can_than | có | – | – | – | ☐ |
| `ca_ngua_den` | Cá ngựa đen | Spotted seahorse | VU | an_toan | – | có | – | có | ☐ |
| `sam_bien` | Sam biển | Tri-spine horseshoe crab | EN | an_toan | – | có | – | có | ☐ |
| `bao_ngu_chin_lo` | Bào ngư chín lỗ | Variously coloured abalone | NE | an_toan | – | – | – | có | ☐ |
| `ca_heo_trang` | Cá heo trắng Trung Hoa | Indo-Pacific humpback dolphin | VU | an_toan | – | có | **có** | có | ☐ |
| `muc_ong` | Mực ống | Mitre squid | NE | an_toan | – | – | – | – | ☐ |
| `ca_duoi_bong` | Cá đuối bồng | Red stingray | NT | nguy_hiem | có | – | **có** | – | ☐ |
| `ca_song_cham_nau` | Cá song chấm nâu | Orange-spotted grouper | LC | an_toan | – | – | – | – | ☐ |
| `ca_khoang_co` | Cá khoang cổ (cá hề) | Clown anemonefish | LC | an_toan | – | – | – | – | ☐ |
| `sao_bien_gai` | Sao biển gai | Crown-of-thorns starfish | NE | nguy_hiem | có | – | – | – | ☐ |
| `ca_mao_tien` | Cá mao tiên | Red lionfish | LC | nguy_hiem | có | – | – | – | ☐ |
| `ca_mat_quy` | Cá mặt quỷ | Reef stonefish | LC | cuc_ky_nguy_hiem | có | – | – | – | ☐ |
| `oc_coi_dia_ly` | Ốc cối địa lý | Geography cone | LC | cuc_ky_nguy_hiem | có | – | – | – | ☐ |
| `trai_tai_tuong` | Trai tai tượng vảy | Fluted giant clam | NE | an_toan | – | có | **có** | có | ☐ |
| `bach_tuoc_dom_xanh` | Bạch tuộc đốm xanh | Blue-ringed octopus | NE | cuc_ky_nguy_hiem | có | – | **có** | – | ☐ |
| `ca_map_vay_den` | Cá mập vây đen | Blacktip reef shark | VU | can_than | có | có | – | – | ☐ |
| `rua_doi_moi` | Rùa đồi mồi | Hawksbill turtle | CR | an_toan | – | có | – | có | ☐ |
| `muc_nang` | Mực nang vằn | Pharaoh cuttlefish | NE | an_toan | – | – | – | – | ☐ |
| `ca_vet_dau_gu` | Cá vẹt đầu gù | Green humphead parrotfish | VU | an_toan | – | có | – | – | ☐ |
| `duoi_o_dom` | Cá đuối ó đốm | Ocellated eagle ray | VU | can_than | có | có | – | – | ☐ |
| `sao_bien_goi` | Sao biển gối | Chocolate chip sea star | NE | an_toan | – | có | – | – | ☐ |
| `hai_sam_den` | Hải sâm đen | Black sea cucumber | LC | an_toan | – | – | – | – | ☐ |
| `ca_dia` | Cá dìa | Orange-spotted spinefoot | LC | can_than | có | – | – | – | ☐ |
| `ran_bien_khoanh` | Rắn biển khoanh | Annulated sea snake | LC | cuc_ky_nguy_hiem | có | – | – | – | ☐ |
| `sua_hop` | Sứa hộp | Box jellyfish | NE | cuc_ky_nguy_hiem | có | – | **có** | – | ☐ |
| `rua_xanh` | Rùa xanh | Green sea turtle | EN | an_toan | – | có | – | có | ☐ |
| `ca_heo_irrawaddy` | Cá heo Irrawaddy | Irrawaddy dolphin | EN | an_toan | – | có | – | có | ☐ |
| `bo_bien` | Bò biển (Dugong) | Dugong | VU | an_toan | – | có | – | có | ☐ |
| `muc_la` | Mực lá | Bigfin reef squid | NE | an_toan | – | – | – | – | ☐ |
| `ca_thu_vach` | Cá thu vạch | Narrow-barred Spanish mackerel | NT | an_toan | – | có | – | – | ☐ |
| `ca_buom_chi` | Cá bướm chỉ | Threadfin butterflyfish | LC | an_toan | – | – | – | – | ☐ |
| `ca_napoleon` | Cá Napoleon | Humphead wrasse | EN | an_toan | – | có | – | – | ☐ |
| `ca_ngu_vay_vang` | Cá ngừ vây vàng | Yellowfin tuna | LC | an_toan | – | – | – | – | ☐ |
| `ca_co` | Cá cờ | Indo-Pacific sailfish | LC | can_than | có | – | – | – | ☐ |
| `duoi_manta` | Cá đuối manta | Giant oceanic manta ray | EN | an_toan | – | có | – | – | ☐ |
| `ca_map_dau_bua` | Cá mập đầu búa vây vòm | Scalloped hammerhead | CR | nguy_hiem | có | có | – | – | ☐ |
| `ca_nham_voi` | Cá nhám voi | Whale shark | EN | an_toan | – | có | – | – | ☐ |
| `ca_den_long` | Cá đèn lồng | Lanternfish | LC | an_toan | – | – | – | – | ☐ |
| `ca_riu_bien` | Cá rìu biển | Marine hatchetfish | LC | an_toan | – | – | – | – | ☐ |
| `ca_can_cau` | Cá cần câu biển sâu | Humpback anglerfish | LC | an_toan | – | – | – | – | ☐ |
| `bo_bien_khong_lo` | Bọ biển khổng lồ | Giant isopod | NE | an_toan | – | – | **có** | – | ☐ |
| `ca_map_sau_mang` | Cá mập sáu mang | Bluntnose sixgill shark | NT | can_than | có | – | **có** | – | ☐ |
| `rua_da` | Rùa da | Leatherback sea turtle | VU | an_toan | – | có | **có** | có | ☐ |
| `oc_anh_vu` | Ốc anh vũ | Chambered nautilus | NE | an_toan | – | có | **có** | có | ☐ |
| `hai_sam_vu` | Hải sâm vú | Black teatfish | EN | an_toan | – | có | **có** | có | ☐ |

Hệ sinh thái (`ecosystems.json`): ☐ `ran_san_ho` (Coral reef) · ☐ `co_bien` (Seagrass meadow) · ☐ `bien_khoi` (Open ocean) · ☐ `bien_sau` (Deep sea).

## 4. Điểm cụ thể người duyệt nên xem

Các chỗ dưới đây là **lựa chọn của người dịch** hoặc **câu bản gốc có thể cần xem lại** – chỉ là gợi ý để kiểm tra, không phải kết luận khoa học.

| Chỗ | Bản dịch hiện tại | Vì sao cần xem |
|---|---|---|
| `ca_den_long.ecoRole` | "…carrying carbon down to the seabed" | Dịch sát bản gốc ("mang theo carbon xuống đáy biển"). Người duyệt nên kiểm tra lại câu gốc: có thể chính xác hơn nếu nói "xuống tầng nước sâu". Nếu sửa bản tiếng Việt thì sửa cả hai. |
| `ca_map_vay_den.funFact` | "Sharks have to keep swimming so that water flows over their gills…" | Dịch sát bản gốc (nói chung cho "cá mập"); kiểm tra lại câu gốc có cần giới hạn "nhiều loài cá mập" không. |
| `rua_doi_moi.conservation` | "Buying or selling hawksbill products is against the law." | Câu khẳng định pháp lý – nên có người đối chiếu văn bản luật (giữ nguyên ý gốc, không ghi tên luật vì bản gốc không ghi). |
| `trai_tai_tuong.conservation` | "The status shown here needs to be checked again against the Vietnam Red Data Book." | Giữ nguyên ghi chú "cần tra lại" của bản gốc. |
| `ca_song_cham_nau.funFact` | "Groupers are all born female; as they grow, some of them change sex…" | Bản gốc nói chung cho "cá song"; kiểm tra thuật ngữ (protogynous hermaphroditism). |
| `muc_la.ecoRole` | "…if it is harvested sustainably" | "khai thác hợp lý" dịch là "sustainably" – xem có hợp ý không. |
| `sa_sung` | "peanut worm" | Tên tiếng Anh chung của ngành Sipuncula; giữ theo `nameEn`. |
| `sam_bien.visual/appearance` | "abdominal shell" (mai bụng/mai sau) | Thuật ngữ chuyên môn: opisthosoma. Có thể giữ cách nói dễ hiểu cho học sinh. |
| `sua_ro.visual` | "oral arms", "extra filaments" (tay miệng, sợi phụ) | Kiểm tra thuật ngữ. |
| `controls.danger.realLife` | "…call emergency services (115 in Vietnam)" | Thêm "(115 in Vietnam)" để người đọc nước ngoài hiểu số 115 là số cấp cứu ở Việt Nam – đúng ý gốc, xem có cần sửa không. |
| `theme.json` | "Gulf of Tonkin" (Vịnh Bắc Bộ), "East Sea" (Biển Đông) | Chọn tên tiếng Anh thông dụng cho hai vùng nước lớn (xem mục 5); địa danh nhỏ giữ tiếng Việt có dấu. Nhóm có thể đổi sang "Bắc Bộ Gulf" nếu muốn. |
| Tên game | "Lặn Sâu" giữ nguyên; phụ đề "Vietnam Sea Field Journal" | Tên thương hiệu không dịch; nhóm có thể đặt tên tiếng Anh chính thức sau. |

## 5. Bảng thuật ngữ (Việt → Anh)

| Tiếng Việt | Tiếng Anh dùng trong game | Ghi chú |
|---|---|---|
| Lặn Sâu: Sổ tay Biển Việt | Lặn Sâu: Vietnam Sea Field Journal | Tên game giữ "Lặn Sâu" |
| Sổ tay (Sổ tay Biển Việt) | Field Journal (Vietnam Sea Field Journal) | Nút cảm ứng ngắn: "Journal" |
| Điểm Xanh | Green Points | Viết hoa như danh từ riêng |
| Điểm Nghiên cứu | Research Points | |
| Cửa hàng Xanh | Green Shop | |
| ghi nhận (loài) | record (a species) | "NEW SPECIES RECORDED" |
| lượt lặn | dive | |
| Tầng 1 – Nắng / Tầng 2 – Chạng vạng / Tầng 3 – Vực thẳm | Zone 1 – Sunlight / Zone 2 – Twilight / Zone 3 – Abyss | "Tầng nước", "tầng độ sâu" → depth zone; nút lặn nhanh "T1" → "Z1" |
| vùng biển | sea region | |
| Vịnh Bắc Bộ | Gulf of Tonkin | Nhãn ngắn: North |
| Biển miền Trung | Central Vietnam Sea | Nhãn ngắn: Central |
| Biển miền Nam | Southern Vietnam Sea | Nhãn ngắn: South |
| Vùng khơi xa (Hoàng Sa – Trường Sa) | Offshore Waters (Hoàng Sa – Trường Sa) | Nhãn ngắn: Offshore |
| Biển Đông | East Sea | |
| Rạn san hô / Thảm cỏ biển / Biển khơi / Biển sâu | Coral reef / Seagrass meadow / Open ocean / Deep sea | |
| rạn san hô vòng | coral atoll | |
| hệ sinh thái | ecosystem | |
| Ít lo ngại (LC) | Least Concern (LC) | Tên chuẩn IUCN (bảng chữ `IUCN_INFO` ở `src/data/types.ts` do luồng K chuyển sang i18n – nên dùng đúng các tên này) |
| Sắp bị đe dọa (NT) | Near Threatened (NT) | |
| Sẽ nguy cấp (VU) | Vulnerable (VU) | |
| Nguy cấp (EN) | Endangered (EN) | |
| Cực kỳ nguy cấp (CR) | Critically Endangered (CR) | |
| Chưa đánh giá (NE) | Not Evaluated (NE) | |
| Sách Đỏ Việt Nam (Sách Đỏ VN) | Vietnam Red Data Book (VN Red Data Book) | |
| Cần bảo vệ / loài cần được bảo vệ | Needs protection / species in need of protection | |
| thẩm định / đang chờ thẩm định | (expert) review / awaiting expert review | |
| kiểm chứng | verify / verification | |
| Đang cập nhật | Being updated | |
| Nguồn và thẩm định | Sources & Review | |
| Kê khai AI | AI Disclosure | |
| Nguồn ảnh | Photo Credits | |
| huy hiệu / thành tựu / nhiệm vụ | badge / achievement / mission | |
| chuỗi ngày chơi | play streak | |
| Quét sinh học / Máy quét sinh học | Bio-scan / Bio-scanner | |
| Đèn lặn | Dive light | |
| Nổi lên / Tăng tốc / Chụp | Surface / Sprint / Shoot | |
| Chế độ lớp học | Classroom mode | |
| Tạo tiết học / tiết học | Create a lesson / lesson | |
| Chế độ chiếu chung | Projector mode | |
| Lớp của em | My class | |
| Trang giáo viên | Teacher page | |
| mã lớp / biệt danh | class code / nickname | |
| đề / bài về nhà | quiz / homework | |
| câu dẫn | question stem | |
| Nhận biết / Thông hiểu / Vận dụng | Recognition / Comprehension / Application | Mức độ nhận thức |
| Trắc nghiệm 4 lựa chọn / Đúng/Sai 4 ý / Trả lời ngắn | Multiple choice (4 options) / True/False (4 statements) / Short answer | |
| Mục tiêu chung của lớp | Class goal | |
| Bảng xếp hạng giữa các lớp | Class leaderboard | |
| lời cổ vũ | cheer | |
| Chứng nhận Nhà nghiên cứu biển nhí | Junior Marine Researcher Certificate | |
| thách đấu | challenge / dare | |
| loài bí ẩn | mystery species | |
| Sao lưu / Khôi phục / mã sao lưu | Back up / Restore / backup code | |
| Bài kiểm tra trước/sau | Pre-test / Post-test | |
| Xuất dữ liệu thử nghiệm | Export trial data | |
| Quyền riêng tư / Thư gửi phụ huynh | Privacy / Letter to parents | |
| loài chỉ thị | indicator species | |
| kẻ săn mồi đầu bảng | apex predator | |
| sinh vật phù du | plankton | |
| giáp xác | crustaceans | |

Địa danh giữ tiếng Việt có dấu: Hạ Long, Côn Đảo, Phú Quốc, Hoàng Sa, Trường Sa, Quan Lạn, Vân Đồn, Quảng Ninh, Bạch Long Vĩ, Cô Tô, Kiên Giang (danh sách này cũng là danh sách "tên riêng cho phép" trong test – thêm địa danh mới thì thêm vào `ALLOWED_VI_NAMES` trong `src/data/i18n/i18n-en.test.ts`).

## 6. Cách duyệt

1. Mở game với `?lang=en`, đọc từng loài trong Sổ tay (thẻ nhanh + "Read more"), đối chiếu với bản tiếng Việt (`?lang=vi`) hoặc trực tiếp hai file `src/themes/bien-viet/species.json` (gốc) và `src/themes/bien-viet/i18n/en/species.json` (bản dịch).
2. Sửa bản dịch ngay trong file JSON tiếng Anh. Không đổi khóa (`id` loài, tên trường). Giữ nguyên mọi con số, tham số dạng `{n}`, `{name}` và emoji.
3. Duyệt xong một mục thì đổi `"_reviewed": false` thành `"_reviewed": true` (loài, hệ sinh thái, thành tựu) và đánh dấu ☑ ở bảng mục 3. Chuỗi giao diện và `theme.json` không có trường này: ghi tên người duyệt + ngày vào bảng dưới.
4. Nếu phát hiện **bản gốc tiếng Việt** sai: sửa bản tiếng Việt trước (theo quy trình kiểm chứng nội dung, `docs/NOI_DUNG_CAN_XAC_MINH.md`), rồi sửa bản tiếng Anh theo.
5. Chạy `npx vitest run src/data/i18n/i18n-en.test.ts` – test báo nếu thiếu khóa, sai tham số, lệch số liệu hoặc còn sót chữ tiếng Việt.
6. Khi người duyệt đồng ý ghi tên, thêm vào `src/themes/bien-viet/reviewers.json` như với bản tiếng Việt.

| Phần | Người duyệt | Ngày | Ghi chú |
|---|---|---|---|
| Nội dung loài (an toàn – `dangerNote`) | | | |
| Nội dung loài (bảo tồn – `conservation`) | | | |
| Nội dung loài (còn lại) | | | |
| Hệ sinh thái, vùng biển | | | |
| Quyền riêng tư, thư phụ huynh (`trust.json`) | | | |
| Giao diện còn lại | | | |

<!-- BEGIN GD3_KJ -->

## 7. Chữ giao diện chuyển ra i18n ở giai đoạn 3 (luồng K)

_(gộp từ `docs/luong/BAN_DICH_CAN_DUYET_K.md`)_

Bản dịch do AI viết (luồng K), chưa có người duyệt. Agent chính gộp vào `docs/BAN_DICH_CAN_DUYET.md` (file của luồng M). Bản tiếng Việt gốc giữ nguyên, không thêm số liệu mới – chỉ dịch đúng câu đã có trong game.

### Nội dung khoa học / an toàn (ưu tiên duyệt)

| Khóa (`src/data/i18n/en/…`) | Nội dung | Điểm cần người duyệt xem |
|---|---|---|
| `info.iucn.{LC,NT,VU,EN,CR,NE}.name/text` | Tên bậc IUCN + giải thích | Tên bậc theo thuật ngữ chính thức IUCN (Least Concern, Near Threatened, Vulnerable, Endangered, Critically Endangered, Not Evaluated); lời giải thích dịch sát bản Việt |
| `info.redbook` | Giải thích Sách Đỏ Việt Nam ("bản gần nhất xuất bản năm 2007") | Tên tiếng Anh "Vietnam Red Data Book"; năm 2007 giữ nguyên từ bản Việt (chưa kiểm lại nguồn) |
| `info.conservationFallback` | Lời nhắc bảo tồn mặc định | – |
| `info.behavior.*` | Gợi ý tìm loài theo hành vi | Lời chơi game, không phải dữ kiện |
| `info.danger.*`, `info.rarity.*` | Safe / Caution / Dangerous / Extremely dangerous; Common / Uncommon / Rare / Legendary | – |
| `gear.sub.science` | Áp suất ở 200 m ≈ 21 atm, thợ lặn giải trí ≈ 30–40 m, tàu lặn vỏ chịu áp lực | Số liệu giữ nguyên bản Việt |
| `app.tip.1–5` | Mẹo khi tải lượt lặn (ánh sáng đỏ bị hấp thụ trước, +1 atm mỗi 10 m, san hô hồi phục hàng chục năm, nhựa tồn tại hàng trăm năm) | Số liệu giữ nguyên bản Việt |
| `classroom.q.safety*`, `classroom.q.dangerNone` | Câu hỏi an toàn khi bị sinh vật biển chích/đốt; số cấp cứu **115** (Việt Nam) | Giữ số 115 vì người chơi ở Việt Nam |
| `classroom.setup.step1–4` | Hướng dẫn giáo viên dùng Chế độ lớp học | – |

### Địa danh trên bản đồ (`app.vnmap.*`)

"Hoang Sa Archipelago", "Truong Sa Archipelago", "(Viet Nam)", "EAST SEA", "Gulf of Tonkin", "VIET NAM", "Ha Noi", "Da Nang", "Ho Chi Minh City", "Phu Quoc", "Con Dao", la bàn "N".
Cần người duyệt xác nhận cách gọi tiếng Anh theo quy ước chính thức của Việt Nam (đặc biệt tên hai quần đảo, Biển Đông = East Sea, "Gulf of Tonkin" hay "Bac Bo Gulf").

### Giao diện (không phải nội dung khoa học)

`app.*` (tổng kết, tạm dừng, bản đồ, nâng cấp, thành tựu), `classroom.quiz/result.*`, `tools.*`, `gear.*.name/desc`, `gear.lock.*`, `meta.*`. Thuật ngữ thống nhất với bản dịch của M (đã gộp vào phase-3): "Field Journal" (Sổ tay), "Research Points" (Điểm Nghiên cứu), "Green Points" (Điểm Xanh), "Zone" (Tầng – tên tầng của chủ đề là "Zone 1 – Sunlight / Zone 2 – Twilight / Zone 3 – Abyss"), "record" (ghi nhận), tên bậc IUCN chính thức, "Vietnam Red Data Book", "extremely dangerous"; chính tả Anh-Anh (specialised…). Tên riêng tàu "Hải Âu" giữ nguyên.

## 8. Cốt truyện theo chương và sự kiện theo lịch (luồng J)

- Chữ nội dung nằm ngay trong JSON dạng `{ "vi": "…", "en": "…" }`: `src/themes/bien-viet/story/chapters/*.json` (2 chương), `src/themes/bien-viet/story/characters.json` (2 nhân vật hư cấu), `src/themes/bien-viet/events.json` (2 sự kiện). Chữ giao diện Nhật ký: `src/data/i18n/en/story.json`.
- Bản tiếng Anh do AI dịch sát bản Việt, mọi chương/sự kiện đang `"reviewed": false`, `"scienceStatus": "CAN_XAC_MINH"`. Câu khoa học cần kiểm chứng (cả hai thứ tiếng) liệt kê ở `docs/NOI_DUNG_CAN_XAC_MINH.md` mục "Luồng J".
- Khi gộp, agent chính đã thống nhất tên vùng/tầng trong bản tiếng Anh của chương với giao diện: "Central Vietnam Sea", "Southern Vietnam Sea", "Gulf of Tonkin", "Zone 1/2" (trước đó viết "off Central Vietnam", "Northern Vietnam waters", "tier 2").
- Tên hai sự kiện: "Vietnam Sea and Islands Week" (Tuần lễ Biển và Hải đảo Việt Nam), "World Oceans Day" (Ngày Đại dương Thế giới) – người duyệt kiểm tên gọi chính thức.

## 9. Bản tiếng Anh riêng `/en/`, ngân hàng câu hỏi, file tải về (sau giai đoạn 3)

- **Địa chỉ riêng** `…/lan-sau-bien-viet/en/` (file `dist/en/index.html` + `en/manifest.webmanifest` sinh lúc build – `scripts/en-edition.ts`): mở là tiếng Anh, tên ứng dụng "Deep Dive: Vietnam Sea Field Journal". Nút VI/EN chuyển giữa hai địa chỉ; chung một bộ lưu.
- **Tên game tiếng Anh**: "Deep Dive" (logo "DEEP DIVE", dòng nhỏ trên logo giữ tên gốc "Lặn Sâu · Educational game"; giấy chứng nhận "DEEP DIVE: VIETNAM SEA FIELD JOURNAL"). Người duyệt có thể đổi trong `src/data/i18n/en/{title,meta,class}.json`.
- **Tên loài tiếng Anh** (`nameEn` trong `species.json`) viết hoa đầu mỗi từ theo kiểu FishBase/IUCN ("Spotted Seahorse", "Crown-of-thorns Starfish").
- **Địa danh** trong chữ tiếng Anh viết không dấu như trên bản đồ (Ha Long Bay, Con Dao, Phu Quoc, Hoang Sa/Truong Sa); tên tàu "Hải Âu" giữ nguyên, kèm nghĩa "(Seagull)".
- **Ngân hàng 278 câu** và **10 câu kiểm tra trước/sau**: bản tiếng Anh `src/themes/bien-viet/questions.en.json`, `prepost-questions.en.json`, **sinh bằng script** (`npm run questions:en`, mã ở `scripts/questions/en*.ts`) từ chính bản dịch loài/hệ sinh thái/mẫu câu ở trên – không viết tay từng câu, nên sửa bản dịch loài rồi chạy lại script là câu hỏi theo. Phần viết tay trong script (cần duyệt): các tình huống "giúp hệ sinh thái" (`HELP_EN`), lựa chọn mua bán (`BUY_RIGHT_EN`, `BUY_WRONG_EN`), gợi ý hành vi, câu an toàn Đúng/Sai. Đáp án đúng, thứ tự lựa chọn, Đúng/Sai từng ý **giữ nguyên** bản Việt (test kiểm). Câu trả lời ngắn: chấp nhận cả đáp án tiếng Anh lẫn tiếng Việt, chỉ hiện đáp án tiếng Anh. Câu giáo viên tự soạn / nhập CSV giữ nguyên chữ giáo viên viết.
- **File CSV** khi dùng tiếng Anh: file mẫu câu hỏi `question-template.csv` (cột `type, level, question, A–D, answer, explanation, species_id`; mức độ `recall / understand / apply`; Đúng/Sai `T/F` – nhập lại được, và vẫn nhận cột/mức độ tiếng Việt), file kết quả `deep-dive-results-….csv` (tiêu đề cột tiếng Anh). File của bản tiếng Việt **không đổi**. File CSV thử nghiệm của nhóm nghiên cứu (`?research=1`) giữ tiếng Việt.
- **Tên file tải về** khi dùng tiếng Anh: `deep-dive-backup-….txt`, `deep-dive-certificate-….png`, `deep-dive-<loài>.png`.
- **Thông báo lỗi máy chủ lớp học**: người dùng chỉ thấy câu đã dịch theo mã lỗi (`backend.error.*`); phần chi tiết tiếng Việt trong `src/services/*` chỉ dùng để ghi nhật ký, không hiện ra.
- **Giữ tiếng Việt có chủ đích** (kiểm bằng `EN_AUDIT=1 npx playwright test tests/e2e/en-audit.spec.ts` – đi qua mọi màn ở chế độ tiếng Anh, gom chữ còn dấu tiếng Việt): "Lặn Sâu" trên logo, nút "Tiếng Việt", "Ngôn ngữ" trong nhãn "Language (Ngôn ngữ)", "Hải Âu", "Sách Đỏ Việt Nam" (kèm bản dịch). Tài liệu `docs/giao-vien/` chưa dịch.

<!-- END GD3_KJ -->
