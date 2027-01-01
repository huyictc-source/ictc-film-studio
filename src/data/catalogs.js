// ICTC Film Studio — Complete Clean-Room Catalogs (12 Templates, 17 Motion Graphics, 5 Script Blueprints, LUTs, 3D VFX, Transitions, Fonts)

export const ICTC_APP_META = {
  name: "ICTC Film Studio",
  ecosystem: "ICTC Film Ecosystem",
  version: "2.5.0",
  defaultUpdateRepo: "huyictc-source/ictc-film-studio",
  projectExt: ".ictcfilm.json",
};

export const ASPECT_RATIOS = [
  { id: "16:9", label: "16:9 HD", w: 1280, h: 720 },
  { id: "9:16", label: "9:16 Viral", w: 720, h: 1280 },
  { id: "1:1", label: "1:1 Square", w: 960, h: 960 },
  { id: "4:3", label: "4:3 Classic", w: 1024, h: 768 },
  { id: "3:4", label: "3:4 Portrait", w: 768, h: 1024 },
  { id: "21:9", label: "21:9 Cinema", w: 1280, h: 548 },
  { id: "2.35:1", label: "2.35:1 Scope", w: 1280, h: 544 },
  { id: "1.85:1", label: "1.85:1 Flat", w: 1280, h: 692 },
  { id: "2:1", label: "2:1 Stream", w: 1280, h: 640 },
];

export const FONTS_27 = [
  "Segoe UI", "Plus Jakarta Sans", "Be Vietnam Pro", "Montserrat", "Inter",
  "Roboto", "Impact", "Georgia", "Times New Roman", "Trebuchet MS",
  "Verdana", "Tahoma", "Arial Black", "Courier New", "Consolas",
  "Cambria", "Calibri", "Palatino Linotype", "Lucida Console", "Comic Sans MS",
  "Garamond", "Bookman Old Style", "Century Gothic", "Franklin Gothic Medium",
  "Candara", "Corbel", "Segoe Print",
];

