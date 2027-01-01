import React, { useState } from "react";
import {
  Box,
  Circle,
  Film,
  FolderOpen,
  Music,
  Palette,
  Play,
  Plus,
  Scissors,
  Search,
  Shuffle,
  Sliders,
  Smile,
  Sparkles,
  Subtitles,
  Type,
  Upload,
  Wand2,
} from "lucide-react";
import {
  COLOR_FILTERS,
  MOTION_GRAPHICS_13,
  STICKERS_24,
  TEXT_PRESETS,
  TRANSITIONS_CATALOG,
  VFX_3D_CATALOG,
  VIDEO_EFFECTS,
} from "../data/catalogs";
import { SYNTH_AUDIO_LIBRARY, synthesizeAudioAsset } from "../engine/audioSynth";
import { parseSrtText } from "../engine/exporters";

const TABS = [
  { id: "media", label: "Media", icon: FolderOpen },
  { id: "audio", label: "Audio", icon: Music },
  { id: "text", label: "Text", icon: Type },
  { id: "stickers", label: "Stickers", icon: Smile },
  { id: "effects", label: "Effects", icon: Sparkles },
  { id: "vfx3d", label: "3D VFX", icon: Box },
  { id: "transitions", label: "Transitions", icon: Shuffle },
  { id: "captions", label: "Captions", icon: Subtitles },
  { id: "filters", label: "Filters", icon: Palette },
  { id: "adjust", label: "Adjust", icon: Sliders },
];

