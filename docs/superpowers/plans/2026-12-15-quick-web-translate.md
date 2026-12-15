# Quick Web Translation & Vocabulary Learning Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Biến FreshMind thành trợ thủ học từ vựng tiếng Anh gắn liền với đọc web English native theo vòng lặp khép kín 2 giai đoạn:
- **Phase 1 — Quick Web Translation, Pronunciation & Contextual Capture:** Dịch nhanh từ/cụm từ/câu ngay trên trang web đang đọc bằng Preact Shadow DOM popover, phát âm offline qua Web Speech API, và cho phép người dùng chủ động **Lưu từ kèm câu ngữ cảnh** vào sổ từ vựng.
- **Phase 2 — New Tab Leitner Spaced Repetition & Vocabulary Manager:** Ôn tập từ đã lưu ngay trên trang New Tab của FreshMind bằng thuật toán Leitner 5 hộp và quản lý/xuất CSV sổ từ.

**Architecture:**
```mermaid
flowchart LR
  A["Đọc web English native"] --> B["Bôi đen từ / cụm từ"]
  B --> C["Shadow DOM Popover\nDịch nhanh + Phát âm TTS"]
  C -->|"Chủ động bấm 'Lưu từ'"| D[("Vocabulary Bank\nchrome.storage.local (vocab)")]
  D --> E["Mở New Tab FreshMind"]
  E --> F["Leitner Flashcard Review\n(Hộp 1..5)"]
  F -->|"Cập nhật hộp & ngày ôn"| D
```

Để tuân thủ nguyên tắc tối thiểu quyền hạn (Chrome Web Store policy & SRS C-02/C-04), mặc định tính năng dùng `contextMenus` + `activeTab` + `scripting` + phím tắt `Alt+T` (`commands`) — không xin sẵn `<all_urls>` khi cài đặt. Chế độ tự hiện icon dịch khi bôi đen (`selection-icon`) dùng `optional_host_permissions: ["<all_urls>"]` (opt-in trong Settings). UI popover (`src/content/translate.jsx`) được đóng gói qua `esbuild` (IIFE, tách riêng config với ESM `newtab.js`) thành `extension/content-translate.js` và gắn vào **Shadow DOM** cô lập. Mọi yêu cầu dịch đi qua `extension/worker.js` → `extension/lib/translator.js` với bộ nhớ đệm LRU trong RAM (tối đa 100 mục).

**Tech Stack:** Preact, `esbuild`, Chrome MV3 (`contextMenus`, `activeTab`, `scripting`, `commands`, `optional_host_permissions`, `Translator` API), Web Speech API (`speechSynthesis`), Vitest, Playwright.

**Spec:** [.sdlc/specs/SRS_FreshMind_v0.1.md](../../../.sdlc/specs/SRS_FreshMind_v0.1.md) (C-01, C-02, C-04, C-05) và yêu cầu trợ thủ học từ vựng kết hợp dịch nhanh khi đọc web English native.

> [!NOTE]
> **Phụ thuộc kiến trúc:** Kế hoạch này chạy trên nền pipeline `esbuild` + Preact từ [2026-12-15-preact-refactor.md](./2026-12-15-preact-refactor.md) (`scripts/bundle.js` và `src/newtab/components/SettingsDialog.jsx`).

## Global Constraints

- Chrome Manifest V3, `minimum_chrome_version: "120"`.
- Quyền mặc định trong `extension/manifest.json` chỉ thêm `"contextMenus"`, `"activeTab"`, `"scripting"`; `"<all_urls>"` chỉ nằm trong `"optional_host_permissions"` (opt-in). Không thêm `"search"` vào `manifest.json` để khớp `release-policy.js`.
- Tổng dung lượng mã nguồn + assets trong `extension/` (bao gồm cả `content-translate.js`, không tính `data/`) ≤ `500_000` bytes; ZIP ≤ `1_000_000` bytes.
- **Quyền riêng tư (Explicit Capture vs. Zero Auto-Logging):** Tuyệt đối không tự động ghi lịch sử dịch hay văn bản web vào `chrome.storage.local` hoặc `console.log`. Dữ liệu từ vựng (`vocab` trong `chrome.storage.local`) chỉ được lưu khi người dùng **chủ động bấm nút Lưu từ** (hoặc tự thêm trong Vocab Manager).
- Giới hạn độ dài văn bản đầu vào mỗi lần dịch: `1..1000` ký tự (loại bỏ khoảng trắng dư, từ chối chuỗi rỗng).
- Vitest coverage ≥ `80%` trên từng tệp cho `daily.js` và `settings.js` không bị giảm sút.

## Technical Fixes & Review Focus