export const VIRAL_TEMPLATES = [
  // --- NHÓM MẪU BIỂU MỚI CHUYÊN NGÀNH ICTC FILM ---
  {
    id: "tpl-ictc-agency-news",
    name: "Bản Tin Cơ Quan & Truyền Thông ICTC",
    category: "Cơ quan & Bản tin",
    ratio: "16:9",
    duration: 16,
    accent: "#DC2626",
    bg: "from-red-700/30 to-slate-900",
    desc: "Chuẩn bản tin cơ quan/đơn vị: Nhãn đơn vị góc trái, Dải chạy chữ thời sự, Chức danh phát ngôn viên & Màn hình kết.",
    presetClips: [
      { id: "v-1", track: "V1", kind: "color", name: "Nền Trường Quay ICTC", start: 0, duration: 16, colorA: "#08142B", colorB: "#162B4D", transition: "fade" },
      { id: "mg-0", track: "T1", kind: "mograph", mgType: "org-badge", name: "Nhãn Cơ Quan", title: "ICTC FILM • BẢN TIN", subtitle: "TRỰC TIẾP 4K", start: 0, duration: 16, x: 0.16, y: 0.1, accentColor: "#DC2626" },
      { id: "mg-1", track: "T1", kind: "mograph", mgType: "lower-third", name: "Chức danh", title: "PHÒNG TRUYỀN THÔNG SỐ", subtitle: "Điểm tin nổi bật chuyển đổi số tuần qua", start: 1, duration: 6, x: 0.38, y: 0.72, accentColor: "#00CAE0" },
      { id: "mg-2", track: "T1", kind: "mograph", mgType: "news-ticker", name: "Dải Chạy Chữ", title: "TIN CHUYÊN ĐỀ", subtitle: "Hệ sinh thái ICTC Film Studio ra mắt phiên bản v1.1.0 hỗ trợ 12 mẫu biểu chuyên nghiệp và tự động cập nhật...", start: 0, duration: 16, accentColor: "#DC2626" },
      { id: "mg-3", track: "T1", kind: "mograph", mgType: "end-screen", name: "Màn Hình Kết", title: "CẢM ƠN ĐÃ THEO DÕI", subtitle: "ICTC Film Ecosystem • Hotline: 1900.xxxx", start: 12, duration: 4, x: 0.5, y: 0.48, accentColor: "#F59E0B" },
    ],
  },
  {
    id: "tpl-ictc-kpi-report",
    name: "Báo Cáo Tổng Kết & KPI Cuối Năm",
    category: "Doanh nghiệp & Đào tạo",
    ratio: "16:9",
    duration: 18,
    accent: "#F59E0B",
    bg: "from-amber-600/30 to-slate-900",
    desc: "Mẫu trình bày số liệu báo cáo: Bảng Agenda 3 mục, Thẻ KPI tăng trưởng, Trích dẫn lãnh đạo & Kết thúc.",
    presetClips: [
      { id: "v-1", track: "V1", kind: "color", name: "Executive Navy Gold", start: 0, duration: 18, colorA: "#09101E", colorB: "#1C2438" },
      { id: "fx-1", track: "V2", kind: "vfx3d", vfxId: "gold-dust", name: "3D VFX: Gold Dust", start: 0, duration: 18 },
      { id: "mg-1", track: "T1", kind: "mograph", mgType: "agenda-list", name: "Nội Dung Báo Cáo", title: "BÁO CÁO TỔNG KẾT NĂM", subtitle: "01. Kết quả nổi bật | 02. Chỉ số KPI | 03. Kế hoạch mới", start: 0, duration: 5.5, x: 0.5, y: 0.5, accentColor: "#F59E0B" },
      { id: "mg-2", track: "T1", kind: "mograph", mgType: "kpi-metric", name: "Chỉ số KPI", title: "+145% HOÀN THÀNH CHỈ TIÊU", subtitle: "Vượt tiến độ chuyển đổi số quý IV", start: 6, duration: 5.5, x: 0.5, y: 0.52, accentColor: "#00CAE0" },
      { id: "mg-3", track: "T1", kind: "mograph", mgType: "quote-card", name: "Trích Dẫn", title: "“Đổi mới sáng tạo là động lực then chốt để bứt phá.”", subtitle: "— Ban Lãnh Đạo ICTC", start: 12, duration: 6, x: 0.5, y: 0.52, accentColor: "#F59E0B" },
    ],
  },
  {
    id: "tpl-ictc-elearning",
    name: "Bài Giảng E-Learning & Hướng Dẫn",
    category: "Doanh nghiệp & Đào tạo",
    ratio: "16:9",
    duration: 16,
    accent: "#10B981",
    bg: "from-emerald-600/30 to-slate-900",
    desc: "Tối ưu cho video đào tạo & quay màn hình phần mềm: Chương học, Callout ghi chú & Thanh tiến trình.",
    presetClips: [
      { id: "v-1", track: "V1", kind: "color", name: "Clean Tech Slate", start: 0, duration: 16, colorA: "#0A171C", colorB: "#102B30" },
      { id: "mg-1", track: "T1", kind: "mograph", mgType: "chapter", name: "Bài 01", title: "BÀI 01: HƯỚNG DẪN SỬ DỤNG", subtitle: "Quy trình thao tác chuẩn chỉ trong 3 phút", start: 0, duration: 4.5, x: 0.5, y: 0.45, accentColor: "#10B981" },
      { id: "mg-2", track: "T1", kind: "mograph", mgType: "callout", name: "Ghi chú bước 1", title: "LƯU Ý THAO TÁC QUAN TRỌNG", subtitle: "Bấm Ctrl + S để lưu dự án trước khi xuất 4K", start: 5, duration: 5.5, x: 0.5, y: 0.72, accentColor: "#F59E0B" },
      { id: "mg-3", track: "T1", kind: "mograph", mgType: "end-screen", name: "Tổng kết bài", title: "HOÀN THÀNH BÀI HỌC 01", subtitle: "Tải tài liệu thực hành bên dưới phần mô tả", start: 11, duration: 5, x: 0.5, y: 0.5, accentColor: "#00CAE0" },
    ],
  },
  {
    id: "tpl-ictc-corporate",
    name: "Giới Thiệu Doanh Nghiệp (Corporate)",
    category: "Doanh nghiệp & Đào tạo",
    ratio: "16:9",
    duration: 15,
    accent: "#00CAE0",
    bg: "from-cyan-600/30 to-slate-900",
    desc: "Video hồ sơ năng lực hiện đại: Vòng Hologram 3D, Slogan thương hiệu, Xếp hạng 5★ & Liên hệ.",
    presetClips: [
      { id: "v-1", track: "V1", kind: "color", name: "Corporate Deep Blue", start: 0, duration: 15, colorA: "#071124", colorB: "#0B2C42" },
      { id: "fx-1", track: "V2", kind: "vfx3d", vfxId: "neon-rings", name: "3D VFX: Hologram Rings", start: 0, duration: 15 },
      { id: "t-1", track: "T1", kind: "text", name: "Tên Thương Hiệu", text: "ICTC FILM ECOSYSTEM", start: 0.5, duration: 4.5, x: 0.5, y: 0.45, fontSize: 52, color: "#FFFFFF", outline: true, bgBox: false, animIn: "zoom" },
      { id: "mg-1", track: "T1", kind: "mograph", mgType: "rating5", name: "Uy Tín", title: "ĐỐI TÁC TIN CẬY HÀNG ĐẦU", subtitle: "Hơn 500+ dự án chuyển đổi số & truyền thông", start: 5.5, duration: 5, x: 0.5, y: 0.55, accentColor: "#00CAE0" },
      { id: "mg-2", track: "T1", kind: "mograph", mgType: "end-screen", name: "Liên Hệ", title: "KẾT NỐI CÙNG ICTC", subtitle: "www.ictc.vn • contact@ictc.vn", start: 10.8, duration: 4.2, x: 0.5, y: 0.5, accentColor: "#F59E0B" },
    ],
  },
  {
    id: "tpl-ictc-event",
    name: "Khai Mạc Sự Kiện & Hội Nghị",
    category: "Ads & Event",
    ratio: "16:9",
    duration: 14,
    accent: "#A855F7",
    bg: "from-purple-600/30 to-slate-900",
    desc: "Mở màn sự kiện bùng nổ với Đếm ngược, Pháo giấy 3D Confetti & Giới thiệu đại biểu.",
    presetClips: [
      { id: "v-1", track: "V1", kind: "color", name: "Event Gala Stage", start: 0, duration: 14, colorA: "#160A2B", colorB: "#0B1B38" },
      { id: "fx-1", track: "V2", kind: "vfx3d", vfxId: "confetti", name: "3D VFX: Celebration Confetti", start: 4, duration: 10 },
      { id: "mg-1", track: "T1", kind: "mograph", mgType: "countdown", name: "Đếm Ngược", title: "CHÀO MỪNG KHAI MẠC HỘI NGHỊ", subtitle: "00:05 • SẴN SÀNG", start: 0, duration: 4.5, x: 0.5, y: 0.5, accentColor: "#F59E0B" },
      { id: "mg-2", track: "T1", kind: "mograph", mgType: "lower-third", name: "Đại biểu", title: "HỘI NGHỊ CHUYỂN ĐỔI SỐ 2027", subtitle: "Phát sóng trực tiếp bởi ICTC Film Studio", start: 5, duration: 8, x: 0.5, y: 0.78, accentColor: "#A855F7" },
    ],
  },
  {
    id: "tpl-ictc-screen-shorts",
    name: "Quay Màn Hình & Mẹo Nhanh 9:16",
    category: "TikTok/Reels",
    ratio: "9:16",
    duration: 12,
    accent: "#38BDF8",
    bg: "from-sky-600/30 to-slate-900",
    desc: "Dành cho clip quay màn hình hướng dẫn mẹo công nghệ dọc trên TikTok / YouTube Shorts.",
    presetClips: [
      { id: "v-1", track: "V1", kind: "color", name: "Vertical Tech Frame", start: 0, duration: 12, colorA: "#081222", colorB: "#0B2942" },
      { id: "t-1", track: "T1", kind: "text", name: "Tiêu đề trên", text: "MẸO HAY AI NÊN BIẾT!", start: 0, duration: 12, x: 0.5, y: 0.14, fontSize: 38, color: "#031318", outline: false, bgBox: true, bgColor: "#00CAE0", animIn: "pop" },
      { id: "mg-1", track: "T1", kind: "mograph", mgType: "callout", name: "Chỉ dẫn", title: "BƯỚC 1: CHỌN CÔNG CỤ", subtitle: "Thực hiện nhanh chỉ trong 10 giây", start: 2, duration: 6, x: 0.5, y: 0.76, accentColor: "#F59E0B" },
    ],
  },

  // --- 6 MẪU VIRAL KINH ĐIỂN (ĐÃ ĐỒNG BỘ THƯƠNG HIỆU ICTC FILM) ---
  {
    id: "tpl-tiktok-hook",
    name: "TikTok Viral Hook 9:16",
    category: "TikTok/Reels",
    ratio: "9:16",
    duration: 12,
    accent: "#00CAE0",
    bg: "from-cyan-600/30 to-slate-900",
    desc: "Mở đầu bằng tiêu đề nảy mạnh, hiệu ứng 3D Cyber Grid & phụ đề Karaoke Hormozi.",
    presetClips: [
      { id: "v-1", track: "V1", kind: "color", name: "Nền Cyber Gradient", start: 0, duration: 12, colorA: "#0B1224", colorB: "#092D3A", transition: "fade" },
      { id: "fx-1", track: "V2", kind: "vfx3d", vfxId: "cyber-grid", name: "3D VFX: Cyber Grid", start: 0, duration: 12 },
      { id: "t-1", track: "T1", kind: "text", name: "Hook Tiêu đề", text: "3 BÍ QUYẾT DỰNG VIDEO *TRIỆU VIEW*", start: 0, duration: 4.5, x: 0.5, y: 0.25, fontSize: 42, color: "#FFFFFF", outline: true, bgBox: true, bgColor: "#00CAE0", animIn: "pop" },
      { id: "mg-1", track: "T1", kind: "mograph", mgType: "lower-third", name: "Lower-Third", title: "ICTC FILM STUDIO", subtitle: "Dựng phim 60FPS • Không Watermark", start: 4.5, duration: 5, accentColor: "#00CAE0" },
    ],
  },
  {
    id: "tpl-yt-review",
    name: "YouTube Tech Review 16:9",
    category: "YouTube",
    ratio: "16:9",
    duration: 15,
    accent: "#F59E0B",
    bg: "from-amber-600/30 to-slate-900",
    desc: "Bố cục Review công nghệ với Thẻ Số Liệu KPI, Đánh giá 5★ và Thanh Tiến Trình.",
    presetClips: [
      { id: "v-1", track: "V1", kind: "color", name: "Studio Navy Backdrop", start: 0, duration: 15, colorA: "#0B0F17", colorB: "#1E293B", transition: "fade" },
      { id: "mg-1", track: "T1", kind: "mograph", mgType: "chapter", name: "Chương 01", title: "CHƯƠNG 01: ĐÁNH GIÁ CHI TIẾT", subtitle: "Hiệu năng & Trải nghiệm thực tế", start: 0, duration: 4, accentColor: "#F59E0B" },
      { id: "mg-2", track: "T1", kind: "mograph", mgType: "rating5", name: "5★ Review", title: "XẾP HẠNG TỔNG THỂ", subtitle: "9.8 / 10 — Đáng mua nhất 2027", start: 4.5, duration: 5, accentColor: "#F59E0B" },
      { id: "mg-3", track: "T1", kind: "mograph", mgType: "subscribe", name: "Đăng Ký", title: "ĐĂNG KÝ KÊNH NGAY", subtitle: "Bật chuông thông báo video mới", start: 10, duration: 4.5, accentColor: "#EF4444" },
    ],
  },
  {
    id: "tpl-vlog-cinema",
    name: "Vlog Điện Ảnh Kodak 2383",
    category: "Vlog/Cinema",
    ratio: "16:9",
    duration: 14,
    accent: "#10B981",
    bg: "from-emerald-600/30 to-slate-900",
    desc: "Áp sẵn LUT Kodak 2383, khung REC máy quay, bụi hạt 3D vàng ấm.",
    presetClips: [
      { id: "v-1", track: "V1", kind: "color", name: "Warm Cinema Tone", start: 0, duration: 14, colorA: "#161B22", colorB: "#1F2937", filterId: "kodak-2383" },
      { id: "fx-1", track: "V2", kind: "vfx3d", vfxId: "gold-dust", name: "3D VFX: Gold Dust", start: 0, duration: 14 },
      { id: "mg-1", track: "T1", kind: "mograph", mgType: "rec-hud", name: "● REC HUD", title: "REC 4K 60FPS", subtitle: "KODAK 2383 • ISO 400", start: 0, duration: 14, accentColor: "#EF4444" },
    ],
  },
  {
    id: "tpl-ads-flash",
    name: "Quảng cáo Flash Sale 1:1",
    category: "Ads & Event",
    ratio: "1:1",
    duration: 10,
    accent: "#EC4899",
    bg: "from-pink-600/30 to-slate-900",
    desc: "Thẻ Giá nổi bật, Đồng hồ đếm ngược và Sóng nhạc Kinetic cực thu hút.",
    presetClips: [
      { id: "v-1", track: "V1", kind: "color", name: "Neon Sale BG", start: 0, duration: 10, colorA: "#180B24", colorB: "#0B192C" },
      { id: "mg-1", track: "T1", kind: "mograph", mgType: "price-tag", name: "Thẻ Giá", title: "CHỈ 299.000đ", subtitle: "GIẢM 50% DUY NHẤT HÔM NAY", start: 0.5, duration: 5, accentColor: "#EC4899" },
      { id: "mg-2", track: "T1", kind: "mograph", mgType: "countdown", name: "Đếm Ngược", title: "ƯU ĐÃI KẾT THÚC SAU", subtitle: "00:15:00", start: 5.5, duration: 4.5, accentColor: "#F59E0B" },
    ],
  },
  {
    id: "tpl-podcast-clip",
    name: "Podcast Sóng Nhạc 9:16",
    category: "TikTok/Reels",
    ratio: "9:16",
    duration: 12,
    accent: "#8B5CF6",
    bg: "from-violet-600/30 to-slate-900",
    desc: "Sóng nhạc Equalizer động, tiêu đề trích dẫn và phụ đề song ngữ Việt–Anh.",
    presetClips: [
      { id: "v-1", track: "V1", kind: "color", name: "Deep Studio Violet", start: 0, duration: 12, colorA: "#0F0B1F", colorB: "#1E1B4B" },
      { id: "mg-1", track: "T1", kind: "mograph", mgType: "equalizer", name: "Sóng Nhạc", title: "PODCAST ICTC #12", subtitle: "Tư duy sản phẩm số 2027", start: 0, duration: 12, accentColor: "#8B5CF6" },
    ],
  },
  {
    id: "tpl-news-breaking",
    name: "Bản Tin Thời Sự & Ticker",
    category: "Cơ quan & Bản tin",
    ratio: "16:9",
    duration: 12,
    accent: "#EF4444",
    bg: "from-rose-600/30 to-slate-900",
    desc: "Dải chạy chữ Bản Tin thời sự chuyên nghiệp kèm Thẻ Số Liệu trực quan.",
    presetClips: [
      { id: "v-1", track: "V1", kind: "color", name: "Newsroom Slate", start: 0, duration: 12, colorA: "#091124", colorB: "#162544" },
      { id: "mg-1", track: "T1", kind: "mograph", mgType: "news-ticker", name: "Bản Tin", title: "TIN NÓNG 24H", subtitle: "ICTC Film Studio hỗ trợ dựng phim 4K 60FPS hoàn toàn miễn phí ngay trên máy tính...", start: 0, duration: 12, accentColor: "#EF4444" },
    ],
  },
];

