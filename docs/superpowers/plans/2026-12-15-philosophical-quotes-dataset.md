# Philosophical & Meditative Quotes Dataset Expansion Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mở rộng bộ dữ liệu `extension/data/quotes.json` lên tối thiểu **200 tín hiệu tiếng Việt (`vi`)** và **166 tín hiệu tiếng Anh (`en`)** mang tính triết lý, chiêm nghiệm và thiền định cao từ các nguồn phạm vi công cộng (public domain) hoặc giấy phép mở hợp lệ (`CC0`, `CC-BY-4.0`), kèm công cụ thống kê, gộp dữ liệu và kiểm duyệt tự động.

**Architecture:** Tận dụng schema kiểm duyệt hiện có trong `extension/lib/dataset.js` (prefix `QT-xxxx` / `CD-xxxx` / `TN-xxxx`, độ dài 5–300 ký tự, `meaning` ≤ 200 ký tự, chuẩn hóa trùng lặp Unicode NFC, whitelist `license`). Bổ sung hàm thống kê chi tiết (`summarizeDataset`), tạo sổ theo dõi nguồn gốc bản quyền `docs/data-sources.md` và script `scripts/merge-quotes.js` để nhập từng batch nội dung thô có kiểm tra chống trùng và cấp ID tự động, đảm bảo đáp ứng ngưỡng sản xuất (`npm run validate:data`) và ngân sách ZIP ≤ 1 MB.

**Tech Stack:** Node.js >= 22 (ES Modules), `extension/lib/dataset.js`, Vitest, Playwright (kiểm tra hiển thị ký tự dài ở 360px).

**Spec:** [.sdlc/specs/SRS_FreshMind_v0.1.md](../../../.sdlc/specs/SRS_FreshMind_v0.1.md) (C-03, A-02, AC-01.3) và yêu cầu mở rộng `quotes.json` với nguồn triết lý & thiền định.

## Nguồn đề xuất chuẩn hóa bản quyền (Curated Public-Domain & Open Sources)

> [!IMPORTANT]
> Theo ràng buộc **C-03** trong SRS, **tuyệt đối không** đưa các tác phẩm còn bản quyền của tác giả đương đại hoặc mới mất < 70 năm (ví dụ bản dịch/sách thương mại hiện đại của Thích Nhất Hạnh, Eckhart Tolle, Osho...) trừ khi có giấy phép `CC0` / `CC-BY-4.0` rõ ràng.

| Nhóm chủ đề | Nguồn / Tác giả gợi ý | Loại & Ngôn ngữ | Giấy phép hợp lệ |
| :--- | :--- | :--- | :--- |
| **Triết học phương Đông & Thiền định** | Lão Tử (*Đạo Đức Kinh*), Trang Tử (*Nam Hoa Kinh*), *Kinh Pháp Cú* (Dhammapada - bản dịch cổ/public domain), Khổng Tử (*Luận Ngữ*), Huệ Năng (*Pháp Bảo Đàn Kinh* - bản cổ) | `QUOTE` (`vi`, `en`) | `public-domain` |
| **Thiền học & Văn học cổ Việt Nam** | Trần Nhân Tông (*Cư Trần Lạc Đạo Phú*), Nguyễn Bỉnh Khiêm (*Bạch Vân Quốc Ngữ Thi*), Nguyễn Trãi (*Quốc Âm Thi Tập*), Huyền Quang | `QUOTE` (`vi`) | `public-domain` |
| **Triết học Khắc kỷ (Stoicism) & Chiêm nghiệm phương Tây** | Marcus Aurelius (*Meditations* - bản dịch George Long / Gregory Hays public domain), Seneca (*Moral Letters to Lucilius*), Epictetus (*Enchiridion* / *Discourses*), Henry David Thoreau (*Walden*), Ralph Waldo Emerson | `QUOTE` (`en`, có thể đối chiếu/dịch tự biên tập với `CC0`) | `public-domain` |
| **Trí tuệ dân gian Việt Nam** | Kho tàng *Ca dao* & *Tục ngữ* Việt Nam chủ đề tỉnh thức, buông bỏ, kiên trì, khiêm nhường, nhân quả | `CA_DAO`, `TUC_NGU` (`vi`) | `public-domain` |
| **Kho dữ liệu mở** | Wikiquote (chỉ trích xuất tác giả đã mất > 70 năm và đối chiếu nguyên tác), Project Gutenberg (văn bản gốc hết bản quyền) | `QUOTE` (`en`, `vi`) | `public-domain` / `CC-BY-4.0` |

