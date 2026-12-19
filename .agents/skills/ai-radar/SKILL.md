---
name: ai-radar
description: Discover real, non-hype AI trends natively using /last30days --discover with strict 0-5 ScrapeCreators credit budget, filter with Builder & Practitioner rubric, synthesize 80% Community / 20% Official JSON v2, validate, and update extension/data/ai-news.json. Trigger on /ai-radar, "cập nhật AI Radar", or "update AI Radar".
---

# `ai-radar` — Native AI Trend Discovery & Synthesis

Quy trình 5 bước chạy trực tiếp trên luồng chính (**Native Execution**) để thu thập, lọc nhiễu (chống Hype/FOMO), và tổng hợp dữ liệu cho **FreshMind AI Radar** (80% Community / 20% Official) theo schema v2 tại [docs/ai-radar-agent-contract.md](../../../docs/ai-radar-agent-contract.md).

## Native Execution & Cost Control

1. **Chạy trực tiếp trên luồng chính:**
   - Không dùng subagent (tránh lỗi timeout hộp thoại cấp quyền `BypassSandbox: true`).
   - Mọi lệnh discovery đều chạy qua script `.agents/skills/ai-radar/scripts/run-discover.sh` (tự tìm Python 3.12+, tự tạo `/tmp/freshmind-ai-radar`, và tự nạp `.env` âm thầm).
   - **Quy tắc bảo mật:** KHÔNG BAO GIỜ đọc file `.env` bằng `read_file`/`cat`, và KHÔNG BAO GIỜ in/echo `SCRAPECREATORS_API_KEY` ra log.
2. **Ngân sách ScrapeCreators (Mục tiêu 0–5 credits / lượt):**
   - `run-discover.sh` tự động khóa các biến tiết kiệm:
     - `EXCLUDE_SOURCES=tiktok,instagram,tiktok_comments,instagram_comments,youtube_comments` (loại bỏ nguồn short-form ngốn ~80–95 credits).
     - `LAST30DAYS_YOUTUBE_BACKEND=yt-dlp` và `LAST30DAYS_YT_SC_MIN_ITEMS=0` (chạy YouTube miễn phí qua `yt-dlp`, không gọi ScrapeCreators; khuyến nghị cài `brew install yt-dlp`).
     - `LAST30DAYS_REDDIT_SC_MIN_ITEMS=0` (chỉ fallback ScrapeCreators cho Reddit khi đường `RedditKeyless` miễn phí trả về `0` kết quả).

## Arguments
- Mặc định: Chạy **Full Deep** (`--discover "AI"`).
- `--fast`: Chạy **Shallow** (`--discover "AI" --discover-shallow`) để test nhanh rubric trong 1–2 phút.

---

## Step 1: Leg 1 — Discover (`--nominate-only`)

Chạy trực tiếp helper script (thử sandbox trước; nếu bị chặn mạng/`~/.config`, chạy lại với `BypassSandbox: true` giữ nguyên `toolSummary`):

```bash
# Mặc định (Full Deep):
.agents/skills/ai-radar/scripts/run-discover.sh --discover "AI" --nominate-only

# Nếu có --fast:
.agents/skills/ai-radar/scripts/run-discover.sh --discover "AI" --discover-shallow --nominate-only
```

Đọc toàn bộ file `/tmp/freshmind-ai-radar/discover-nominations.json` trước khi chấm điểm.

---

## Step 2: Judge (Builder & Practitioner Lens) + Human Review

Đánh giá từng nomination (`id`, `name` 2–6 từ ưu tiên danh từ riêng, `junk`, `worthiness` 0–100) theo bộ tiêu chí:

- **Signal (`junk: false`, `worthiness >= 65`):**
  - Code/tool/workflow thực tế có người dùng hoặc adoption rõ ràng.
  - Benchmark độc lập, số liệu chi phí/latency thật, post-mortem vận hành production.
  - Ra mắt open-weights, SDK, API, hoặc thay đổi kỹ thuật ảnh hưởng trực tiếp tới developer/builder.
- **Junk (`junk: true`, `worthiness < 40`):**
  - Drama nhân sự, kiện tụng, phát ngôn gây sốc thiếu bằng chứng.
  - Dự đoán AGI suông, bài câu view kiểu *"X sẽ giết chết Y"*.
  - PR/event/partnership không kèm demo hay số liệu kỹ thuật.
  - Bài hỏi đáp cơ bản ("how do I..."), tin đồn chưa kiểm chứng.

**Human-in-the-loop Checkpoint:**
Trình bày `bundle_id`, `source_status` và bảng các chủ đề **Giữ lại** / **Loại bỏ** để người dùng duyệt trước khi chạy Step 3.

---

## Step 3: Leg 2 — Deep Research + 20% Official

1. Ghi file `/tmp/freshmind-ai-radar/judgments.json` theo `bundle_id` vừa nhận và chạy Leg 2:
   ```bash
   .agents/skills/ai-radar/scripts/run-discover.sh --discover --judgments /tmp/freshmind-ai-radar/judgments.json
   ```
   Đọc kỹ evidence trong `/tmp/freshmind-ai-radar/discover-pending.json` (`titles`, `top_comment`, `engagement`, `author`, `url`).
2. Thu thập **20% Official (~4 mục)** từ 5 hãng (`claude`, `google`, `chatgpt`, `meta`, `xai`):
   - Đọc RSS/snapshot hiện có hoặc `node scripts/fetch-ai-news.js`, loại bỏ tin PR/summit/partnership, chọn tối đa **1 tin high-signal nhất mỗi hãng**.

---

## Step 4: Synthesize JSON v2 & Guardrails

Tạo file `/tmp/freshmind-ai-radar/ai-news-candidate.json` đúng chuẩn **JSON Schema v2** (`version: 2`, `generatedAt`, `items[]` ~15–20 mục: ~80% Community + ~20% Official):

- **Quy tắc ngôn ngữ:**
  - `title`: **Giữ nguyên tiếng Anh gốc** (phục vụ học từ vựng trên FreshMind).
  - `whyItMatters`: Viết bằng **tiếng Việt ngắn gọn (1–2 câu)**, nêu rõ giá trị thực chiến cho builder (giữ nguyên thuật ngữ kỹ thuật tiếng Anh như *context rot*, *latency*, *open-weights*, *MCP*).
  - `counterTake`: Viết bằng **tiếng Việt (1 câu)** nêu hạn chế, trade-off hoặc phản biện thật từ comment cộng đồng (để `""` nếu không có phản biện rõ ràng).
- **Guardrail chống bịa dữ liệu (Tuyệt đối):**
  - **Không bao giờ** tự bịa hoặc sửa `url`, `author`, `engagement`, `publishedAt` — phải chép nguyên văn từ evidence thu thập được.
  - Mọi `url` phải là `https://` permalink cụ thể (không trỏ về trang chủ).

---

## Step 5: Validate & Ghi file

1. Chạy validator trước khi ghi đè snapshot:
   ```bash
   node scripts/validate-radar-json.js /tmp/freshmind-ai-radar/ai-news-candidate.json
   ```
2. Chỉ khi validator exit `0`, copy/ghi đè vào `extension/data/ai-news.json` và chạy lại:
   ```bash
   npm run validate:radar
   ```
3. Báo cáo tóm tắt số lượng Community/Official, phân bổ nguồn và các insight nổi bật cho người dùng.

---

Made by Anh Tu - Share to be share
