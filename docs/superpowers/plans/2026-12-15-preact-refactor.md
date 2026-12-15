# Preact Refactor & Mini-Widget Architecture Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor giao diện New Tab của FreshMind từ DOM thủ công (`extension/newtab.js`) sang kiến trúc component dùng Preact + `esbuild`, bổ sung widget registry cho các tiện ích nhỏ tương lai mà vẫn giữ nguyên dung lượng ≤ 500 KB và toàn bộ bộ test E2E/Accessibility hiện tại.

**Architecture:** Giữ nguyên toàn bộ tầng domain/storage thuần trong `extension/lib/*` (`daily.js`, `dataset.js`, `settings.js`, `storage.js`, `release-policy.js`). Đặt mã nguồn UI Preact vào `src/newtab/` và biên dịch bằng `esbuild` (`scripts/bundle.js`) ra `extension/newtab.js`, đồng thời đánh dấu `./lib/release-policy.js` là `external` để `tests/e2e/fixtures.js` vẫn có thể patch chính sách phát hành lúc chạy test. Việc chuyển sang declarative rendering cũng xử lý triệt để 2 lỗi tiềm ẩn hiện tại: cập nhật UI tức thì khi bấm Save settings và tránh nhân đôi thẻ `<p class="meaning">` ở chế độ song ngữ `bothMode: 'parallel'`.

**Tech Stack:** Preact (`preact`, `preact/hooks`), `esbuild`, Node.js >= 22, Vitest, Playwright, `@axe-core/playwright`.

**Spec:** [.sdlc/specs/SRS_FreshMind_v0.1.md](../../../.sdlc/specs/SRS_FreshMind_v0.1.md) và yêu cầu kiến trúc mở rộng nhiều tiện ích nhỏ bằng Preact.

## Global Constraints

- Chrome Manifest V3, `minimum_chrome_version: "120"`.
- Tổng dung lượng mã nguồn + assets trong `extension/` (không tính `extension/data/`) phải ≤ `500_000` bytes; gói ZIP đóng gói phải ≤ `1_000_000` bytes (`scripts/build.js`).
- Không gọi mạng ra ngoài khi tải New Tab (chỉ gọi `chrome.search.query` khi người dùng chủ động tìm kiếm).
- Vitest coverage phải đạt ≥ `80%` trên từng tệp cho `extension/lib/daily.js` và `extension/lib/settings.js` (`vitest.config.js`).
- Toàn bộ `tests/e2e/freshmind.spec.js` (bao gồm kiểm tra `@axe-core/playwright` WCAG 2.1 AA, chế độ thở 60s, lịch sử 7 ngày, 300 ký tự ở 360px) phải pass 100%.
- `extension/lib/release-policy.js` phải được giữ dưới dạng ES module tách biệt (`external` trong `esbuild`) để `tests/e2e/fixtures.js` ghi đè trực tiếp được khi chạy E2E mode `release`.
- Bảo toàn các ID, thuộc tính `aria-*`, `data-palette`, `data-theme`, `performance.mark('freshmind-signal-rendered')` để không phá vỡ hợp đồng UI/E2E.

## Review Focus

