# Preact Refactor, Pixel-Art Zero-Chrome UI & AI News Hub Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor giao diện New Tab của FreshMind từ DOM thủ công (`extension/newtab.js`) sang kiến trúc component dùng Preact + `esbuild` + `WidgetRegistry`, đồng thời tái thiết kế toàn bộ UI thành một **Pixel-Art Zero-Chrome Information-Dense Hub**:
1. Loại bỏ toàn bộ thành phần trang trí không mang thông tin (`<header class="masthead">`, logo/brand text, footer thừa) để tối ưu ≥ 95% diện tích viewport cho nội dung.
2. Cột trái là **AI News Radar** tổng hợp tin tức AI mới nhất từ 5 ông lớn: **Claude (Anthropic)**, **Google (Gemini)**, **Meta AI**, **xAI (Grok)** và **ChatGPT (OpenAI)**.
3. Cột phải là **Redesigned Quote Module** theo phong cách hộp thoại Pixel RPG/Terminal + Search Bar + các slot mở rộng mini-widget.
4. Góc trên-phải chỉ giữ duy nhất **Hamburger Icon** (`#menu-toggle`) để thu gọn Settings, History và các thao tác phụ vào Collapsible Drawer (`#nav-drawer`).
5. Bảo toàn 100% ràng buộc dung lượng (≤ 500 KB mã nguồn + assets), chế độ offline-first (0 external request khi mở New Tab) và chuẩn Accessibility WCAG 2.1 AA.

**Architecture:** Giữ nguyên toàn bộ tầng domain/storage thuần trong `extension/lib/*` (`daily.js`, `dataset.js`, `settings.js`, `storage.js`, `release-policy.js`) và bổ sung `extension/lib/ai-news.js` + `extension/data/ai-news.json`. Đặt mã nguồn UI Preact vào `src/newtab/` và biên dịch bằng `esbuild` (`scripts/bundle.js`) ra `extension/newtab.js`, đánh dấu `./lib/release-policy.js` là `external` để `tests/e2e/fixtures.js` vẫn có thể patch chính sách phát hành lúc chạy test. Việc chuyển sang declarative rendering cũng xử lý triệt để 2 lỗi tiềm ẩn hiện tại: cập nhật UI tức thì khi bấm Save settings và tránh nhân đôi thẻ `<p class="meaning">` ở chế độ song ngữ `bothMode: 'parallel'`.

```mermaid
flowchart LR
  subgraph Data["Offline-First Data Layer"]
    D1["extension/data/quotes.json"]
    D2["extension/data/ai-news.json"]
    L1["extension/lib/* (daily, settings, storage)"]
    L2["extension/lib/ai-news.js"]
    S1["chrome.storage.local (aiNewsCache, settings, history)"]
    D1 --> L1
    D2 --> L2
    S1 <--> L1
    S1 <--> L2
  end

  subgraph UI["Zero-Chrome Pixel UI (Preact)"]
    A["App.jsx (2-Column Grid)"]
    LF["Left Slot: AiNewsFeed (Claude, Google, Meta, xAI, ChatGPT)"]
    RP["Right Slot: QuoteCard (Pixel Dialogue) + SearchBar"]
    HM["Floating Hamburger (#menu-toggle) -> #nav-drawer"]
    DG["Dialogs (#settings-dialog, #history-dialog) & CalmMode"]
    A --> LF
    A --> RP
    A --> HM
    HM --> DG
  end

  L1 --> A
  L2 --> LF
```

**Design Trade-offs (Đánh đổi kiến trúc):**
- **Offline-first (`NFR-02`) vs Live AI News:** `tests/e2e/freshmind.spec.js` bắt buộc 0 external network request khi mở New Tab và `manifest.permissions` chỉ có `["storage"]`. Nếu `fetch` RSS/API trực tiếp khi mở tab, test `NFR-02` và `AC-01` sẽ fail ngay lập tức và làm chậm trải nghiệm mở tab.
  - *Giải pháp 2 tầng:* (1) **Instant Load (0ms network)**: khi mount, `AiNewsFeed` đọc từ `chrome.storage.local.get('aiNewsCache')`, nếu chưa có thì fallback về snapshot đóng gói `extension/data/ai-news.json`. (2) **On-demand Sync**: nút `Sync` trong cột AI News hoặc Drawer chỉ gọi `fetch` khi người dùng chủ động bấm (hỗ trợ parse RSS/Atom/JSON feed chuẩn, không thêm `host_permissions` bắt buộc vào bản mặc định).
- **Pixel Art Typography vs Tiếng Việt & WCAG 2.1 AA:** Các font pixel thuần (`Press Start 2P`, `Silkscreen`) thường thiếu dấu tiếng Việt hoàn chỉnh và gây mỏi mắt với câu 300 ký tự ở màn hình 360px (`AC-01.3`).
  - *Giải pháp:* Tạo thẩm mỹ Pixel Art bằng **CSS geometry** (`border-radius: 0`, viền cứng `2px solid`, bóng đổ bậc thang `4px 4px 0 0`, nền dot-matrix CSS thuần 0 KB, icon SVG pixel 16×16 `shape-rendering="crispEdges"`), dùng font monospace crisp cho nhãn/badge/thời gian, và giữ **Geist** (đã tối ưu tiếng Việt, 37 KB) cho nội dung đọc chính (Quote & AI News) để đảm bảo dễ đọc và đạt chuẩn WCAG 2.1 AA.