## Global Constraints

- Quy tắc schema tại `extension/lib/dataset.js`:
  - `id`: khớp `^QT-\d{4}$`, `^CD-\d{4}$`, hoặc `^TN-\d{4}$`, không trùng lặp.
  - `type`: một trong `['QUOTE', 'CA_DAO', 'TUC_NGU']`.
  - `lang`: `'vi'` hoặc `'en'`.
  - `text`: độ dài code points từ `5` đến `300`, không trùng sau khi chuẩn hóa `NFC` + gộp khoảng trắng + chữ thường.
  - `author`: bắt buộc khác rỗng với `QUOTE`; được phép `null` với `CA_DAO` và `TUC_NGU`.
  - `source`: bắt buộc khác rỗng (ghi rõ tên tác phẩm/tuyển tập).
  - `license`: một trong `['public-domain', 'CC0', 'CC-BY-4.0']`.
  - `meaning`: tùy chọn, nếu có phải là chuỗi ≤ `200` ký tự.
  - `tags`: tùy chọn, mảng các chuỗi khác rỗng.
- Ngưỡng sản xuất (`validateDataset(entries, { minimums: true })`): tối thiểu `200` câu `vi` và `166` câu `en` (tổng ≥ `366` câu cho 1 năm không lặp).
- Kích thước gói ZIP đóng gói toàn bộ `extension/` (bao gồm `quotes.json`) phải ≤ `1_000_000` bytes (`scripts/build.js`).

## Review Focus

1. **Trùng lặp Unicode NFC vs NFD trong tiếng Việt**: Hai câu giống hệt nhau nhưng một câu dùng tổ hợp dấu NFD và câu kia dùng NFC phải bị phát hiện và loại bỏ trước khi ghi vào `quotes.json`. -> Pin bằng unit test trong Task 1 & Task 2.
2. **Câu sát ngưỡng 300 ký tự bị cắt ở màn hình hẹp 360px**: Các câu triết lý dài (250–300 ký tự) phải hiển thị đầy đủ không tràn ngang hoặc bị clip. -> Pin bằng kiểm tra độ dài và chạy lại E2E `AC-01.3` ở Task 5.
3. **Thiếu nguồn hoặc gắn sai `license` cho danh ngôn hiện đại**: Mọi trích dẫn mới nhập qua `scripts/merge-quotes.js` phải bắt buộc đối chiếu với danh sách nguồn đã duyệt trong `docs/data-sources.md` và vượt qua `validateDataset`. -> Pin bằng unit test ở Task 2.
4. **Quy tắc `author` giữa `QUOTE` và `CA_DAO`/`TUC_NGU`**: Mọi `QUOTE` không có tác giả (hoặc ghi `"Unknown"` không hợp lệ khi muốn ẩn danh) cần quy định rõ nguồn/tác giả (ví dụ `"Lão Tử"`, `"Marcus Aurelius"`), trong khi `CA_DAO`/`TUC_NGU` để `null`. -> Pin bằng unit test `validateDataset` ở Task 1.
5. **Tổng dung lượng dữ liệu làm vượt ngưỡng ZIP 1 MB**: Khi đạt 366+ câu kèm `meaning` và `tags`, dung lượng nén ZIP vẫn phải dưới 1 MB rất xa. -> Pin bằng `npm run build` hoặc kiểm tra kích thước ZIP ở Task 5.

## File Structure

- `extension/lib/dataset.js` (Modify): Thêm `summarizeDataset(entries)` thống kê số lượng theo ngôn ngữ (`vi`, `en`), theo nguồn (`QUOTE`, `CA_DAO`, `TUC_NGU`) và theo `license`.
- `scripts/validate-data.js` (Modify): Hỗ trợ cờ `--stats` để in bảng phân bổ dữ liệu khi kiểm duyệt.
- `docs/data-sources.md` (Create): Sổ cái ghi nhận nguồn gốc, mốc bản quyền (năm mất tác giả / URL public domain), và quy tắc biên tập `meaning` cho FreshMind.
- `scripts/merge-quotes.js` (Create): Script nhận file JSON batch ứng viên, chuẩn hóa NFC, lọc trùng với `extension/data/quotes.json`, tự sinh `id` kế tiếp (`QT/CD/TN-xxxx`), chạy `validateDataset` và ghi ra `extension/data/quotes.json`.
- `extension/data/quotes.json` (Modify): Bộ dữ liệu chính thức chứa ≥ 200 câu `vi` và ≥ 166 câu `en`.
- `tests/unit/dataset.test.js` (Modify): Bổ sung test cho `summarizeDataset`.
- `tests/unit/merge-quotes.test.js` (Create): Test logic cấp ID tự động, loại trùng NFC/NFD và chặn bản ghi thiếu bản quyền.

