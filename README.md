# FreshMind

FreshMind thay trang tab mới của Chrome bằng một câu suy ngẫm và chế độ thở một phút. Extension chạy cục bộ, dùng HTML/CSS và JavaScript thuần trên Manifest V3.

## Cài bản xem trước

1. Mở `chrome://extensions` trên Chrome 120 trở lên.
2. Bật **Developer mode**, chọn **Load unpacked** và mở thư mục `extension/`.
3. Mở tab mới. Chọn **Cài đặt → Tiếng Việt** rồi mở tab mới để xem câu mẫu tiếng Việt trong SRS.

Bạn cũng có thể giải nén `dist/freshmind-preview.zip` và chọn thư mục chứa `manifest.json`. Bản xem trước dùng một tục ngữ mẫu tiếng Việt và câu dự phòng. Tìm kiếm, lựa chọn hai ngôn ngữ, cách cá nhân hóa tín hiệu và nhận diện chính thức đang chờ các quyết định ở mục 9 của SRS.

## Kiểm thử và đóng gói

Cần Node.js 22+ và lệnh `zip` cho bước đóng gói.

```sh
npm ci
npx playwright install chromium
npm test
npm run test:e2e
npm run build:preview
```

E2E tải extension thật bằng Chromium của Playwright. Các ca kiểm thử tìm kiếm và luân phiên dùng bộ dữ liệu và cấu hình riêng của bài kiểm thử. Bộ đó nằm ngoài gói extension.

`npm run build` kiểm tra bộ dữ liệu có tối thiểu 200 câu tiếng Việt, 166 câu tiếng Anh và yêu cầu các quyết định phát hành đã được ghi nhận. `npm run build:preview` kiểm tra schema, nội dung trùng và giới hạn kích thước của gói xem trước.

Tài liệu dự thảo cho Chrome Web Store gồm [mô tả sản phẩm](docs/store/listing.md) và [chính sách quyền riêng tư](docs/store/privacy.md).
# fresh-mind