- **Hamburger Drawer vs E2E Contract hiện tại:** Di chuyển `#settings-button` và `#history-button` vào `#nav-drawer` sẽ khiến selector hiện tại trong `tests/e2e/freshmind.spec.js` không click trực tiếp được khi drawer đóng.
  - *Giải pháp:* Cập nhật helper `openSettings(page)` và case `AC-07.1`, `NFR-05` đi qua `#menu-toggle` → `#nav-drawer` → `#settings-button` / `#history-button`, đồng thời kiểm tra phím `Escape` và focus restoration đạt WCAG 2.1 AA.

**Tech Stack:** Preact (`preact`, `preact/hooks`), `esbuild`, Node.js >= 22, Vitest, Playwright, `@axe-core/playwright`.

**Spec:** [.sdlc/specs/SRS_FreshMind_v0.1.md](../../../.sdlc/specs/SRS_FreshMind_v0.1.md) và yêu cầu thiết kế lại UI Pixel-Art Zero-Chrome Hub.

## Global Constraints

- Chrome Manifest V3, `minimum_chrome_version: "120"`.
- Tổng dung lượng mã nguồn + assets trong `extension/` (không tính `extension/data/`) phải ≤ `500_000` bytes; gói ZIP đóng gói phải ≤ `1_000_000` bytes (`scripts/build.js`).
- Không gọi mạng ra ngoài khi tải New Tab (chỉ gọi `chrome.search.query` khi người dùng chủ động tìm kiếm, hoặc `fetch` feed khi người dùng bấm nút `Sync` AI News).
- Zero-chrome layout: không render `<header class="masthead">`, không render logo/brand text trên màn hình chính; tối thiểu 95% viewport dành cho 2 cột thông tin (AI News + Quote).
- Responsive: desktop `>= 900px` dùng 2 cột (`minmax(0, 1.45fr) minmax(300px, 1fr)`), mobile `360px` xếp chồng 1 cột không tràn ngang (`scrollWidth <= clientWidth`), giữ pass `AC-01.3` (300 ký tự không clipping).
- Vitest coverage phải đạt ≥ `80%` trên từng tệp cho `extension/lib/daily.js` và `extension/lib/settings.js` (`vitest.config.js`).
- Toàn bộ `tests/e2e/freshmind.spec.js` (bao gồm kiểm tra `@axe-core/playwright` WCAG 2.1 AA, chế độ thở 60s, lịch sử 7 ngày, 300 ký tự ở 360px, AI News Radar) phải pass 100%.
- `extension/lib/release-policy.js` phải được giữ dưới dạng ES module tách biệt (`external` trong `esbuild`) để `tests/e2e/fixtures.js` ghi đè trực tiếp được khi chạy E2E mode `release`.
- Bảo toàn các ID cốt lõi (`#quote-text`, `#quote-attribution`, `#quote-type`, `#quote-meaning`, `#today-date`, `#search-form`, `#search-input`, `#calm-button`, `#copy-button`, `#next-quote-button`, `#calm-done`, `#calm-view`, `#breath-circle`, `#breath-label`, `#calm-countdown`, `#calm-exit`, `#settings-dialog`, `#history-dialog`, `#toast`) và `performance.mark('freshmind-signal-rendered')`.

## Review Focus

1. **Chống nhân đôi node khi re-render `bothMode: 'parallel'`**: Nếu người dùng đổi cấu hình nguồn/ngôn ngữ khi đang ở `bothMode: 'parallel'`, `QuoteCard` phải render khai báo (declarative) tối đa 1 câu chính + 1 câu phụ, không tạo thêm `<p class="meaning">` dư thừa như thao tác `meaning.after(secondary)` cũ. -> Pin bằng unit test trong Task 5.
2. **Cập nhật tức thì sau Save Settings**: Khi lưu cài đặt trong `SettingsDialog`, giao diện tab hiện tại phải áp dụng ngay `theme`, `searchForm` visibility và tính lại `selectSignals` cho ngày hôm nay mà không cần mở tab mới. -> Pin bằng E2E test bổ sung trong Task 7.
3. **Ngân sách dung lượng bundle (≤ 500 KB)**: Runtime của Preact + mã ứng dụng + Pixel CSS + font chữ cục bộ không được vượt ngưỡng 500 KB trong `scripts/build.js`. -> Pin bằng `npm run build:preview` ở Task 1 và Task 7.
4. **Focus trap, Escape và Accessibility của `<dialog>`**: Chuyển sang Preact không được làm mất `showModal()`, phím `Escape` đóng modal/thoát Calm Mode, hay focus quay về nút kích hoạt sau khi đóng. -> Pin bằng `NFR-05` axe-core E2E test ở Task 7.
5. **Tương thích `tests/e2e/fixtures.js` với `release-policy.js`**: Vì `fixtures.js` ghi đè file `extension/lib/release-policy.js` trong bản copy tạm trước khi mở Chromium, nếu `esbuild` gộp (inline) file này vào `newtab.js` thì toàn bộ E2E test `release` sẽ sai. -> Pin bằng `external: ['./lib/release-policy.js']` ở Task 1 và `npm run test:e2e` ở Task 7.
6. **Zero network on load cho AI News**: Xác nhận `AiNewsFeed` chỉ đọc local snapshot/cache khi mount, tuyệt đối không `fetch` ra internet khi mở tab mới (`NFR-02`). -> Pin bằng E2E test trong Task 7.
7. **Keyboard & Focus Flow cho Hamburger Drawer**: Tab từ `#search-input` tới `#menu-toggle`, Enter mở `#nav-drawer`, chọn `#settings-button` mở `#settings-dialog`, nhấn Escape khôi phục focus hợp lệ và pass `@axe-core/playwright` WCAG 2.1 AA. -> Pin bằng `NFR-05` ở Task 7.