---

### Task 1: Bổ sung thống kê bộ dữ liệu trong `dataset.js` và `validate-data.js`

**Files:**
- Modify: `extension/lib/dataset.js:55-66`
- Modify: `scripts/validate-data.js:1-16`
- Modify: `tests/unit/dataset.test.js:1-22`

**Interfaces:**
- Consumes: `SOURCES` từ `extension/lib/settings.js`, `validateDataset`.
- Produces: `summarizeDataset(entries) => { total: number, byLang: { vi: number, en: number }, byType: { QUOTE: number, CA_DAO: number, TUC_NGU: number }, byLicense: Record<string, number> }`

- [ ] **Step 1: Viết failing test cho `summarizeDataset`**

Trong `tests/unit/dataset.test.js`:
```js
import { loadDataset, summarizeDataset, validateDataset } from '../../extension/lib/dataset.js';

it('summarizes counts by language, source type, and license', () => {
  const quote = { id: 'QT-0001', type: 'QUOTE', lang: 'en', text: 'Know thyself.', author: 'Socrates', source: 'Classical Greece', license: 'public-domain' };
  expect(summarizeDataset([signal, quote])).toEqual({
    total: 2,
    byLang: { vi: 1, en: 1 },
    byType: { QUOTE: 1, CA_DAO: 0, TUC_NGU: 1 },
    byLicense: { 'public-domain': 2 }
  });
});
```

- [ ] **Step 2: Chạy test để xác nhận FAIL**

Run: `npx vitest run tests/unit/dataset.test.js`
Expected: FAIL vì `summarizeDataset` chưa tồn tại.

- [ ] **Step 3: Implement `summarizeDataset` trong `extension/lib/dataset.js` và cờ `--stats` trong `scripts/validate-data.js`**

- Trong `extension/lib/dataset.js`: thêm hàm `summarizeDataset(entries)` đếm `total`, `byLang`, `byType`, `byLicense`.
- Trong `scripts/validate-data.js`: nếu `process.argv.includes('--stats')`, in JSON/bảng tóm tắt từ `summarizeDataset(dataset)` sau khi validate thành công.

- [ ] **Step 4: Chạy test và CLI kiểm chứng**

Run: `npx vitest run tests/unit/dataset.test.js && node scripts/validate-data.js --preview --stats`
Expected: PASS và in thống kê `total: 1, vi: 1, en: 0`.

- [ ] **Step 5: Commit**

```bash
git add extension/lib/dataset.js scripts/validate-data.js tests/unit/dataset.test.js
git commit -m "feat: add dataset summary statistics for curation"
```

---

### Task 2: Tạo sổ nguồn bản quyền `docs/data-sources.md` và công cụ `scripts/merge-quotes.js`

**Files:**
- Create: `docs/data-sources.md`
- Create: `scripts/merge-quotes.js`
- Test: `tests/unit/merge-quotes.test.js`

**Interfaces:**
- Consumes: `validateDataset` từ `extension/lib/dataset.js`.
- Produces: `mergeQuotes(existingEntries, incomingDrafts) => { merged: Entry[], addedCount: number, skippedDuplicates: number, errors: string[] }`

- [ ] **Step 1: Viết failing test cho `mergeQuotes`**

Tạo `tests/unit/merge-quotes.test.js`:
```js
import { expect, it } from 'vitest';
import { mergeQuotes } from '../../scripts/merge-quotes.js';

const existing = [
  { id: 'TN-0001', type: 'TUC_NGU', lang: 'vi', text: 'Có công mài sắt, có ngày nên kim.', author: null, source: 'Tục ngữ Việt Nam', license: 'public-domain' }
];

it('assigns sequential IDs per prefix and skips NFC/NFD duplicates', () => {
  const incoming = [
    { type: 'TUC_NGU', lang: 'vi', text: 'Có công mài sắt, có ngày nên kim.'.normalize('NFD'), author: null, source: 'Tục ngữ Việt Nam', license: 'public-domain' },
    { type: 'QUOTE', lang: 'en', text: 'Waste no more time arguing about what a good man should be. Be one.', author: 'Marcus Aurelius', source: 'Meditations', license: 'public-domain' }
  ];
  const result = mergeQuotes(existing, incoming);
  expect(result.errors).toEqual([]);
  expect(result.addedCount).toBe(1);
  expect(result.skippedDuplicates).toBe(1);
  expect(result.merged.find(e => e.lang === 'en').id).toBe('QT-0001');
});
```