1. **Chống nhân đôi node khi re-render `bothMode: 'parallel'`**: Nếu người dùng đổi cấu hình nguồn/ngôn ngữ khi đang ở `bothMode: 'parallel'`, `QuoteCard` phải render khai báo (declarative) tối đa 1 câu chính + 1 câu phụ, không tạo thêm `<p class="meaning">` dư thừa như thao tác `meaning.after(secondary)` cũ. -> Pin bằng unit/component test trong Task 3.
2. **Cập nhật tức thì sau Save Settings**: Khi lưu cài đặt trong `SettingsDialog`, giao diện tab hiện tại phải áp dụng ngay `theme`, `searchForm` visibility và tính lại `selectSignals` cho ngày hôm nay mà không cần mở tab mới. -> Pin bằng E2E test bổ sung trong Task 5.
3. **Ngân sách dung lượng bundle (≤ 500 KB)**: Runtime của Preact + mã ứng dụng + font chữ cục bộ không được vượt ngưỡng 500 KB trong `scripts/build.js`. -> Pin bằng bước kiểm tra `npm run build:preview` ở Task 1 và Task 5.
4. **Focus trap, Escape và Accessibility của `<dialog>`**: Chuyển sang Preact không được làm mất `showModal()`, phím `Escape` đóng modal/thoát Calm Mode, hay focus quay về nút kích hoạt sau khi đóng. -> Pin bằng `NFR-05` axe-core E2E test ở Task 5.
5. **Tương thích `tests/e2e/fixtures.js` với `release-policy.js`**: Vì `fixtures.js` ghi đè file `extension/lib/release-policy.js` trong bản copy tạm trước khi mở Chromium, nếu `esbuild` gộp (inline) file này vào `newtab.js` thì toàn bộ E2E test `release` sẽ sai. -> Pin bằng cấu hình `external: ['./lib/release-policy.js']` ở Task 1 và chạy `npm run test:e2e` ở Task 5.

## File Structure

- `scripts/bundle.js` (Create): Script chạy `esbuild` đóng gói `src/newtab/main.jsx` → `extension/newtab.js` (ESM, JSX automatic với `preact`, `external: ['./lib/release-policy.js']`).
- `scripts/build.js` (Modify): Chạy `bundle()` trước khi kiểm tra dung lượng `bytesIn(source, true)` và nén ZIP.
- `package.json` (Modify): Thêm `preact` vào `dependencies`, `esbuild` vào `devDependencies`, thêm script `"bundle": "node scripts/bundle.js"`.
- `src/newtab/hooks/useI18n.js` (Create): Hook và helper bọc `chrome.i18n.getMessage` + `chrome.i18n.getUILanguage` + `Intl.DateTimeFormat`.
- `src/newtab/widgets/registry.js` (Create): Registry khai báo danh sách mini-widgets (slot `tools` / `panel`, điều kiện bật, component render), tạo nền tảng mở rộng nhiều tiện ích nhỏ.
- `src/newtab/components/QuoteCard.jsx` (Create): Render câu nói chính, tác giả/nguồn, nhãn loại, nghĩa và câu song ngữ phụ theo kiểu khai báo.
- `src/newtab/components/SearchBar.jsx` (Create): Render `#search-form`, `#search-input`, auto-focus khi hiển thị và gọi `chrome.search.query`.
- `src/newtab/components/Toast.jsx` (Create): Hiển thị thông báo ngắn `#toast` (`role="status"`).
- `src/newtab/components/CalmMode.jsx` (Create): Chế độ lắng lại 1 phút (`#calm-view`), bộ đếm 60s, nhịp thở 4s/6s, xử lý `Escape` và `visibilitychange`.
- `src/newtab/components/SettingsDialog.jsx` (Create): Hộp thoại `<dialog id="settings-dialog">` quản lý form cài đặt, kiểm tra bắt buộc chọn ≥ 1 nguồn, lưu `chrome.storage.local`.
- `src/newtab/components/HistoryDialog.jsx` (Create): Hộp thoại `<dialog id="history-dialog">` tải và hiển thị tối đa 7 ngày gần nhất từ `readHistory`.
- `src/newtab/App.jsx` (Create): Root component quản lý state (`settings`, `entries`, `signals`, `calmDone`, `toastKey`, modal open state), nạp dữ liệu ban đầu, áp dụng `data-theme`/`data-palette`, và render các slot widget.
- `src/newtab/main.jsx` (Create): Điểm vào mount `<App />` vào `#app` trong `extension/newtab.html`.
- `extension/newtab.html` (Modify): Giữ `<head>` + CSS + `<div id="app"></div>` tối giản để Preact mount (hoặc giữ fallback noscript tối giản).
- `extension/newtab.js` (Generated): File output do `scripts/bundle.js` sinh ra (không sửa tay).

---

### Task 1: Thiết lập pipeline Preact + esbuild và tích hợp build

**Files:**
- Modify: `package.json:1-24`
- Create: `scripts/bundle.js`
- Modify: `scripts/build.js:25-38`
- Test: `tests/unit/bundle.test.js`