export const MOTION_GRAPHICS_13 = [
  { id: "lower-third", name: "Lower-Third", defaultTitle: "NGUYỄN MINH ANH", defaultSub: "Giám đốc Sản phẩm • ICTC Film", accent: "#00CAE0" },
  { id: "org-badge", name: "Nhãn Cơ Quan", defaultTitle: "ICTC FILM STUDIO", defaultSub: "TRỰC TIẾP 4K", accent: "#DC2626" },
  { id: "quote-card", name: "Thẻ Trích Dẫn", defaultTitle: "“Chất lượng tạo nên thương hiệu bền vững.”", defaultSub: "— Đại diện ICTC Film", accent: "#F59E0B" },
  { id: "agenda-list", name: "Bảng Agenda", defaultTitle: "NỘI DUNG CHÍNH", defaultSub: "01. Tổng quan | 02. Giải pháp | 03. Kết quả", accent: "#00CAE0" },
  { id: "end-screen", name: "Màn Hình Kết", defaultTitle: "CẢM ƠN ĐÃ THEO DÕI", defaultSub: "ICTC Film Ecosystem • www.ictc.vn", accent: "#F59E0B" },
  { id: "price-tag", name: "Thẻ Giá", defaultTitle: "499.000đ", defaultSub: "GIẢM 40% • HÔM NAY", accent: "#F59E0B" },
  { id: "pros-cons", name: "Ưu / Nhược", defaultTitle: "✓ Siêu nhanh 60FPS", defaultSub: "✗ Không giới hạn 4K", accent: "#10B981" },
  { id: "kpi-metric", name: "Số Liệu KPI", defaultTitle: "+320% TĂNG TRƯỞNG", defaultSub: "Lượt xem trong 30 ngày", accent: "#00CAE0" },
  { id: "rec-hud", name: "● REC HUD", defaultTitle: "REC 4K 60FPS", defaultSub: "TC 00:01:24:12 • ISO 800", accent: "#EF4444" },
  { id: "callout", name: "Chú Thích", defaultTitle: "ĐIỂM NHẤN QUAN TRỌNG", defaultSub: "Chú ý chi tiết góc này", accent: "#F59E0B" },
  { id: "rating5", name: "5★ Review", defaultTitle: "ĐÁNH GIÁ 5.0 / 5.0", defaultSub: "Xuất sắc trong tầm giá", accent: "#FBBF24" },
  { id: "subscribe", name: "Đăng Ký", defaultTitle: "▶ ĐĂNG KÝ KÊNH", defaultSub: "Like & Bật chuông ngay", accent: "#EF4444" },
  { id: "chapter", name: "Chương 01", defaultTitle: "CHƯƠNG 01: MỞ ĐẦU", defaultSub: "Tổng quan nội dung chính", accent: "#00CAE0" },
  { id: "progress", name: "Tiến Trình", defaultTitle: "TIẾN ĐỘ VIDEO", defaultSub: "Đang phát phân cảnh chính", accent: "#00CAE0" },
  { id: "news-ticker", name: "Bản Tin", defaultTitle: "BẢN TIN ICTC", defaultSub: "Cập nhật công nghệ dựng phim AI mới nhất 2027...", accent: "#EF4444" },
  { id: "countdown", name: "Đếm Ngược", defaultTitle: "SẮP BẮT ĐẦU", defaultSub: "00:05", accent: "#F59E0B" },
  { id: "equalizer", name: "Sóng Nhạc", defaultTitle: "AUDIO SPECTRUM", defaultSub: "Live Reactive Equalizer", accent: "#8B5CF6" },
];