- [ ] **Step 2: Chạy test để xác nhận FAIL**

Run: `npx vitest run tests/unit/merge-quotes.test.js`
Expected: FAIL với lỗi không tìm thấy `scripts/merge-quotes.js`.

- [ ] **Step 3: Tạo `docs/data-sources.md` và implement `scripts/merge-quotes.js`**

- `docs/data-sources.md`: liệt kê chi tiết các nguồn đã duyệt (Triết học phương Đông, Thiền học Việt Nam cổ, Khắc kỷ phương Tây, Ca dao/Tục ngữ), quy tắc từ chối tác phẩm còn bản quyền, và chuẩn độ dài `meaning` (1 câu ngắn ≤ 200 ký tự giải thích góc nhìn ứng dụng vào sự tĩnh tâm).
- `scripts/merge-quotes.js`: xuất `mergeQuotes(existingEntries, incomingDrafts)` sử dụng `normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase()`, tự tìm số ID lớn nhất hiện có theo prefix (`QT`, `CD`, `TN`) để cấp tiếp `PREFIX-0001..9999`, gọi `validateDataset(merged)` trước khi trả kết quả. Khi chạy CLI (`node scripts/merge-quotes.js <draft.json>`), ghi đè lại `extension/data/quotes.json` chỉ khi `errors.length === 0`.

- [ ] **Step 4: Chạy test để xác nhận PASS**

Run: `npx vitest run tests/unit/merge-quotes.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add docs/data-sources.md scripts/merge-quotes.js tests/unit/merge-quotes.test.js
git commit -m "feat: add quote provenance docs and deduplicating merge script"
```

---

### Task 3: Biên tập và nạp batch dữ liệu tiếng Việt (≥ 200 tín hiệu)

**Files:**
- Modify: `extension/data/quotes.json`
- Modify: `docs/data-sources.md` (cập nhật log đợt nhập dữ liệu `vi`)

**Interfaces:**
- Consumes: `scripts/merge-quotes.js`, `scripts/validate-data.js`.
- Produces: ≥ `200` bản ghi `lang: "vi"` hợp lệ trong `extension/data/quotes.json`.

- [ ] **Step 1: Chuẩn bị tệp tạm chứa ít nhất 199 tín hiệu tiếng Việt mới theo đúng tỷ lệ các nguồn**

Cơ cấu đề xuất cho đủ ≥ 200 câu `vi` (cộng với `TN-0001` có sẵn):
- ~70 `TUC_NGU`: tục ngữ về tĩnh tâm, nhẫn nại, biết đủ, tỉnh thức (mỗi câu kèm `meaning` ≤ 200 ký tự, `author: null`, `license: "public-domain"`).
- ~65 `CA_DAO`: ca dao chiêm nghiệm nhân sinh, an nhiên, giữ tâm sáng (`author: null`, `license: "public-domain"`).
- ~65 `QUOTE`: trích dẫn triết lý & thiền định từ tác giả cổ/public-domain (Trần Nhân Tông, Nguyễn Trãi, Nguyễn Bỉnh Khiêm, Lão Tử, Trang Tử, Kinh Pháp Cú — ghi rõ `author` và `source` tác phẩm).

- [ ] **Step 2: Gộp batch tiếng Việt bằng `scripts/merge-quotes.js` (dry-run rồi ghi)**

Run: `node scripts/merge-quotes.js <path-to-vi-batch.json>`
Expected: `Added >= 199 signals, 0 errors.`

- [ ] **Step 3: Kiểm tra số lượng tiếng Việt qua `validate-data.js --preview --stats`**

Run: `node scripts/validate-data.js --preview --stats`
Expected: `byLang.vi >= 200` và toàn bộ schema hợp lệ. (Xóa file batch tạm sau khi gộp xong).

- [ ] **Step 4: Commit**

```bash
git add extension/data/quotes.json docs/data-sources.md
git commit -m "data: curate 200+ Vietnamese philosophical and folk signals"
```

---

