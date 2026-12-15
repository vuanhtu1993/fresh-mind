# Quick Web Translation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bổ sung tính năng dịch nhanh từ, cụm từ và câu ngay trên trang web đang đọc bằng Preact Shadow DOM popover, điều phối qua MV3 Service Worker và hỗ trợ cơ chế Translation Provider có thể thay thế (ưu tiên Chrome Built-in `Translator` API chạy trên máy, kèm HTTP adapter tùy chọn).

**Architecture:** Để tuân thủ nguyên tắc tối thiểu quyền hạn (Chrome Web Store policy & SRS C-02/C-04), mặc định tính năng dùng `contextMenus` + `activeTab` + `scripting` (chỉ đọc văn bản người dùng chủ động chọn khi bấm chuột phải hoặc phím tắt, không xin sẵn quyền `<all_urls>` khi cài đặt); chế độ tự hiện nút dịch khi bôi đen văn bản trên mọi trang sẽ dùng `optional_host_permissions: ["<all_urls>"]` và chỉ yêu cầu khi người dùng bật trong Settings. UI popover (`src/content/translate.jsx`) được đóng gói qua `esbuild` thành `extension/content-translate.js` và gắn vào một **Shadow DOM** cô lập để CSS của trang web chủ không thể phá vỡ giao diện. Mọi yêu cầu dịch đi qua `extension/worker.js` → `extension/lib/translator.js` với bộ nhớ đệm LRU trong RAM (tối đa 100 mục, tuyệt đối không ghi lịch sử dịch xuống đĩa).

**Tech Stack:** Preact, `esbuild`, Chrome MV3 (`contextMenus`, `activeTab`, `scripting`, `optional_host_permissions`, `Translator` API), Vitest, Playwright.

**Spec:** [.sdlc/specs/SRS_FreshMind_v0.1.md](../../../.sdlc/specs/SRS_FreshMind_v0.1.md) (C-01, C-02, C-04, C-05) và yêu cầu tính năng dịch nhanh từ/cụm từ/câu trên website.

> [!NOTE]
> **Phụ thuộc kiến trúc:** Kế hoạch này giả định pipeline `esbuild` + Preact từ kế hoạch [2026-12-15-preact-refactor.md](./2026-12-15-preact-refactor.md) đã có sẵn (`scripts/bundle.js` và `src/newtab/components/SettingsDialog.jsx`).

## Global Constraints

- Chrome Manifest V3, `minimum_chrome_version: "120"`.
- Quyền mặc định trong `extension/manifest.json` chỉ thêm `"contextMenus"`, `"activeTab"`, `"scripting"`; quyền rộng `"<all_urls>"` chỉ nằm trong `"optional_host_permissions"` (opt-in từ người dùng).
- Tổng dung lượng mã nguồn + assets trong `extension/` (bao gồm cả `content-translate.js`, không tính `data/`) vẫn phải ≤ `500_000` bytes; ZIP ≤ `1_000_000` bytes.
- Không lưu trữ, không ghi log nội dung văn bản người dùng dịch trên website vào `chrome.storage.local` hay `console.log`.
- Giới hạn độ dài văn bản đầu vào mỗi lần dịch: `1..1000` ký tự (loại bỏ khoảng trắng dư, từ chối chuỗi rỗng).
- Vitest coverage ≥ `80%` trên từng tệp cho `daily.js` và `settings.js` không bị giảm sút.

## Review Focus

