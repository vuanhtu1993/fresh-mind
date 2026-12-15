# Sổ Nguồn Bản Quyền & Quy Chuẩn Biên Tập Dữ Liệu (Data Sources & Provenance)

Tài liệu này quy định các nguồn nội dung hợp lệ, nguyên tắc loại trừ bản quyền và tiêu chuẩn biên tập cho bộ dữ liệu `extension/data/quotes.json` của **FreshMind** (tuân thủ ràng buộc **C-03** và **AC-01.3**).

---

## 1. Danh mục nguồn đã phê duyệt (Approved Sources)

Chỉ các tác phẩm thuộc **Public Domain** (`public-domain`), hoặc được phát hành theo giấy phép mở **`CC0`** / **`CC-BY-4.0`** mới được phép đưa vào bộ dữ liệu.

| Nhóm chủ đề | Tác giả / Tác phẩm đại diện | `type` & `lang` | `license` hợp lệ | Ghi chú đối chiếu |
| :--- | :--- | :--- | :--- | :--- |
| **Triết học phương Đông & Thiền định (Eastern Philosophy & Zen)** | Lão Tử (*Đạo Đức Kinh*), Trang Tử (*Nam Hoa Kinh*), *Kinh Pháp Cú* (*Dhammapada* — bản dịch cổ / public domain), Khổng Tử (*Luận Ngữ*), Huệ Năng (*Pháp Bảo Đàn Kinh* — bản cổ) | `QUOTE` (`vi`, `en`) | `public-domain` | Chỉ dùng bản dịch hết bản quyền hoặc bản chuyển ngữ tự biên tập gắn `CC0`. |
| **Thiền học & Văn học cổ Việt Nam** | Trần Nhân Tông (*Cư Trần Lạc Đạo Phú*), Nguyễn Bỉnh Khiêm (*Bạch Vân Quốc Ngữ Thi*), Nguyễn Trãi (*Quốc Âm Thi Tập*), Huyền Quang | `QUOTE` (`vi`) | `public-domain` | Ghi rõ tên tác giả và tác phẩm gốc trong `source`. |
| **Triết học Khắc kỷ & Chiêm nghiệm phương Tây (Western Stoic & Contemplative)** | Marcus Aurelius (*Meditations* — bản dịch George Long 1862), Seneca (*Moral Letters to Lucilius* — Richard M. Gummere 1917–1925; *On the Shortness of Life* — Aubrey Stewart 1889), Epictetus (*Enchiridion* — Elizabeth Carter 1758; *Discourses* / *Fragments* — George Long 1877), Henry David Thoreau (*Walden* 1854, *Walking* 1862), Ralph Waldo Emerson (*Nature* 1836, *Essays* 1841), Blaise Pascal (*Pensées* — W. F. Trotter 1910), Baruch Spinoza (*Ethics* — R. H. M. Elwes 1883), Heraclitus (*Fragments* — John Burnet 1892) | `QUOTE` (`en`) | `public-domain` (hoặc `CC0` nếu có bản đối chiếu tự biên tập) | Tuyệt đối không dùng bản dịch hiện đại còn bản quyền (như Gregory Hays 2002 hay Stephen Mitchell); chỉ dùng nguyên bản tiếng Anh hoặc bản dịch public domain đã đối chiếu. |
| **Trí tuệ dân gian Việt Nam (Vietnamese Folk Wisdom)** | Kho tàng *Ca dao* & *Tục ngữ* Việt Nam về tĩnh tâm, nhẫn nại, biết đủ, buông bỏ, khiêm nhường, nhân quả | `CA_DAO`, `TUC_NGU` (`vi`) | `public-domain` | Đặt `author: null`, `source` ghi `"Ca dao Việt Nam"` hoặc `"Tục ngữ Việt Nam"`. |
| **Kho dữ liệu mở (Open Repositories)** | Wikiquote (chỉ trích xuất tác giả đã mất > 70 năm và đối chiếu nguyên tác), Project Gutenberg (văn bản gốc hết bản quyền) | `QUOTE` (`en`, `vi`) | `public-domain` / `CC-BY-4.0` | Không lấy trích dẫn trôi nổi thiếu nguồn nguyên tác. |

---

## 2. Quy tắc từ chối bản quyền (Copyright Exclusion Rules)