### Task 4: Biên tập và nạp batch dữ liệu tiếng Anh (≥ 166 tín hiệu)

**Files:**
- Modify: `extension/data/quotes.json`
- Modify: `docs/data-sources.md` (cập nhật log đợt nhập dữ liệu `en`)

**Interfaces:**
- Consumes: `scripts/merge-quotes.js`, `scripts/validate-data.js`.
- Produces: ≥ `166` bản ghi `lang: "en"` hợp lệ trong `extension/data/quotes.json`.

- [ ] **Step 1: Chuẩn bị tệp tạm chứa ít nhất 166 tín hiệu tiếng Anh triết lý & thiền định**

Cơ cấu đề xuất (tất cả `type: "QUOTE"`, `license: "public-domain"`):
- ~60 câu từ Marcus Aurelius (*Meditations*), Seneca (*Letters from a Stoic*), Epictetus (*Enchiridion*) — bản dịch hết bản quyền.
- ~55 câu từ *Tao Te Ching* (Laozi), *Chuang Tzu*, *Dhammapada* (bản dịch public domain như Max Müller / James Legge).
- ~51 câu từ Henry David Thoreau (*Walden*), Ralph Waldo Emerson, Blaise Pascal (*Pensées*), Baruch Spinoza, Heraclitus.
- Mỗi câu dài 5–300 ký tự, có `tags` chủ đề (`mindfulness`, `stillness`, `stoicism`, `presence`, `perspective`) và `meaning` ngắn gọn (tùy chọn, ≤ 200 ký tự).

- [ ] **Step 2: Gộp batch tiếng Anh bằng `scripts/merge-quotes.js`**

Run: `node scripts/merge-quotes.js <path-to-en-batch.json>`
Expected: `Added >= 166 signals, 0 errors.` (Xóa file batch tạm sau khi gộp xong).

- [ ] **Step 3: Chạy kiểm duyệt nghiêm ngặt (không còn `--preview`)**

Run: `npm run validate:data -- --stats`
Expected: `Validated >= 366 signals` (`byLang.vi >= 200`, `byLang.en >= 166`), exit code `0`.

- [ ] **Step 4: Commit**

```bash
git add extension/data/quotes.json docs/data-sources.md
git commit -m "data: curate 166+ English philosophical and contemplative signals"
```

---

### Task 5: Kiểm tra tương thích giao diện 360px, kích thước ZIP và tài liệu sẵn sàng phát hành

**Files:**
- Create: `tests/unit/quotes-integrity.test.js` (kiểm tra file `extension/data/quotes.json` thực tế trong CI)

**Interfaces:**
- Consumes: `extension/data/quotes.json`, `validateDataset`, `summarizeDataset`.
- Produces: Guard test vĩnh viễn đảm bảo không ai vô tình làm tụt số lượng < 200 vi / 166 en hoặc phá schema.

- [ ] **Step 1: Viết test kiểm tra trực tiếp `extension/data/quotes.json`**

Tạo `tests/unit/quotes-integrity.test.js`:
```js
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { summarizeDataset, validateDataset } from '../../extension/lib/dataset.js';

it('meets SRS production minimums and schema rules in quotes.json', async () => {
  const raw = await readFile(new URL('../../extension/data/quotes.json', import.meta.url), 'utf8');
  const entries = JSON.parse(raw);
  expect(validateDataset(entries, { minimums: true })).toEqual([]);
  const summary = summarizeDataset(entries);
  expect(summary.byLang.vi).toBeGreaterThanOrEqual(200);
  expect(summary.byLang.en).toBeGreaterThanOrEqual(166);
});
```

- [ ] **Step 2: Chạy toàn bộ test suite & kiểm tra kích thước đóng gói**

Run:
1. `npm test` -> Expected: PASS (bao gồm `quotes-integrity.test.js`).
2. `npm run validate:data` -> Expected: PASS.
3. `npm run test:e2e` -> Expected: PASS (xác nhận giao diện không vỡ với các câu dài 300 ký tự).
4. `npm run build:preview` -> Expected: PASS và kiểm tra dung lượng `dist/freshmind-preview.zip` ≤ 1 MB (lưu ý: `npm run build` chỉ pass sau khi PO chốt các cờ trong `extension/lib/release-policy.js`).

- [ ] **Step 3: Commit**

```bash
git add tests/unit/quotes-integrity.test.js
git commit -m "test: enforce production dataset minimums in unit test suite"
```

---

Made by Anh Tu - Share to be share

