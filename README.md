# ICTC Film Studio v1.1.0 (Hệ sinh thái ICTC Film)

Phần mềm dựng phim chuyên nghiệp Local-First thuộc hệ sinh thái **ICTC Film**, mở khóa toàn bộ **4K • 60FPS • Không Watermark**, tích hợp **Auto-Update qua GitHub Releases**, **12 Mẫu biểu chuyên ngành**, **17 Motion Graphics**, **Máy nhắc chữ Teleprompter** và **Nhãn kênh tự chọn**.

## Nâng cấp nổi bật ở v1.1.0
1. **Nhận diện hệ sinh thái ICTC Film & Biểu tượng mới:**
   - Đổi tên đồng bộ sang **ICTC Film Studio**, chuẩn file dự án `.ictcfilm.json` (tương thích ngược file cũ).
   - Bộ biểu tượng đa độ phân giải mới (`build/icon.ico`, `public/ictc-film-icon.png`) phong cách Obsidian Navy + Cyan & Gold.
2. **Cơ chế Tự động Cập nhật (Auto-Update Engine):**
   - Tự động kiểm tra bản mới trên **GitHub Releases** (`huyictc-source/ICTC-ProClip-Studio`, có thể tùy chỉnh trong Cài đặt).
   - Tải trực tiếp file cài đặt `.exe` với thanh tiến trình `%` và nút **"Cài đặt & Khởi động lại ngay"** trong app Desktop.
3. **12 Mẫu biểu chuyên ngành & 17 Motion Graphics:**
   - Bổ sung 6 mẫu mới: *Bản Tin Cơ Quan ICTC*, *Báo Cáo Tổng Kết & KPI*, *Bài Giảng E-Learning*, *Giới Thiệu Doanh Nghiệp (Corporate)*, *Khai Mạc Sự Kiện & Hội Nghị*, *Quay Màn Hình & Mẹo Nhanh 9:16*.
   - Bổ sung 4 Motion Graphics mới: *Nhãn Cơ Quan (`org-badge`)*, *Thẻ Trích Dẫn (`quote-card`)*, *Bảng Agenda (`agenda-list`)*, *Màn Hình Kết (`end-screen`)*.
4. **Công cụ sản xuất thực chiến mới:**
   - **Máy nhắc chữ (Teleprompter)** ngay trên khung Player để vừa đọc kịch bản vừa thu âm Micro vào Timeline.
   - **Nhãn Kênh / Cơ quan (Brand Bug)** bật/tắt tùy chọn ở 4 góc màn hình.
   - **5 Mẫu Kịch Bản Nhanh (1-Click)** trong ICTC Film AI Assistant, tự chèn vào Phụ đề và Máy nhắc chữ.

## Lệnh chạy & Đóng gói
```powershell
cd D:\Du_an\TDOCUT_Studio
npm run dev       # Chạy bản Web tại http://localhost:5175
npm run pack:win  # Đóng gói bản cài đặt Windows .exe tại release\
```
