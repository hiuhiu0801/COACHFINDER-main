# Kịch bản demo CoachFinder từ đầu đến cuối

## 1. Kiến trúc đang demo

```text
Web React / Flutter
        |
        | HTTPS + JWT
        v
Spring Boot BE (Railway) ---- MySQL
        |                    Cloudinary / SMTP / PayOS
        |
        +---- OpenAI (chỉ diễn đạt nhận xét sau buổi tập)

Laptop demo
  - Video AI API: http://127.0.0.1:8000
  - Plank realtime WebSocket: ws://127.0.0.1:8010
  - Plank camera UI: http://127.0.0.1:8011
```

Model realtime quyết định trạng thái đúng/sai. Rules phía BE tính điểm. OpenAI không quyết định form đúng/sai và không nhận video.

## 2. Chuẩn bị trước buổi demo

### Backend Railway

Các biến bắt buộc:

```env
SPRING_DATASOURCE_URL=jdbc:mysql://...
SPRING_DATASOURCE_USERNAME=...
SPRING_DATASOURCE_PASSWORD=...
APP_JWT_SECRET=...
APP_PUBLIC_BASE_URL=https://coachfinderbe-production.up.railway.app
APP_CORS_ALLOWED_ORIGIN_PATTERNS=https://<ten-web>.vercel.app,http://localhost:5173
APP_CATEGORY_BOOTSTRAP_ENABLED=true
```

Nhận xét OpenAI sau buổi tập:

```env
OPENAI_ENABLED=true
OPENAI_API_KEY=<key-moi>
OPENAI_MODEL=<model-dang-duoc-tai-khoan-ho-tro>
OPENAI_TIMEOUT_SECONDS=20
OPENAI_MAX_OUTPUT_TOKENS=300
```

Không đặt OpenAI/NVIDIA API key trong React, Flutter hoặc Git. Khi BE khởi động, 10 môn thể thao mặc định được thêm vào bảng `categories` nếu còn thiếu; dữ liệu đã có không bị xóa.

### Web Vercel

```env
VITE_API_URL=https://coachfinderbe-production.up.railway.app
VITE_API_BASE_URL=https://coachfinderbe-production.up.railway.app
VITE_API_BASE_URLS=https://coachfinderbe-production.up.railway.app
VITE_WS_URL=https://coachfinderbe-production.up.railway.app/ws/chat
VITE_REALTIME_AI_DEMO_URL=http://127.0.0.1:8011
VITE_VIDEO_AI_URL=http://127.0.0.1:8000
VITE_GOOGLE_CLIENT_ID=<google-client-id-neu-dung>
```

Vite nhúng biến lúc build, vì vậy phải redeploy web sau khi đổi biến.

### AI local trên laptop demo

Terminal 1:

```powershell
cd C:\Users\LENOVO\Downloads\Coach-AI-Plank-Workspace\Coach-AI-Plank-Workspace\02_realtime_plank_ai
.\scripts\run_realtime.ps1 -ModelVersion basic_legacy_v2 -FeedbackMode basic -StartConfirmationMs 3000
```

Terminal 2:

```powershell
cd C:\Users\LENOVO\Downloads\Coach-AI-Plank-Workspace\Coach-AI-Plank-Workspace\02_realtime_plank_ai
.\scripts\run_test_ui.ps1
```

Kiểm tra:

- `http://127.0.0.1:8010/health`: `model_loaded` phải là `true`.
- `http://127.0.0.1:8011`: camera UI phải mở được.
- Swagger BE: `https://coachfinderbe-production.up.railway.app/swagger-ui/index.html`.

## 3. Luồng Coach

1. Mở web, đăng ký vai trò **Huấn luyện viên** và đăng nhập.
2. Ở trang thiết lập hồ sơ, chọn một trong các môn do `GET /api/categories` trả về; tải avatar, nhập kinh nghiệm, giá, hình thức và khu vực.
3. Lưu hồ sơ. FE gọi `POST /api/coaches/profile`, sau đó chuyển vào `/dashboard/coach`.
4. Vào **Lịch dạy**, tạo khung giờ trống.
5. Mở tài khoản học viên ở cửa sổ ẩn danh để tìm Coach và đặt lịch.
6. Quay lại Coach, xác nhận booking; vào **Tin nhắn** để chat và bắt đầu video call.
7. Sau buổi học, hoàn tất booking và xem **Thu nhập/Analytics**.

Lưu ý: `GET /api/coaches/me` trả `404` đúng một lần đối với Coach mới chưa tạo hồ sơ. `401` nghĩa là JWT cũ/hết hạn; đăng xuất và đăng nhập lại.

## 4. Luồng Trainee

1. Đăng ký vai trò **Học viên**, hoàn thiện hồ sơ và đăng nhập.
2. **Tìm HLV** → lọc theo môn, khu vực, giá → mở chi tiết Coach.
3. Chọn lịch → tạo booking → theo dõi ở **Lịch tập**.
4. **Tin nhắn** → chat với Coach → gọi video/audio trên web.
5. **AI Phân tích**: upload video để nhận phân tích bất đồng bộ từ service video AI local.
6. **Tập cùng AI**: chọn Plank → bấm **Mở camera AI**.
7. Đặt camera ngang và thấy rõ toàn thân. AI chưa đếm ngay; giữ đúng form liên tục 3 giây để vượt start gate.
8. Thực hiện Plank; màn hình hiển thị lỗi cơ bản, thời gian giữ đúng, xác suất sai và độ rõ cơ thể.
9. Bấm **Dừng và chốt kết quả**, sao chép các số liệu được tạo.
10. Trở lại CoachFinder, nhập số liệu vào form và bấm **Lưu và nhận đánh giá**.
11. BE kiểm tra dữ liệu, tính `correctRatio` và `formScore`, lưu MySQL. Nếu OpenAI sẵn sàng, BE tạo nhận xét tự nhiên; nếu không, hệ thống vẫn trả nhận xét rules.
12. Xem kết quả mới và lịch sử ngay ở cuối trang; dashboard tiến độ lấy lại dữ liệu từ BE.

## 5. Luồng Gym Owner và Admin

### Gym Owner

1. Đăng nhập tài khoản Gym Owner.
2. Hoàn thiện **Hồ sơ phòng tập**.
3. Quản lý Coach, booking và xem doanh thu/ví trong dashboard Gym Owner.

### Admin

1. Đăng nhập tài khoản Admin đã bootstrap.
2. Kiểm tra tổng quan, người dùng, phòng tập và giao dịch.
3. Duyệt các nghiệp vụ cần quản trị, kiểm tra nạp/rút và báo cáo tài chính.

Không bật `APP_ADMIN_BOOTSTRAP_ENABLED=true` lâu dài. Chỉ bật lúc tạo admin đầu tiên, sau đó đặt lại `false`.

## 6. Checklist 5 phút trước khi trình bày

- Railway health trả `UP`; Swagger mở được.
- Danh sách `/api/categories` có 10 môn.
- Đăng nhập thử Coach và Trainee; không dùng token lưu từ lần deploy cũ.
- Camera đã được Chrome cho phép.
- Model health có `model_loaded=true`.
- Tắt VPN/proxy có thể chặn localhost/WebSocket.
- Có sẵn hai cửa sổ hoặc hai trình duyệt để demo Coach và Trainee.
- Nếu demo video call khác mạng, cần TURN; STUN-only không đảm bảo kết nối qua mọi NAT/firewall.
- Có phương án dự phòng: OpenAI tắt vẫn có nhận xét rules, PayOS không dùng thì bỏ qua bước thanh toán thật.