1. **Bôi đen chữ trong `<input>`, `<textarea>`, `contenteditable`**: Người dùng đang gõ hoặc sửa văn bản trong form không được bị popover dịch che khuất hay cướp focus. -> Pin bằng unit/DOM helper test ở Task 3 và E2E test ở Task 5.
2. **Tràn mép màn hình (Viewport clamping)**: Khi từ được bôi đen nằm sát cạnh phải hoặc cạnh dưới cửa sổ trình duyệt, popover phải tự dịch tọa độ vào trong viewport, không tạo thanh cuộn ngang. -> Pin bằng unit test hàm tính tọa độ `clampPopoverPosition` ở Task 3 và E2E test ở Task 5.
3. **Văn bản quá dài (> 1000 ký tự) hoặc rỗng / chỉ có ký tự trắng**: Phải bỏ qua vùng chọn rỗng và báo giới hạn rõ ràng nếu vượt quá `1000` ký tự thay vì gửi request lỗi. -> Pin bằng unit test ở Task 1 và Task 3.
4. **Xung đột CSS từ trang web chủ**: Các trang dùng `* { all: unset }`, `font-size: 10px` ở `html`, hoặc `z-index` cao không được làm biến dạng popover của FreshMind. -> Pin bằng Shadow DOM encapsulation (`all: initial` trên `:host` + `z-index: 2147483647`) ở Task 3 và kiểm tra style thực tế trong E2E Task 5.
5. **Bảo mật quyền riêng tư (Zero persistence của văn bản web)**: Văn bản được dịch và bản dịch chỉ được giữ trong LRU cache trên RAM của Service Worker (`max 100`), tuyệt đối không ghi xuống `chrome.storage.local`. -> Pin bằng test kiểm tra storage state trong E2E Task 5.

## File Structure

- `extension/lib/translator.js` (Create): Core dịch thuật thuần JS — validate độ dài ≤ 1000 ký tự, LRU cache trên RAM (100 mục), provider `chrome-builtin` (Chrome Built-in `Translator` API) và provider `http` (tùy chọn `endpoint` có `AbortSignal.timeout(8000)`).
- `extension/worker.js` (Modify): Đăng ký `chrome.contextMenus` ("Translate with FreshMind"), xử lý `onClicked` tiêm `content-translate.js` qua `chrome.scripting`, và lắng nghe `chrome.runtime.onMessage` (`TRANSLATE_REQUEST`, `TRANSLATE_PING`) gọi `translateText`.
- `extension/manifest.json` (Modify): Bổ sung `"contextMenus"`, `"activeTab"`, `"scripting"` vào `"permissions"` và `"optional_host_permissions": ["<all_urls>"]`.
- `src/content/translate.css` (Create): CSS viết riêng cho Shadow DOM (`:host` reset, biến màu sáng/tối, nút trigger nhỏ và thẻ popover kết quả).
- `src/content/translate.jsx` (Create): Preact UI gắn vào `#freshmind-translate-root` (Shadow DOM), gồm helper lọc vùng chọn (`isEditableTarget`), tính tọa độ chống tràn (`clampPopoverPosition`), trigger icon, trạng thái loading/kết quả/lỗi, nút sao chép, đóng bằng `Escape` hoặc click ra ngoài.
- `scripts/bundle.js` (Modify): Thêm entry point thứ hai `src/content/translate.jsx` → `extension/content-translate.js` (IIFE format để tiêm được bằng `chrome.scripting.executeScript`).
- `extension/lib/settings.js` (Modify): Mở rộng schema settings với nhóm `translate`: `{ enabled: boolean, targetLang: 'vi' | 'en', triggerMode: 'context-menu' | 'selection-icon', provider: 'chrome-builtin' | 'custom-http', customEndpoint: string }`.
- `src/newtab/components/SettingsDialog.jsx` (Modify): Thêm mục cấu hình Dịch nhanh (bật/tắt, ngôn ngữ đích, chế độ kích hoạt kèm xin quyền `chrome.permissions.request` khi chọn `selection-icon`).
- `extension/_locales/en/messages.json` & `extension/_locales/vi/messages.json` (Modify): Thêm chuỗi i18n cho context menu, popover dịch và phần cài đặt dịch nhanh.
- `tests/unit/translator.test.js`, `tests/unit/worker-translate.test.js`, `tests/unit/translate-ui.test.js`, `tests/e2e/translate.spec.js` (Create).

