---
name: ai-radar
description: Discover real, non-hype AI trends using /last30days --discover via a dedicated subagent, filter with Builder & Practitioner rubric, synthesize 80% Community / 20% Official JSON v2, validate, and update extension/data/ai-news.json. Trigger on /ai-radar, "cập nhật AI Radar", or "update AI Radar".
---

# `ai-radar` — Subagent-Driven AI Trend Discovery & Synthesis

Quy trình 6 bước để thu thập, lọc nhiễu (chống Hype/FOMO), và tổng hợp dữ liệu cho **FreshMind AI Radar** (80% Community / 20% Official) theo schema v2 tại [docs/ai-radar-agent-contract.md](../../../docs/ai-radar-agent-contract.md).

## Subagent Architecture (Bắt buộc)

1. **Parent Agent (Điều phối viên):**
   - Khi người dùng gọi `/ai-radar`, Parent định nghĩa và gọi subagent `ai-radar-worker` (`EnableWriteTools: true`) qua `define_subagent` + `invoke_subagent`.
   - Parent giữ ngữ cảnh gọn nhẹ: nhận bảng Judge + `source_status` + `bundle_id` từ subagent, trình bày cho người dùng duyệt tại **Human-in-the-loop Checkpoint**.
   - Sau khi người dùng duyệt, Parent dùng `send_message` gửi lại cho **chính `conversationId` subagent đó** để chạy tiếp Leg 2 → Synthesize → Validate → Ghi `extension/data/ai-news.json`.
2. **Subagent `ai-radar-worker` (Thực thi):**
   - Sử dụng script tự động `.agents/skills/ai-radar/scripts/run-discover.sh` (tự tìm Python 3.12+, tự tạo `/tmp/freshmind-ai-radar`, và tự nạp `.env` âm thầm).
   - **Quy tắc bảo mật tuyệt đối:** KHÔNG BAO GIỜ đọc file `.env` bằng `read_file` hay `cat`, và KHÔNG BAO GIỜ in/echo giá trị `SCRAPECREATORS_API_KEY` hay bất kỳ API key nào ra log.
   - Đọc `discover-nominations.json` và output của Leg 2 hoàn toàn bên trong context của subagent.

## Arguments
- Mặc định: Chạy **Full Deep** (`--discover "AI"`).
- `--fast`: Chạy **Shallow** (`--discover "AI" --discover-shallow`) để test nhanh rubric trong 1–2 phút.

---

## Step 1: Leg 1 — Discover (`--nominate-only`)

Subagent chạy helper script (thử sandbox trước; nếu bị chặn mạng/`~/.config`, chạy lại với `BypassSandbox: true` giữ nguyên `toolSummary`):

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
Subagent trả về cho Parent:
1. `bundle_id` và tóm tắt `source_status` (số bài trả về từ `reddit`, `hackernews`, `digg`, v.v.).
2. Bảng các chủ đề **Giữ lại** (kèm `worthiness`) và **Loại bỏ** (kèm lý do ngắn).
Parent trình bày cho người dùng duyệt trước khi nhắn subagent chạy Step 3.

---

## Step 3: Leg 2 — Deep Research + 20% Official

1. Sau khi người dùng duyệt, Parent gửi `send_message` cho subagent kèm danh sách chủ đề đã chốt.
2. Subagent chạy Leg 2 qua helper script với `judgments` JSON trên `stdin`:
   ```bash
   .agents/skills/ai-radar/scripts/run-discover.sh --discover --judgments - <<'JUDGE_EOF'
   {JUDGMENTS_JSON}
   JUDGE_EOF
   ```
   Đọc kỹ evidence, `titles`, `top_comment`, `engagement`, `author`, `url` từ kết quả Leg 2.
3. Thu thập **20% Official (~4 mục)** từ 5 hãng (`claude`, `google`, `chatgpt`, `meta`, `xai`):
   - Có thể chạy `node scripts/fetch-ai-news.js` (hoặc đọc RSS/snapshot hiện có), loại bỏ tin PR/summit/partnership, chọn tối đa **1 tin high-signal nhất mỗi hãng**.

---

## Step 4: Synthesize JSON v2 & Guardrails

Tạo file tạm `/tmp/freshmind-ai-radar/ai-news-candidate.json` đúng chuẩn **JSON Schema v2** (`version: 2`, `generatedAt`, `items[]` ~20 mục: ~16 Community + ~4 Official):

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
3. Subagent trả về báo cáo tóm tắt số lượng Community/Official, phân bổ nguồn và các insight nổi bật cho Parent trình bày lại với người dùng.

---

Made by Anh Tu - Share to be share
