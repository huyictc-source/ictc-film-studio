import React, { useEffect, useRef, useState } from "react";
import {
  Archive,
  Cloud,
  Copy,
  Download,
  Film,
  FolderOpen,
  HardDrive,
  Home,
  Image as ImageIcon,
  Layers,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Scissors,
  Settings,
  Sparkles,
  Subtitles,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import { COVER_PALETTES, FONTS_27, ICTC_APP_META, VIRAL_TEMPLATES } from "../data/catalogs";

export default function HomeLauncher({
  projects,
  trashed,
  lang,
  onToggleLang,
  dark,
  onToggleTheme,
  onOpenSettings,
  onOpenUpdateCenter,
  updateInfo,
  appVersion,
  onNewProject,
  onOpenProject,
  onImportProjectJson,
  onUseTemplate,
  onDuplicateProject,
  onTrashProject,
  onRestoreProject,
  onDeleteForever,
  onOpenQuickTool,
  onApplyCoverToEditor,
}) {
  const [tab, setTab] = useState("home"); // "home" | "templates" | "vault" | "cover" | "trash"
  const [tplCat, setTplCat] = useState("All");

  // Cover & Thumbnail Studio State
  const [coverRatio, setCoverRatio] = useState("16:9");
  const [coverLayout, setCoverLayout] = useState("hero");
  const [coverPalette, setCoverPalette] = useState(COVER_PALETTES[0]);
  const [coverFont, setCoverFont] = useState("Impact");
  const [eyebrow, setEyebrow] = useState("ICTC FILM STUDIO 2027");
  const [stamp, setStamp] = useState("4K 60FPS");
  const [headline, setHeadline] = useState("DỰNG PHIM CHUYÊN NGHIỆP CÙNG ICTC FILM");
  const [subtitle, setSubtitle] = useState("Hệ sinh thái ICTC Film • 4K Không Watermark • Chạy cục bộ siêu mượt");
  const [coverBgImg, setCoverBgImg] = useState(null);
  const coverCanvasRef = useRef(null);

  const t = (vi, en) => (lang === "en" ? en : vi);

  useEffect(() => {
    if (tab !== "cover") return;
    const canvas = coverCanvasRef.current;
    if (!canvas) return;
    canvas.width = coverRatio === "9:16" ? 720 : coverRatio === "1:1" ? 900 : 1280;
    canvas.height = coverRatio === "9:16" ? 1280 : coverRatio === "1:1" ? 900 : 720;
    const ctx = canvas.getContext("2d");
    const w = canvas.width, h = canvas.height;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, coverPalette.bg1);
    grad.addColorStop(1, coverPalette.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (coverBgImg) {
      ctx.save();
      ctx.globalAlpha = 0.42;
      ctx.drawImage(coverBgImg, 0, 0, w, h);
      ctx.restore();
    }

    // Accent geometric glow
    const glow = ctx.createRadialGradient(w * 0.78, h * 0.25, 20, w * 0.78, h * 0.25, w * 0.5);
    glow.addColorStop(0, `${coverPalette.accent}44`);
    glow.addColorStop(1, "transparent");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Corner stamp
    if (stamp) {
      ctx.fillStyle = coverPalette.accent;
      ctx.beginPath();
      ctx.roundRect(w - 190, 32, 156, 42, 10);
      ctx.fill();
      ctx.fillStyle = "#031318";
      ctx.font = "900 18px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(stamp, w - 112, 53);
    }

    const align = coverLayout === "center" ? "center" : "left";
    const tx = align === "center" ? w / 2 : 68;
    const ty = coverLayout === "bottom" ? h * 0.64 : h * 0.44;

    if (eyebrow) {
      ctx.fillStyle = coverPalette.accent;
      ctx.font = "800 22px 'Segoe UI', sans-serif";
      ctx.textAlign = align;
      ctx.fillText(eyebrow.toUpperCase(), tx, ty - 72);
    }

    ctx.fillStyle = coverPalette.text;
    ctx.font = `900 ${coverRatio === "9:16" ? 54 : 68}px '${coverFont}', sans-serif`;
    ctx.textAlign = align;
    ctx.shadowColor = "rgba(0,0,0,0.55)";
    ctx.shadowBlur = 18;
    const words = headline.split(" ");
    const lines = [];
    let cur = "";
    for (const wd of words) {
      const test = cur ? `${cur} ${wd}` : wd;
      if (ctx.measureText(test).width > w * 0.84 && cur) {
        lines.push(cur);
        cur = wd;
      } else cur = test;
    }
    if (cur) lines.push(cur);
    lines.slice(0, 3).forEach((ln, i) => ctx.fillText(ln, tx, ty + i * 74));

    ctx.shadowBlur = 0;
    if (subtitle) {
      ctx.fillStyle = coverPalette.text;
      ctx.globalAlpha = 0.82;
      ctx.font = "600 24px 'Segoe UI', sans-serif";
      ctx.fillText(subtitle, tx, ty + lines.length * 74 + 18, w * 0.84);
      ctx.globalAlpha = 1;
    }
  }, [tab, coverRatio, coverLayout, coverPalette, coverFont, eyebrow, stamp, headline, subtitle, coverBgImg]);

  const exportCoverPng = () => {
    const c = coverCanvasRef.current;
    if (!c) return;
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `ICTC_Film_Cover_${Date.now()}.png`;
    a.click();
  };

  const filteredTemplates = tplCat === "All" ? VIRAL_TEMPLATES : VIRAL_TEMPLATES.filter((x) => x.category === tplCat);

  const downloadVaultBackup = () => {
    const blob = new Blob([JSON.stringify({ app: "ICTC Film Studio", version: appVersion || ICTC_APP_META.version, projects, trashed }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `ICTC_Film_Vault_Backup_${Date.now()}.json`;
    a.click();
  };

  return (
    <div className={`h-screen w-screen flex flex-col overflow-hidden ${dark ? "bg-[#0B0F17] text-slate-100" : "bg-[#F3F6FB] text-slate-900"}`}>
      {/* Top Bar */}
      <header className={`h-14 shrink-0 px-5 border-b flex items-center justify-between ${dark ? "bg-[#111827] border-[#1F2937]" : "bg-white border-slate-200"}`}>
        <div className="flex items-center gap-3">
          <img
            src="./ictc-film-icon.png"
            alt="ICTC Film Studio"
            className="w-9 h-9 rounded-xl shadow-lg shadow-[#00CAE0]/25 border border-[#00CAE0]/40 object-cover"
          />
          <div>
            <h1 className="text-base font-black tracking-tight flex items-center gap-2">
              ICTC FILM <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#00CAE0]/15 text-[#00CAE0] border border-[#00CAE0]/30 font-bold">STUDIO v{appVersion || ICTC_APP_META.version}</span>
            </h1>
            <p className="text-[10px] text-slate-400">{t("Hệ sinh thái ICTC Film • Dựng phim 4K Không Watermark", "ICTC Film Ecosystem • Pro 4K Local-First NLE")}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={onOpenUpdateCenter}
            className={`px-2.5 py-1 rounded-full border text-[11px] font-bold flex items-center gap-1.5 transition ${
              updateInfo?.status === "available"
                ? "bg-amber-500/20 border-amber-400 text-amber-300 animate-pulse"
                : "bg-emerald-500/15 border-emerald-500/35 text-emerald-400 hover:border-[#00CAE0]"
            }`}
            title={t("Kiểm tra & cài đặt cập nhật tự động", "Check for updates")}
          >
            <RefreshCw className="w-3 h-3" />
            {updateInfo?.status === "available"
              ? `Có bản mới v${updateInfo.latestVersion}`
              : `v${appVersion || ICTC_APP_META.version} • Cập nhật`}
          </button>
          <button
            type="button"
            onClick={onToggleLang}
            className="px-2.5 py-1.5 rounded-lg border border-slate-700/60 hover:border-[#00CAE0] font-bold text-[11px]"
          >
            {lang === "vi" ? "VI" : "EN"}
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="p-2 rounded-lg border border-slate-700/60 hover:border-[#00CAE0]"
            title="Dark / Light"
          >
            {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="p-2 rounded-lg border border-slate-700/60 hover:border-[#00CAE0]"
            title={t("Cài đặt hệ thống", "System Settings")}
          >
            <Settings className="w-4 h-4" />
          </button>
          <button type="button" onClick={onNewProject} className="px-4 py-2 rounded-lg cyan-btn text-xs flex items-center gap-1.5">
            <Film className="w-4 h-4" /> {t("Mở Trình Dựng", "Open Editor")}
          </button>
        </div>
      </header>

      {/* Main Launcher Body */}
      <div className="flex-1 flex min-h-0">
        {/* Left Navigation Sidebar (5 tabs) */}
        <aside className={`w-56 shrink-0 border-r p-3 flex flex-col gap-1 ${dark ? "bg-[#111827] border-[#1F2937]" : "bg-white border-slate-200"}`}>
          {[
            { id: "home", label: t("Trang chủ", "Home"), icon: Home },
            { id: "templates", label: t("Kho Mẫu Viral", "Templates"), icon: Layers },
            { id: "vault", label: t("Lưu trữ & Sao lưu", "Cloud Storage"), icon: Cloud },
            { id: "cover", label: t("Thiết kế Ảnh bìa", "Cover Design"), icon: ImageIcon },
            { id: "trash", label: `${t("Thùng rác", "Trash")} (${trashed.length})`, icon: Trash2 },
          ].map((item) => {
            const Icon = item.icon;
            const act = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                  act
                    ? "bg-[#00CAE0]/15 text-[#00CAE0] border border-[#00CAE0]/35"
                    : "text-slate-400 hover:bg-slate-800/40 hover:text-slate-200 border border-transparent"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <div className="mt-auto p-3 rounded-xl bg-[#00CAE0]/10 border border-[#00CAE0]/25 text-[11px] space-y-1">
            <p className="font-bold text-[#00CAE0]">ICTC Film Engine v{appVersion || ICTC_APP_META.version}</p>
            <p className="text-slate-400 leading-relaxed">
              {t("Thuộc hệ sinh thái ICTC Film. Chạy 100% cục bộ, 4K 60FPS, tự động cập nhật.", "Part of ICTC Film Ecosystem. 100% local-first, 4K 60FPS, auto-update ready.")}
            </p>
          </div>
        </aside>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {tab === "home" && (
            <>
              {/* 3 Hero Action Cards */}
              <div className="grid grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={onNewProject}
                  className="p-5 rounded-2xl bg-gradient-to-br from-[#00CAE0]/20 to-[#0D9488]/10 border border-[#00CAE0]/40 hover:border-[#00CAE0] text-left space-y-2 transition group"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#00CAE0] text-slate-950 flex items-center justify-center group-hover:scale-105 transition">
                    <Plus className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-black">{t("Tạo Dự Án Mới", "New Project")}</p>
                  <p className="text-xs text-slate-400">{t("Mở bàn dựng đa track 60FPS chuẩn ICTC Film Studio", "Launch blank 4-pane 60FPS NLE workspace")}</p>
                </button>

                <label className={`p-5 rounded-2xl border text-left space-y-2 cursor-pointer transition hover:border-[#00CAE0] ${dark ? "bg-[#161E2E] border-[#2A3447]" : "bg-white border-slate-200"}`}>
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
                    <FolderOpen className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-black">{t("Mở Dự Án (.ictcfilm.json)", "Open Project (.ictcfilm.json)")}</p>
                  <p className="text-xs text-slate-400">{t("Nạp lại file dự án đã lưu từ ổ cứng", "Import local saved project file")}</p>
                  <input type="file" accept=".json" onChange={onImportProjectJson} className="hidden" />
                </label>

                <button
                  type="button"
                  onClick={() => onOpenQuickTool("matrix")}
                  className={`p-5 rounded-2xl border text-left space-y-2 transition hover:border-violet-400 ${dark ? "bg-[#161E2E] border-[#2A3447]" : "bg-white border-slate-200"}`}
                >
                  <div className="w-10 h-10 rounded-xl bg-violet-500/20 text-violet-400 flex items-center justify-center">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-black">{t("Nhân Bản Biến Thể (Matrix)", "Matrix Batch Generator")}</p>
                  <p className="text-xs text-slate-400">{t("Trộn ngẫu nhiên 3–20 phiên bản video TikTok hàng loạt", "Batch-render 3–20 shuffled video variants")}</p>
                </button>
              </div>

              {/* 5 Quick Tools Strip */}
              <div className="space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">{t("Công cụ AI & Dựng nhanh", "Quick AI Tools")}</h2>
                <div className="grid grid-cols-5 gap-3">
                  {[
                    { id: "captions", label: t("Phụ đề Tự động", "Auto Captions"), icon: Subtitles, col: "text-[#00CAE0]" },
                    { id: "autocut", label: t("Tự cắt cảnh", "Auto Cut"), icon: Scissors, col: "text-amber-400" },
                    { id: "matrix", label: t("Biến thể Matrix", "Matrix Variations"), icon: Layers, col: "text-violet-400" },
                    { id: "cover", label: t("Thiết kế Ảnh bìa", "Cover Studio"), icon: ImageIcon, col: "text-emerald-400" },
                    { id: "ai", label: t("Trợ lý ICTC AI", "ICTC AI Script"), icon: Sparkles, col: "text-pink-400" },
                  ].map((q) => {
                    const Icon = q.icon;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => (q.id === "cover" ? setTab("cover") : onOpenQuickTool(q.id))}
                        className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs font-bold transition hover:border-[#00CAE0] ${dark ? "bg-[#111827] border-[#1F2937]" : "bg-white border-slate-200"}`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${q.col}`} />
                        <span className="truncate">{q.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recent Projects */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-black">{t("Dự án gần đây", "Recent Projects")} ({projects.length})</h2>
                </div>
                {projects.length === 0 ? (
                  <div className={`p-8 rounded-2xl border border-dashed text-center text-xs text-slate-400 ${dark ? "border-[#2A3447]" : "border-slate-300"}`}>
                    {t("Chưa có dự án nào. Hãy bấm Tạo Dự Án Mới hoặc chọn 1 Mẫu Viral!", "No projects yet. Click New Project or pick a Viral Template!")}
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-4">
                    {projects.map((p) => (
                      <div key={p.id} className={`rounded-xl border overflow-hidden group transition hover:border-[#00CAE0] ${dark ? "bg-[#111827] border-[#1F2937]" : "bg-white border-slate-200"}`}>
                        <div
                          onClick={() => onOpenProject(p.id)}
                          className="h-28 bg-gradient-to-br from-[#0B192C] to-[#112A3A] relative cursor-pointer flex items-center justify-center overflow-hidden"
                        >
                          {p.coverDataUrl ? (
                            <img src={p.coverDataUrl} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <Film className="w-8 h-8 text-[#00CAE0]/50" />
                          )}
                          <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-bold text-[#00CAE0]">
                            {p.aspectRatio}
                          </span>
                        </div>
                        <div className="p-3 space-y-2">
                          <p onClick={() => onOpenProject(p.id)} className="text-xs font-bold truncate cursor-pointer hover:text-[#00CAE0]">
                            {p.name}
                          </p>
                          <div className="flex items-center justify-between text-[10px] text-slate-400">
                            <span>{p.updatedAt}</span>
                            <div className="flex items-center gap-1.5">
                              <button type="button" onClick={() => onDuplicateProject(p.id)} title="Nhân bản" className="hover:text-[#00CAE0]">
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button type="button" onClick={() => onTrashProject(p.id)} title="Xóa vào Thùng rác" className="hover:text-rose-400">
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === "templates" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-black">{t("Thư viện 12 Mẫu Biểu & Dự án ICTC Film", "12 ICTC Film Project Templates")}</h2>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  {["All", "Cơ quan & Bản tin", "Doanh nghiệp & Đào tạo", "TikTok/Reels", "YouTube", "Vlog/Cinema", "Ads & Event"].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setTplCat(c)}
                      className={`px-3 py-1 rounded-lg font-bold ${tplCat === c ? "bg-[#00CAE0] text-slate-950" : "bg-slate-800/60 text-slate-400 hover:text-white"}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {filteredTemplates.map((tpl) => (
                  <div key={tpl.id} className={`rounded-2xl border overflow-hidden flex flex-col ${dark ? "bg-[#111827] border-[#1F2937]" : "bg-white border-slate-200"}`}>
                    <div className={`h-32 bg-gradient-to-br ${tpl.bg} p-4 flex flex-col justify-between`}>
                      <div className="flex justify-between items-center text-[10px] font-bold">
                        <span className="px-2 py-0.5 rounded bg-black/50 text-white">{tpl.category}</span>
                        <span className="px-2 py-0.5 rounded bg-black/50 text-[#00CAE0]">{tpl.ratio} • {tpl.duration}s</span>
                      </div>
                      <p className="text-sm font-black text-white">{tpl.name}</p>
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <p className="text-xs text-slate-400 leading-relaxed">{tpl.desc}</p>
                      <button
                        type="button"
                        onClick={() => onUseTemplate(tpl)}
                        className="w-full py-2 rounded-lg cyan-btn text-xs"
                      >
                        {t("Dùng Mẫu Này →", "Use Template →")}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "vault" && (
            <div className="max-w-2xl space-y-4">
              <h2 className="text-base font-black flex items-center gap-2">
                <HardDrive className="w-5 h-5 text-[#00CAE0]" /> {t("Kho Lưu trữ Cục bộ (ICTC Local Vault)", "ICTC Film Local Vault & Backup")}
              </h2>
              <div className={`p-5 rounded-2xl border space-y-3 text-xs ${dark ? "bg-[#111827] border-[#1F2937]" : "bg-white border-slate-200"}`}>
                <p className="text-slate-400">
                  {t("Toàn bộ dự án được lưu an toàn ngay trên trình duyệt của bạn (không cần tải lên đám mây).", "All projects are stored locally in your browser vault with zero forced cloud upload.")}
                </p>
                <div className="flex gap-2">
                  <button type="button" onClick={downloadVaultBackup} className="px-4 py-2 rounded-lg cyan-btn flex items-center gap-1.5">
                    <Download className="w-4 h-4" /> Download Backup (.json)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem("tdocut_orphan_cache");
                      alert("Đã dọn dẹp bộ nhớ đệm thừa thành công!");
                    }}
                    className="px-4 py-2 rounded-lg border border-slate-700 hover:border-[#00CAE0] font-bold flex items-center gap-1.5"
                  >
                    <Archive className="w-4 h-4" /> Prune Orphaned Cache
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "cover" && (
            <div className="grid grid-cols-12 gap-5">
              <div className="col-span-5 space-y-3 text-xs">
                <h2 className="text-base font-black">{t("Studio Thiết Kế Ảnh Bìa & Thumbnail", "Cover & Thumbnail Studio")}</h2>
                <div className="flex gap-1.5">
                  {["16:9", "9:16", "1:1"].map((r) => (
                    <button key={r} type="button" onClick={() => setCoverRatio(r)} className={`flex-1 py-1.5 rounded-lg font-bold border ${coverRatio === r ? "border-[#00CAE0] bg-[#00CAE0]/15 text-[#00CAE0]" : "border-slate-700 text-slate-400"}`}>
                      {r}
                    </button>
                  ))}
                </div>
                <div className="flex gap-1.5">
                  {["hero", "center", "bottom"].map((l) => (
                    <button key={l} type="button" onClick={() => setCoverLayout(l)} className={`flex-1 py-1 rounded-lg font-bold border capitalize ${coverLayout === l ? "border-[#00CAE0] bg-[#00CAE0]/15 text-[#00CAE0]" : "border-slate-700 text-slate-400"}`}>
                      {l}
                    </button>
                  ))}
                </div>
                <label className="block space-y-1">
                  <span className="text-slate-400">Eyebrow Tag</span>
                  <input value={eyebrow} onChange={(e) => setEyebrow(e.target.value)} className="w-full rounded-lg bg-[#111827] border border-slate-700 px-2.5 py-1.5 text-white" />
                </label>
                <label className="block space-y-1">
                  <span className="text-slate-400">Corner Stamp</span>
                  <input value={stamp} onChange={(e) => setStamp(e.target.value)} className="w-full rounded-lg bg-[#111827] border border-slate-700 px-2.5 py-1.5 text-white" />
                </label>
                <label className="block space-y-1">
                  <span className="text-slate-400">Poster Headline</span>
                  <textarea rows={2} value={headline} onChange={(e) => setHeadline(e.target.value)} className="w-full rounded-lg bg-[#111827] border border-slate-700 px-2.5 py-1.5 text-white font-bold" />
                </label>
                <label className="block space-y-1">
                  <span className="text-slate-400">Subtitle</span>
                  <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="w-full rounded-lg bg-[#111827] border border-slate-700 px-2.5 py-1.5 text-white" />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select value={coverFont} onChange={(e) => setCoverFont(e.target.value)} className="rounded-lg bg-[#111827] border border-slate-700 px-2 py-1.5 text-white">
                    {FONTS_27.slice(0, 8).map((f) => <option key={f} value={f}>{f}</option>)}
                  </select>
                  <label className="flex items-center justify-center gap-1 rounded-lg border border-dashed border-[#00CAE0]/50 text-[#00CAE0] cursor-pointer font-bold">
                    <Upload className="w-3.5 h-3.5" /> Nạp ảnh nền
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const img = new Image();
                        img.src = URL.createObjectURL(f);
                        img.onload = () => setCoverBgImg(img);
                      }}
                    />
                  </label>
                </div>
                <div className="grid grid-cols-6 gap-1.5">
                  {COVER_PALETTES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setCoverPalette(p)}
                      title={p.name}
                      className={`h-8 rounded-lg border-2 ${coverPalette.id === p.id ? "border-white scale-105" : "border-transparent"}`}
                      style={{ background: `linear-gradient(135deg, ${p.bg1}, ${p.accent})` }}
                    />
                  ))}
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={exportCoverPng} className="flex-1 py-2 rounded-lg border border-[#00CAE0] text-[#00CAE0] font-bold flex items-center justify-center gap-1.5">
                    <Download className="w-4 h-4" /> Export PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyCoverToEditor?.(coverCanvasRef.current?.toDataURL("image/png"), coverRatio)}
                    className="flex-1 py-2 rounded-lg cyan-btn"
                  >
                    Apply &amp; Open Editor
                  </button>
                </div>
              </div>
              <div className="col-span-7 flex items-center justify-center rounded-2xl bg-[#070A12] border border-[#1F2937] p-4">
                <canvas ref={coverCanvasRef} className="max-w-full max-h-[68vh] rounded-xl shadow-2xl border border-slate-800" />
              </div>
            </div>
          )}

          {tab === "trash" && (
            <div className="space-y-3">
              <h2 className="text-base font-black">{t("Thùng rác (Lưu giữ 30 ngày)", "Trash (Retained for 30 days)")}</h2>
              {trashed.length === 0 ? (
                <p className="text-xs text-slate-400">{t("Thùng rác trống.", "Trash is empty.")}</p>
              ) : (
                <div className="space-y-2 max-w-2xl">
                  {trashed.map((p) => (
                    <div key={p.id} className={`p-3 rounded-xl border flex items-center justify-between text-xs ${dark ? "bg-[#111827] border-[#1F2937]" : "bg-white border-slate-200"}`}>
                      <div>
                        <p className="font-bold">{p.name}</p>
                        <p className="text-[10px] text-slate-400">{p.updatedAt}</p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => onRestoreProject(p.id)} className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-400 font-bold flex items-center gap-1">
                          <RotateCcw className="w-3 h-3" /> Restore
                        </button>
                        <button type="button" onClick={() => onDeleteForever(p.id)} className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-400 font-bold">
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
