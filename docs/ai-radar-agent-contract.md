# AI Radar v2 — Giao ước tích hợp `aha-mind-agent` & FreshMind

> **Định nghĩa (Definition Anatomy):** **AI Radar v2 Contract** là bản giao ước dữ liệu bất đồng bộ (Pre-computed Feed Contract) giữa hệ thống Producer (**`aha-mind-agent`**) và Consumer (**FreshMind Extension**).
> - **Producer (`aha-mind-agent`):** Chạy nền định kỳ, thu thập dữ liệu đa nguồn (80% Community từ `/last30days` + 20% Official từ các hãng AI), dùng Agent tổng hợp insight thực chiến & phản biện (*counter-take*), rồi lưu kết quả thành snapshot tĩnh.
> - **Consumer (FreshMind):** Giữ nguyên kiến trúc offline-first & privacy-first; chỉ thực hiện 1 request `GET` nhẹ (< 200ms) khi người dùng bấm **Sync**.

```mermaid
flowchart LR
    subgraph Producer ["PHASE 1: aha-mind-agent (Producer)"]
        C["Scheduler (6h - 12h)"] --> COL1["Community Collector<br/>last30days.py --emit=json<br/>--json-profile=agent --auto-resolve"]
        C --> COL2["Official Collector<br/>RSS/Atom 5 hãng lớn"]
        COL1 --> ENF["Dedupe + Signal Scoring<br/>Enforce tỷ lệ 80/20"]
        COL2 --> ENF
        ENF --> SYN["Synthesis Agent (LLM)<br/>Viết whyItMatters + counterTake<br/>(Structured JSON Output)"]
        SYN --> QG{"Quality Gate<br/>Valid JSON & >= 10 items?"}
        QG -- "Pass" --> CACHE["Atomic Snapshot Cache"]
        QG -- "Fail" --> KEEP["Giữ nguyên Snapshot cũ"]
        CACHE --> EP["GET /api/ai-radar/feed.json"]
    end

    subgraph Consumer ["PHASE 2: FreshMind Extension (Consumer)"]
        EP -- "CORS * | < 200ms" --> LIB["ai-news.js (v2 Normalizer)"]
        LIB --> UI["AiNewsFeed.jsx<br/>(All | Community | Official + Counter-take)"]
    end
```

---

## 1. HTTP Endpoint Contract (`aha-mind-agent`)

- **Method & Path:** `GET /api/ai-radar/feed.json` (public, read-only).
- **Thời gian phản hồi mục tiêu:** `< 200ms` (chỉ đọc snapshot đã dựng sẵn, **tuyệt đối không** kích hoạt agent chạy đồng bộ khi có HTTP request).
- **HTTP Response Headers bắt buộc:**
  ```http
  Content-Type: application/json; charset=utf-8
  Access-Control-Allow-Origin: *
  Cache-Control: public, max-age=300
  ```
  > **Tại sao cần `Access-Control-Allow-Origin: *`?** Nhờ CORS mở công khai cho endpoint read-only này, FreshMind có thể `fetch()` trực tiếp từ trang New Tab mà không cần xin thêm host permission trên Chrome Web Store.

---

## 2. JSON Schema v2

Endpoint trả về object JSON theo cấu trúc sau (FreshMind tương thích ngược với cả mảng `[...]` v1 lẫn envelope `{ version: 2, ... }`):

```json
{
  "version": 2,
  "generatedAt": "2026-12-18T12:00:00Z",
  "items": [
    {
      "id": "hn:42424242",
      "sourceType": "community",
      "source": "hn",
      "provider": "community",
      "author": "simonw",
      "engagement": "412 pts · 189 comments",
      "topic": "agent",
      "title": "What 6 months of running coding agents in production actually taught us",
      "whyItMatters": "Cộng đồng ghi nhận context rot và tool-call loop là 2 nguyên nhân thất bại chính, không phải năng lực suy luận của model.",
      "counterTake": "Một số team cho rằng agent hoạt động ổn nếu giới hạn scope theo từng task nhỏ < 15 phút và có test tự động chặn.",
      "summary": "Tổng hợp thảo luận từ các kỹ sư đang vận hành coding agent trong CI/CD thực tế.",
      "url": "https://news.ycombinator.com/item?id=42424242",
      "publishedAt": "2026-12-18T08:30:00Z",
      "signalScore": 92
    },
    {
      "id": "claude:https://www.anthropic.com/news/example",
      "sourceType": "official",
      "source": "claude",
      "provider": "claude",
      "author": "Anthropic",
      "engagement": "",
      "topic": "dev",
      "title": "Anthropic releases prompt caching updates for tool definitions",
      "whyItMatters": "Giảm chi phí input token lặp lại khi chạy multi-turn agent có nhiều tool schema.",
      "counterTake": "Chỉ phát huy tối đa khi tool schema cố định; hệ thống inject dynamic prompt ở đầu system prompt vẫn bị miss cache.",
      "summary": "",
      "url": "https://www.anthropic.com/news/example",
      "publishedAt": "2026-12-18T06:00:00Z",
      "signalScore": 84
    }
  ]
}
```

