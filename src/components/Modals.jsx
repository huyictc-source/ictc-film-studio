import React, { useEffect, useState } from "react";
import { CheckCircle2, CloudDownload, Download, ExternalLink, Film, Keyboard, Loader2, RefreshCw, Send, Settings, Sparkles, Terminal, X, Zap } from "lucide-react";
import { ICTC_APP_META, SCRIPT_BLUEPRINTS } from "../data/catalogs";
import {
  buildFfmpegScript,
  downloadTextFile,
  exportAss,
  exportEdl,
  exportFcpXml,
  exportSrt,
  exportVtt,
  exportYouTubeChapters,
} from "../engine/exporters";

export function ExportModal({
  open,
  onClose,
  project,
  clips,
  captions,
  markers,
  totalDuration,
  coverDataUrl,
  onCaptureCover,
  onRunRealExport,
  isExporting,
}) {
  const [resolution, setResolution] = useState("1080p");
  const [fps, setFps] = useState(60);
  const [format, setFormat] = useState(() => (window.ictcDesktop?.transcodeMp4 ? "mp4" : "webm"));
  const [codec, setCodec] = useState("H.264 (AVC)");
  const [encoder, setEncoder] = useState("libx264");
  const [crf, setCrf] = useState(18);
  const [coverTitle, setCoverTitle] = useState(project.name);

  if (!open) return null;

  const resDims = resolution === "4k" ? [3840, 2160] : resolution === "2k" ? [2560, 1440] : resolution === "1080p" ? [1920, 1080] : [1280, 720];
  const estMb = Math.max(1, Math.round(totalDuration * (resolution === "4k" ? 3.2 : resolution === "1080p" ? 1.5 : 0.8)));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={!isExporting ? onClose : undefined} />
      <div className="relative w-full max-w-3xl rounded-2xl bg-[#111827] border border-[#2A3447] shadow-2xl overflow-hidden text-xs">
        <div className="px-5 py-3.5 border-b border-[#1F2937] bg-[#0D131F] flex items-center justify-between">
          <h2 className="font-black text-sm flex items-center gap-2 text-white">
            <Film className="w-4 h-4 text-[#00CAE0]" /> Export Video (4K Unlocked • Zero Watermark)
          </h2>
          {!isExporting && <button type="button" onClick={onClose} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>}
        </div>

        <div className="p-5 grid grid-cols-12 gap-5">
          {/* Left Cover Preview */}
          <div className="col-span-5 space-y-2.5">
            <div className="aspect-video rounded-xl bg-[#070A12] border border-[#1F2937] overflow-hidden flex items-center justify-center">
              {coverDataUrl ? <img src={coverDataUrl} alt="Cover" className="w-full h-full object-cover" /> : <span className="text-slate-500">Chưa chụp ảnh bìa</span>}
            </div>
            <input value={coverTitle} onChange={(e) => setCoverTitle(e.target.value)} className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-2.5 py-1.5 text-white font-bold" />
            <div className="flex gap-1.5">
              <button type="button" onClick={onCaptureCover} className="flex-1 py-1.5 rounded-lg bg-[#161E2E] border border-[#2A3447] hover:border-[#00CAE0] font-bold">
                Capture Frame
              </button>
              {coverDataUrl && (
                <a href={coverDataUrl} download={`${project.name}_Cover.png`} className="px-3 py-1.5 rounded-lg bg-[#161E2E] border border-[#2A3447] text-[#00CAE0] font-bold">
                  PNG
                </a>
              )}
            </div>
            <div className="p-2.5 rounded-xl bg-[#0B0F17] border border-[#1F2937] text-[10.5px] space-y-1 text-slate-400">
              <div>Output: <b className="text-[#00CAE0]">{resDims[0]}×{resDims[1]} · {fps} FPS</b></div>
              <div>Duration: <b className="text-white">{totalDuration.toFixed(1)}s</b> • Est: <b className="text-white">~{estMb} MB</b></div>
              <div>Engine: <b className="text-emerald-400">WebCodecs / MediaRecorder + FFmpeg GPU</b></div>
            </div>
          </div>

          {/* Right Settings */}
          <div className="col-span-7 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="text-slate-400">Resolution (All Unlocked)</span>
                <select value={resolution} onChange={(e) => setResolution(e.target.value)} className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-2 py-1.5 text-white font-bold">
                  <option value="720p">720P HD</option>
                  <option value="1080p">1080P Full HD</option>
                  <option value="2k">2K QHD</option>
                  <option value="4k">4K UHD</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Frame Rate</span>
                <select value={fps} onChange={(e) => setFps(parseInt(e.target.value, 10))} className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-2 py-1.5 text-white font-bold">
                  {[24, 25, 30, 50, 60].map((v) => <option key={v} value={v}>{v} FPS</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Định dạng xuất (v2.0)</span>
                <select value={format} onChange={(e) => setFormat(e.target.value)} className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-2 py-1.5 text-white font-bold">
                  <option value="mp4">MP4 (H.264 • FFmpeg GPU/CPU)</option>
                  <option value="webm">WebM (60FPS Trực tiếp)</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">GPU Encoder (FFmpeg)</span>
                <select value={encoder} onChange={(e) => setEncoder(e.target.value)} className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-2 py-1.5 text-white">
                  <option value="libx264">libx264 (Tương thích 100%)</option>
                  <option value="h264_nvenc">h264_nvenc (NVIDIA GPU)</option>
                  <option value="h264_amf">h264_amf (AMD GPU)</option>
                  <option value="h264_qsv">h264_qsv (Intel QSV)</option>
                </select>
              </label>
            </div>

            {/* FFmpeg Script & Sidecar Exports */}
            <div className="p-3 rounded-xl bg-[#0B0F17] border border-[#1F2937] space-y-2">
              <p className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1"><Terminal className="w-3 h-3 text-[#00CAE0]" /> Sidecar &amp; FFmpeg GPU Scripts</p>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                <button type="button" onClick={() => downloadTextFile(buildFfmpegScript({ projectName: project.name, encoder, crf, fps, width: resDims[0], height: resDims[1], os: "win" }), `${project.name}_render.bat`)} className="px-2 py-1 rounded bg-[#161E2E] border border-[#2A3447] text-[#00CAE0] font-bold">.BAT (Win)</button>
                <button type="button" onClick={() => downloadTextFile(buildFfmpegScript({ projectName: project.name, encoder, crf, fps, width: resDims[0], height: resDims[1], os: "sh" }), `${project.name}_render.sh`)} className="px-2 py-1 rounded bg-[#161E2E] border border-[#2A3447] text-[#00CAE0] font-bold">.SH (Mac/Linux)</button>
                <button type="button" onClick={() => downloadTextFile(exportSrt(captions), `${project.name}.srt`)} className="px-2 py-1 rounded bg-[#161E2E] border border-[#2A3447]">.SRT</button>
                <button type="button" onClick={() => downloadTextFile(exportVtt(captions), `${project.name}.vtt`)} className="px-2 py-1 rounded bg-[#161E2E] border border-[#2A3447]">.VTT</button>
                <button type="button" onClick={() => downloadTextFile(exportAss(captions, resDims[0], resDims[1]), `${project.name}.ass`)} className="px-2 py-1 rounded bg-[#161E2E] border border-[#2A3447]">.ASS</button>
                <button type="button" onClick={() => downloadTextFile(exportEdl(clips, project.name), `${project.name}.edl`)} className="px-2 py-1 rounded bg-[#161E2E] border border-[#2A3447]">.EDL</button>
                <button type="button" onClick={() => downloadTextFile(exportFcpXml(clips, project.name, fps), `${project.name}.xml`)} className="px-2 py-1 rounded bg-[#161E2E] border border-[#2A3447]">.XML</button>
                <button type="button" onClick={() => downloadTextFile(exportYouTubeChapters(markers), `${project.name}_chapters.txt`)} className="px-2 py-1 rounded bg-[#161E2E] border border-[#2A3447]">Chapters</button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" disabled={isExporting} onClick={onClose} className="px-4 py-2 rounded-lg bg-[#161E2E] font-bold">Đóng</button>
              <button type="button" disabled={isExporting} onClick={() => onRunRealExport({ fps, format, encoder })} className="px-5 py-2 rounded-lg cyan-btn flex items-center gap-1.5 disabled:opacity-50">
                {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                {isExporting ? "Đang xuất Video..." : format === "mp4" ? "Export MP4 (FFmpeg)" : "Export WebM Ngay"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MatrixBatchModal({ open, onClose, onGenerateVariants }) {
  const [targetSec, setTargetSec] = useState(30);
  const [variantCount, setVariantCount] = useState(5);
  const [minSlice, setMinSlice] = useState(2);
  const [maxSlice, setMaxSlice] = useState(5);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/75" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl bg-[#111827] border border-violet-500/40 p-5 space-y-4 text-xs">
        <div className="flex justify-between items-center">
          <h2 className="font-black text-sm text-violet-300 flex items-center gap-1.5"><Zap className="w-4 h-4" /> Matrix Batch Generator</h2>
          <button type="button" onClick={onClose}><X className="w-4 h-4" /></button>
        </div>
        <div className="space-y-2">
          <span className="text-slate-400">Thời lượng mục tiêu</span>
          <div className="grid grid-cols-4 gap-1.5">
            {[30, 60, 90, 180].map((s) => (
              <button key={s} type="button" onClick={() => setTargetSec(s)} className={`py-1.5 rounded-lg font-bold border ${targetSec === s ? "border-[#00CAE0] text-[#00CAE0]" : "border-slate-700 text-slate-400"}`}>{s}s</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1"><span className="text-slate-400">Cắt Min (giây)</span><input type="number" value={minSlice} onChange={(e) => setMinSlice(+e.target.value)} className="w-full rounded bg-[#0B0F17] border border-slate-700 px-2 py-1 text-white" /></label>
          <label className="space-y-1"><span className="text-slate-400">Cắt Max (giây)</span><input type="number" value={maxSlice} onChange={(e) => setMaxSlice(+e.target.value)} className="w-full rounded bg-[#0B0F17] border border-slate-700 px-2 py-1 text-white" /></label>
        </div>
        <div className="space-y-2">
          <span className="text-slate-400">Số biến thể tạo ra</span>
          <div className="grid grid-cols-4 gap-1.5">
            {[3, 5, 10, 20].map((n) => (
              <button key={n} type="button" onClick={() => setVariantCount(n)} className={`py-1.5 rounded-lg font-bold border ${variantCount === n ? "border-violet-400 text-violet-300" : "border-slate-700 text-slate-400"}`}>{n} bản</button>
            ))}
          </div>
        </div>
        <button type="button" onClick={() => { onGenerateVariants({ targetSec, variantCount, minSlice, maxSlice }); onClose(); }} className="w-full py-2 rounded-lg cyan-btn">
          Tạo {variantCount} Biến Thể &amp; Áp dụng Ngay
        </button>
      </div>
    </div>
  );
}

export function SettingsModal({
  open,
  onClose,
  initialTab = "general",
  lang,
  onToggleLang,
  dark,
  onToggleTheme,
  appVersion,
  updateRepo,
  onChangeUpdateRepo,
  updateInfo,
  checkingUpdate,
  downloadProgress,
  downloadedFilePath,
  onCheckUpdate,
  onDownloadUpdate,
  onInstallUpdate,
}) {
  const [tab, setTab] = useState(initialTab);
  useEffect(() => {
    if (open && initialTab) setTab(initialTab);
  }, [open, initialTab]);
  if (!open) return null;

  const envChecks = [
    { name: "WebCodecs API (GPU Video)", ok: typeof window.VideoEncoder !== "undefined" },
    { name: "WebGL2 Graphics", ok: Boolean(document.createElement("canvas").getContext("webgl2")) },
    { name: "WebAudio / OfflineAudioContext", ok: Boolean(window.AudioContext || window.webkitAudioContext) },
    { name: "MediaRecorder 60FPS", ok: typeof window.MediaRecorder !== "undefined" },
    { name: "ICTC Desktop Auto-Updater", ok: Boolean(window.ictcDesktop?.isDesktop) },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/75" onClick={onClose} />
      <div className="relative w-full max-w-xl rounded-2xl bg-[#111827] border border-[#2A3447] overflow-hidden text-xs">
        <div className="px-5 py-3 border-b border-[#1F2937] flex justify-between items-center">
          <h2 className="font-black text-sm flex items-center gap-2"><Settings className="w-4 h-4 text-[#00CAE0]" /> Cài đặt hệ thống ICTC Film Studio</h2>
          <button type="button" onClick={onClose}><X className="w-4 h-4" /></button>
        </div>
        <div className="flex border-b border-[#1F2937] bg-[#0D131F] px-3 gap-2 overflow-x-auto">
          {[
            { id: "general", label: "Giao diện & Ngôn ngữ" },
            { id: "update", label: "Cập nhật (Auto-Update)" },
            { id: "perf", label: "Hiệu năng & GPU" },
            { id: "env", label: "Kiểm tra Môi trường" },
            { id: "about", label: "Về ICTC Film" },
          ].map((t) => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`py-2 px-2 border-b-2 font-bold shrink-0 ${tab === t.id ? "border-[#00CAE0] text-[#00CAE0]" : "border-transparent text-slate-400"}`}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="p-5 space-y-3">
          {tab === "general" && (
            <>
              <div className="flex justify-between items-center"><span>Ngôn ngữ giao diện</span><button type="button" onClick={onToggleLang} className="px-3 py-1 rounded bg-[#161E2E] border border-[#00CAE0] text-[#00CAE0] font-bold">{lang === "vi" ? "Tiếng Việt" : "English"}</button></div>
              <div className="flex justify-between items-center"><span>Chủ đề (Theme)</span><button type="button" onClick={onToggleTheme} className="px-3 py-1 rounded bg-[#161E2E] border border-slate-700 font-bold">{dark ? "Dark Mode" : "Light Mode"}</button></div>
            </>
          )}
          {tab === "update" && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-[#0B0F17] border border-[#1F2937] flex items-center justify-between">
                <div>
                  <p className="font-black text-white text-sm">ICTC Film Studio v{appVersion || ICTC_APP_META.version}</p>
                  <p className="text-[11px] text-slate-400">
                    {window.ictcDesktop?.isDesktop ? "Chế độ Desktop Native • Hỗ trợ tải & cài đặt 1 chạm" : "Chế độ Trình duyệt • Kiểm tra qua GitHub Releases"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={checkingUpdate}
                  onClick={onCheckUpdate}
                  className="px-3 py-1.5 rounded-lg cyan-btn flex items-center gap-1.5 disabled:opacity-50"
                >
                  {checkingUpdate ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  {checkingUpdate ? "Đang kiểm tra..." : "Kiểm tra ngay"}
                </button>
              </div>

              <label className="block space-y-1">
                <span className="text-slate-400 text-[11px]">Kho GitHub Releases (Nguồn cập nhật ICTC Film)</span>
                <input
                  value={updateRepo}
                  onChange={(e) => onChangeUpdateRepo(e.target.value)}
                  placeholder="huyictc-source/ictc-film-studio"
                  className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-2.5 py-1.5 text-white font-mono text-[11px]"
                />
              </label>

              {updateInfo && (
                <div className={`p-3 rounded-xl border space-y-2 ${
                  updateInfo.status === "available"
                    ? "bg-amber-500/10 border-amber-500/40"
                    : updateInfo.status === "up-to-date"
                    ? "bg-emerald-500/10 border-emerald-500/35"
                    : "bg-rose-500/10 border-rose-500/35"
                }`}>
                  {updateInfo.status === "available" && (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="font-black text-amber-300">🎉 Có phiên bản mới: v{updateInfo.latestVersion}</span>
                        {updateInfo.assetSize > 0 && <span className="text-[10px] text-slate-300">{(updateInfo.assetSize / (1024 * 1024)).toFixed(1)} MB</span>}
                      </div>
                      <p className="text-slate-300 text-[11px] max-h-24 overflow-y-auto whitespace-pre-line">{updateInfo.releaseNotes}</p>
                      {downloadProgress && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-[#00CAE0] font-bold">
                            <span>Đang tải bản cài đặt...</span>
                            <span>{downloadProgress.percent}% ({downloadProgress.transferredMB}/{downloadProgress.totalMB} MB)</span>
                          </div>
                          <div className="h-2 rounded-full bg-[#0B0F17] overflow-hidden">
                            <div className="h-full bg-[#00CAE0] transition-all" style={{ width: `${downloadProgress.percent}%` }} />
                          </div>
                        </div>
                      )}
                      <div className="flex gap-2 pt-1">
                        {downloadedFilePath ? (
                          <button type="button" onClick={onInstallUpdate} className="px-3.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-black flex items-center gap-1.5">
                            <CloudDownload className="w-3.5 h-3.5" /> Cài đặt &amp; Khởi động lại ngay
                          </button>
                        ) : (
                          <button type="button" disabled={Boolean(downloadProgress)} onClick={onDownloadUpdate} className="px-3.5 py-1.5 rounded-lg cyan-btn flex items-center gap-1.5 disabled:opacity-50">
                            <CloudDownload className="w-3.5 h-3.5" /> Tải bản cập nhật (.exe)
                          </button>
                        )}
                        {updateInfo.htmlUrl && (
                          <a href={updateInfo.htmlUrl} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-[#161E2E] border border-slate-700 text-slate-200 font-bold flex items-center gap-1">
                            <ExternalLink className="w-3 h-3" /> Xem trên GitHub
                          </a>
                        )}
                      </div>
                    </>
                  )}
                  {updateInfo.status === "up-to-date" && (
                    <p className="text-emerald-300 font-bold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Bạn đang sử dụng phiên bản mới nhất (v{updateInfo.currentVersion}).
                    </p>
                  )}
                  {updateInfo.status === "error" && (
                    <p className="text-rose-300 font-bold">Không thể kiểm tra cập nhật: {updateInfo.error}</p>
                  )}
                </div>
              )}
            </div>
          )}
          {tab === "perf" && (
            <p className="text-slate-300 leading-relaxed">Tăng tốc phần cứng WebGL2 / Canvas 60FPS đã bật mặc định. Proxy Preview mượt 1/2 &amp; 1/4 hoạt động trực tiếp trên Player.</p>
          )}
          {tab === "env" && (
            <div className="space-y-2">
              {envChecks.map((c) => (
                <div key={c.name} className="flex justify-between items-center p-2 rounded-lg bg-[#0B0F17] border border-[#1F2937]">
                  <span>{c.name}</span>
                  <span className={`font-bold flex items-center gap-1 ${c.ok ? "text-emerald-400" : "text-amber-400"}`}>
                    <CheckCircle2 className="w-3.5 h-3.5" /> {c.ok ? "Supported" : "Fallback"}
                  </span>
                </div>
              ))}
            </div>
          )}
          {tab === "about" && (
            <p className="text-slate-300 leading-relaxed">
              <b>ICTC Film Studio v{appVersion || ICTC_APP_META.version}</b> — Phần mềm dựng phim đa track thuộc hệ sinh thái <b>ICTC Film</b>, hỗ trợ 12 Mẫu biểu chuyên ngành, 17 Motion Graphics, 3D VFX, Máy nhắc chữ Teleprompter, Đóng dấu kênh tùy chọn, Auto-Update qua GitHub Releases và Xuất 4K 60FPS không Watermark.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function ShortcutsModal({ open, onClose }) {
  if (!open) return null;
  const rows = [
    ["Space / K", "Play / Pause"],
    ["A", "Select / Pointer Tool"],
    ["B / C", "Razor Blade Cut Tool"],
    ["Ctrl + B", "Split Clip at Playhead"],
    ["Q / W", "Trim Start / Trim End"],
    ["M", "Add Beat / Chapter Marker"],
    ["P / N", "Main Track Magnet / Auto-Snap"],
    ["Ctrl + Drag", "Duplicate Clip Instantly"],
    ["Ctrl + Z / Ctrl + Y", "Undo / Redo"],
    ["Ctrl + E", "Open Export Video Modal"],
  ];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/75" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-2xl bg-[#111827] border border-[#2A3447] p-5 space-y-3 text-xs">
        <div className="flex justify-between items-center">
          <h2 className="font-black text-sm flex items-center gap-1.5"><Keyboard className="w-4 h-4 text-[#00CAE0]" /> Phím tắt ICTC Film Studio</h2>
          <button type="button" onClick={onClose}><X className="w-4 h-4" /></button>
        </div>
        <div className="space-y-1.5">
          {rows.map(([k, desc]) => (
            <div key={k} className="flex justify-between py-1 border-b border-[#1F2937]">
              <span className="text-slate-300">{desc}</span>
              <kbd className="px-2 py-0.5 rounded bg-[#0B0F17] border border-slate-700 text-[#00CAE0] font-mono text-[10px]">{k}</kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AiDrawer({ open, onClose, onInsertAiScript }) {
  const [prompt, setPrompt] = useState("");
  const [msgs, setMsgs] = useState([
    { role: "ai", text: "Xin chào! Tôi là Trợ lý ICTC Film AI. Hãy chọn 1 Mẫu kịch bản bên dưới hoặc nhập chủ đề để tự động chèn thành Phụ đề & Phân cảnh lên Timeline!" },
  ]);
  if (!open) return null;

  const send = () => {
    if (!prompt.trim()) return;
    const topic = prompt.trim();
    const reply = `Kịch bản ICTC Film "${topic}":\n1. Hook (0–3s): Đừng bỏ qua điểm nhấn ${topic} hôm nay!\n2. Nội dung chính (3–12s): 3 bước triển khai thực tế giúp nâng cao hiệu quả gấp đôi.\n3. Kết thúc CTA (12–15s): Lưu lại ngay và theo dõi kênh ICTC Film!`;
    setMsgs((p) => [...p, { role: "user", text: topic }, { role: "ai", text: reply }]);
    setPrompt("");
  };

  return (
    <div className="fixed inset-y-0 right-0 w-80 z-50 bg-[#111827] border-l border-[#2A3447] shadow-2xl flex flex-col text-xs">
      <div className="px-4 py-3 border-b border-[#1F2937] flex justify-between items-center">
        <span className="font-black text-[#00CAE0] flex items-center gap-1.5"><Sparkles className="w-4 h-4" /> ICTC Film AI Assistant</span>
        <button type="button" onClick={onClose}><X className="w-4 h-4" /></button>
      </div>
      <div className="px-3 py-2 border-b border-[#1F2937] bg-[#0D131F] space-y-1.5">
        <p className="text-[10px] font-bold uppercase text-slate-400">Mẫu Kịch Bản Nhanh (1-Click)</p>
        <div className="flex flex-wrap gap-1">
          {SCRIPT_BLUEPRINTS.map((bp) => (
            <button
              key={bp.id}
              type="button"
              onClick={() => {
                const body = bp.lines.join("\n");
                setMsgs((p) => [...p, { role: "user", text: `Mẫu: ${bp.name}` }, { role: "ai", text: body }]);
              }}
              className="px-2 py-1 rounded bg-[#161E2E] border border-[#2A3447] hover:border-[#00CAE0] text-[10px] font-bold text-slate-200"
            >
              {bp.name}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {msgs.map((m, i) => (
          <div key={i} className={`p-2.5 rounded-xl whitespace-pre-line ${m.role === "user" ? "bg-[#00CAE0]/15 text-cyan-100 ml-6" : "bg-[#161E2E] text-slate-200 mr-4"}`}>
            {m.text}
            {m.role === "ai" && i > 0 && (
              <button type="button" onClick={() => onInsertAiScript(m.text)} className="mt-2 block px-2 py-1 rounded cyan-btn text-[10px]">
                + Chèn thành Phụ đề &amp; Nhắc chữ
              </button>
            )}
          </div>
        ))}
      </div>
      <div className="p-3 border-t border-[#1F2937] flex gap-1.5">
        <input value={prompt} onChange={(e) => setPrompt(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Nhập chủ đề video..." className="flex-1 rounded-lg bg-[#0B0F17] border border-slate-700 px-2.5 py-1.5 text-white" />
        <button type="button" onClick={send} className="px-3 rounded-lg cyan-btn"><Send className="w-3.5 h-3.5" /></button>
      </div>
    </div>
  );
}