export const SCRIPT_BLUEPRINTS = [
  {
    id: "bp-news",
    name: "Bản tin cơ quan 60s",
    lines: [
      "Kính chào quý vị và các bạn đến với Bản tin Chuyển đổi số ICTC hôm nay.",
      "Điểm tin nổi bật: Toàn đơn vị hoàn thành vượt mức 120% chỉ tiêu số hóa hồ sơ.",
      "Trong thời gian tới, hệ sinh thái ICTC Film tiếp tục đồng hành nâng cao chất lượng truyền thông.",
      "Cảm ơn quý vị đã quan tâm theo dõi. Hẹn gặp lại trong bản tin tiếp theo!",
    ],
  },
  {
    id: "bp-report",
    name: "Báo cáo tổng kết KPI",
    lines: [
      "Tổng kết năm 2026: 3 dấu ấn bứt phá về hiệu suất và chuyển đổi số.",
      "Chỉ số hoàn thành kế hoạch đạt 145%, rút ngắn 50% thời gian xử lý công việc.",
      "Mục tiêu năm mới: Chuẩn hóa quy trình, mở rộng ứng dụng AI trên toàn hệ thống.",
    ],
  },
  {
    id: "bp-tutorial",
    name: "Hướng dẫn phần mềm",
    lines: [
      "Chào bạn! Hôm nay mình sẽ hướng dẫn cách thao tác nhanh chỉ trong 3 bước.",
      "Bước 1: Nhập video hoặc chọn mẫu biểu có sẵn ngay tại Trang chủ ICTC Film.",
      "Bước 2: Chỉnh chữ, thêm phụ đề tự động và kiểm tra màu sắc trên khung Preview.",
      "Bước 3: Bấm Export 4K 60FPS — hoàn toàn không dính Watermark!",
    ],
  },
  {
    id: "bp-viral",
    name: "TikTok Viral Hook 30s",
    lines: [
      "Đừng bỏ qua bí quyết dựng video sắc nét 4K hoàn toàn miễn phí này!",
      "Chỉ cần 1 chạm chọn Mẫu biểu, toàn bộ hiệu ứng 3D và phụ đề đã tự căn chuẩn.",
      "Lưu lại ngay video này và theo dõi kênh ICTC Film để nhận thêm mẹo hay!",
    ],
  },
  {
    id: "bp-event",
    name: "Giới thiệu sự kiện",
    lines: [
      "Chào mừng quý đại biểu và khách mời đến với Hội nghị Chuyển đổi số 2027.",
      "Sự kiện quy tụ các chuyên gia hàng đầu cùng nhiều giải pháp công nghệ đột phá.",
      "Hãy cùng đếm ngược và đón chờ những khoảnh khắc ấn tượng ngay sau đây!",
    ],
  },
];

