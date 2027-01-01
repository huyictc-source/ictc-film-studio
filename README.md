# ICTC Film Studio v2.0.0 (Hệ sinh thái ICTC Film)

Phần mềm dựng phim chuyên nghiệp Local-First thuộc hệ sinh thái **ICTC Film**, mở khóa **4K • 60FPS • Không Watermark**, hỗ trợ xuất **MP4 (FFmpeg GPU/CPU)**, **Auto-Update qua GitHub Releases**, **Kéo-thả trực tiếp trên Preview**, **Keyframe Animation**, **Chroma Key**, **Sóng âm thật & Auto Silence Cut**, **Giọng đọc AI Edge-TTS**, **Phụ đề tự động Faster-Whisper**, **Brand Kit** và **Slide-to-Video**.

## Nâng cấp đột phá ở v2.0.0
1. **Dựng phim trực quan chuẩn Studio:**
   - **Direct Canvas Control:** Kéo-thả trực tiếp chữ, PIP, Motion Graphics ngay trên khung Preview kèm đường gióng căn giữa tự động (Smart Snap Guides), giữ `Ctrl + Cuộn chuột` để phóng to/thu nhỏ.
   - **Keyframe Animation Engine:** Đặt điểm khóa (`◆`) cho Vị trí, Tỷ lệ, Xoay, Độ mờ nội suy mượt 60fps.
   - **Tách Phông Xanh (Chroma Key):** Tách nền xanh thời gian thực ngay trong Inspector.
2. **Âm thanh & Cắt ghép Thông minh:**
   - **Sóng âm thật (Real Audio Waveform):** Hiển thị biên độ sóng âm thật trực tiếp trên từng clip ở Timeline.
   - **✂️ Auto Silence Cut:** Phân tích biên độ âm thanh RMS để tự động cắt bỏ khoảng im lặng/ngập ngừng.
   - **Auto Audio Ducking:** Tự hạ nhỏ nhạc nền (`A2+`) xuống 28% khi có giọng thuyết minh trên `A1`.
3. **Xuất MP4 & Bộ công cụ AI Tiếng Việt (Electron Desktop):**
   - **Xuất thẳng `.MP4` H.264/HEVC** qua FFmpeg GPU (`NVENC/AMF/QSV`) với tự động fallback `libx264`.
   - **🎙️ Giọng đọc AI Tiếng Việt (Edge-TTS):** Tạo giọng Hoài My / Nam Minh tự chèn vào `A1` + tự sinh phụ đề khớp thời lượng.
   - **✨ Phụ đề tự động tiếng Việt (Faster-Whisper):** Nhận diện giọng nói từ clip thành phụ đề chuẩn.
4. **Hệ sinh thái ICTC (Cơ quan, Doanh nghiệp, Đào tạo):**
   - **Bộ Nhận Diện Đơn Vị (Brand Kit):** Lưu tên đơn vị & màu chủ đạo, áp dụng 1 chạm cho toàn dự án.
   - **🎞️ Slide-to-Video:** Chọn nhiều ảnh slide thuyết trình → tự dàn cảnh lên `V1` kèm chuyển cảnh `fade` và Marker.
   - **📐 Auto Reframe `16:9 ↔ 9:16`:** Tự động đổi tỉ lệ và căn chỉnh lại bố cục chữ/đồ họa chỉ với 1 click.

## Lệnh chạy & Đóng gói
```powershell
cd D:\Du_an\TDOCUT_Studio
npm run dev       # Chạy bản Web tại http://localhost:5175
npm run pack:win  # Đóng gói bản cài đặt Windows .exe tại release\
```
