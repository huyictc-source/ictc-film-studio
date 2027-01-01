import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Gauge, Palette, Sliders, Sparkles, Type, Video, Volume2 } from "lucide-react";
import { ANIMATIONS_18, FONTS_27, MOTION_GRAPHICS_13, SPEED_CURVES } from "../data/catalogs";

export default function InspectorPanel({
  project,
  clips,
  selectedClip,
  totalDuration,
  playheadSec = 0,
  onUpdateClip,
  onOpenSettings,
  onClearProject,
  brandKit,
  onUpdateBrandKit,
  onApplyBrandKit,
}) {
  const [tab, setTab] = useState("video"); // "video" | "audio" | "speed" | "anim" | "adjust"

  // Context 1: No Clip Selected -> Project Details + Pre-Export QC Diagnostics
  if (!selectedClip) {
    const vCount = clips.filter((c) => c.track.startsWith("V")).length;
    const aCount = clips.filter((c) => c.track.startsWith("A")).length;
    const tCount = clips.filter((c) => c.track.startsWith("T")).length;
    const mutedCount = clips.filter((c) => c.volume === 0).length;
    const disabledCount = clips.filter((c) => c.disabled).length;
    const warnings = (vCount === 0 ? 1 : 0) + (disabledCount > 0 ? 1 : 0);

    return (
      <div className="h-full overflow-y-auto p-3.5 space-y-3 bg-[#111827] text-xs">
        <div className="flex items-center justify-between border-b border-[#1F2937] pb-2">
          <span className="font-black text-[#00CAE0] uppercase text-[11px]">Details • Thông tin dự án</span>
          <span className="text-[10px] text-slate-400">Rec.709 SDR</span>
        </div>
        <div className="rounded-xl bg-[#161E2E] border border-[#2A3447] p-3 space-y-1.5 text-[11px]">
          <div className="flex justify-between"><span className="text-slate-400">Tên dự án</span><b className="text-white truncate max-w-[140px]">{project.name}</b></div>
          <div className="flex justify-between"><span className="text-slate-400">Tỉ lệ khung hình</span><b className="text-[#00CAE0]">{project.aspectRatio} • 60 FPS</b></div>
          <div className="flex justify-between"><span className="text-slate-400">Timeline Clips</span><b>{vCount} video · {aCount} audio · {tCount} text</b></div>
          <div className="flex justify-between"><span className="text-slate-400">Tổng thời lượng</span><b className="tabular-nums">{totalDuration.toFixed(1)}s</b></div>
        </div>

        {/* Pre-Export QC Diagnostics */}
        <div className="rounded-xl bg-[#161E2E] border border-[#2A3447] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-[11px]">Kiểm tra Trước Khi Export</span>
            {warnings === 0 ? (
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Đạt chuẩn
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> {warnings} cảnh báo
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-400">
            <div className="p-1.5 rounded bg-[#0B0F17]">PIP / Overlay: <b className="text-white">{clips.filter((c) => c.track === "V2").length}</b></div>
            <div className="p-1.5 rounded bg-[#0B0F17]">Mute: <b className="text-white">{mutedCount}</b></div>
            <div className="p-1.5 rounded bg-[#0B0F17]">Vô hiệu hóa: <b className="text-white">{disabledCount}</b></div>
            <div className="p-1.5 rounded bg-[#0B0F17]">Proxy 60FPS: <b className="text-emerald-400">Ready</b></div>
          </div>
        </div>

        {/* ICTC Brand Kit (1-Click Agency Identity) */}
        {brandKit && (
          <div className="rounded-xl bg-[#161E2E] border border-[#00CAE0]/35 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-black text-[#00CAE0] text-[11px]">Bộ Nhận Diện (Brand Kit)</span>
              <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-[#00CAE0]/15 text-[#00CAE0] font-bold">v2.0</span>
            </div>
            <input
              value={brandKit.orgName || ""}
              onChange={(e) => onUpdateBrandKit?.({ ...brandKit, orgName: e.target.value })}
              placeholder="Tên đơn vị / Kênh..."
              className="w-full rounded bg-[#0B0F17] border border-slate-700 px-2 py-1 text-white text-[11px]"
            />
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1 text-[10px] text-slate-400">
                Màu chủ đạo:
                <input type="color" value={brandKit.accentColor || "#00CAE0"} onChange={(e) => onUpdateBrandKit?.({ ...brandKit, accentColor: e.target.value })} className="w-6 h-6 bg-transparent cursor-pointer" />
              </label>
              <button type="button" onClick={onApplyBrandKit} className="flex-1 py-1 rounded-lg cyan-btn text-[10.5px]">
                Áp dụng 1 chạm
              </button>
            </div>
          </div>
        )}

        <button type="button" onClick={onOpenSettings} className="w-full py-2 rounded-lg bg-[#161E2E] border border-[#2A3447] hover:border-[#00CAE0] font-bold text-slate-200">
          Sửa đổi (Cài đặt &amp; Proxy)
        </button>
        <button type="button" onClick={onClearProject} className="w-full py-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/25 font-bold">
          Clear Sample Data / Dự án trắng
        </button>
      </div>
    );
  }

  // Context 2: Motion Graphic Clip Selected
  if (selectedClip.kind === "mograph") {
    return (
      <div className="h-full overflow-y-auto p-3.5 space-y-3 bg-[#111827] text-xs">
        <p className="font-black text-[#00CAE0] uppercase text-[11px]">Motion Graphic Inspector</p>
        <label className="block space-y-1">
          <span className="text-slate-400">Loại Đồ họa (13 mẫu)</span>
          <select
            value={selectedClip.mgType || "lower-third"}
            onChange={(e) => onUpdateClip(selectedClip.id, { mgType: e.target.value })}
            className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-2 py-1.5 text-white"
          >
            {MOTION_GRAPHICS_13.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-slate-400">Tiêu đề chính</span>
          <input value={selectedClip.title || ""} onChange={(e) => onUpdateClip(selectedClip.id, { title: e.target.value })} className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-2 py-1.5 text-white" />
        </label>
        <label className="block space-y-1">
          <span className="text-slate-400">Dòng phụ / Thông số</span>
          <input value={selectedClip.subtitle || ""} onChange={(e) => onUpdateClip(selectedClip.id, { subtitle: e.target.value })} className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-2 py-1.5 text-white" />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-slate-400">Màu nhấn</span>
            <input type="color" value={selectedClip.accentColor || "#00CAE0"} onChange={(e) => onUpdateClip(selectedClip.id, { accentColor: e.target.value })} className="w-full h-8 rounded bg-transparent cursor-pointer" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Màu chữ</span>
            <input type="color" value={selectedClip.color || "#FFFFFF"} onChange={(e) => onUpdateClip(selectedClip.id, { color: e.target.value })} className="w-full h-8 rounded bg-transparent cursor-pointer" />
          </label>
        </div>
        <div className="grid grid-cols-3 gap-1">
          {[{ l: "Top", y: 0.14 }, { l: "Center", y: 0.5 }, { l: "Bottom", y: 0.84 }].map((a) => (
            <button key={a.l} type="button" onClick={() => onUpdateClip(selectedClip.id, { y: a.y })} className="py-1 rounded bg-[#161E2E] border border-slate-700 hover:border-[#00CAE0] font-bold">
              {a.l}
            </button>
          ))}
        </div>
        <label className="block space-y-1">
          <span className="text-slate-400">Scale: {Math.round((selectedClip.scale ?? 1) * 100)}%</span>
          <input type="range" min="0.5" max="1.8" step="0.05" value={selectedClip.scale ?? 1} onChange={(e) => onUpdateClip(selectedClip.id, { scale: parseFloat(e.target.value) })} className="w-full accent-[#00CAE0]" />
        </label>
      </div>
    );
  }

  // Context 3: Text / Sticker Clip Selected
  if (selectedClip.kind === "text") {
    return (
      <div className="h-full overflow-y-auto p-3.5 space-y-3 bg-[#111827] text-xs">
        <p className="font-black text-[#00CAE0] uppercase text-[11px] flex items-center gap-1.5">
          <Type className="w-3.5 h-3.5" /> Text Inspector
        </p>
        <textarea rows={3} value={selectedClip.text || ""} onChange={(e) => onUpdateClip(selectedClip.id, { text: e.target.value })} className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 p-2 text-white" />
        <label className="block space-y-1">
          <span className="text-slate-400">Font chữ (27 fonts)</span>
          <select value={selectedClip.fontFamily || "Segoe UI"} onChange={(e) => onUpdateClip(selectedClip.id, { fontFamily: e.target.value })} className="w-full rounded-lg bg-[#0B0F17] border border-slate-700 px-2 py-1.5 text-white">
            {FONTS_27.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </label>
        <label className="block space-y-1">
          <span className="text-slate-400">Cỡ chữ: {selectedClip.fontSize || 40}px</span>
          <input type="range" min="18" max="96" value={selectedClip.fontSize || 40} onChange={(e) => onUpdateClip(selectedClip.id, { fontSize: parseInt(e.target.value, 10) })} className="w-full accent-[#00CAE0]" />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-slate-400">Màu chữ</span>
            <input type="color" value={selectedClip.color || "#FFFFFF"} onChange={(e) => onUpdateClip(selectedClip.id, { color: e.target.value })} className="w-full h-8 bg-transparent" />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Màu nền hộp</span>
            <input type="color" value={selectedClip.bgColor || "#00CAE0"} onChange={(e) => onUpdateClip(selectedClip.id, { bgColor: e.target.value })} className="w-full h-8 bg-transparent" />
          </label>
        </div>
        <div className="flex gap-2">
          <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={selectedClip.outline !== false} onChange={(e) => onUpdateClip(selectedClip.id, { outline: e.target.checked })} className="accent-[#00CAE0]" /> Viền đen</label>
          <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={Boolean(selectedClip.bgBox)} onChange={(e) => onUpdateClip(selectedClip.id, { bgBox: e.target.checked })} className="accent-[#00CAE0]" /> Nền hộp</label>
        </div>
        <label className="block space-y-1">
          <span className="text-slate-400">Hoạt ảnh Vào</span>
          <select value={selectedClip.animIn || "none"} onChange={(e) => onUpdateClip(selectedClip.id, { animIn: e.target.value })} className="w-full rounded bg-[#0B0F17] border border-slate-700 px-2 py-1 text-white">
            {ANIMATIONS_18.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </label>
      </div>
    );
  }

  // Context 4: Video / Image / Audio Clip Selected (5 Tabs)
  return (
    <div className="h-full flex flex-col bg-[#111827] text-xs">
      <div className="grid grid-cols-5 border-b border-[#1F2937] bg-[#0D131F] text-[9.5px] font-bold shrink-0">
        {[
          { id: "video", label: "Video", icon: Video },
          { id: "audio", label: "Audio", icon: Volume2 },
          { id: "speed", label: "Speed", icon: Gauge },
          { id: "anim", label: "Anim", icon: Sparkles },
          { id: "adjust", label: "Adjust", icon: Palette },
        ].map((t) => {
          const Icon = t.icon;
          const act = tab === t.id;
          return (
            <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`py-2 flex flex-col items-center gap-0.5 border-b-2 ${act ? "border-[#00CAE0] text-[#00CAE0] bg-[#161E2E]" : "border-transparent text-slate-400"}`}>
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        <p className="font-bold text-white truncate border-b border-[#1F2937] pb-1.5">{selectedClip.name}</p>

        {tab === "video" && (
          <div className="space-y-2.5">
            <label className="block space-y-1">
              <div className="flex justify-between text-slate-400"><span>Scale</span><b className="text-[#00CAE0]">{Math.round((selectedClip.scale ?? 1) * 100)}%</b></div>
              <input type="range" min="0.2" max="2.5" step="0.05" value={selectedClip.scale ?? 1} onChange={(e) => onUpdateClip(selectedClip.id, { scale: parseFloat(e.target.value) })} className="w-full accent-[#00CAE0]" />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-slate-400">Rotate: {selectedClip.rotation || 0}°</span>
                <input type="range" min="-180" max="180" value={selectedClip.rotation || 0} onChange={(e) => onUpdateClip(selectedClip.id, { rotation: parseInt(e.target.value, 10) })} className="w-full accent-[#00CAE0]" />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Opacity: {Math.round((selectedClip.opacity ?? 1) * 100)}%</span>
                <input type="range" min="0" max="1" step="0.05" value={selectedClip.opacity ?? 1} onChange={(e) => onUpdateClip(selectedClip.id, { opacity: parseFloat(e.target.value) })} className="w-full accent-[#00CAE0]" />
              </label>
            </div>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => onUpdateClip(selectedClip.id, { flipH: !selectedClip.flipH })} className={`flex-1 py-1 rounded border ${selectedClip.flipH ? "border-[#00CAE0] text-[#00CAE0]" : "border-slate-700 text-slate-300"}`}>↔ Flip H</button>
              <button type="button" onClick={() => onUpdateClip(selectedClip.id, { flipV: !selectedClip.flipV })} className={`flex-1 py-1 rounded border ${selectedClip.flipV ? "border-[#00CAE0] text-[#00CAE0]" : "border-slate-700 text-slate-300"}`}>↕ Flip V</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-slate-400">Blend Mode</span>
                <select value={selectedClip.blendMode || "source-over"} onChange={(e) => onUpdateClip(selectedClip.id, { blendMode: e.target.value })} className="w-full rounded bg-[#0B0F17] border border-slate-700 px-1.5 py-1 text-white">
                  {["source-over", "screen", "multiply", "overlay", "darken", "lighten", "hard-light", "soft-light"].map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-400">Mask Shape</span>
                <select value={selectedClip.mask || "none"} onChange={(e) => onUpdateClip(selectedClip.id, { mask: e.target.value })} className="w-full rounded bg-[#0B0F17] border border-slate-700 px-1.5 py-1 text-white">
                  {["none", "circle", "oval", "rect", "split", "cinema"].map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </label>
            </div>
            <label className="flex items-center gap-1.5 text-cyan-300 cursor-pointer">
              <input type="checkbox" checked={Boolean(selectedClip.canvasBlur)} onChange={(e) => onUpdateClip(selectedClip.id, { canvasBlur: e.target.checked })} className="accent-[#00CAE0]" />
              Nền mờ (Canvas Blur)
            </label>

            {/* Chroma Key (Tách phông xanh thời gian thực) */}
            <div className="p-2.5 rounded-xl bg-[#0B0F17] border border-emerald-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-emerald-400 text-[11px]">Tách Phông Xanh (Chroma Key)</span>
                <input
                  type="checkbox"
                  checked={Boolean(selectedClip.chromaKey?.enabled)}
                  onChange={(e) =>
                    onUpdateClip(selectedClip.id, {
                      chromaKey: { ...(selectedClip.chromaKey || { color: "#00b140", tolerance: 75 }), enabled: e.target.checked },
                    })
                  }
                  className="accent-emerald-400"
                />
              </div>
              {selectedClip.chromaKey?.enabled && (
                <div className="grid grid-cols-2 gap-2 items-center">
                  <label className="flex items-center gap-1 text-[10px] text-slate-400">
                    Màu nền:
                    <input
                      type="color"
                      value={selectedClip.chromaKey.color || "#00b140"}
                      onChange={(e) => onUpdateClip(selectedClip.id, { chromaKey: { ...selectedClip.chromaKey, color: e.target.value } })}
                      className="w-6 h-6 bg-transparent cursor-pointer"
                    />
                  </label>
                  <label className="space-y-0.5 text-[10px] text-slate-400">
                    <span>Độ nhạy: {selectedClip.chromaKey.tolerance ?? 75}</span>
                    <input
                      type="range"
                      min="20"
                      max="160"
                      value={selectedClip.chromaKey.tolerance ?? 75}
                      onChange={(e) => onUpdateClip(selectedClip.id, { chromaKey: { ...selectedClip.chromaKey, tolerance: parseInt(e.target.value, 10) } })}
                      className="w-full accent-emerald-400"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Keyframe Animation Controls */}
            <div className="p-2.5 rounded-xl bg-[#0B0F17] border border-amber-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-300 text-[11px]">◆ Keyframe ({selectedClip.keyframes?.length || 0})</span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const localT = Number(Math.max(0, Math.min(selectedClip.duration, playheadSec - selectedClip.start)).toFixed(2));
                      const kf = {
                        t: localT,
                        x: selectedClip.x ?? (selectedClip.track === "V1" ? 0.5 : 0.76),
                        y: selectedClip.y ?? (selectedClip.track === "V1" ? 0.5 : 0.72),
                        scale: selectedClip.scale ?? 1,
                        opacity: selectedClip.opacity ?? 1,
                        rotation: selectedClip.rotation ?? 0,
                      };
                      const existing = (selectedClip.keyframes || []).filter((k) => Math.abs(k.t - localT) > 0.08);
                      onUpdateClip(selectedClip.id, { keyframes: [...existing, kf].sort((a, b) => a.t - b.t) });
                    }}
                    className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[10px]"
                  >
                    + Khóa ({Math.max(0, playheadSec - selectedClip.start).toFixed(1)}s)
                  </button>
                  {(selectedClip.keyframes?.length || 0) > 0 && (
                    <button type="button" onClick={() => onUpdateClip(selectedClip.id, { keyframes: [] })} className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                      Xóa
                    </button>
                  )}
                </div>
              </div>
              {(selectedClip.keyframes?.length || 0) > 0 && (
                <div className="flex flex-wrap gap-1">
                  {selectedClip.keyframes.map((k, idx) => (
                    <span key={idx} className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[9.5px] font-mono">
                      ◆ {k.t}s · {Math.round(k.scale * 100)}%
                    </span>
                  ))}
                </div>
              )}
            </div>
            <label className="block space-y-1">
              <span className="text-slate-400">Retouch Skin Smooth: {selectedClip.skinSmooth || 0}%</span>
              <input type="range" min="0" max="100" value={selectedClip.skinSmooth || 0} onChange={(e) => onUpdateClip(selectedClip.id, { skinSmooth: parseInt(e.target.value, 10) })} className="w-full accent-[#00CAE0]" />
            </label>
          </div>
        )}

        {tab === "audio" && (
          <div className="space-y-2.5">
            <label className="block space-y-1">
              <div className="flex justify-between text-slate-400"><span>Volume</span><b className="text-[#00CAE0]">{Math.round((selectedClip.volume ?? 1) * 100)}%</b></div>
              <input type="range" min="0" max="1" step="0.05" value={selectedClip.volume ?? 1} onChange={(e) => onUpdateClip(selectedClip.id, { volume: parseFloat(e.target.value) })} className="w-full accent-[#00CAE0]" />
            </label>
            <label className="block space-y-1">
              <span className="text-slate-400">Voice Changer FX</span>
              <select value={selectedClip.voiceFx || "original"} onChange={(e) => onUpdateClip(selectedClip.id, { voiceFx: e.target.value })} className="w-full rounded bg-[#0B0F17] border border-slate-700 px-2 py-1 text-white">
                <option value="original">Original</option>
                <option value="chipmunk">Chipmunk (+Pitch)</option>
                <option value="deep">Deep Voice (-Pitch)</option>
                <option value="robot">Robot AI</option>
                <option value="echo">Echo Chamber</option>
                <option value="megaphone">Megaphone</option>
              </select>
            </label>
          </div>
        )}

        {tab === "speed" && (
          <div className="space-y-2.5">
            <label className="block space-y-1">
              <div className="flex justify-between text-slate-400"><span>Playback Speed</span><b className="text-[#00CAE0]">{(selectedClip.speed ?? 1).toFixed(2)}x</b></div>
              <input type="range" min="0.25" max="4" step="0.25" value={selectedClip.speed ?? 1} onChange={(e) => onUpdateClip(selectedClip.id, { speed: parseFloat(e.target.value) })} className="w-full accent-[#00CAE0]" />
            </label>
            <p className="text-[10px] font-bold uppercase text-slate-400">Speed Curve (Cosine Ramp)</p>
            <div className="grid grid-cols-2 gap-1.5">
              {SPEED_CURVES.map((sc) => (
                <button key={sc.id} type="button" onClick={() => onUpdateClip(selectedClip.id, { speedCurve: sc.id })} className={`p-1.5 rounded border text-left text-[10px] font-bold ${(selectedClip.speedCurve || "normal") === sc.id ? "border-[#00CAE0] text-[#00CAE0]" : "border-slate-700 text-slate-300"}`}>
                  {sc.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "anim" && (
          <div className="space-y-2">
            {[
              { k: "animIn", label: "In Animation" },
              { k: "animOut", label: "Out Animation" },
              { k: "animLoop", label: "Loop / Combo" },
            ].map((row) => (
              <label key={row.k} className="block space-y-1">
                <span className="text-slate-400">{row.label}</span>
                <select value={selectedClip[row.k] || "none"} onChange={(e) => onUpdateClip(selectedClip.id, { [row.k]: e.target.value })} className="w-full rounded bg-[#0B0F17] border border-slate-700 px-2 py-1 text-white">
                  {ANIMATIONS_18.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </label>
            ))}
          </div>
        )}

        {tab === "adjust" && (
          <div className="space-y-2">
            {[
              { k: "brightness", label: "Brightness", min: 40, max: 180, def: 100 },
              { k: "contrast", label: "Contrast", min: 40, max: 180, def: 100 },
              { k: "saturate", label: "Saturation", min: 0, max: 200, def: 100 },
              { k: "temp", label: "Color Temp", min: -50, max: 50, def: 0 },
            ].map((s) => (
              <label key={s.k} className="block space-y-0.5">
                <div className="flex justify-between text-slate-400"><span>{s.label}</span><b className="text-[#00CAE0]">{selectedClip[s.k] ?? s.def}</b></div>
                <input type="range" min={s.min} max={s.max} value={selectedClip[s.k] ?? s.def} onChange={(e) => onUpdateClip(selectedClip.id, { [s.k]: parseInt(e.target.value, 10) })} className="w-full accent-[#00CAE0]" />
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