export const TEXT_PRESETS = [
  { id: "viral", name: "Viral Bold", color: "#FFFFFF", outline: true, bgBox: false, bgColor: "#000000", font: "Impact" },
  { id: "hormozi", name: "Hormozi Gold", color: "#FBBF24", outline: true, bgBox: false, bgColor: "#000000", font: "Montserrat" },
  { id: "mrbeast", name: "ICTC Cyan", color: "#00CAE0", outline: true, bgBox: true, bgColor: "#0B0F17", font: "Impact" },
  { id: "cinema", name: "Cinema Clean", color: "#FEF3C7", outline: false, bgBox: false, bgColor: "#000000", font: "Georgia" },
  { id: "cta", name: "CTA Pill", color: "#031318", outline: false, bgBox: true, bgColor: "#00CAE0", font: "Segoe UI" },
  { id: "neon", name: "Neon Pink", color: "#F472B6", outline: true, bgBox: true, bgColor: "#1E0B2B", font: "Plus Jakarta Sans" },
  { id: "news", name: "News Box", color: "#FFFFFF", outline: false, bgBox: true, bgColor: "#DC2626", font: "Be Vietnam Pro" },
  { id: "bubble", name: "Comic Bubble", color: "#0F172A", outline: false, bgBox: true, bgColor: "#FDE047", font: "Comic Sans MS" },
];