---

### Task 1: Xây dựng `extension/lib/translator.js` (Provider abstraction + LRU cache)

**Files:**
- Create: `extension/lib/translator.js`
- Test: `tests/unit/translator.test.js`

**Interfaces:**
- Consumes: `globalThis.Translator` (Chrome Built-in AI API nếu trình duyệt hỗ trợ), `fetch` (injectable cho HTTP provider và unit test).
- Produces:
  - `MAX_TRANSLATE_CHARS = 1000`
  - `createTranslatorService({ providers?, maxCacheSize?: number }) => { translate({ text, sourceLang, targetLang, provider, endpoint? }): Promise<{ translatedText: string, detectedSourceLang?: string, cached: boolean }>, clearCache(): void }`

- [ ] **Step 1: Viết failing test cho validation, LRU cache và provider fallback**

Tạo `tests/unit/translator.test.js`:
```js
import { expect, it, vi } from 'vitest';
import { createTranslatorService, MAX_TRANSLATE_CHARS } from '../../extension/lib/translator.js';

it('rejects empty text and text exceeding 1000 characters', async () => {
  const service = createTranslatorService();
  await expect(service.translate({ text: '   ', targetLang: 'vi' })).rejects.toThrow(/empty/i);
  await expect(service.translate({ text: 'a'.repeat(MAX_TRANSLATE_CHARS + 1), targetLang: 'vi' })).rejects.toThrow(/1000/);
});

it('caches identical translation requests in memory without calling provider twice', async () => {
  const mockProvider = vi.fn(async ({ text }) => ({ translatedText: `vi:${text}`, detectedSourceLang: 'en' }));
  const service = createTranslatorService({ providers: { 'chrome-builtin': mockProvider }, maxCacheSize: 2 });

  const first = await service.translate({ text: 'Stillness', sourceLang: 'en', targetLang: 'vi', provider: 'chrome-builtin' });
  const second = await service.translate({ text: 'Stillness', sourceLang: 'en', targetLang: 'vi', provider: 'chrome-builtin' });
  expect(first).toEqual({ translatedText: 'vi:Stillness', detectedSourceLang: 'en', cached: false });
  expect(second).toEqual({ translatedText: 'vi:Stillness', detectedSourceLang: 'en', cached: true });
  expect(mockProvider).toHaveBeenCalledTimes(1);
});

it('evicts the oldest cache entry when exceeding maxCacheSize', async () => {
  const mockProvider = vi.fn(async ({ text }) => ({ translatedText: text.toUpperCase() }));
  const service = createTranslatorService({ providers: { 'chrome-builtin': mockProvider }, maxCacheSize: 2 });

  await service.translate({ text: 'one', targetLang: 'vi', provider: 'chrome-builtin' });
  await service.translate({ text: 'two', targetLang: 'vi', provider: 'chrome-builtin' });
  await service.translate({ text: 'three', targetLang: 'vi', provider: 'chrome-builtin' });
  await service.translate({ text: 'one', targetLang: 'vi', provider: 'chrome-builtin' });
  expect(mockProvider).toHaveBeenCalledTimes(4);
});
```

- [ ] **Step 2: Chạy test để xác nhận FAIL**

Run: `npx vitest run tests/unit/translator.test.js`
Expected: FAIL với lỗi không tìm thấy `extension/lib/translator.js`.

- [ ] **Step 3: Implement `extension/lib/translator.js`**

- Chuẩn hóa `text = rawText.trim()`, kiểm tra `!text` và `[...text].length > MAX_TRANSLATE_CHARS`.
- Tạo LRU `Map` (mỗi lần hit thì `delete` rồi `set` lại cuối Map; khi `size > maxCacheSize` xóa key đầu tiên).
- Cài đặt provider `'chrome-builtin'`: kiểm tra `globalThis.Translator?.create` (và `LanguageDetector` nếu `sourceLang === 'auto'`), báo lỗi rõ ràng (`'BUILTIN_UNAVAILABLE'`) nếu Chrome chưa bật/hỗ trợ on-device translator.
- Cài đặt provider `'custom-http'`: validate `endpoint` là HTTPS (hoặc `http://localhost` khi dev), gửi POST JSON `{ q: text, source, target }` với `AbortSignal.timeout(8000)`, chuẩn hóa `{ translatedText }`.

