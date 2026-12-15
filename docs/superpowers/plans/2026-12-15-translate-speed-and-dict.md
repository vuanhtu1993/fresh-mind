# Kế hoạch Tối ưu Tốc độ Dịch & Từ điển Mini Offline (FreshMind Translate)

## 1. Bối cảnh & Phân tích nguyên nhân gốc (Root Cause Analysis)

Tính năng **Quick Web Translate** của FreshMind hiện tại hoạt động qua kiến trúc `Content Script (Shadow DOM) -> Background Service Worker -> Chrome Built-in Translator / Custom HTTPS Endpoint`. Tuy nhiên, trải nghiệm thực tế gặp hai điểm nghẽn:

1. **Độ trễ khởi tạo (Cold-start Latency):** Khi người dùng bôi đen từ và bấm nút `.fm-trigger`, service worker mới bắt đầu khởi tạo phiên dịch hoặc gọi API, tạo cảm giác khựng 300–800ms.
2. **Thiếu bản dịch câu ngữ cảnh (Context Sentence Translation):** Popover mới chỉ hiển thị câu gốc (`contextSentence`) chứ chưa dịch câu đó sang ngôn ngữ đích, khiến người học khó nắm được sắc thái nghĩa của từ trong ngữ cảnh thực tế.

---

## 2. Phase 01: Tối ưu tốc độ & Ngữ cảnh dịch (PA1 + PA2)

### PA1 — Hover Pre-warming (`TRANSLATE_PREWARM`)
- **Cơ chế:** Khi người dùng đưa chuột vào nút `.fm-trigger` (`onMouseEnter`) và giữ tối thiểu `120ms`, `translate.jsx` gửi thông điệp `TRANSLATE_PREWARM` kèm `text` và `contextSentence` xuống background worker để khởi tạo trước phiên dịch và nạp sẵn kết quả vào cache.
- **Dọn dẹp tài nguyên:** Hủy timer ngay khi `onMouseLeave`, khi mở popover (`openAndTranslate`), khi đóng (`closeAll`), hoặc khi component unmount.
- **Trade-off (Đánh đổi):** Có thể phát sinh một vài yêu cầu pre-warm dư thừa nếu người dùng vô tình lướt chuột qua nút, nhưng ngưỡng debounce `120ms` giảm thiểu đáng kể trường hợp này mà vẫn giữ được cảm giác phản hồi tức thì khi click.

### PA2 — Dịch câu ngữ cảnh (`contextTranslation`)
- **Cơ chế:** `TRANSLATE_REQUEST` gửi kèm `contextSentence`. Khi nhận kết quả, popover lưu `contextTranslation` và hiển thị khối `.fm-context-box` gồm:
  - `.fm-context`: Câu gốc tiếng Anh.
  - `.fm-context-translation`: Bản dịch câu ngữ cảnh với nhãn đa ngôn ngữ `translateContextLabel` (`"In context"` / `"Trong ngữ cảnh"`).

---

## 3. Phase 02: Từ điển Mini Offline — Kiến trúc 2-Tier Cascade (PA3)

Để đạt tốc độ phản hồi gần như tức thì (`< 5ms`) cho từ vựng đơn lẻ ngay cả khi ngoại tuyến hoặc trình dịch tích hợp chưa sẵn sàng, Phase 02 bổ sung **Offline Mini Dictionary** theo mô hình **2-Tier Cascade**:

```mermaid
flowchart TD
    A["Người dùng chọn từ / cụm từ"] --> B{"Tier 1: Offline Mini Dictionary\n(Từ đơn phổ biến, < 5ms)"}
    B -- "Tìm thấy (Cache/Dict Hit)" --> C["Trả về nghĩa cốt lõi tức thì"]
    B -- "Không có hoặc là câu/cụm dài" --> D{"Tier 2: Chrome Built-in Translator\nhoặc Custom HTTPS Endpoint"}
    D -- "Thành công" --> E["Trả về bản dịch + contextTranslation"]
    D -- "Lỗi / Offline" --> F["Hiển thị thông báo lỗi thân thiện"]
    C --> G["Nếu có contextSentence -> Dịch bổ sung câu ngữ cảnh qua Tier 2 (non-blocking)"]
```

### Trade-off của 2-Tier Cascade
- **Ưu điểm:** Giảm mạnh độ trễ cho từ đơn thông dụng, hoạt động ổn định khi mất mạng hoặc khi model on-device của Chrome chưa tải xong.
- **Đánh đổi:** Tăng nhẹ kích thước gói extension do nhúng dữ liệu từ điển mini; cần cơ chế đồng bộ/cập nhật từ điển gọn nhẹ để không ảnh hưởng thời gian nạp trang.

---

Made by Anh Tu - Share to be share