## File Structure

- `scripts/bundle.js` (Create): Script chạy `esbuild` đóng gói `src/newtab/main.jsx` → `extension/newtab.js` (ESM, JSX automatic với `preact`, `external: ['./lib/release-policy.js']`).
- `scripts/build.js` (Modify): Chạy `bundleExtension()` trước khi kiểm tra dung lượng `bytesIn(source, true)` và nén ZIP.
- `package.json` (Modify): Thêm `preact` vào `dependencies`, `esbuild` vào `devDependencies`, thêm script `"bundle": "node scripts/bundle.js"`.
- `extension/lib/ai-news.js` (Create): Domain module thuần quản lý 5 provider (`claude`, `google`, `meta`, `xai`, `chatgpt`), lọc theo hãng, sắp xếp theo thời gian, đọc snapshot `extension/data/ai-news.json` + cache `chrome.storage.local`, và parser RSS/Atom/JSON thuần cho nút Sync thủ công.
- `extension/data/ai-news.json` (Create): Offline snapshot chứa tin tức AI mới nhất từ 5 hãng (`claude`, `google`, `meta`, `xai`, `chatgpt`) theo schema `{ id, provider, title, summary, url, publishedAt }`.
- `extension/newtab.css` (Modify): Thiết kế lại toàn bộ CSS theo **Pixel Art Design System** (0px radius, viền cứng 2px, hard pixel shadows, dot-matrix background, 5 palettes light/dark tương phản AA, 2-column zero-chrome grid, compact AI News cards, Pixel Dialogue Quote card, Floating Hamburger button + Slide-over Drawer, Pixel Breath Core cho Calm Mode).
- `extension/_locales/en/messages.json` & `extension/_locales/vi/messages.json` (Modify): Bổ sung i18n keys cho Hamburger menu (`menuToggle`, `menuTitle`) và AI News (`aiNewsTitle`, `aiNewsAll`, `aiNewsSync`, `aiNewsEmpty`, `aiNewsOffline`).
- `src/newtab/hooks/useI18n.js` (Create): Hook và helper bọc `chrome.i18n.getMessage` + `chrome.i18n.getUILanguage` + `Intl.DateTimeFormat`.
- `src/newtab/widgets/registry.js` (Create): Registry khai báo danh sách mini-widgets theo đa slot (`left-feed`, `right-primary`, `right-tools`, `drawer-actions`).
- `src/newtab/components/AiNewsFeed.jsx` (Create): Cột trái — bộ lọc pixel chips (`ALL`, `CLAUDE`, `GOOGLE`, `META`, `XAI`, `CHATGPT`), danh sách tin mật độ cao, nút `Sync` thủ công + trạng thái cache.
- `src/newtab/components/QuoteCard.jsx` (Create): Cột phải — thiết kế lại theo khung thoại Pixel RPG/Terminal, meta bar gọn gàng (`#quote-type` + `#today-date`), thanh actions tích hợp (`#calm-button`, `#copy-button`, `#next-quote-button`), nghĩa và câu song ngữ khai báo.
- `src/newtab/components/SearchBar.jsx` (Create): Render `#search-form`, `#search-input` phong cách pixel input, auto-focus khi hiển thị và gọi `chrome.search.query`.
- `src/newtab/components/Toast.jsx` (Create): Hiển thị thông báo ngắn `#toast` (`role="status"`).
- `src/newtab/components/CalmMode.jsx` (Create): Chế độ lắng lại 1 phút (`#calm-view`), bộ đếm 60s, nhịp thở 4s/6s với khối Pixel Breath Core, xử lý `Escape` và `visibilitychange`.
- `src/newtab/components/HamburgerMenu.jsx` (Create): Nút Hamburger pixel góc trên-phải (`#menu-toggle`) + Collapsible Drawer (`#nav-drawer`) chứa `#settings-button`, `#history-button`, nút đồng bộ AI News, đóng bằng click-outside hoặc `Escape`.
- `src/newtab/components/SettingsDialog.jsx` (Create): Hộp thoại `<dialog id="settings-dialog">` quản lý form cài đặt, kiểm tra bắt buộc chọn ≥ 1 nguồn, lưu `chrome.storage.local`.
- `src/newtab/components/HistoryDialog.jsx` (Create): Hộp thoại `<dialog id="history-dialog">` tải và hiển thị tối đa 7 ngày gần nhất từ `readHistory`.
- `src/newtab/App.jsx` (Create): Root component quản lý state, nạp dữ liệu song song (`quotes`, `settings`, `aiNews`), áp dụng `data-theme`/`data-palette`, và render bố cục 2 cột Zero-Chrome + Floating Hamburger.
- `src/newtab/main.jsx` (Create): Điểm vào mount `<App />` vào `#app` trong `extension/newtab.html`.
- `extension/newtab.html` (Modify): Giữ `<head>` + CSS + `<div id="app"></div>` tối giản để Preact mount.
- `extension/newtab.js` (Generated): File output do `scripts/bundle.js` sinh ra (không sửa tay).