- [ ] **Step 4: Chạy test để xác nhận PASS**

Run: `npx vitest run tests/unit/translator.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add extension/lib/translator.js tests/unit/translator.test.js
git commit -m "feat: add pluggable translation service with in-memory LRU cache"
```

---

### Task 2: Mở rộng Service Worker (`extension/worker.js`) và `manifest.json`

**Files:**
- Modify: `extension/manifest.json:1-11`
- Modify: `extension/worker.js:1-8`
- Modify: `extension/_locales/en/messages.json`
- Modify: `extension/_locales/vi/messages.json`
- Test: `tests/unit/worker-translate.test.js`

**Interfaces:**
- Consumes: `createTranslatorService` từ `extension/lib/translator.js`, `readPreferences` từ `extension/lib/storage.js`.
- Produces:
  - `handleTranslateMessage(message, deps)` xử lý `{ type: 'TRANSLATE_REQUEST', text, sourceLang?, targetLang? }` trả về `{ ok: true, result } | { ok: false, errorCode: string }`
  - `handleContextMenuClick(info, tab, deps)` tiêm `content-translate.js` và gửi `{ type: 'OPEN_TRANSLATE_POPOVER', text: info.selectionText }`.

- [ ] **Step 1: Viết failing test cho message handler và context menu handler của `worker.js`**

Tạo `tests/unit/worker-translate.test.js`:
```js
import { expect, it, vi } from 'vitest';
import { handleContextMenuClick, handleTranslateMessage } from '../../extension/worker.js';

it('returns structured translation payload and never writes to storage', async () => {
  const storageSet = vi.fn();
  const translate = vi.fn(async () => ({ translatedText: 'Xin chào', detectedSourceLang: 'en', cached: false }));
  const response = await handleTranslateMessage(
    { type: 'TRANSLATE_REQUEST', text: 'Hello' },
    {
      translator: { translate },
      readSettings: async () => ({ translate: { enabled: true, targetLang: 'vi', provider: 'chrome-builtin', customEndpoint: '' } }),
      storageSet
    }
  );
  expect(response).toEqual({ ok: true, result: { translatedText: 'Xin chào', detectedSourceLang: 'en', cached: false } });
  expect(storageSet).not.toHaveBeenCalled();
});

it('injects content script and dispatches selection text on context menu click', async () => {
  const executeScript = vi.fn(async () => {});
  const sendMessage = vi.fn(async () => {});
  await handleContextMenuClick(
    { menuItemId: 'freshmind-translate-selection', selectionText: 'Mindfulness' },
    { id: 42 },
    { executeScript, sendMessage }
  );
  expect(executeScript).toHaveBeenCalledWith({ target: { tabId: 42 }, files: ['content-translate.js'] });
  expect(sendMessage).toHaveBeenCalledWith(42, { type: 'OPEN_TRANSLATE_POPOVER', text: 'Mindfulness' });
});
```

- [ ] **Step 2: Chạy test để xác nhận FAIL**

Run: `npx vitest run tests/unit/worker-translate.test.js`
Expected: FAIL vì `worker.js` chưa export `handleTranslateMessage` và `handleContextMenuClick`.

- [ ] **Step 3: Cập nhật `manifest.json`, `_locales/*`, và `extension/worker.js`**