export const COLOR_FILTERS = [
  { id: "none", name: "Gốc (Original)", cat: "Tất cả", css: "none" },
  { id: "teal-orange", name: "Teal & Orange", cat: "Điện ảnh 3D LUT", css: "contrast(114%) saturate(126%) hue-rotate(-8deg)" },
  { id: "kodak-2383", name: "Kodak 2383 Cinema", cat: "Điện ảnh 3D LUT", css: "contrast(118%) saturate(112%) sepia(14%)" },
  { id: "kodak-portra", name: "Kodak Portra 400", cat: "Phim 35mm (Film)", css: "brightness(104%) contrast(106%) saturate(114%) sepia(10%)" },
  { id: "kodak-ektar", name: "Kodak Ektar 100", cat: "Phim 35mm (Film)", css: "contrast(115%) saturate(135%)" },
  { id: "fuji-eterna", name: "Fuji Eterna 250D", cat: "Điện ảnh 3D LUT", css: "contrast(105%) saturate(92%) brightness(102%) hue-rotate(6deg)" },
  { id: "fuji-velvia", name: "Fuji Velvia 50", cat: "Phim 35mm (Film)", css: "contrast(120%) saturate(142%)" },
  { id: "fuji-chrome", name: "Fuji Classic Chrome", cat: "Đời thường & Du lịch", css: "contrast(110%) saturate(85%) sepia(8%)" },
  { id: "cyberpunk", name: "Cyberpunk Neon", cat: "Điện ảnh 3D LUT", css: "contrast(125%) saturate(155%) hue-rotate(-18deg)" },
  { id: "golden-hour", name: "Golden Hour", cat: "Đời thường & Du lịch", css: "brightness(106%) saturate(125%) sepia(22%)" },
  { id: "nordic-cool", name: "Nordic Cold Blue", cat: "Đời thường & Du lịch", css: "contrast(112%) saturate(88%) hue-rotate(14deg)" },
  { id: "polaroid", name: "Polaroid 600", cat: "Retro & Đen trắng", css: "contrast(108%) brightness(105%) sepia(26%) saturate(95%)" },
  { id: "ilford-hp5", name: "Ilford HP5 B&W", cat: "Retro & Đen trắng", css: "grayscale(100%) contrast(128%)" },
  { id: "noir-cinema", name: "Film Noir High-Contrast", cat: "Retro & Đen trắng", css: "grayscale(100%) contrast(150%) brightness(92%)" },
  { id: "vintage-70s", name: "Vintage 1970s", cat: "Retro & Đen trắng", css: "sepia(42%) contrast(108%) brightness(98%)" },
  { id: "emerald-mood", name: "Emerald Moody", cat: "Điện ảnh 3D LUT", css: "contrast(118%) saturate(105%) hue-rotate(24deg) brightness(94%)" },
];