**Interfaces:**
- Consumes: `src/newtab/main.jsx` (sẽ tạo placeholder tối giản trong bước kiểm chứng trước khi hoàn thiện ở Task 5; tạm thời chỉ trỏ sang entry giả lập hoặc giữ fallback trong bước test pipeline).
- Produces: `bundleExtension({ watch?: boolean }) => Promise<{ outputs: string[] }>` trong `scripts/bundle.js`, lệnh `npm run bundle`.

- [ ] **Step 1: Viết failing test kiểm tra `bundleExtension` giữ `./lib/release-policy.js` là external**

Tạo `tests/unit/bundle.test.js`:
```js
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { getBuildOptions } from '../../scripts/bundle.js';

it('configures esbuild for Preact ESM and keeps release-policy external', () => {
  const options = getBuildOptions();
  expect(options.format).toBe('esm');
  expect(options.jsx).toBe('automatic');
  expect(options.jsxImportSource).toBe('preact');
  expect(options.external).toContain('./lib/release-policy.js');
});
```

- [ ] **Step 2: Chạy test để xác nhận FAIL**

Run: `npx vitest run tests/unit/bundle.test.js`
Expected: FAIL với lỗi không tìm thấy module `scripts/bundle.js`.

- [ ] **Step 3: Cài đặt `preact` và `esbuild`, tạo `scripts/bundle.js` và cập nhật `scripts/build.js`**

1. Chạy cài đặt gói:
   `npm install preact && npm install -D esbuild`
2. Trong `package.json`, thêm `"bundle": "node scripts/bundle.js"` vào `"scripts"`.
3. Tạo `scripts/bundle.js` xuất `getBuildOptions()` và `bundleExtension({ watch = false } = {})` với `entryPoints: [{ in: 'src/newtab/main.jsx', out: 'newtab' }]`, `outdir: 'extension'`, `bundle: true`, `format: 'esm'`, `jsx: 'automatic'`, `jsxImportSource: 'preact'`, `minify: true`, `external: ['./lib/release-policy.js']`. Khi chạy trực tiếp qua CLI (`import.meta.url`), gọi `bundleExtension({ watch: process.argv.includes('--watch') })`.
4. Trong `scripts/build.js`, import và gọi `await bundleExtension()` trước khi tính `bytesIn(source, true)`.

- [ ] **Step 4: Chạy test để xác nhận PASS**

Run: `npx vitest run tests/unit/bundle.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json scripts/bundle.js scripts/build.js tests/unit/bundle.test.js
git commit -m "build: add esbuild Preact bundling pipeline"
```

---

### Task 2: Xây dựng `useI18n` hook và `WidgetRegistry`

**Files:**
- Create: `src/newtab/hooks/useI18n.js`
- Create: `src/newtab/widgets/registry.js`
- Test: `tests/unit/widget-registry.test.js`

**Interfaces:**
- Consumes: `chrome.i18n` (`getMessage`, `getUILanguage`), `Intl.DateTimeFormat`.
- Produces:
  - `createTranslator(i18n?) => { t(key: string): string, lang: string, formatDate(dateKey: string): string }`
  - `registerWidget(widgets: WidgetDef[], def: WidgetDef) => WidgetDef[]`
  - `resolveWidgets(widgets: WidgetDef[], context: { settings: object, releasePolicy: object }) => WidgetDef[]`

- [ ] **Step 1: Viết failing test cho `widget-registry` và `createTranslator`**