- Trong `extension/manifest.json`: thêm `"contextMenus"`, `"activeTab"`, `"scripting"` vào `"permissions"`, và thêm `"optional_host_permissions": ["<all_urls>"]`.
  - *Lưu ý tương thích test*: Kiểm tra lại `tests/e2e/freshmind.spec.js` dòng 57 (`expect(await online.evaluate(() => chrome.runtime.getManifest().permissions)).toEqual(['storage'])`) — khi triển khai Task này cần cập nhật kỳ vọng quyền ở test preview tương ứng hoặc giữ `permissions` khớp với `scripts/build.js`.
- Trong `extension/_locales/en/messages.json` và `vi/messages.json`: thêm khóa `contextMenuTranslate`, `translateTitle`, `translateCopy`, `translateCopied`, `translateLoading`, `translateTooLong`, `translateUnavailable`, `settingTranslateEnable`, `settingTranslateTarget`, `settingTranslateMode`, `translateModeContext`, `translateModeSelection`.
- Trong `extension/worker.js`: tách logic thuần thành `handleTranslateMessage` và `handleContextMenuClick` để dễ test (khi chạy trong môi trường không có `chrome`, tránh crash lúc import trong Vitest bằng `if (globalThis.chrome?.runtime)`). Khi `onInstalled`, đăng ký context menu `contexts: ['selection']`.

- [ ] **Step 4: Chạy test để xác nhận PASS**

Run: `npx vitest run tests/unit/worker-translate.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add extension/manifest.json extension/worker.js extension/_locales/ tests/unit/worker-translate.test.js
git commit -m "feat: add translation message router and context menu in worker"
```

---

### Task 3: Xây dựng Preact Shadow DOM Popover (`src/content/translate.jsx`) và cập nhật `scripts/bundle.js`

**Files:**
- Create: `src/content/translate.css`
- Create: `src/content/translate.jsx`
- Modify: `scripts/bundle.js`
- Test: `tests/unit/translate-ui.test.js`

**Interfaces:**
- Consumes: `chrome.runtime.sendMessage`, `chrome.i18n.getMessage`.
- Produces:
  - `isEditableTarget(element: Element | null): boolean`
  - `clampPopoverPosition(rect: { left: number, bottom: number, top: number }, box: { width: number, height: number }, viewport: { width: number, height: number }) => { x: number, y: number }`
  - Output bundle `extension/content-translate.js` (IIFE, guard idempotent `window.__freshmindTranslateMounted` để tiêm nhiều lần không gắn trùng listener).

- [ ] **Step 1: Viết failing test cho `isEditableTarget` và `clampPopoverPosition`**

Tạo `tests/unit/translate-ui.test.js`:
```js
import { expect, it } from 'vitest';
import { clampPopoverPosition, isEditableTarget } from '../../src/content/translate-helpers.js';

it('detects input, textarea, and contenteditable targets', () => {
  expect(isEditableTarget({ tagName: 'INPUT', isContentEditable: false })).toBe(true);
  expect(isEditableTarget({ tagName: 'TEXTAREA', isContentEditable: false })).toBe(true);
  expect(isEditableTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true);
  expect(isEditableTarget({ tagName: 'P', isContentEditable: false })).toBe(false);
});

it('clamps popover coordinates inside the viewport bounds', () => {
  const pos = clampPopoverPosition(
    { left: 950, top: 760, bottom: 780 },
    { width: 320, height: 180 },
    { width: 1024, height: 800 }
  );
  expect(pos.x).toBeLessThanOrEqual(1024 - 320 - 12);
  expect(pos.y).toBeLessThanOrEqual(800 - 180 - 12);
  expect(pos.x).toBeGreaterThanOrEqual(12);
  expect(pos.y).toBeGreaterThanOrEqual(12);
});
```

- [ ] **Step 2: Chạy test để xác nhận FAIL**

Run: `npx vitest run tests/unit/translate-ui.test.js`
Expected: FAIL với lỗi không tìm thấy `src/content/translate-helpers.js`.

- [ ] **Step 3: Implement `translate-helpers.js`, `translate.css`, `translate.jsx` và cập nhật `scripts/bundle.js`**