export const VIDEO_EFFECTS = [
  { id: "none", name: "Không", cat: "Cơ bản" },
  { id: "glitch", name: "RGB Glitch", cat: "Glitch" },
  { id: "vhs", name: "VHS Retro Scan", cat: "Retro" },
  { id: "vignette", name: "Cinematic Vignette", cat: "Ánh sáng" },
  { id: "light-leak", name: "Golden Light Leak", cat: "Ánh sáng" },
  { id: "bloom", name: "Soft Glow Bloom", cat: "Ánh sáng" },
  { id: "chromatic", name: "Chromatic Shift", cat: "Glitch" },
  { id: "film-grain", name: "35mm Film Grain", cat: "Retro" },
  { id: "crt", name: "CRT Monitor", cat: "Retro" },
  { id: "letterbox", name: "2.39:1 Cinema Bars", cat: "Khung hình" },
  { id: "mirror-x", name: "Mirror Split", cat: "Biến dạng" },
  { id: "pulse-zoom", name: "Beat Zoom Pulse", cat: "Năng động" },
];

export const VFX_3D_CATALOG = [
  { id: "cyber-grid", name: "3D Cyber Grid", cat: "Sci-Fi", tier: "Light" },
  { id: "gold-dust", name: "3D Golden Particles", cat: "Hạt ánh sáng", tier: "Light" },
  { id: "starfield", name: "3D Warp Starfield", cat: "Không gian", tier: "Light" },
  { id: "neon-rings", name: "3D Hologram Rings", cat: "Hologram", tier: "Medium" },
  { id: "snowfall", name: "3D Winter Snow", cat: "Thời tiết", tier: "Light" },
  { id: "rain-neon", name: "3D Cyberpunk Rain", cat: "Thời tiết", tier: "Medium" },
  { id: "aurora-wave", name: "3D Aurora Ribbon", cat: "Ánh sáng", tier: "Medium" },
  { id: "matrix-code", name: "3D Digital Rain", cat: "Sci-Fi", tier: "Heavy" },
  { id: "confetti", name: "3D Celebration Confetti", cat: "Sự kiện", tier: "Light" },
  { id: "bokeh-orbs", name: "3D Cinema Bokeh", cat: "Ánh sáng", tier: "Medium" },
];