1. **Tuyệt đối loại trừ tác giả đương đại còn bản quyền**: Không đưa tác phẩm hoặc trích dẫn của các tác giả đương đại hay mới mất **< 70 năm** (ví dụ: **Thích Nhất Hạnh**, **Eckhart Tolle**, **Osho**, và các tác giả sách phát triển bản thân hiện đại) vào bộ dữ liệu, **trừ khi** nội dung đó có bằng chứng phát hành rõ ràng dưới giấy phép **`CC0`** hoặc **`CC-BY-4.0`**.
2. **Không dùng bản dịch thương mại còn bảo hộ**: Với tác phẩm kinh điển (như *Đạo Đức Kinh*, *Kinh Pháp Cú*, *Meditations*), không sao chép các bản dịch hiện đại đang có bản quyền xuất bản thương mại.
3. **Bắt buộc xác thực `license` whitelist**: Trường `license` chỉ chấp nhận một trong 3 giá trị: `public-domain`, `CC0`, `CC-BY-4.0`. Mọi giá trị khác đều bị `validateDataset` từ chối.

---

## 3. Quy chuẩn biên tập & Schema (`extension/lib/dataset.js`)

Mỗi bản ghi (signal) trong `extension/data/quotes.json` phải đáp ứng đầy đủ các ràng buộc sau:

- **`id`**: Khớp định dạng theo `type` — `QT-xxxx` (`QUOTE`), `CD-xxxx` (`CA_DAO`), `TN-xxxx` (`TUC_NGU`), duy nhất trên toàn bộ dataset.
- **`type`**: Một trong `['QUOTE', 'CA_DAO', 'TUC_NGU']`.
- **`lang`**: `'vi'` hoặc `'en'`.
- **`text`**: Độ dài từ **5 đến 300 ký tự** (tính theo Unicode code points). Không được trùng lặp sau khi chuẩn hóa `NFC`, gộp khoảng trắng (`\s+` → `' '`), cắt đầu/cuối và chuyển chữ thường.
- **`author`**:
  - Với `QUOTE`: **bắt buộc** khác rỗng, ghi rõ danh tính tác giả (ví dụ `"Lão Tử"`, `"Marcus Aurelius"`), không dùng `"Unknown"`.
  - Với `CA_DAO` và `TUC_NGU`: đặt `null`.
- **`source`**: **Bắt buộc** khác rỗng, ghi rõ tên tác phẩm hoặc tuyển tập (ví dụ `"Meditations"`, `"Cư Trần Lạc Đạo Phú"`, `"Tục ngữ Việt Nam"`).
- **`meaning`** (khuyến khích): **1 câu ngắn ≤ 200 ký tự** giải thích rõ góc nhìn ứng dụng vào **sự tĩnh tâm, chánh niệm hoặc buông bỏ trong đời sống hằng ngày** (tránh diễn giải dài dòng hoặc tách nhiều đoạn).
- **`tags`** (tùy chọn): Mảng các chuỗi khác rỗng phục vụ tìm kiếm/phân loại chủ đề (ví dụ `["tĩnh tâm", "buông bỏ"]`, `["stoicism", "mindfulness"]`).

---

## 4. Quy trình nạp & kiểm duyệt dữ liệu (Curation Workflow)

1. Chuẩn bị file JSON batch ứng viên (có thể bỏ trống `id` để script tự cấp tiếp `PREFIX-0001..9999`).
2. Chạy thử kiểm tra trùng lặp và schema trước khi ghi (`--dry-run`):
   ```bash
   node scripts/merge-quotes.js path/to/batch.json --dry-run
   ```
3. Gộp chính thức vào `extension/data/quotes.json` (chỉ ghi đè khi `errors.length === 0`):
   ```bash
   node scripts/merge-quotes.js path/to/batch.json
   ```
4. Thống kê và xác thực toàn bộ dataset:
   ```bash
   node scripts/validate-data.js --preview --stats
   npm run validate:data
   ```

---

## 5. Nhật ký nhập dữ liệu (Batch Ingestion Log)

| Ngày | Đợt nhập (Batch) | Số lượng thêm | Bỏ qua trùng lặp | Tổng sau gộp (`vi` / `en`) | Trạng thái |
| :--- | :--- | :---: | :---: | :---: | :--- |
| 2026-12-11 | Seed ban đầu (`TN-0001`) | 1 | 0 | 1 (`1` / `0`) | Đã kiểm duyệt (`--preview`) |
| 2026-12-15 | Đợt biên tập tiếng Việt (`TUC_NGU`: 70, `CA_DAO`: 66, `QUOTE`: 72) | 208 | 0 | 209 (`209` / `0`) | Đã kiểm duyệt (`--preview`, đạt ngưỡng `vi >= 200`) |
| 2026-12-15 | Đợt biên tập tiếng Anh (`QUOTE`: 174 — Khắc kỷ: 62, Đông phương: 56, Phương Tây & Siêu nghiệm: 56) | 174 | 0 | 383 (`209` / `174`) | Đã kiểm duyệt nghiêm ngặt (`validate:data --stats`, đạt ngưỡng `vi >= 200`, `en >= 166`) |

---

Made by Anh Tu - Share to be share

