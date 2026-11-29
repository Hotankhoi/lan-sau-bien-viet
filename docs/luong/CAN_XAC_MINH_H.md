# Cần xác minh – Luồng H (ngân hàng câu hỏi)

Mọi câu trong `src/data/questions.json` do script `scripts/questions/` **sinh tự động** từ dữ liệu có sẵn của game (`src/data/species.json`, `src/data/ecosystems.json`, chữ an toàn trong `src/systems/Quiz.ts` và `src/data/i18n/vi/controls.json`). Không có kiến thức mới; mọi câu `reviewed: false` và hiện nhãn **"Câu tự động – chờ giáo viên duyệt"** cho tới khi giáo viên bộ môn duyệt.

## 1. Những gì KHÔNG dùng để sinh câu

- **10 loài `needsVerification: true`** (không làm câu hỏi, không làm đáp án nhiễu): `ca_heo_trang` (Cá heo trắng Trung Hoa), `ca_duoi_bong` (Cá đuối bồng), `trai_tai_tuong` (Trai tai tượng vảy), `bach_tuoc_dom_xanh` (Bạch tuộc đốm xanh), `sua_hop` (Sứa hộp), `bo_bien_khong_lo` (Bọ biển khổng lồ), `ca_map_sau_mang` (Cá mập sáu mang), `rua_da` (Rùa da), `oc_anh_vu` (Ốc anh vũ), `hai_sam_vu` (Hải sâm vú).
- Trường **`redBookVN`** (Sách Đỏ Việt Nam – giá trị còn "dự kiến", đội dự án cần kiểm chứng) và mọi chuỗi `CAN_XAC_MINH` – test `scripts/questions/generate.test.ts` chặn.
- `activeTime` (chưa có dữ liệu).

## 2. Cần giáo viên bộ môn kiểm tra (toàn ngân hàng)

1. **Bậc IUCN** (`q_iucn_*`, `q_iucncode_*`, `q_tf_iucn_*`, `q_buy_*`): lấy từ trường `iucn` của `species.json`. Danh sách Đỏ IUCN được cập nhật định kỳ – cần đối chiếu lại với bản hiện hành trước khi giao đề.
2. **Mức nguy hiểm** (`q_danger_*`, `q_tf_danger_*`): là thang 4 mức **của game** (an toàn / cần thận trọng / nguy hiểm / cực kỳ nguy hiểm), không phải phân loại khoa học chính thức. Câu dẫn có ghi "theo Sổ tay".
3. **Hệ sinh thái** (`q_eco_*`, `q_threat_*`, `q_ecosum_*`): "được xếp vào" là cách xếp của game (mỗi loài một hệ sinh thái chính); ngoài đời nhiều loài sống ở nhiều hệ sinh thái.
4. **Câu Đúng/Sai về loài** (`q_tf_<loài>`): mệnh đề đúng trích nguyên văn từ mô tả/vai trò/"Bạn có biết?"; mệnh đề sai lấy từ loài khác nhóm – cần đọc lại để chắc mệnh đề "sai" không vô tình cũng đúng với loài được hỏi.
5. **Đáp án nhiễu** của câu nhận dạng/vai trò/"Bạn có biết?" lấy nguyên văn từ loài **khác nhóm** và không nhắc tên loài được hỏi (test kiểm tra) – vẫn nên đọc lại.

## 3. Câu vận dụng (tình huống) – 44 câu, cần duyệt từng câu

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

## 4. Câu nhập từ CSV / câu giáo viên tự soạn

Không nằm trong ngân hàng chung, chỉ lưu trong đề của lớp (`QuizDoc.customQuestions`). Câu nhập CSV có nhãn "Câu nhập từ file – chờ giáo viên duyệt" cho tới khi giáo viên bấm "Đánh dấu đã duyệt"; nội dung do giáo viên chịu trách nhiệm.