Tạo `tests/unit/widget-registry.test.js`:
```js
import { expect, it } from 'vitest';
import { createTranslator } from '../../src/newtab/hooks/useI18n.js';
import { registerWidget, resolveWidgets } from '../../src/newtab/widgets/registry.js';

it('filters and orders enabled widgets by slot and priority', () => {
  const list = [
    { id: 'search', slot: 'tools', order: 20, isEnabled: ({ settings, releasePolicy }) => settings.showSearch && releasePolicy.searchApproved, Component: () => null },
    { id: 'actions', slot: 'tools', order: 10, isEnabled: () => true, Component: () => null }
  ];
  const enabled = resolveWidgets(list, {
    slot: 'tools',
    settings: { showSearch: false },
    releasePolicy: { searchApproved: true }
  });
  expect(enabled.map(w => w.id)).toEqual(['actions']);
});

it('rejects duplicate widget ids on registration', () => {
  const base = [{ id: 'actions', slot: 'tools', order: 10, isEnabled: () => true, Component: () => null }];
  expect(() => registerWidget(base, { ...base[0] })).toThrow(/Duplicate widget id/);
});

it('translates keys and formats UTC date keys safely', () => {
  const { t, formatDate } = createTranslator({ getMessage: k => `msg:${k}`, getUILanguage: () => 'en-US' });
  expect(t('appName')).toBe('msg:appName');
  expect(formatDate('2030-06-10')).toContain('2030');
});
```

- [ ] **Step 2: Chạy test để xác nhận FAIL**

Run: `npx vitest run tests/unit/widget-registry.test.js`
Expected: FAIL với lỗi không tìm thấy file.

- [ ] **Step 3: Implement `useI18n.js` và `widgets/registry.js`**

- Trong `src/newtab/hooks/useI18n.js`: viết `createTranslator(i18n = globalThis.chrome?.i18n)` trả về `{ t, lang, formatDate }` và hook `useI18n()` dùng `useMemo`.
- Trong `src/newtab/widgets/registry.js`: viết `registerWidget(widgets, def)` (throw nếu trùng `id` hoặc thiếu `Component`) và `resolveWidgets(widgets, { slot, settings, releasePolicy })` lọc theo `slot` + `isEnabled` rồi sắp xếp tăng dần theo `order`.

- [ ] **Step 4: Chạy test để xác nhận PASS**

Run: `npx vitest run tests/unit/widget-registry.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/newtab/hooks/useI18n.js src/newtab/widgets/registry.js tests/unit/widget-registry.test.js
git commit -m "feat: add Preact i18n helper and mini-widget registry"
```

---

### Task 3: Xây dựng `QuoteCard`, `SearchBar` và `Toast`

**Files:**
- Create: `src/newtab/components/QuoteCard.jsx`
- Create: `src/newtab/components/SearchBar.jsx`
- Create: `src/newtab/components/Toast.jsx`
- Test: `tests/unit/quote-card.test.js`

**Interfaces:**
- Consumes: `t` từ `useI18n`, `chrome.search.query`.
- Produces:
  - `QuoteCard({ signals, browserLanguage, fallback, t })`
  - `SearchBar({ visible, onError, t })`
  - `Toast({ message })`

- [ ] **Step 1: Viết failing test kiểm tra render `QuoteCard` ở chế độ song ngữ không bị nhân đôi node**

Tạo `tests/unit/quote-card.test.js` dùng `preact-render-to-string` (hoặc kiểm tra VNode trả về từ `QuoteCard` trực tiếp không cần cài thêm package):
```js
import { expect, it } from 'vitest';
import { formatSecondaryQuote, normalizeRenderedSignals } from '../../src/newtab/components/QuoteCard.jsx';

it('falls back to default reflection when signals list is empty', () => {
  const fallback = { text: 'Fallback', source: 'FreshMind' };
  expect(normalizeRenderedSignals([], fallback)).toEqual([fallback]);
});

it('formats secondary parallel signal cleanly without extra attribution when missing', () => {
  expect(formatSecondaryQuote({ text: 'Hello', author: 'Seneca', source: 'Letters' })).toBe('“Hello” — Seneca');
  expect(formatSecondaryQuote({ text: 'Xin chào', author: null, source: 'Tục ngữ' })).toBe('“Xin chào” — Tục ngữ');
});
```

- [ ] **Step 2: Chạy test để xác nhận FAIL**

Run: `npx vitest run tests/unit/quote-card.test.js`
Expected: FAIL với lỗi không tìm thấy `QuoteCard.jsx`.

- [ ] **Step 3: Implement `QuoteCard.jsx`, `SearchBar.jsx`, `Toast.jsx`**