1. **Chrome Built-in `Translator` API & Availability Check:** Kiểm tra `globalThis.Translator?.create` và `Translator.availability()` (nếu có); trả về mã lỗi `BUILTIN_UNAVAILABLE` rõ ràng để UI hướng dẫn người dùng bật Chrome on-device translator hoặc dùng `custom-http` (opt-in).
2. **Tách 2 cấu hình `esbuild`:** `scripts/bundle.js` chạy song song 2 build (`format: 'esm'` cho `newtab.js` và `format: 'iife'` + `loader: { '.css': 'text' }` cho `content-translate.js`).
3. **An toàn `worker.js`:** Gọi `chrome.contextMenus.removeAll()` trước khi `create()` để tránh lỗi trùng ID khi reload/update; kiểm tra `isInjectableUrl(tab.url)` và bọc `try/catch` quanh `chrome.scripting.executeScript` / `sendMessage` khi chạy trên trang `chrome://` hoặc Chrome Web Store.
4. **Phím tắt `Alt+T` (`chrome.commands`):** Cho phép dịch nhanh chỉ bằng 1 tổ hợp phím ở chế độ mặc định mà không cần xin `<all_urls>`.
5. **Bôi đen trong `<input>`, `<textarea>`, `contenteditable` & Viewport clamping:** Bỏ qua các vùng nhập liệu qua `isEditableTarget`, chống tràn mép màn hình qua `clampPopoverPosition`, và cô lập CSS bằng Shadow DOM (`:host { all: initial }`).

## File Structure

- `extension/lib/translator.js` (Create): Core dịch thuật thuần JS — validate 1..1000 ký tự, `isSafeEndpoint`, LRU cache RAM (100 mục), provider `chrome-builtin` và `custom-http` (`AbortSignal.timeout(8000)`).
- `extension/lib/vocab.js` (Create): Quản lý sổ từ vựng + Leitner 5 hộp (`1, 2, 4, 8, 16` ngày), chuẩn hóa khóa từ, trích xuất/lưu ngữ cảnh, `getDueVocab`, `exportVocabCsv`, và CRUD an toàn với `navigator.locks`.
- `extension/worker.js` (Modify): Đăng ký `contextMenus`, xử lý `onClicked` + `commands.onCommand` (`Alt+T`), và router `onMessage` (`TRANSLATE_PING`, `TRANSLATE_REQUEST`, `VOCAB_SAVE`, `VOCAB_CHECK`).
- `extension/manifest.json` (Modify): Thêm `"contextMenus"`, `"activeTab"`, `"scripting"`, `"optional_host_permissions": ["<all_urls>"]`, và `"commands"`.
- `src/content/translate-helpers.js` (Create): Helper thuần (`isEditableTarget`, `clampPopoverPosition`, `extractContextSentence`, `isVocabularyCandidate`).
- `src/content/translate.css` (Create): CSS cô lập cho Shadow DOM (sáng/tối, nút trigger, popover dịch + phát âm + lưu từ).
- `src/content/translate.jsx` (Create): Preact UI gắn vào `#freshmind-translate-root` (Shadow DOM) hỗ trợ dịch, nghe phát âm TTS, lưu từ kèm câu ngữ cảnh, sao chép, `Escape` / click ngoài để đóng.
- `scripts/bundle.js` (Modify): Build song song `newtab.js` (ESM) và `content-translate.js` (IIFE).
- `extension/lib/settings.js` (Modify): Thêm nhóm `translate: { enabled, targetLang, triggerMode, provider, customEndpoint }`.
- `src/newtab/components/SettingsDialog.jsx` (Modify): Thêm cấu hình Dịch nhanh + flow xin quyền `chrome.permissions.request` khi bật `selection-icon`.
- `src/newtab/components/VocabReviewCard.jsx` (Create): Thẻ ôn tập Leitner trên New Tab (tự ẩn khi chưa có từ lưu để giữ giao diện tối giản).
- `src/newtab/components/VocabDialog.jsx` (Create): Hộp thoại quản lý sổ từ (tìm kiếm, thêm tay, nghe phát âm, xóa, xuất CSV).
- `src/newtab/App.jsx`, `src/newtab/components/HamburgerMenu.jsx`, `extension/newtab.css` (Modify): Tích hợp widget ôn tập, đồng bộ real-time qua `chrome.storage.onChanged`, và mục menu Sổ từ vựng.
- `extension/_locales/en/messages.json` & `extension/_locales/vi/messages.json` (Modify): Chuỗi i18n cho Phase 1 & Phase 2.
- `tests/unit/translator.test.js`, `tests/unit/vocab.test.js`, `tests/unit/worker-translate.test.js`, `tests/unit/translate-ui.test.js`, `tests/e2e/translate.spec.js` (Create).

---

## Phase 1: Quick Web Translation, Pronunciation & Contextual Capture