- Tạo `src/content/translate-helpers.js` chứa `isEditableTarget` và `clampPopoverPosition` (tách riêng logic thuần khỏi entry IIFE để test trực tiếp trong Node mà không cần DOM trình duyệt).
- Tạo `src/content/translate.css` (reset `:host { all: initial; position: fixed; z-index: 2147483647; }`, card bo góc thẩm mỹ theo bảng màu FreshMind, hỗ trợ `prefers-color-scheme: dark`).
- Tạo `src/content/translate.jsx` nạp CSS dạng inline text (`loader: { '.css': 'text' }` trong `esbuild`), tạo `#freshmind-translate-root` với `attachShadow({ mode: 'open' })`, render nút trigger khi bôi đen (nếu ở chế độ `selection-icon`) hoặc mở ngay popover khi nhận `OPEN_TRANSLATE_POPOVER`, gọi `chrome.runtime.sendMessage({ type: 'TRANSLATE_REQUEST', text })`, hỗ trợ nút Copy kết quả, phím `Escape` và click ngoài vùng host để đóng.
- Cập nhật `scripts/bundle.js` để build thêm `src/content/translate.jsx` → `extension/content-translate.js` (IIFE, `loader: { '.css': 'text' }`). Chạy `npm run bundle` và kiểm tra kích thước vẫn ≤ 500 KB.

- [ ] **Step 4: Chạy test và bundle kiểm chứng**

Run: `npx vitest run tests/unit/translate-ui.test.js && npm run bundle`
Expected: PASS và sinh ra `extension/content-translate.js`.

- [ ] **Step 5: Commit**

```bash
git add src/content/ scripts/bundle.js extension/content-translate.js tests/unit/translate-ui.test.js
git commit -m "feat: add Preact Shadow DOM quick translation popover"
```

---

### Task 4: Mở rộng `settings.js` và `SettingsDialog.jsx` cho cấu hình Dịch nhanh

**Files:**
- Modify: `extension/lib/settings.js:1-24`
- Modify: `src/newtab/components/SettingsDialog.jsx`
- Modify: `tests/unit/settings.test.js:1-18`

**Interfaces:**
- Consumes: `chrome.permissions.request`, `chrome.scripting.registerContentScripts` / `unregisterContentScripts`.
- Produces: `defaultSettings(browserLanguage)` và `normalizeSettings(settings, browserLanguage)` có thêm trường `translate: { enabled, targetLang, triggerMode, provider, customEndpoint }`.

- [ ] **Step 1: Viết failing test trong `tests/unit/settings.test.js` cho nhánh `translate` settings**

Bổ sung vào `tests/unit/settings.test.js`:
```js
it('normalizes quick translate preferences and rejects unsafe endpoints', () => {
  const defaults = defaultSettings('en');
  expect(defaults.translate).toEqual({
    enabled: true,
    targetLang: 'vi',
    triggerMode: 'context-menu',
    provider: 'chrome-builtin',
    customEndpoint: ''
  });

  const normalized = normalizeSettings({
    translate: {
      enabled: false,
      targetLang: 'invalid',
      triggerMode: 'selection-icon',
      provider: 'custom-http',
      customEndpoint: 'javascript:alert(1)'
    }
  }, 'vi');
  expect(normalized.translate).toEqual({
    enabled: false,
    targetLang: 'vi',
    triggerMode: 'selection-icon',
    provider: 'custom-http',
    customEndpoint: ''
  });
});
```
*(Chú ý: kiểm tra và cập nhật các assertion `toEqual` cũ trong `tests/unit/settings.test.js` và `tests/e2e/freshmind.spec.js` để phản ánh object `translate` mới trong `settings`.)*

- [ ] **Step 2: Chạy test để xác nhận FAIL**

Run: `npx vitest run tests/unit/settings.test.js`
Expected: FAIL vì `defaultSettings` chưa có trường `translate`.