### Quy chuẩn từng trường dữ liệu

| Trường | Kiểu | Bắt buộc | Quy tắc |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Có | Định danh duy nhất, khuyến nghị dạng `<source>:<unique_id_or_url>` |
| `sourceType` | `'community' \| 'official'` | Có | Phân loại góc nhìn cộng đồng hay thông báo chính thức |
| `source` | `string` | Có | Community: `'hn'`, `'reddit'`, `'youtube'`, `'x'`, `'devto'`, `'github'`, `'polymarket'`, `'community'`. Official: `'claude'`, `'google'`, `'chatgpt'`, `'meta'`, `'xai'` |
| `provider` | `string` | Có | `'community'` cho tin cộng đồng, hoặc ID hãng (`'claude'`, `'google'`, `'chatgpt'`, `'meta'`, `'xai'`) cho tin chính thức |
| `author` | `string` | Tùy chọn | Handle, subreddit (`r/LocalLLaMA`), hoặc tên kênh/tác giả (tối đa 80 ký tự) |
| `engagement` | `string` | Tùy chọn | Chỉ số tương tác ngắn gọn, vd: `412 pts · 189 comments` (tối đa 80 ký tự) |
| `topic` | `'model' \| 'dev' \| 'agent' \| 'research'` | Có | Phân loại kỹ thuật |
| `title` | `string` | Có | Tiêu đề rõ bản chất, không HTML tag |
| `whyItMatters` | `string` | Có | Insight thực chiến 1–2 câu, tránh giọng văn PR |
| `counterTake` | `string` | Tùy chọn | Góc nhìn phản biện, giới hạn hoặc trade-off đáng chú ý (tối đa 280 ký tự) |
| `summary` | `string` | Tùy chọn | Bối cảnh ngắn bổ sung |
| `url` | `string` | Có | Bắt buộc dùng `https://` và là permalink cụ thể (không trỏ trang chủ) |
| `publishedAt` | `string` | Có | Chuẩn ISO-8601 UTC (`YYYY-MM-DDTHH:mm:ssZ`) |
| `signalScore` | `number` | Có | Điểm tín hiệu từ `0` đến `100` |

---

## 3. Kế hoạch triển khai Phase 1 trên `aha-mind-agent`

1. **Cấu hình chủ đề (`radar-config.json`):**
   - Duy trì 4–6 chủ đề AI thực chiến: *AI coding agents & MCP*, *open-weights LLM production*, *Claude/Gemini/GPT developer experience*, *AI inference & cost optimization*.
   - Ngưỡng lọc tối thiểu: HN `>= 30 pts` hoặc `>= 15 comments`; Reddit `>= 25 upvotes` hoặc `>= 10 comments`.
2. **Collector Layer (0 LLM, Fault-isolated):**
   - **Community (80% ~ 16–20 mục):** Gọi `last30days.py <topic> --emit=json --json-profile=agent --auto-resolve` (keyless: HN, Reddit, YouTube, Dev.to, GitHub). Xử lý lỗi độc lập cho từng nguồn.
   - **Official (20% ~ 4–5 mục):** Đọc RSS/Atom của 5 hãng, loại bỏ tin PR/sự kiện, chọn tối đa 1 tin high-signal/hãng.
3. **Dedupe & Ratio Enforcer:**
   - Chuẩn hóa URL (bỏ `utm_*`), khử trùng lặp theo URL và độ tương đồng tiêu đề, ép tỷ lệ 80% Community / 20% Official.
4. **Synthesis Agent Guardrails:**
   - Chỉ gửi `title`, `source`, `author`, `engagement`, `snippet`, `top_comments` cho LLM để viết `whyItMatters`, `counterTake`, `topic`, `signalScore`.
   - **Bắt buộc:** Không bao giờ để LLM sinh `url`, `author`, `engagement`, `publishedAt` — luôn ghép lại từ dữ liệu gốc của Collector theo `id`.
   - Nếu Synthesis Agent lỗi, fallback sang `top_comment` đầu tiên làm `whyItMatters`.
5. **Quality Gate & Atomic Swap:**
   - Chỉ cập nhật snapshot khi JSON hợp lệ theo schema, `items.length >= 10`, và có đủ cả `community` lẫn `official`.

---

## 4. Đánh đổi (Trade-off)
- **Ưu điểm:** FreshMind luôn nhẹ (< 200ms khi Sync), không lộ LLM API key, chất lượng insight sâu và có phản biện thực tế từ `/last30days`.
- **Đánh đổi:** Độ tươi của dữ liệu phụ thuộc vào chu kỳ cron của `aha-mind-agent` (6–12h/lần) thay vì realtime từng phút.

---

Made by Anh Tu - Share to be share

