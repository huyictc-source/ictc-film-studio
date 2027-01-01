# ICTC Film Studio v2.5.0 (Professional Edition — Hệ sinh thái ICTC Film)

Phần mềm dựng phim chuyên nghiệp Local-First thuộc hệ sinh thái **ICTC Film** — được nâng cấp toàn diện theo Báo cáo Kiểm toán **ICTC App Intelligence** (Phương án B: Professional):

## Nâng cấp trọng tâm ở v2.5.0
- **P0 — Trộn âm thanh đa track khi Export (`audioMixer.js`):** Kết hợp `canvas.captureStream(fps)` với `WebAudio MediaStreamDestination` để xuất video `.MP4` / `.WebM` có **đủ hình ảnh 60FPS + toàn bộ âm thanh đồng bộ** (tiếng video gốc, nhạc nền Synth, giọng đọc AI Edge-TTS, thu âm Micro, Auto Audio Ducking).
- **P0 — Lưu trữ Dự án & Media bền vững trên ổ cứng (`ictc-media://`):** Lưu kho dự án trực tiếp ra `userData/ictc_vault_v2.json` (không giới hạn 5 MB `localStorage`), nạp media qua hộp thoại Native Electron lưu đường dẫn thật → đóng mở lại ứng dụng giữ nguyên 100% video/ảnh/âm thanh.
- **P0 — Gia cố Bảo mật Electron & Auto-Update SHA-256:** Bật `sandbox: true`, áp dụng **Content-Security-Policy (CSP)**, kiểm tra tên miền tải chính thức từ GitHub và **xác minh mã băm SHA-256** của file `.exe` trước khi cài đặt.
- **P1 — Đóng gói sẵn FFmpeg 9.1 Portable & Tối ưu Hiệu năng:** Nhúng trực tiếp `ffmpeg.exe` vào gói cài đặt (chạy xuất `.MP4` trên mọi máy Windows không cần cài FFmpeg), chuyển **Chroma Key sang WebGL2 Fragment Shader**, và giảm tải **Lumetri Scopes** xuống 10 FPS (160×90).
- **P2 — Kiến trúc Zustand, Text-Based Editing & Vitest:** Tách trạng thái toàn cục sang `src/store/useStudioStore.js`, thêm nút **✂️ Cắt video** ngay trên từng câu phụ đề (xóa câu → tự cắt đoạn video/audio tương ứng trên Timeline), và thêm bộ unit test `npm test` (Vitest).

## Lệnh chạy, Kiểm thử & Đóng gói
```powershell
cd D:\Du_an\TDOCUT_Studio
npm test          # Chạy bộ Unit Test (Vitest)
npm run dev       # Chạy bản Web tại http://localhost:5175
npm run pack:win  # Đóng gói bản cài đặt Windows .exe tại release\
```