export const TRANSITIONS_CATALOG = [
  { id: "none", name: "Cắt thẳng (Cut)", cat: "Basic & Mờ dần" },
  { id: "fade", name: "Mờ dần (Cross Fade)", cat: "Basic & Mờ dần" },
  { id: "dip-black", name: "Chìm nền đen", cat: "Basic & Mờ dần" },
  { id: "flash", name: "Chớp sáng (Flash)", cat: "Glitch & Ánh sáng" },
  { id: "zoom-in", name: "Zoom In", cat: "Máy ảnh & Zoom" },
  { id: "zoom-out", name: "Zoom Out", cat: "Máy ảnh & Zoom" },
  { id: "whip-pan", name: "Whip Pan", cat: "Máy ảnh & Zoom" },
  { id: "slide-left", name: "Trượt Trái", cat: "Trượt & Hình học" },
  { id: "slide-right", name: "Trượt Phải", cat: "Trượt & Hình học" },
  { id: "slide-up", name: "Trượt Lên", cat: "Trượt & Hình học" },
  { id: "wipe-left", name: "Quét Ngang", cat: "Trượt & Hình học" },
  { id: "circle-iris", name: "Mở Vòng Tròn", cat: "Trượt & Hình học" },
  { id: "split-open", name: "Mở Màn Đôi", cat: "Trượt & Hình học" },
  { id: "spin", name: "Xoay Ống Kính", cat: "Máy ảnh & Zoom" },
  { id: "glitch-cut", name: "Glitch Cut", cat: "Glitch & Ánh sáng" },
  { id: "film-burn", name: "Cháy Phim Vàng", cat: "Glitch & Ánh sáng" },
];

export const ANIMATIONS_18 = [
  { id: "none", name: "None" },
  { id: "fade", name: "Fade" },
  { id: "zoom", name: "Zoom" },
  { id: "pop", name: "Pop" },
  { id: "elastic", name: "Elastic" },
  { id: "slide-up", name: "Slide Up" },
  { id: "slide-left", name: "Fly Left" },
  { id: "slide-right", name: "Fly Right" },
  { id: "spin", name: "Spin" },
  { id: "bounce", name: "Drop Bounce" },
  { id: "swing", name: "Swing" },
  { id: "glitch", name: "Glitch" },
  { id: "shake", name: "Shake" },
  { id: "pulse", name: "Pulse" },
  { id: "float", name: "Float" },
  { id: "blink", name: "Blink" },
];

export const SPEED_CURVES = [
  { id: "normal", name: "Không dùng (1.0x)", mult: () => 1 },
  { id: "montage", name: "Montage", mult: (p) => (p < 0.25 || p > 0.75 ? 1.8 : 0.65) },
  { id: "hero", name: "Hero", mult: (p) => (p > 0.3 && p < 0.7 ? 0.45 : 1.5) },
  { id: "bullet", name: "Bullet", mult: (p) => (p > 0.35 && p < 0.65 ? 0.35 : 1.9) },
  { id: "jump-cut", name: "Jump Cut", mult: (p) => (p > 0.45 && p < 0.55 ? 2.8 : 1.0) },
  { id: "flash-in", name: "Flash In", mult: (p) => (p < 0.3 ? 2.2 : 1.0) },
  { id: "flash-out", name: "Flash Out", mult: (p) => (p > 0.7 ? 2.2 : 1.0) },
];

export const STICKERS_24 = [
  "🔥 HOT", "⚡ NEW", "● LIVE", "★ TOP 1", "▶ SUBSCRIBE", "👍 LIKE",
  "💎 PRO", "🎬 4K HDR", "🚀 VIRAL", "✅ VERIFIED", "💡 TIP", "⚠️ CHÚ Ý",
  "🎉 SALE", "🏆 #1", "🎵 BGM", "📌 LƯU LẠI", "💬 COMMENT", "🔔 BẬT CHUÔNG",
  "❤️ YÊU THÍCH", "🎯 MỤC TIÊU", "⏱️ NHANH", "🌟 5 SAO", "📢 THÔNG BÁO", "🛡️ ICTC PRO",
];

export const COVER_PALETTES = [
  { id: "cyan", name: "ICTC Cyan Gold", bg1: "#071426", bg2: "#0B3A4B", accent: "#00CAE0", text: "#FFFFFF" },
  { id: "gold", name: "Cinema Gold", bg1: "#120D05", bg2: "#3B2408", accent: "#F59E0B", text: "#FEF3C7" },
  { id: "crimson", name: "Bản Tin Đỏ", bg1: "#1F070E", bg2: "#4C0A1E", accent: "#F43F5E", text: "#FFFFFF" },
  { id: "emerald", name: "Tech Green", bg1: "#061A14", bg2: "#0B3D2E", accent: "#10B981", text: "#ECFDF5" },
  { id: "violet", name: "Royal Studio", bg1: "#130926", bg2: "#2D1259", accent: "#A855F7", text: "#FFFFFF" },
  { id: "slate", name: "Executive Slate", bg1: "#0B0F17", bg2: "#1E293B", accent: "#38BDF8", text: "#F8FAFC" },
];