---

### Task 1: Thiết lập pipeline Preact + esbuild và tích hợp build

**Files:**
- Modify: `package.json:1-24`
- Create: `scripts/bundle.js`
- Modify: `scripts/build.js:25-38`
- Test: `tests/unit/bundle.test.js`

**Interfaces:**
- Consumes: `src/newtab/main.jsx` (tạo ở Task 6; ở Task 1 chỉ kiểm tra config `getBuildOptions()`).
- Produces: `bundleExtension({ watch?: boolean }) => Promise<{ outputs: string[] }>` trong `scripts/bundle.js`, lệnh `npm run bundle`.

- [ ] **Step 1: Viết failing test kiểm tra `bundleExtension` giữ `./lib/release-policy.js` là external**

Tạo `tests/unit/bundle.test.js`:
```js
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

### Task 2: Xây dựng `useI18n` hook và `WidgetRegistry` đa slot

**Files:**
- Create: `src/newtab/hooks/useI18n.js`
- Create: `src/newtab/widgets/registry.js`
- Test: `tests/unit/widget-registry.test.js`

**Interfaces:**
- Consumes: `chrome.i18n` (`getMessage`, `getUILanguage`), `Intl.DateTimeFormat`.
- Produces:
  - `createTranslator(i18n?) => { t(key: string): string, lang: string, formatDate(dateKey: string): string }`
  - `registerWidget(widgets: WidgetDef[], def: WidgetDef) => WidgetDef[]`
  - `resolveWidgets(widgets: WidgetDef[], context: { slot: 'left-feed' | 'right-primary' | 'right-tools' | 'drawer-actions', settings: object, releasePolicy: object }) => WidgetDef[]`

- [ ] **Step 1: Viết failing test cho `widget-registry` và `createTranslator`**

Tạo `tests/unit/widget-registry.test.js`:
```js
import { expect, it } from 'vitest';
import { createTranslator } from '../../src/newtab/hooks/useI18n.js';
import { registerWidget, resolveWidgets } from '../../src/newtab/widgets/registry.js';

it('filters and orders enabled widgets by slot and priority', () => {
  const list = [
    { id: 'search', slot: 'right-tools', order: 20, isEnabled: ({ settings, releasePolicy }) => settings.showSearch && releasePolicy.searchApproved, Component: () => null },
    { id: 'ai-news', slot: 'left-feed', order: 10, isEnabled: () => true, Component: () => null },
    { id: 'quote', slot: 'right-primary', order: 10, isEnabled: () => true, Component: () => null }
  ];
  expect(resolveWidgets(list, {
    slot: 'right-tools',
    settings: { showSearch: false },
    releasePolicy: { searchApproved: true }
  }).map(w => w.id)).toEqual([]);

  expect(resolveWidgets(list, {
    slot: 'left-feed',
    settings: {},
    releasePolicy: {}
  }).map(w => w.id)).toEqual(['ai-news']);
});

