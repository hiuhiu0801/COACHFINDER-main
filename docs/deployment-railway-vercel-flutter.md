# CoachFinder: Railway + Vercel + Flutter Android

## Kiến trúc đề xuất

```text
Flutter Android ─┐
                 ├── HTTPS ──> Spring Boot trên Railway ──> MySQL Railway
React/Vite Vercel┘                         ├── Cloudinary
                                          ├── PayOS
                                          └── SMTP / OAuth / TURN
```

FE web được deploy lên Vercel. Flutter là client Android riêng, không deploy lên Vercel; APK/AAB gọi cùng Railway API qua HTTPS.

## Deploy FE web lên Vercel

1. Push thư mục FE lên GitHub và import repo vào Vercel.
2. Nếu dùng monorepo, chọn đúng **Root Directory** chứa `package.json` này.
3. Framework Preset: **Vite**. Cấu hình đã có `npm run build`, output `dist` và SPA rewrite trong `vercel.json`.
4. Thêm Environment Variables cho Production, Preview và Development khi cần:

```text
VITE_API_URL=https://<be-domain>.up.railway.app
VITE_API_BASE_URL=https://<be-domain>.up.railway.app
VITE_API_BASE_URLS=https://<be-domain>.up.railway.app
VITE_WS_URL=https://<be-domain>.up.railway.app/ws/chat
VITE_GOOGLE_CLIENT_ID=<google-web-client-id>
```

`SockJS` nhận URL HTTPS; không đổi `VITE_WS_URL` thành `wss://` trong cấu hình hiện tại.

Sau khi Vercel cấp domain, cập nhật Railway:

```text
APP_FRONTEND_BASE_URL=https://<fe-domain>.vercel.app
APP_CORS_ALLOWED_ORIGIN_PATTERNS=https://<fe-domain>.vercel.app,https://*.vercel.app,http://localhost:5173
```

## Flutter Android

Mở `C:\Users\LENOVO\Downloads\coachfinder_mobile` bằng Android Studio. Chạy với BE Railway:

```powershell
flutter run --dart-define=API_BASE_URL=https://<be-domain>.up.railway.app
```

APK chỉ cần khi cài trực tiếp cho tester hoặc nộp file. Trong giai đoạn phát triển, `flutter run` là đủ. Khi release:

```powershell
flutter build apk --release --dart-define=API_BASE_URL=https://<be-domain>.up.railway.app
flutter build appbundle --release --dart-define=API_BASE_URL=https://<be-domain>.up.railway.app
```

- APK: QA, demo, gửi cài trực tiếp.
- AAB: định dạng nên dùng khi đưa lên Google Play.
- Trước release chính thức phải tạo signing keystore riêng, thêm Privacy Policy, icon/splash, versionCode/versionName và test trên thiết bị thật.

Không cần và không nên commit APK/AAB vào source repo; dùng GitHub Release, Drive nội bộ hoặc artifact CI.