- `QuoteCard.jsx`: xuất `normalizeRenderedSignals(signals, fallback)`, `formatSecondaryQuote(signal)`, và component `QuoteCard` giữ nguyên DOM structure (`<main class="daily">`, `<figure class="quote">`, `#quote-text`, `#quote-attribution`, `#quote-type`, `#quote-meaning`, và điều kiện `{additional && <p class="meaning" lang={additional.lang}>{formatSecondaryQuote(additional)}</p>}` để Preact tự động unmount khi đổi settings).
- `SearchBar.jsx`: giữ `#search-form`, `#search-input`, `hidden={!visible}`, dùng `useEffect` auto-focus khi `visible === true && document.activeElement === document.body`, xử lý submit gọi `chrome.search.query({ text, disposition: 'CURRENT_TAB' })` và chặn double-submit bằng `searchingRef`.
- `Toast.jsx`: render `<div id="toast" class="toast" role="status" aria-atomic="true" hidden={!message}>{message}</div>`.

- [ ] **Step 4: Chạy test để xác nhận PASS**

Run: `npx vitest run tests/unit/quote-card.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/newtab/components/QuoteCard.jsx src/newtab/components/SearchBar.jsx src/newtab/components/Toast.jsx tests/unit/quote-card.test.js
git commit -m "feat: add QuoteCard, SearchBar, and Toast Preact components"
```

---

### Task 4: Xây dựng `CalmMode` (Chế độ lắng lại 1 phút)

**Files:**
- Create: `src/newtab/components/CalmMode.jsx`
- Test: `tests/unit/calm-mode.test.js`

**Interfaces:**
- Consumes: `t` từ `useI18n`.
- Produces:
  - `computeCalmState(elapsedMs: number) => { completed: boolean, countdown: string, breathKey: 'breathIn' | 'breathOut' }`
  - `CalmMode({ active, onFinish, t })`

- [ ] **Step 1: Viết failing test cho logic tính thời gian và chu kỳ thở 4s/6s**

Tạo `tests/unit/calm-mode.test.js`:
```js
import { expect, it } from 'vitest';
import { computeCalmState } from '../../src/newtab/components/CalmMode.jsx';

it('computes 60s countdown and 4s in / 6s out breath cycle', () => {
  expect(computeCalmState(0)).toEqual({ completed: false, countdown: '1:00', breathKey: 'breathIn' });
  expect(computeCalmState(4000)).toEqual({ completed: false, countdown: '0:56', breathKey: 'breathOut' });
  expect(computeCalmState(10000)).toEqual({ completed: false, countdown: '0:50', breathKey: 'breathIn' });
  expect(computeCalmState(59000)).toEqual({ completed: false, countdown: '0:01', breathKey: 'breathOut' });
  expect(computeCalmState(60000)).toEqual({ completed: true, countdown: '0:00', breathKey: 'breathOut' });
});
```

- [ ] **Step 2: Chạy test để xác nhận FAIL**

Run: `npx vitest run tests/unit/calm-mode.test.js`
Expected: FAIL với lỗi không tìm thấy `CalmMode.jsx`.

- [ ] **Step 3: Implement `src/newtab/components/CalmMode.jsx`**

- Xuất `computeCalmState(elapsedMs)` xử lý chính xác `elapsed >= 60_000` và `elapsed % 10_000 < 4000 ? 'breathIn' : 'breathOut'`.
- Component `CalmMode` dùng `useEffect` khi `active === true`: gắn `document.body.classList.add('calming')`, tạo `setInterval(..., 100)`, lắng nghe `keydown` (`Escape` → `onFinish(false)`) và `visibilitychange`, focus nút `#calm-exit`, dọn sạch timer/listener khi unmount hoặc thoát. Giữ nguyên các ID `#calm-view`, `#breath-circle`, `#breath-label`, `#calm-countdown`, `#calm-exit`.

- [ ] **Step 4: Chạy test để xác nhận PASS**

Run: `npx vitest run tests/unit/calm-mode.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/newtab/components/CalmMode.jsx tests/unit/calm-mode.test.js
git commit -m "feat: add CalmMode Preact component"
```

---