export default function ResourcePanel({
  activeTab,
  onTabChange,
  mediaBin,
  onImportMedia,
  onPickDesktopMedia,
  onImportSlides,
  onPickDesktopSlides,
  onRecordScreen,
  isRecordingScreen,
  onAddMediaToTrack,
  onAddSynthAudio,
  onGenerateAiVoice,
  isGeneratingVoice,
  onAddText,
  onAddMotionGraphic,
  onAddSticker,
  onApplyEffect,
  onAdd3DVfx,
  onApplyTransition,
  onApplyAllTransitions,
  captions,
  onCaptionsChange,
  onDeleteCaptionAndCutVideo,
  captionStyle,
  onCaptionStyleChange,
  onAutoGenerateCaptions,
  onRunWhisperCaptions,
  isRunningWhisper,
  onApplyFilter,
  onAddAdjustLayer,
  onOpenMatrix,
  onAutoSceneCut,
}) {
  const [search, setSearch] = useState("");
  const [capSubTab, setCapSubTab] = useState("auto"); // "auto" | "bilingual" | "lyrics" | "filler"
  const [findStr, setFindStr] = useState("");
  const [replaceStr, setReplaceStr] = useState("");
  const [bilingualOn, setBilingualOn] = useState(false);
  const [ttsText, setTtsText] = useState("Xin chào! Đây là giọng đọc AI tiếng Việt tích hợp trong ICTC Film Studio phiên bản 2.0.");
  const [ttsVoice, setTtsVoice] = useState("vi-VN-HoaiMyNeural");

  const previewSynth = (id) => {
    const { blob } = synthesizeAudioAsset(id);
    const a = new Audio(URL.createObjectURL(blob));
    a.play().catch(() => {});
  };

  return (
    <div className="h-full flex flex-col bg-[#111827] text-xs min-h-0">
      {/* 10 Main Horizontal Scrollable Tabs */}
      <div className="flex overflow-x-auto border-b border-[#1F2937] bg-[#0D131F] shrink-0">
        {TABS.map((t) => {
          const Icon = t.icon;
          const act = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onTabChange(t.id)}
              className={`px-2.5 py-2 flex flex-col items-center gap-0.5 shrink-0 border-b-2 text-[10px] font-bold transition ${
                act ? "border-[#00CAE0] text-[#00CAE0] bg-[#161E2E]" : "border-transparent text-slate-400 hover:text-white"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeTab === "media" && (
          <>
            <div className="grid grid-cols-2 gap-2">
              {window.ictcDesktop?.pickMediaFiles ? (
                <button
                  type="button"
                  onClick={onPickDesktopMedia}
                  className="py-2.5 px-2 rounded-xl border border-dashed border-[#00CAE0]/50 bg-[#0B0F17] hover:border-[#00CAE0] flex flex-col items-center gap-1 cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-[#00CAE0]" />
                  <span className="font-bold text-[11px]">+ Import Media</span>
                </button>
              ) : (
                <label className="py-2.5 px-2 rounded-xl border border-dashed border-[#00CAE0]/50 bg-[#0B0F17] hover:border-[#00CAE0] flex flex-col items-center gap-1 cursor-pointer">
                  <Upload className="w-4 h-4 text-[#00CAE0]" />
                  <span className="font-bold text-[11px]">+ Import Media</span>
                  <input type="file" multiple accept="video/*,image/*,audio/*" onChange={onImportMedia} className="hidden" />
                </label>
              )}
              <button
                type="button"
                onClick={onRecordScreen}
                className={`py-2.5 px-2 rounded-xl border flex flex-col items-center gap-1 font-bold text-[11px] ${
                  isRecordingScreen ? "border-rose-500 bg-rose-500/20 text-rose-300 animate-pulse" : "border-[#2A3447] bg-[#0B0F17] hover:border-rose-400 text-slate-200"
                }`}
              >
                <Circle className={`w-4 h-4 ${isRecordingScreen ? "fill-rose-500 text-rose-500" : "text-rose-400"}`} />
                <span>{isRecordingScreen ? "Dừng Quay" : "Record Screen"}</span>
              </button>
            </div>

            <div className="flex gap-1.5">
              <button type="button" onClick={onOpenMatrix} className="flex-1 py-1.5 rounded-lg bg-violet-500/15 border border-violet-400/40 text-violet-300 font-bold text-[10px]">
                ⚡ Batch Matrix
              </button>
              <button type="button" onClick={onAutoSceneCut} className="flex-1 py-1.5 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 font-bold text-[10px]">
                ✂️ Auto Scene Cut
              </button>
            </div>

            {window.ictcDesktop?.pickMediaFiles ? (
              <button
                type="button"
                onClick={onPickDesktopSlides}
                className="w-full py-2 px-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 hover:border-emerald-400 text-emerald-300 font-bold text-[10.5px] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                🎞️ Slide-to-Video (Chọn nhiều ảnh Slide → Dàn cảnh)
              </button>
            ) : (
              <label className="w-full py-2 px-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 hover:border-emerald-400 text-emerald-300 font-bold text-[10.5px] flex items-center justify-center gap-1.5 cursor-pointer">
                🎞️ Slide-to-Video (Chọn nhiều ảnh Slide → Dàn cảnh)
                <input type="file" multiple accept="image/*" onChange={onImportSlides} className="hidden" />
              </label>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm media..."
                className="w-full pl-8 pr-2 py-1.5 rounded-lg bg-[#0B0F17] border border-[#1F2937] text-[11px] text-white"
              />
            </div>

            <div className="space-y-1.5">
              {mediaBin
                .filter((m) => !search || m.name.toLowerCase().includes(search.toLowerCase()))
                .map((m) => (
                  <div key={m.id} className="p-2 rounded-lg bg-[#161E2E] border border-[#2A3447] space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="font-bold truncate text-white">{m.name}</span>
                      <span className="text-[10px] text-[#00CAE0] shrink-0">{m.duration}s</span>
                    </div>
                    <div className="flex gap-1 text-[10px]">
                      <button type="button" onClick={() => onAddMediaToTrack(m, m.kind === "audio" ? "A1" : "V1")} className="px-2 py-0.5 rounded bg-[#00CAE0]/20 text-[#00CAE0] font-bold">
                        + {m.kind === "audio" ? "A1 Audio" : "V1 Main"}
                      </button>
                      {m.kind !== "audio" && (
                        <button type="button" onClick={() => onAddMediaToTrack(m, "V2")} className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                          + V2 PIP
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </>
        )}

        {activeTab === "audio" && (
          <div className="space-y-3">
            {/* v2.0 Vietnamese AI Voiceover (Edge-TTS) */}
            <div className="p-2.5 rounded-xl bg-[#0B0F17] border border-[#00CAE0]/35 space-y-2">
              <p className="text-[10px] font-black uppercase text-[#00CAE0]">🎙️ Giọng đọc AI Tiếng Việt (Edge-TTS)</p>
              <textarea
                rows={3}
                value={ttsText}
                onChange={(e) => setTtsText(e.target.value)}
                placeholder="Nhập lời bình cần chuyển thành giọng đọc..."
                className="w-full rounded-lg bg-[#111827] border border-slate-700 p-2 text-[11px] text-white"
              />
              <div className="flex gap-1.5">
                <select value={ttsVoice} onChange={(e) => setTtsVoice(e.target.value)} className="flex-1 rounded-lg bg-[#111827] border border-slate-700 px-2 py-1 text-[10.5px] text-white">
                  <option value="vi-VN-HoaiMyNeural">Hoài My (Nữ • Miền Nam)</option>
                  <option value="vi-VN-NamMinhNeural">Nam Minh (Nam • Miền Bắc)</option>
                </select>
                <button
                  type="button"
                  disabled={isGeneratingVoice}
                  onClick={() => onGenerateAiVoice?.(ttsText, ttsVoice)}
                  className="px-2.5 py-1 rounded-lg cyan-btn text-[10.5px] disabled:opacity-50"
                >
                  {isGeneratingVoice ? "Đang tạo..." : "+ Tạo & Chèn A1"}
                </button>
              </div>
            </div>

            <p className="text-[10px] font-bold uppercase text-slate-400">WebAudio Synth BGM &amp; SFX (Miễn phí 100%)</p>
            {SYNTH_AUDIO_LIBRARY.map((a) => (
              <div key={a.id} className="p-2 rounded-lg bg-[#161E2E] border border-[#2A3447] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-white truncate">{a.name}</p>
                  <p className="text-[10px] text-slate-400">{a.cat} • {a.duration}s</p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button type="button" onClick={() => previewSynth(a.id)} className="p-1.5 rounded bg-slate-800 hover:text-[#00CAE0]" title="Nghe thử">
                    <Play className="w-3 h-3" />
                  </button>
                  <button type="button" onClick={() => onAddSynthAudio(a.id)} className="px-2 py-1 rounded cyan-btn text-[10px]">
                    + Thêm
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "text" && (
          <div className="space-y-3">
            <button type="button" onClick={() => onAddText(TEXT_PRESETS[0])} className="w-full py-2 rounded-lg cyan-btn flex items-center justify-center gap-1.5">
              <Plus className="w-4 h-4" /> Add Text to Timeline
            </button>
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase text-slate-400">Mẫu chữ Viral &amp; Bubble</p>
              <div className="grid grid-cols-2 gap-1.5">
                {TEXT_PRESETS.map((tp) => (
                  <button
                    key={tp.id}
                    type="button"
                    onClick={() => onAddText(tp)}
                    className="p-2 rounded-lg bg-[#161E2E] border border-[#2A3447] hover:border-[#00CAE0] text-left"
                  >
                    <p className="font-black text-[11px]" style={{ color: tp.color }}>{tp.name}</p>
                    <p className="text-[9px] text-slate-400">{tp.font}</p>
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase text-[#00CAE0]">17 Motion Graphic Templates (ICTC v2.0)</p>
              <div className="grid grid-cols-2 gap-1.5">
                {MOTION_GRAPHICS_13.map((mg) => (
                  <button
                    key={mg.id}
                    type="button"
                    onClick={() => onAddMotionGraphic(mg)}
                    className="p-2 rounded-lg bg-[#161E2E] border border-[#2A3447] hover:border-[#00CAE0] text-left"
                  >
                    <p className="font-bold text-white text-[11px] truncate">{mg.name}</p>
                    <p className="text-[9px] text-slate-400 truncate">{mg.defaultTitle}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "stickers" && (
          <div className="grid grid-cols-2 gap-1.5">
            {STICKERS_24.map((s) => (
              <button key={s} type="button" onClick={() => onAddSticker(s)} className="p-2 rounded-lg bg-[#161E2E] border border-[#2A3447] hover:border-[#00CAE0] font-black text-[11px] text-white">
                {s}
              </button>
            ))}
          </div>
        )}

        {activeTab === "effects" && (
          <div className="grid grid-cols-2 gap-1.5">
            {VIDEO_EFFECTS.map((ef) => (
              <button key={ef.id} type="button" onClick={() => onApplyEffect(ef.id)} className="p-2.5 rounded-lg bg-[#161E2E] border border-[#2A3447] hover:border-[#00CAE0] text-left">
                <p className="font-bold text-white text-[11px]">{ef.name}</p>
                <p className="text-[9px] text-slate-400">{ef.cat}</p>
              </button>
            ))}
          </div>
        )}

        {activeTab === "vfx3d" && (
          <div className="grid grid-cols-2 gap-1.5">
            {VFX_3D_CATALOG.map((v) => (
              <button key={v.id} type="button" onClick={() => onAdd3DVfx(v)} className="p-2.5 rounded-lg bg-[#161E2E] border border-violet-500/30 hover:border-violet-400 text-left">
                <p className="font-bold text-white text-[11px]">{v.name}</p>
                <p className="text-[9px] text-violet-300">{v.cat} • {v.tier}</p>
              </button>
            ))}
          </div>
        )}

        {activeTab === "transitions" && (
          <div className="space-y-2">
            <button type="button" onClick={() => onApplyAllTransitions("fade")} className="w-full py-1.5 rounded-lg bg-[#00CAE0]/15 border border-[#00CAE0]/40 text-[#00CAE0] font-bold text-[11px]">
              Apply Cross-Fade to All Clips
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              {TRANSITIONS_CATALOG.map((tr) => (
                <button key={tr.id} type="button" onClick={() => onApplyTransition(tr.id)} className="p-2 rounded-lg bg-[#161E2E] border border-[#2A3447] hover:border-[#00CAE0] text-left">
                  <p className="font-bold text-white text-[11px]">{tr.name}</p>
                  <p className="text-[9px] text-slate-400">{tr.cat}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === "captions" && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-4 gap-1 text-[9.5px] font-bold">
              {[
                { id: "auto", label: "Auto" },
                { id: "bilingual", label: "Song ngữ" },
                { id: "lyrics", label: "Lyrics" },
                { id: "filler", label: "Lọc thừa" },
              ].map((s) => (
                <button key={s.id} type="button" onClick={() => setCapSubTab(s.id)} className={`py-1 rounded ${capSubTab === s.id ? "bg-[#00CAE0] text-slate-950" : "bg-[#161E2E] text-slate-400"}`}>
                  {s.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-1.5 text-[11px] text-cyan-300 cursor-pointer">
              <input type="checkbox" checked={bilingualOn} onChange={(e) => setBilingualOn(e.target.checked)} className="accent-[#00CAE0]" />
              Phụ đề Song ngữ Việt – Anh
            </label>

            <div className="flex gap-1.5">
              <button type="button" onClick={() => onAutoGenerateCaptions(bilingualOn)} className="flex-1 py-2 rounded-lg cyan-btn flex items-center justify-center gap-1">
                <Wand2 className="w-3.5 h-3.5" /> Tạo Mẫu Nhanh
              </button>
              <label className="px-2.5 py-2 rounded-lg bg-[#161E2E] border border-[#2A3447] text-slate-200 cursor-pointer font-bold">
                .SRT
                <input
                  type="file"
                  accept=".srt,.vtt"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) onCaptionsChange(parseSrtText(await f.text()));
                  }}
                />
              </label>
            </div>

            <button
              type="button"
              disabled={isRunningWhisper}
              onClick={onRunWhisperCaptions}
              className="w-full py-2 rounded-lg bg-violet-500/20 border border-violet-400/45 text-violet-200 hover:border-violet-300 font-bold text-[11px] disabled:opacity-50"
            >
              {isRunningWhisper ? "⏳ Faster-Whisper đang nhận diện giọng nói..." : "✨ Tạo Phụ Đề Thật từ Tiếng Clip (Faster-Whisper AI)"}
            </button>

            <div className="grid grid-cols-4 gap-1 text-[10px]">
              {[
                { id: "hormozi", label: "Hormozi" },
                { id: "mrbeast", label: "MrBeast" },
                { id: "minimal", label: "Minimal" },
                { id: "neon", label: "Neon" },
              ].map((st) => (
                <button key={st.id} type="button" onClick={() => onCaptionStyleChange(st.id)} className={`py-1 rounded font-bold border ${captionStyle === st.id ? "border-[#00CAE0] text-[#00CAE0]" : "border-slate-700 text-slate-400"}`}>
                  {st.label}
                </button>
              ))}
            </div>

            <div className="flex gap-1">
              <input value={findStr} onChange={(e) => setFindStr(e.target.value)} placeholder="Tìm..." className="w-1/2 rounded bg-[#0B0F17] border border-slate-700 px-1.5 py-1 text-[10px]" />
              <input value={replaceStr} onChange={(e) => setReplaceStr(e.target.value)} placeholder="Thay bằng..." className="w-1/2 rounded bg-[#0B0F17] border border-slate-700 px-1.5 py-1 text-[10px]" />
              <button
                type="button"
                onClick={() => {
                  if (!findStr) return;
                  onCaptionsChange(captions.map((c) => ({ ...c, text: c.text.replaceAll(findStr, replaceStr) })));
                }}
                className="px-2 rounded bg-slate-800 text-[#00CAE0] font-bold text-[10px]"
              >
                Đổi
              </button>
            </div>

            <div className="space-y-1 max-h-48 overflow-y-auto">
              {captions.map((c, idx) => (
                <div key={c.id} className="p-1.5 rounded bg-[#161E2E] border border-[#2A3447] space-y-1">
                  <div className="flex justify-between items-center text-[9px] text-slate-400">
                    <span className="text-[#00CAE0] font-bold">#{idx + 1} ({(c.startMs / 1000).toFixed(1)}s → {(c.endMs / 1000).toFixed(1)}s)</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onDeleteCaptionAndCutVideo?.(c)}
                        title="Text-Based Editing: Xóa câu này và cắt bỏ luôn đoạn video tương ứng trên Timeline"
                        className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 hover:bg-amber-500/30 font-bold"
                      >
                        ✂️ Cắt video
                      </button>
                      <button type="button" onClick={() => onCaptionsChange(captions.filter((x) => x.id !== c.id))} className="text-rose-400 font-bold px-1">×</button>
                    </div>
                  </div>
                  <input
                    value={c.text}
                    onChange={(e) => onCaptionsChange(captions.map((x) => (x.id === c.id ? { ...x, text: e.target.value } : x)))}
                    className="w-full rounded bg-[#0B0F17] border border-slate-800 px-1.5 py-0.5 text-[11px] text-white"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "filters" && (
          <div className="grid grid-cols-2 gap-1.5">
            {COLOR_FILTERS.map((fl) => (
              <button key={fl.id} type="button" onClick={() => onApplyFilter(fl.id)} className="p-2 rounded-lg bg-[#161E2E] border border-[#2A3447] hover:border-[#00CAE0] text-left">
                <p className="font-bold text-white text-[11px] truncate">{fl.name}</p>
                <p className="text-[9px] text-slate-400 truncate">{fl.cat}</p>
              </button>
            ))}
          </div>
        )}

        {activeTab === "adjust" && (
          <div className="space-y-2.5">
            <button type="button" onClick={onAddAdjustLayer} className="w-full py-2 rounded-lg cyan-btn">
              + Thêm Lớp Điều Chỉnh (5.0s)
            </button>
            <p className="text-[10px] font-bold uppercase text-slate-400">Chuẩn màu HSL 1 chạm</p>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { name: "Skin Tone Warm", f: "kodak-portra" },
                { name: "Sky Pop Blue", f: "teal-orange" },
                { name: "Foliage Green", f: "fuji-velvia" },
                { name: "Autumn Gold", f: "golden-hour" },
                { name: "Red Pop Viral", f: "kodak-ektar" },
                { name: "Indoor Clean", f: "fuji-chrome" },
              ].map((h) => (
                <button key={h.name} type="button" onClick={() => onApplyFilter(h.f)} className="p-2 rounded-lg bg-[#161E2E] border border-[#2A3447] hover:border-[#00CAE0] text-[10px] font-bold text-white text-left">
                  {h.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