it('rejects duplicate widget ids on registration', () => {
  const base = [{ id: 'ai-news', slot: 'left-feed', order: 10, isEnabled: () => true, Component: () => null }];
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
git commit -m "feat: add Preact i18n helper and multi-slot widget registry"
```

---

### Task 3: Xây dựng tầng dữ liệu AI News Radar (Offline-first + On-demand Sync)

**Files:**
- Create: `extension/lib/ai-news.js`
- Create: `extension/data/ai-news.json`
- Test: `tests/unit/ai-news.test.js`

**Interfaces:**
- Consumes: `extension/data/ai-news.json`, `chrome.storage.local` (`aiNewsCache`).
- Produces:
  - `AI_PROVIDERS`: danh sách 5 provider chuẩn `['claude', 'google', 'meta', 'xai', 'chatgpt']` kèm metadata (`label`, `badge`, `feedUrl`).
  - `normalizeNewsItems(rawItems: unknown[]) => AiNewsItem[]`
  - `filterNewsByProvider(items: AiNewsItem[], provider: string) => AiNewsItem[]`
  - `parseFeedXml(xmlText: string, provider: string) => AiNewsItem[]`
  - `loadLocalAiNews(storage, fetchSnapshot?) => Promise<{ items: AiNewsItem[], updatedAt: string | null, source: 'cache' | 'snapshot' }>`

- [ ] **Step 1: Viết failing test cho `ai-news.js`**

Tạo `tests/unit/ai-news.test.js`:
```js
import { expect, it } from 'vitest';
import {
  AI_PROVIDERS,
  filterNewsByProvider,
  loadLocalAiNews,
  normalizeNewsItems,
  parseFeedXml
} from '../../extension/lib/ai-news.js';

it('exposes the 5 major AI providers', () => {
  expect(AI_PROVIDERS.map(p => p.id)).toEqual(['claude', 'google', 'meta', 'xai', 'chatgpt']);
});

it('normalizes, sorts descending by publishedAt, and filters by provider', () => {
  const items = normalizeNewsItems([
    { id: '1', provider: 'claude', title: 'Claude Update', url: 'https://anthropic.com', publishedAt: '2026-12-10T00:00:00Z' },
    { id: '2', provider: 'xai', title: 'Grok Update', url: 'https://x.ai', publishedAt: '2026-12-12T00:00:00Z' },
    { id: 'bad', provider: 'unknown', title: 'Invalid' }
  ]);
  expect(items.map(i => i.id)).toEqual(['2', '1']);
  expect(filterNewsByProvider(items, 'claude').map(i => i.id)).toEqual(['1']);
  expect(filterNewsByProvider(items, 'all')).toHaveLength(2);
});

it('parses simple RSS/Atom XML items safely without DOMParser dependency', () => {
  const rss = `<rss><channel><item><title>Gemini 3 Release</title><link>https://blog.google/ai</link><pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate></item></channel></rss>`;
  const parsed = parseFeedXml(rss, 'google');
  expect(parsed).toHaveLength(1);
  expect(parsed[0]).toMatchObject({ provider: 'google', title: 'Gemini 3 Release', url: 'https://blog.google/ai' });
});

it('loads cached news first and falls back to local snapshot without external network', async () => {
  const emptyStorage = { get: async () => ({}) };
  const result = await loadLocalAiNews(emptyStorage, async () => [
    { id: 's1', provider: 'meta', title: 'Llama News', url: 'https://ai.meta.com', publishedAt: '2026-12-15T00:00:00Z' }
  ]);
  expect(result.source).toBe('snapshot');
  expect(result.items).toHaveLength(1);
});
```

- [ ] **Step 2: Chạy test để xác nhận FAIL**

Run: `npx vitest run tests/unit/ai-news.test.js`
Expected: FAIL với lỗi không tìm thấy `extension/lib/ai-news.js`.

- [ ] **Step 3: Implement `extension/lib/ai-news.js` và tạo `extension/data/ai-news.json`**

- `extension/lib/ai-news.js`:
  - Định nghĩa `AI_PROVIDERS` cho 5 hãng: `claude` (Claude / Anthropic), `google` (Google / Gemini), `meta` (Meta AI), `xai` (xAI / Grok), `chatgpt` (ChatGPT / OpenAI).
  - `normalizeNewsItems`: lọc item hợp lệ (có `title`, `url` bắt đầu bằng `https://`, `provider` thuộc 5 hãng), loại bỏ HTML tag thừa, sắp xếp mới nhất trước.
  - `parseFeedXml`: regex/string parser nhẹ hỗ trợ cả `<item>` (RSS) và `<entry>` (Atom) chạy được trong cả browser lẫn Node test, loại bỏ CDATA và HTML tags.
  - `loadLocalAiNews`: ưu tiên `storage.get('aiNewsCache')`; nếu rỗng hoặc lỗi thì đọc snapshot nội bộ `./data/ai-news.json` (tuyệt đối không gọi `https://`).
  - `syncAiNewsFeeds(storage, fetchImpl = fetch)`: hàm chạy theo yêu cầu người dùng (on-demand), fetch song song các feed đã cấu hình bằng `Promise.allSettled`, gộp với snapshot, lưu `aiNewsCache` vào `chrome.storage.local`.
- `extension/data/ai-news.json`: tạo ít nhất 10–15 mục tin AI mới nhất đại diện đủ cả 5 hãng (`claude`, `google`, `meta`, `xai`, `chatgpt`) để hiển thị ngay lập tức khi cài extension hoặc offline.

- [ ] **Step 4: Chạy test để xác nhận PASS**

Run: `npx vitest run tests/unit/ai-news.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add extension/lib/ai-news.js extension/data/ai-news.json tests/unit/ai-news.test.js
git commit -m "feat: add offline-first AI News Radar data layer for 5 providers"
```

---

### Task 4: Thiết kế lại Pixel Art Design System & Zero-Chrome Layout (`extension/newtab.css`)

**Files:**
- Modify: `extension/newtab.css:1-606`

**Interfaces:**
- Consumes: `:root[data-palette="0..4"]`, `:root[data-theme="dark"]`, `body.calming`.
- Produces: Hệ thống CSS Pixel Art (0px radius, hard pixel borders & shadows, dot-matrix background, 2-column zero-chrome grid, compact AI News cards, Pixel Dialogue Quote box, Floating Hamburger Drawer, Pixel Breath Core).

- [ ] **Step 1: Cập nhật design tokens Pixel Art & Zero-Chrome Layout trong `extension/newtab.css`**

Thực hiện các thay đổi có cấu trúc trong `extension/newtab.css`:
1. **Pixel Geometry & Tokens**:
   - Đặt `--px-radius: 0px`, `--px-border: 2px solid var(--border)`, `--px-shadow: 4px 4px 0 0 var(--border)`, `--px-shadow-sm: 2px 2px 0 0 var(--border)`.
   - Thêm biến màu provider badges (`--badge-claude`, `--badge-google`, `--badge-meta`, `--badge-xai`, `--badge-chatgpt`) đảm bảo độ tương phản ≥ 4.5:1 trên cả Light và Dark mode.
   - Thay `background-image` gradient mềm bằng **CSS Pixel Dot-Matrix Pattern** (`radial-gradient(var(--divider) 1px, transparent 1px)` với `background-size: 16px 16px`) tốn 0 KB asset.
2. **Loại bỏ Chrome thừa**:
   - Xóa các rule `.masthead`, `.brand`, `.utilities` cũ.
   - `.page` chuyển sang **Zero-Chrome 2-Column Grid**:
     - Desktop (`@media (min-width: 900px)`): `grid-template-columns: minmax(0, 1.45fr) minmax(320px, 1fr)`, `padding: clamp(0.75rem, 2vw, 1.5rem)`, `gap: 1.25rem`, `align-items: start`.
     - Mobile (`< 900px`, bao gồm `360px`): 1 cột xếp chồng (`grid-template-columns: minmax(0, 1fr)`), không tràn ngang.
3. **Cột trái (`.ai-radar`)**:
   - Khung pixel có viền 2px + `--px-shadow`, thanh tiêu đề gọn + bộ lọc `.ai-filter-chips` (`ALL`, `CLAUDE`, `GOOGLE`, `META`, `XAI`, `CHATGPT`) dạng pixel tabs.
   - Danh sách `.ai-news-list` mật độ cao, mỗi `.ai-news-item` hiển thị: badge hãng, tiêu đề (`Geist`), mô tả ngắn 2 dòng, thời gian tương đối.
4. **Cột phải (`.right-column`)**:
   - `.daily` thiết kế theo **Pixel RPG / Terminal Dialogue Box** (`border: 2px solid var(--border)`, `box-shadow: var(--px-shadow)`, góc có pixel indicator).
   - Giữ `#quote-text` dùng `Lora` hoặc `Geist` với `overflow-wrap: anywhere` và `white-space: pre-line` để **300 ký tự ở 360px không bị clip**.
   - Thanh meta gọn gồm `#quote-attribution`, `#quote-type` (pixel tag), và `#today-date`.
   - `.actions` và `.search` thiết kế phẳng góc vuông (`border-radius: 0`), active state có hiệu ứng nhấn pixel (`transform: translate(2px, 2px); box-shadow: none`).
5. **Floating Hamburger & Drawer**:
   - `#menu-toggle`: cố định góc trên-phải (`position: fixed; inset-block-start: 0.75rem; inset-inline-end: 0.75rem; z-index: 20`), icon hamburger pixel SVG `16x16` sắc nét, `min-block-size: 2.75rem; min-inline-size: 2.75rem` (đạt target size WCAG).
   - `#nav-drawer`: panel trượt/nổi góc trên-phải (`position: fixed`, `border: 2px solid var(--border)`, `box-shadow: var(--px-shadow)`), chứa `#settings-button`, `#history-button`, nút Sync AI News.
6. **Calm Mode (`body.calming`)**:
   - Ẩn `#normal-view`, `.ai-radar`, `#menu-toggle`, `.attribution`, `.meaning`, `#toast`.
   - `#breath-circle` chuyển sang hình khối Pixel Core (viền bậc thang hoặc hình vuông/tròn pixel hóa) giữ nguyên `@keyframes breathe` và `@media (prefers-reduced-motion: reduce)`.

- [ ] **Step 2: Kiểm tra cú pháp CSS và không có asset font thừa**

Run: `node -e "import('node:fs').then(fs => console.log(fs.statSync('extension/newtab.css').size))"`
Expected: Kích thước `extension/newtab.css` hợp lý (~12–18 KB).

- [ ] **Step 3: Commit**

```bash
git add extension/newtab.css
git commit -m "style: redesign UI to Pixel-Art zero-chrome 2-column layout"
```

---

### Task 5: Xây dựng `AiNewsFeed`, `QuoteCard` (Redesigned), `SearchBar`, `Toast` và `CalmMode`

**Files:**
- Create: `src/newtab/components/AiNewsFeed.jsx`
- Create: `src/newtab/components/QuoteCard.jsx`
- Create: `src/newtab/components/SearchBar.jsx`
- Create: `src/newtab/components/Toast.jsx`
- Create: `src/newtab/components/CalmMode.jsx`
- Test: `tests/unit/quote-card.test.js`
- Test: `tests/unit/calm-mode.test.js`

**Interfaces:**
- Consumes: `t` từ `useI18n`, `AI_PROVIDERS` + `filterNewsByProvider` từ `extension/lib/ai-news.js`, `chrome.search.query`.
- Produces:
  - `AiNewsFeed({ items, activeProvider, onSelectProvider, onSync, syncing, updatedAt, sourceMode, t })`
  - `QuoteCard({ signals, browserLanguage, fallback, todayKey, formattedDate, calmDone, onCalmStart, onCopy, onNext, t })`
  - `SearchBar({ visible, onError, t })`
  - `Toast({ message })`
  - `computeCalmState(elapsedMs)` & `CalmMode({ active, onFinish, t })`

- [ ] **Step 1: Viết failing tests cho `QuoteCard` và `CalmMode`**

Tạo `tests/unit/quote-card.test.js`:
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

- [ ] **Step 2: Chạy tests để xác nhận FAIL**

Run: `npx vitest run tests/unit/quote-card.test.js tests/unit/calm-mode.test.js`
Expected: FAIL với lỗi không tìm thấy component.

- [ ] **Step 3: Implement 5 components (`AiNewsFeed`, `QuoteCard`, `SearchBar`, `Toast`, `CalmMode`)**

1. `AiNewsFeed.jsx`:
   - Render `<section id="ai-news-feed" class="ai-radar" aria-labelledby="ai-news-heading">`.
   - Thanh filter chips cho `all` + 5 hãng (`claude`, `google`, `meta`, `xai`, `chatgpt`) dùng `<button type="button" aria-pressed={activeProvider === p.id} data-provider={p.id}>`.
   - Nút `#ai-news-sync` gọi `onSync()` (chỉ khi người dùng chủ động bấm).
   - Danh sách `<ul class="ai-news-list">` render các bài viết với link `<a href={item.url} target="_blank" rel="noopener noreferrer">`, badge hãng, và ngày đăng.
2. `QuoteCard.jsx`:
   - Xuất `normalizeRenderedSignals` và `formatSecondaryQuote`.
   - Render `<main class="daily pixel-box">` với `<figure class="quote">`, `#quote-text`, `#quote-attribution`, `#quote-type`, `<time id="today-date" datetime={todayKey}>{formattedDate}</time>`, `#quote-meaning`, và `{additional && <p class="meaning" lang={additional.lang}>{formatSecondaryQuote(additional)}</p>}` (declarative, không bao giờ nhân đôi node).
   - Tích hợp thanh `.actions` (`#calm-button`, `#copy-button`, `#next-quote-button`) và `#calm-done` ngay bên dưới khung thoại để tạo thành module Quote hoàn chỉnh bên phải.
3. `SearchBar.jsx`:
   - Giữ `#search-form`, `#search-input`, `hidden={!visible}`, auto-focus khi `visible === true && document.activeElement === document.body`, xử lý submit gọi `chrome.search.query({ text, disposition: 'CURRENT_TAB' })` và chặn double-submit bằng `searchingRef`.
4. `Toast.jsx`:
   - Render `<div id="toast" class="toast" role="status" aria-atomic="true" hidden={!message}>{message}</div>`.
5. `CalmMode.jsx`:
   - Xuất `computeCalmState(elapsedMs)` và component `CalmMode` giữ nguyên `#calm-view`, `#breath-circle`, `#breath-label`, `#calm-countdown`, `#calm-exit`, xử lý `Escape` và `visibilitychange`.

- [ ] **Step 4: Chạy tests để xác nhận PASS**

Run: `npx vitest run tests/unit/quote-card.test.js tests/unit/calm-mode.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/newtab/components/AiNewsFeed.jsx src/newtab/components/QuoteCard.jsx src/newtab/components/SearchBar.jsx src/newtab/components/Toast.jsx src/newtab/components/CalmMode.jsx tests/unit/quote-card.test.js tests/unit/calm-mode.test.js
git commit -m "feat: add AiNewsFeed, redesigned QuoteCard, SearchBar, Toast, and CalmMode"
```

---

### Task 6: Xây dựng `HamburgerMenu`, `SettingsDialog`, `HistoryDialog`, ghép `App.jsx` & i18n

**Files:**
- Create: `src/newtab/components/HamburgerMenu.jsx`
- Create: `src/newtab/components/SettingsDialog.jsx`
- Create: `src/newtab/components/HistoryDialog.jsx`
- Create: `src/newtab/App.jsx`
- Create: `src/newtab/main.jsx`
- Modify: `extension/newtab.html:1-113`
- Modify: `extension/_locales/en/messages.json`
- Modify: `extension/_locales/vi/messages.json`

**Interfaces:**
- Consumes: `daily.js`, `dataset.js`, `settings.js`, `storage.js`, `release-policy.js`, `ai-news.js`, tất cả components từ Task 2–5.
- Produces: Bundle hoàn chỉnh `extension/newtab.js` và giao diện New Tab Pixel-Art Zero-Chrome hoạt động đầy đủ.

- [ ] **Step 1: Cập nhật i18n keys trong `extension/_locales/en/messages.json` và `vi/messages.json`**

Bổ sung các keys:
- `menuToggle`: `"Menu"` / `"Mở menu"`
- `menuTitle`: `"Controls"` / `"Điều khiển"`
- `aiNewsTitle`: `"AI Radar"` / `"Tin AI mới"`
- `aiNewsAll`: `"All"` / `"Tất cả"`
- `aiNewsSync`: `"Sync"` / `"Đồng bộ"`
- `aiNewsSynced`: `"AI news updated."` / `"Đã cập nhật tin AI."`
- `aiNewsSyncError`: `"Couldn’t sync AI news. Showing offline snapshot."` / `"Không thể đồng bộ tin AI. Đang hiển thị bản lưu cục bộ."`
- `aiNewsEmpty`: `"No items for this provider."` / `"Chưa có tin cho hãng này."`

- [ ] **Step 2: Implement `HamburgerMenu.jsx`, `SettingsDialog.jsx`, `HistoryDialog.jsx`**

1. `HamburgerMenu.jsx`:
   - Render nút `<button id="menu-toggle" class="hamburger-btn" type="button" aria-expanded={open} aria-controls="nav-drawer" aria-label={t('menuToggle')}>` với SVG pixel hamburger `16x16` (`shape-rendering="crispEdges"`, `aria-hidden="true"`).
   - Render `<aside id="nav-drawer" class="nav-drawer" hidden={!open} aria-label={t('menuTitle')}>` chứa:
     - `#settings-button` (mở `#settings-dialog` và đóng drawer)
     - `#history-button` (mở `#history-dialog` và đóng drawer)
     - Nút `#drawer-sync-news` (gọi `onSyncNews`)
   - Lắng nghe `Escape` khi `open === true` để đóng drawer và trả focus về `#menu-toggle`.
   - Lắng nghe click bên ngoài để tự động thu gọn drawer.
2. `SettingsDialog.jsx`:
   - Dùng `useRef` trỏ `<dialog id="settings-dialog">`, gọi `showModal()`/`close()` đồng bộ theo prop `open`.
   - Validate chọn ít nhất 1 `sources` (hiển thị `#settings-warning` với `role="alert"`).
   - Lưu `chrome.storage.local.set({ settings: next })` và gọi `onSaved(next)`.
3. `HistoryDialog.jsx`:
   - Dùng `useRef` trỏ `<dialog id="history-dialog">`, khi mở gọi `readHistory` để render tối đa 7 mục `#history-list li`.

- [ ] **Step 3: Implement `App.jsx`, `main.jsx` và rút gọn `extension/newtab.html`**

1. `App.jsx`:
   - Đăng ký `DEFAULT_WIDGETS` vào `WidgetRegistry`:
     - `ai-news` (`slot: 'left-feed'`, `order: 10`)
     - `quote-card` (`slot: 'right-primary'`, `order: 10`)
     - `search-bar` (`slot: 'right-tools'`, `order: 20`, `isEnabled: ({ settings, releasePolicy }) => settings.showSearch && releasePolicy.searchApproved`)
   - Trong `useEffect` khởi động: đặt `document.documentElement.lang`, `dataset.palette`, gọi song song `loadDataset`, `readPreferences`, và `loadLocalAiNews(chrome.storage.local, () => fetch('./data/ai-news.json').then(r => r.json()))`. Tính `selectSignals`, gọi `recordSignal`, và cập nhật state.
   - Khi `settings` thay đổi từ `SettingsDialog.onSaved(next)`: cập nhật state `settings`, chạy lại `selectSignals` ngay lập tức (kèm `performance.mark('freshmind-signal-rendered')`).
   - Áp dụng `data-theme` lên `document.documentElement`.
2. `main.jsx`: mount `<App />` vào `document.getElementById('app')`.
3. `extension/newtab.html`: giữ nguyên `<head>` (`newtab.css`, `<script type="module" src="./newtab.js"></script>`) và rút gọn `<body>` thành `<div id="app"></div>`.
4. Chạy `npm run bundle` để sinh `extension/newtab.js`.

- [ ] **Step 4: Commit**

```bash
git add extension/_locales/en/messages.json extension/_locales/vi/messages.json extension/newtab.html extension/newtab.js src/newtab/
git commit -m "feat: wire Pixel-Art Zero-Chrome App, HamburgerMenu, and Dialogs"
```

---

### Task 7: Cập nhật E2E & Accessibility Tests và kiểm chứng toàn hệ thống

**Files:**
- Modify: `tests/e2e/freshmind.spec.js:10-349`

**Interfaces:**
- Consumes: toàn bộ extension đã bundle (`extension/newtab.js`, `extension/newtab.css`, `extension/data/ai-news.json`).
- Produces: Bộ test E2E + Axe-core WCAG 2.1 AA pass 100% và gói `dist/freshmind-preview.zip` đạt chuẩn dung lượng.

- [ ] **Step 1: Cập nhật `tests/e2e/freshmind.spec.js` theo UI mới & bổ sung test AI News Radar**

1. Cập nhật `openSettings(page)` và `AC-07.1`:
   - Mở `#menu-toggle` trước khi click `#settings-button` hoặc `#history-button`.
2. Cập nhật `AC-06.1–3`:
   - Bổ sung assertion ngay sau khi bấm `#settings-save` trên `page` (trước khi mở `next` tab) để xác nhận live-update:
     ```js
     await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
     await expect(page.locator('#search-form')).toBeHidden();
     await expect(quoteText(page)).toHaveText(quotes.find(q => q.type === 'CA_DAO').text);
     ```
3. Cập nhật `NFR-05`:
   - Kiểm tra `@axe-core/playwright` trên màn hình chính, khi mở `#nav-drawer` bằng bàn phím (`Tab` → `#menu-toggle` → `Enter`), và khi mở `#settings-dialog`, sau đó nhấn `Escape` đóng dialog.
4. Bổ sung test mới cho **AI News Radar & Zero-Chrome Layout**:
   - Xác nhận `<header class="masthead">` không tồn tại trong DOM.
   - Xác nhận `#ai-news-feed` hiển thị tin từ snapshot cục bộ cho đủ 5 hãng (`claude`, `google`, `meta`, `xai`, `chatgpt`) với `requests === []` (0 external requests on load).
   - Bấm filter chip `claude` và xác nhận chỉ hiển thị tin của Claude; bấm `all` để hiển thị lại toàn bộ.

- [ ] **Step 2: Chạy toàn bộ Unit Test, E2E Test và Build Preview**

Run:
1. `npm test` -> Expected: PASS với coverage ≥ 80% trên `daily.js`, `settings.js`.
2. `npm run test:e2e` -> Expected: Toàn bộ E2E + axe-core PASS.
3. `npm run build:preview` -> Expected: Xuất `dist/freshmind-preview.zip` thành công với tổng code/assets ≤ 500 KB và ZIP ≤ 1 MB.

- [ ] **Step 3: Commit**

```bash
git add tests/e2e/freshmind.spec.js
git commit -m "test: update E2E and a11y specs for Pixel-Art Zero-Chrome UI and AI News Radar"
```

---

Made by Anh Tu - Share to be share