### Task 5: Xây dựng `SettingsDialog`, `HistoryDialog`, ghép `App.jsx` và kiểm thử toàn bộ hệ thống

**Files:**
- Create: `src/newtab/components/SettingsDialog.jsx`
- Create: `src/newtab/components/HistoryDialog.jsx`
- Create: `src/newtab/App.jsx`
- Create: `src/newtab/main.jsx`
- Modify: `extension/newtab.html:1-112`
- Modify: `tests/e2e/freshmind.spec.js:85-125` (bổ sung assertion kiểm tra đổi settings cập nhật ngay trên tab hiện tại)

**Interfaces:**
- Consumes: `daily.js`, `dataset.js`, `settings.js`, `storage.js`, `release-policy.js`, tất cả components từ Task 2–4.
- Produces: Bundle hoàn chỉnh `extension/newtab.js` và giao diện New Tab hoạt động đầy đủ.

- [ ] **Step 1: Bổ sung kiểm thử E2E xác nhận đổi Settings áp dụng ngay trên tab hiện tại**

Trong `tests/e2e/freshmind.spec.js` (ca `AC-06.1–3`), bổ sung assertion ngay sau khi bấm `#settings-save` trên `page` (trước khi mở `next` tab):
```js
await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
await expect(page.locator('#search-form')).toBeHidden();
await expect(quoteText(page)).toHaveText(quotes.find(q => q.type === 'CA_DAO').text);
```

- [ ] **Step 2: Implement `SettingsDialog.jsx`, `HistoryDialog.jsx`, `App.jsx`, `main.jsx` và cập nhật `extension/newtab.html`**

- `SettingsDialog.jsx`: dùng `useRef` trỏ `<dialog id="settings-dialog">`, gọi `showModal()`/`close()` đồng bộ theo prop `open`, xử lý validation chọn ít nhất 1 `sources` (hiển thị `#settings-warning` với `role="alert"`), gọi `chrome.storage.local.set({ settings: next })` và gọi `onSaved(next)`.
- `HistoryDialog.jsx`: dùng `useRef` trỏ `<dialog id="history-dialog">`, khi mở sẽ gọi `chrome.storage.local.get(['history', 'dailySignal'])` + `readHistory(storage, today)` để render tối đa 7 mục `#history-list li`.
- `App.jsx`:
  - Khởi tạo `DEFAULT_WIDGETS` (gồm `search` widget trong slot `tools` và khung mở rộng cho các widget mới).
  - Trong `useEffect` khởi động: đặt `document.documentElement.lang`, `dataset.palette`, gọi song song `loadDataset` + `readPreferences`, tính `selectSignals`, gọi `recordSignal`, và cập nhật state.
  - Khi `settings` thay đổi từ `SettingsDialog.onSaved(next)`: cập nhật state `settings`, chạy lại `selectSignals` ngay trong `useMemo`/`useEffect` để tab hiện tại đổi theme, search bar và quote tức thì (kèm `performance.mark('freshmind-signal-rendered')`).
- `extension/newtab.html`: giữ nguyên `<head>` (`newtab.css`, `<script type="module" src="./newtab.js"></script>`) và rút gọn `<body>` thành `<div id="app"></div>`.
- Chạy `npm run bundle` để sinh `extension/newtab.js`.

- [ ] **Step 3: Chạy toàn bộ Unit Test, E2E Test và Build Preview**

Run:
1. `npm test` -> Expected: PASS với coverage ≥ 80% trên `daily.js`, `settings.js`.
2. `npm run test:e2e` -> Expected: Toàn bộ E2E + axe-core PASS (bao gồm assertion live-update ở Step 1).
3. `npm run build:preview` -> Expected: Xuất `dist/freshmind-preview.zip` thành công với tổng code/assets ≤ 500 KB và ZIP ≤ 1 MB.

- [ ] **Step 4: Commit**

```bash
git add extension/newtab.html extension/newtab.js src/newtab/ tests/e2e/freshmind.spec.js
git commit -m "feat: refactor New Tab UI to Preact with widget registry"
```

---

Made by Anh Tu - Share to be share