- [ ] **Step 3: Cập nhật `extension/lib/settings.js` và `src/newtab/components/SettingsDialog.jsx`**

- Trong `extension/lib/settings.js`: chuẩn hóa `translate` (kiểm tra `customEndpoint` chỉ nhận URL `https://` hoặc `http://localhost` hợp lệ, mặc định `targetLang` đối nghịch với ngôn ngữ UI: nếu UI là `vi` → `en`, ngược lại → `vi`).
- Trong `src/newtab/components/SettingsDialog.jsx`: thêm section cấu hình Dịch nhanh (checkbox bật/tắt, chọn `targetLang`, chọn `triggerMode` — nếu chuyển sang `'selection-icon'`, gọi `chrome.permissions.request({ origins: ['<all_urls>'] })` và đăng ký dynamic content script qua `chrome.scripting.registerContentScripts`; nếu người dùng từ chối quyền thì tự động lùi về `'context-menu'` kèm thông báo).

- [ ] **Step 4: Chạy Unit Test + Coverage kiểm chứng**

Run: `npm test`
Expected: PASS với coverage ≥ 80% trên `daily.js` và `settings.js`.

- [ ] **Step 5: Commit**

```bash
git add extension/lib/settings.js src/newtab/components/SettingsDialog.jsx tests/unit/settings.test.js
git commit -m "feat: add quick translation preferences and opt-in permission flow"
```

---

### Task 5: Kiểm thử E2E (`tests/e2e/translate.spec.js`) và xác minh toàn hệ thống

**Files:**
- Create: `tests/e2e/translate.spec.js`
- Modify: `tests/e2e/freshmind.spec.js:57,107-109` (cập nhật `permissions` và `settings` shape mới nếu cần)

**Interfaces:**
- Consumes: `tests/e2e/fixtures.js`, `extension/content-translate.js`, `extension/worker.js`.
- Produces: Bộ E2E test đầy đủ cho tính năng dịch nhanh.

- [ ] **Step 1: Viết E2E test kiểm tra tiêm Shadow DOM popover, clamping, Escape và bảo mật storage**

Tạo `tests/e2e/translate.spec.js`:
1. Chặn mạng ngoài bằng `context.route`, dựng một trang HTML nội bộ có đoạn văn bản thường sát mép phải, một thẻ `<textarea>`, và CSS gây nhiễu (`* { box-sizing: content-box; font-size: 10px; }`).
2. Giả lập thông điệp `OPEN_TRANSLATE_POPOVER` hoặc tiêm `content-translate.js` vào tab (kèm mock `chrome.runtime.sendMessage` trả về `{ ok: true, result: { translatedText: 'Tĩnh tại', detectedSourceLang: 'en', cached: false } }`).
3. Xác nhận:
   - `#freshmind-translate-root` tồn tại và chứa `shadowRoot`.
   - Nội dung `'Tĩnh tại'` hiển thị bên trong Shadow DOM, không bị tràn ra ngoài `window.innerWidth`.
   - Nhấn `Escape` đóng popover hoàn toàn.
   - Bôi đen trong `<textarea>` không tự kích hoạt icon dịch.
   - Kiểm tra `chrome.storage.local.get(null)` không chứa chuỗi `'Tĩnh tại'` hay văn bản gốc.

- [ ] **Step 2: Chạy toàn bộ test suite & đóng gói**

Run:
1. `npm run bundle`
2. `npm test`
3. `npm run test:e2e`
4. `npm run build:preview`
Expected: Toàn bộ Unit Test, E2E Test (bao gồm `translate.spec.js` và `freshmind.spec.js`) và `build:preview` PASS, tổng dung lượng code/assets ≤ 500 KB, ZIP ≤ 1 MB.

- [ ] **Step 3: Commit**

```bash
git add tests/e2e/translate.spec.js tests/e2e/freshmind.spec.js
git commit -m "test: add E2E tests for Shadow DOM quick web translation"
```

---

Made by Anh Tu - Share to be share

