BẢN NHÁP – CẦN GIÁO VIÊN BỘ MÔN DUYỆT

# Bài kiểm tra trước/sau – 10 câu và đáp án

*(Tài liệu sinh tự động từ `src/themes/bien-viet/prepost-questions.json` bằng `npx tsx scripts/prepost/build-prepost.ts --doc`. Không phát cho học sinh trước khi làm bài.)*

- Học sinh mở `…/lan-sau-bien-viet/?mode=pretest` (trước khi chơi lần đầu) và `…/?mode=posttest` (sau đợt chơi), **trên cùng một máy**. Không ghi tên.
- Hai bài có **cùng 10 câu**; thứ tự câu và thứ tự đáp án trong game được xáo khác nhau giữa bài trước và bài sau (mọi học sinh cùng một bài thấy cùng thứ tự). Thứ tự A–D dưới đây là thứ tự trong file dữ liệu, **không phải** thứ tự học sinh thấy.
- Trong lúc làm bài game không báo đúng/sai; cuối bài chỉ hiện điểm. Kết quả xuất ra CSV ở màn `?research=1` → "📊 Xuất dữ liệu thử nghiệm".
- Câu hỏi được **sinh tự động** từ dữ liệu loài bằng các mẫu câu của Chế độ lớp học (`reviewed: false`). Giáo viên duyệt từng câu: sửa trực tiếp file JSON (giữ nguyên `id`), rồi đặt `"reviewed": true`. Nên duyệt xong **trước** đợt thử nghiệm và không sửa giữa chừng, để bài trước và bài sau so sánh được.

## Câu 1 – Nhận biết loài qua hình – Rùa đồi mồi (Biển miền Trung)

Mã câu: `pp-name-rua_doi_moi` · Đã duyệt: **chưa** · Có hình minh họa loài

**Đây là loài sinh vật nào?**

- A. Cá vẹt đầu gù
- B. Cá đuối ó đốm
- C. Sao biển gai
- D. Rùa đồi mồi **← đáp án đúng**

*Giải thích (hiện trong dữ liệu):* Đây là Rùa đồi mồi (Eretmochelys imbricata). Sống quanh rạn san hô, ăn bọt biển, giúp san hô có chỗ phát triển.

- [ ] Giáo viên đã duyệt câu này · Góp ý: ……………………………………

## Câu 2 – Nhận biết loài qua hình – Cá cờ (Vùng khơi xa)

Mã câu: `pp-name-ca_co` · Đã duyệt: **chưa** · Có hình minh họa loài

**Đây là loài sinh vật nào?**

- A. Cá mập sáu mang
- B. Bọ biển khổng lồ
- C. Cá cờ **← đáp án đúng**
- D. Cá cần câu biển sâu

*Giải thích (hiện trong dữ liệu):* Đây là Cá cờ (Istiophorus platypterus). Thợ săn đại dương, dựng vây buồm để dồn đàn cá mồi.

- [ ] Giáo viên đã duyệt câu này · Góp ý: ……………………………………

## Câu 3 – Mức độ nguy hiểm – Sứa rô (Vịnh Bắc Bộ)

Mã câu: `pp-danger-sua_ro` · Đã duyệt: **chưa** · Có hình minh họa loài

**Khi gặp Sứa rô dưới biển, mức độ nguy hiểm với con người là gì?**

- A. Cực kỳ nguy hiểm
- B. An toàn
- C. Nguy hiểm
- D. Cẩn thận **← đáp án đúng**

*Giải thích (hiện trong dữ liệu):* Sứa rô: Cẩn thận. Tế bào châm trên tay miệng có thể gây ngứa rát da.

- [ ] Giáo viên đã duyệt câu này · Góp ý: ……………………………………

## Câu 4 – Mức độ nguy hiểm – Cá mao tiên (Biển miền Trung)

Mã câu: `pp-danger-ca_mao_tien` · Đã duyệt: **chưa** · Có hình minh họa loài

**Khi gặp Cá mao tiên dưới biển, mức độ nguy hiểm với con người là gì?**

- A. Cực kỳ nguy hiểm
- B. An toàn
- C. Nguy hiểm **← đáp án đúng**
- D. Cẩn thận

*Giải thích (hiện trong dữ liệu):* Cá mao tiên: Nguy hiểm. Gai vây lưng, vây bụng và vây hậu môn có nọc độc gây đau dữ dội.

- [ ] Giáo viên đã duyệt câu này · Góp ý: ……………………………………

## Câu 5 – Tình trạng bảo tồn IUCN – Cá mập vây đen (Biển miền Trung)

Mã câu: `pp-iucn-ca_map_vay_den` · Đã duyệt: **chưa** · Có hình minh họa loài

**Theo Sách Đỏ IUCN, tình trạng bảo tồn của Cá mập vây đen là gì?**

- A. Cực kỳ nguy cấp (CR)
- B. Sắp bị đe dọa (NT)
- C. Sẽ nguy cấp (VU) **← đáp án đúng**
- D. Nguy cấp (EN)