### Task 1: Xây dựng `extension/lib/translator.js` (Provider abstraction + LRU cache)
- [ ] Viết `tests/unit/translator.test.js` kiểm tra validate (rỗng, > 1000 ký tự), LRU cache hit/eviction, `chrome-builtin` unavailable, `custom-http` endpoint safety (`isSafeEndpoint`).
- [ ] Implement `extension/lib/translator.js` và chạy `npx vitest run tests/unit/translator.test.js`.

### Task 2: Xây dựng `extension/lib/vocab.js` (Vocabulary Bank & Leitner SRS)
- [ ] Viết `tests/unit/vocab.test.js` kiểm tra `normalizeWordKey`, `upsertVocabList`, `reviewVocabEntry` (tiến hộp 1→5 và lùi về 1 khi quên), `getDueVocab`, `exportVocabCsv`, và CRUD storage.
- [ ] Implement `extension/lib/vocab.js` và chạy `npx vitest run tests/unit/vocab.test.js`.

### Task 3: Mở rộng `extension/manifest.json`, `_locales/*`, `extension/lib/settings.js` và `extension/worker.js`
- [ ] Cập nhật `manifest.json` (`contextMenus`, `activeTab`, `scripting`, `optional_host_permissions`, `commands` `Alt+T`).
- [ ] Cập nhật `_locales/en/messages.json` và `vi/messages.json` cho cả Phase 1 và Phase 2.
- [ ] Cập nhật `extension/lib/settings.js` + `tests/unit/settings.test.js` cho nhánh `translate`.
- [ ] Cập nhật `extension/worker.js` (`registerContextMenu` dùng `removeAll`, `isInjectableUrl` + `try/catch`, `handleCommand`, `handleTranslateMessage` với `TRANSLATE_REQUEST`, `VOCAB_SAVE`, `VOCAB_CHECK`) + `tests/unit/worker-translate.test.js`.

### Task 4: Xây dựng Preact Shadow DOM Popover (`src/content/*`) và dual `scripts/bundle.js`
- [ ] Viết `tests/unit/translate-ui.test.js` cho `isEditableTarget`, `clampPopoverPosition`, `extractContextSentence`, `isVocabularyCandidate`.
- [ ] Implement `src/content/translate-helpers.js`, `src/content/translate.css`, `src/content/translate.jsx` (Dịch + Phát âm TTS + Lưu từ kèm câu ngữ cảnh + Copy).
- [ ] Cập nhật `scripts/bundle.js` (build song song ESM `newtab.js` và IIFE `content-translate.js`) + `tests/unit/bundle.test.js`.

### Task 5: Cập nhật `SettingsDialog.jsx` cho cấu hình Dịch nhanh & opt-in permission
- [ ] Thêm mục cấu hình Dịch nhanh trong `SettingsDialog.jsx` kèm `chrome.permissions.request({ origins: ['<all_urls>'] })` và `chrome.scripting.registerContentScripts` khi chọn `selection-icon`.

---

## Phase 2: New Tab Vocabulary Review & Manager

### Task 6: Tạo `VocabReviewCard.jsx` (Leitner Flashcard Widget) và `VocabDialog.jsx` (Vocabulary Manager)
- [ ] `VocabReviewCard.jsx`: hiển thị từ đến hạn ôn theo Leitner, nút nghe phát âm, lật nghĩa, nút "Chưa nhớ" / "Đã nhớ", tự ẩn khi sổ từ trống.
- [ ] `VocabDialog.jsx`: tìm kiếm, thêm từ thủ công, nghe phát âm, xóa từ, xuất CSV.

### Task 7: Tích hợp vào `App.jsx`, `HamburgerMenu.jsx`, và `extension/newtab.css`
- [ ] Đăng ký `VocabReviewCard` vào `DEFAULT_WIDGETS`, lắng nghe `chrome.storage.onChanged` cho khóa `vocab`, thêm nút mở `VocabDialog` trong `HamburgerMenu.jsx`, bổ sung style pixel-box đạt chuẩn WCAG AA.

### Task 8: Kiểm thử E2E (`tests/e2e/translate.spec.js`) và xác minh toàn hệ thống
- [ ] Cập nhật `tests/e2e/freshmind.spec.js` (permissions, settings shape, scoped checkbox assertion).
- [ ] Tạo `tests/e2e/translate.spec.js`: kiểm tra Shadow DOM popover, clamping, `Escape`, `<textarea>` ignore, zero auto-persistence khi chỉ dịch, và vòng lặp lưu từ → ôn tập Leitner trên New Tab → quản lý & axe WCAG AA scan.
- [ ] Chạy `npm run bundle && npm test && npm run test:e2e && npm run build:preview`.

---

Made by Anh Tu - Share to be share