*Giải thích (hiện trong dữ liệu):* Sẽ nguy cấp (VU): Loài đối mặt nguy cơ tuyệt chủng cao ngoài tự nhiên. Số lượng đang giảm hoặc vùng sống bị thu hẹp. Bị đánh bắt lấy vây. Mỗi rạn san hô khỏe đều cần cá mập để giữ cân bằng sinh thái.

- [ ] Giáo viên đã duyệt câu này · Góp ý: ……………………………………

## Câu 6 – Tình trạng bảo tồn IUCN – Rùa xanh (Biển miền Nam)

Mã câu: `pp-iucn-rua_xanh` · Đã duyệt: **chưa** · Có hình minh họa loài

**Theo Sách Đỏ IUCN, tình trạng bảo tồn của Rùa xanh là gì?**

- A. Cực kỳ nguy cấp (CR)
- B. Sắp bị đe dọa (NT)
- C. Nguy cấp (EN) **← đáp án đúng**
- D. Ít lo ngại (LC)

*Giải thích (hiện trong dữ liệu):* Nguy cấp (EN): Loài đối mặt nguy cơ tuyệt chủng rất cao ngoài tự nhiên. Cần hành động bảo tồn khẩn cấp. Rác nhựa (túi nilon trông giống sứa), lưới đánh cá và trộm trứng là mối đe dọa lớn nhất.

- [ ] Giáo viên đã duyệt câu này · Góp ý: ……………………………………

## Câu 7 – "Bạn có biết?" – Cá bướm chỉ (Vùng khơi xa)

Mã câu: `pp-fact-ca_buom_chi` · Đã duyệt: **chưa** · Có hình minh họa loài

**Điều nào sau đây đúng về Cá bướm chỉ?**

- A. Napoleon là một trong số ít loài dám ăn sao biển gai và cá nóc độc, giúp bảo vệ rạn san hô.
- B. Hoa văn đốm trên lưng mỗi con là duy nhất, như dấu vân tay.
- C. Dải đen che mắt và đốm đen giả trên vây khiến kẻ săn mồi nhầm đầu và đuôi. **← đáp án đúng**
- D. Ánh sáng ở đầu cần câu do vi khuẩn phát quang sống cộng sinh tạo ra. Cá cần câu có thể nuốt con mồi to gần bằng mình.

*Giải thích (hiện trong dữ liệu):* Bạn có biết? Dải đen che mắt và đốm đen giả trên vây khiến kẻ săn mồi nhầm đầu và đuôi.

- [ ] Giáo viên đã duyệt câu này · Góp ý: ……………………………………

## Câu 8 – Cách tìm / quan sát – Rắn biển khoanh (Biển miền Nam)

Mã câu: `pp-behavior-ran_bien_khoanh` · Đã duyệt: **chưa** · Có hình minh họa loài

**Muốn tìm và chụp được Rắn biển khoanh, cách nào phù hợp nhất?**

- A. Bơi lượn quanh rạn – kiên nhẫn quan sát. **← đáp án đúng**
- B. Thường nằm yên trên đáy hoặc bám đá – hãy nhìn kỹ dưới chân.
- C. Sống vùi trong cát ở vùng đáy – lại gần chậm rãi để nó nhô lên.
- D. Lướt qua rất nhanh rồi biến mất – chuẩn bị máy ảnh sẵn.

*Giải thích (hiện trong dữ liệu):* Rắn biển khoanh: Bơi lượn quanh rạn – kiên nhẫn quan sát.

- [ ] Giáo viên đã duyệt câu này · Góp ý: ……………………………………

## Câu 9 – Vùng sống (trong game) – Sam biển (Vịnh Bắc Bộ)

Mã câu: `pp-habitat-sam_bien` · Đã duyệt: **chưa** · Có hình minh họa loài

**Trong game, Sam biển sống ở vùng biển nào?**

- A. Biển miền Nam
- B. Biển miền Trung
- C. Vịnh Bắc Bộ **← đáp án đúng**
- D. Vùng khơi xa

*Giải thích (hiện trong dữ liệu):* Sam biển được ghi nhận ở Vịnh Bắc Bộ, Tầng 1 – Nắng (0–30 m).

- [ ] Giáo viên đã duyệt câu này · Góp ý: ……………………………………

## Câu 10 – Kỹ năng an toàn

Mã câu: `pp-safety` · Đã duyệt: **chưa**

**Ngoài đời thật, nếu bị sinh vật biển chích hoặc đốt, em nên làm gì?**

- A. Tiếp tục bơi cho quen rồi sẽ hết đau
- B. Bắt con vật đó mang về để mọi người xem
- C. Tự nặn vết thương rồi giấu không cho ai biết
- D. Lên bờ ngay, báo người lớn và gọi cấp cứu 115 **← đáp án đúng**

*Giải thích (hiện trong dữ liệu):* Ngoài đời thật: tuyệt đối không chạm vào sinh vật biển. Nếu bị chích/đốt, lên bờ ngay, báo người lớn và gọi cấp cứu 115.

- [ ] Giáo viên đã duyệt câu này · Góp ý: ……………………………………
