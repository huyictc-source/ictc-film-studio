import React, { useRef } from "react";
import {
  Copy,
  Eye,
  EyeOff,
  Flag,
  Lock,
  Magnet,
  Mic,
  MousePointer2,
  Plus,
  Redo2,
  Scissors,
  Shuffle,
  Trash2,
  Undo2,
  Unlock,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

function fmtTime(sec) {
  const s = Math.max(0, sec || 0);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

export default function TimelinePanel({
  tracks,
  clips,
  captions,
  markers,
  playheadSec,
  totalDuration,
  selectedClipId,
  pxPerSec,
  onZoomChange,
  toolMode,
  onToolModeChange,
  snapEnabled,
  onToggleSnap,
  magnetEnabled,
  onToggleMagnet,
  trackStates,
  onToggleTrackState,
  onSeek,
  onSelectClip,
  onMoveClip,
  onTrimClip,
  onSplitAt,
  onSplitSelected,
  onTrimStartSelected,
  onTrimEndSelected,
  onDeleteSelected,
  onDuplicateClip,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onAddMarker,
  onConcatGaps,
  onShuffleClips,
  onAddTrack,
  onRecordVoiceover,
  isRecordingMic,
  onAutoSilenceCut,
  isCuttingSilence,
  audioDucking,
  onToggleDucking,
  waveformMap = {},
  heightPx = 240,
}) {
  const scrollRef = useRef(null);
  const span = Math.max(20, Math.ceil(totalDuration + 6));
  const width = Math.max(760, Math.round(span * pxPerSec));

  const seekPointer = (e) => {
    const el = scrollRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const sec = (e.clientX - rect.left + el.scrollLeft) / pxPerSec;
    onSeek(Math.max(0, Math.min(span, sec)));
  };

  const startDrag = (e, clip, mode) => {
    e.stopPropagation();
    if (trackStates[clip.track]?.locked) return;
    onSelectClip(clip.id);
    const sx = e.clientX;
    const origStart = clip.start;
    const origDur = clip.duration;
    const isCtrlDup = mode === "move" && (e.ctrlKey || e.metaKey);
    let lastDx = 0;

    const onMove = (ev) => {
      const dx = (ev.clientX - sx) / pxPerSec;
      lastDx = dx;
      if (isCtrlDup) return;
      if (mode === "move") {
        let ns = Math.max(0, origStart + dx);
        if (snapEnabled) {
          const pts = [0, playheadSec, ...clips.filter((c) => c.id !== clip.id).flatMap((c) => [c.start, c.start + c.duration])];
          for (const p of pts) {
            if (Math.abs(ns - p) < 0.22) { ns = p; break; }
          }
        }
        onMoveClip(clip.id, Number(ns.toFixed(2)));
      } else if (mode === "right") {
        onTrimClip(clip.id, origStart, Math.max(0.4, Number((origDur + dx).toFixed(2))));
      } else if (mode === "left") {
        const clamped = Math.max(-origStart, Math.min(origDur - 0.4, dx));
        onTrimClip(clip.id, Number((origStart + clamped).toFixed(2)), Number((origDur - clamped).toFixed(2)));
      }
    };
    const onUp = () => {
      if (isCtrlDup && Math.abs(lastDx) > 0.15) {
        onDuplicateClip(clip, Math.max(0, Number((origStart + lastDx).toFixed(2))));
      }
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const ticks = [];
  const step = pxPerSec >= 36 ? 2 : 5;
  for (let t = 0; t <= span; t += step) ticks.push(t);

  return (
    <section style={{ height: `${heightPx}px` }} className="shrink-0 border-t border-[#1F2937] bg-[#0B0F17] flex flex-col select-none text-[11px]">
      {/* Timeline Toolbar */}
      <div className="h-9 shrink-0 px-3 border-b border-[#1F2937] bg-[#111827] flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-1">
          <div className="flex bg-[#0B0F17] p-0.5 rounded-md border border-[#1F2937]">
            <button type="button" onClick={() => onToolModeChange("select")} title="Select (A)" className={`px-1.5 py-0.5 rounded flex items-center gap-0.5 ${toolMode === "select" ? "bg-[#00CAE0] text-slate-950 font-bold" : "text-slate-400"}`}>
              <MousePointer2 className="w-3 h-3" /> A
            </button>
            <button type="button" onClick={() => onToolModeChange("razor")} title="Razor Blade (B/C)" className={`px-1.5 py-0.5 rounded flex items-center gap-0.5 ${toolMode === "razor" ? "bg-amber-400 text-slate-950 font-bold" : "text-slate-400"}`}>
              <Scissors className="w-3 h-3" /> B
            </button>
          </div>
          <button type="button" disabled={!canUndo} onClick={onUndo} title="Undo (Ctrl+Z)" className="p-1.5 rounded hover:bg-slate-800 disabled:opacity-30"><Undo2 className="w-3.5 h-3.5" /></button>
          <button type="button" disabled={!canRedo} onClick={onRedo} title="Redo (Ctrl+Shift+Z)" className="p-1.5 rounded hover:bg-slate-800 disabled:opacity-30"><Redo2 className="w-3.5 h-3.5" /></button>
          <button type="button" disabled={!selectedClipId} onClick={onSplitSelected} title="Split (Ctrl+B)" className="px-2 py-1 rounded bg-[#161E2E] border border-[#2A3447] text-[#00CAE0] font-bold disabled:opacity-35 flex items-center gap-1">
            <Scissors className="w-3 h-3" /> Split
          </button>
          <button type="button" disabled={!selectedClipId} onClick={onTrimStartSelected} title="Trim Left (Q)" className="px-1.5 py-1 rounded bg-[#161E2E] border border-[#2A3447] text-slate-300 disabled:opacity-35">Q</button>
          <button type="button" disabled={!selectedClipId} onClick={onTrimEndSelected} title="Trim Right (W)" className="px-1.5 py-1 rounded bg-[#161E2E] border border-[#2A3447] text-slate-300 disabled:opacity-35">W</button>
          <button type="button" disabled={!selectedClipId} onClick={onDeleteSelected} title="Delete (Del)" className="p-1.5 rounded bg-[#161E2E] border border-[#2A3447] text-rose-400 disabled:opacity-35"><Trash2 className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={onAddMarker} title="Add Marker (M)" className="px-2 py-1 rounded bg-[#161E2E] border border-[#2A3447] text-amber-300 flex items-center gap-1">
            <Flag className="w-3 h-3" /> M ({markers.length})
          </button>
          <button type="button" onClick={onConcatGaps} title="Concat All Gaps" className="px-2 py-1 rounded bg-[#161E2E] border border-[#2A3447] text-slate-300 hover:text-[#00CAE0]">
            ⇤ Dồn trống
          </button>
          <button type="button" onClick={onShuffleClips} title="Shuffle Clips" className="px-2 py-1 rounded bg-[#161E2E] border border-[#2A3447] text-violet-300 flex items-center gap-1">
            <Shuffle className="w-3 h-3" /> Shuffle
          </button>
          <button
            type="button"
            disabled={!selectedClipId || isCuttingSilence}
            onClick={onAutoSilenceCut}
            title="Tự cắt bỏ khoảng lặng / ngập ngừng trong clip đã chọn"
            className="px-2 py-1 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold disabled:opacity-35"
          >
            {isCuttingSilence ? "Đang cắt..." : "✂️ Cắt im lặng"}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleDucking}
            title="Auto Audio Ducking: Tự hạ nhỏ nhạc nền A2 khi có giọng nói A1"
            className={`px-2 py-1 rounded border font-bold ${audioDucking ? "border-sky-400 bg-sky-500/20 text-sky-300" : "border-slate-700 text-slate-400"}`}
          >
            Ducking
          </button>
          <button type="button" onClick={onRecordVoiceover} className={`px-2 py-1 rounded border flex items-center gap-1 font-bold ${isRecordingMic ? "border-rose-500 bg-rose-500/20 text-rose-300 animate-pulse" : "border-[#2A3447] bg-[#161E2E] text-rose-300"}`}>
            <Mic className="w-3 h-3" /> {isRecordingMic ? "REC..." : "Mic"}
          </button>
          <button type="button" onClick={onToggleMagnet} title="Main Track Magnet (P)" className={`px-1.5 py-1 rounded border ${magnetEnabled ? "border-[#00CAE0] text-[#00CAE0]" : "border-slate-700 text-slate-500"}`}>P</button>
          <button type="button" onClick={onToggleSnap} title="Auto-Snapping (N)" className={`px-1.5 py-1 rounded border flex items-center gap-0.5 ${snapEnabled ? "border-[#00CAE0] text-[#00CAE0]" : "border-slate-700 text-slate-500"}`}>
            <Magnet className="w-3 h-3" /> N
          </button>
          <button type="button" onClick={() => onZoomChange(Math.max(16, pxPerSec - 8))} className="p-1 hover:text-[#00CAE0]"><ZoomOut className="w-3.5 h-3.5" /></button>
          <input type="range" min="16" max="80" step="4" value={pxPerSec} onChange={(e) => onZoomChange(parseInt(e.target.value, 10))} className="w-16 accent-[#00CAE0]" />
          <button type="button" onClick={() => onZoomChange(Math.min(80, pxPerSec + 8))} className="p-1 hover:text-[#00CAE0]"><ZoomIn className="w-3.5 h-3.5" /></button>
        </div>
      </div>

      {/* Track Headers + Lanes */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <div className="w-40 shrink-0 border-r border-[#1F2937] bg-[#111827] flex flex-col">
          <div className="h-6 border-b border-[#1F2937] px-2 flex items-center justify-between text-[9.5px] font-bold text-slate-400">
            <span>LAYERS</span>
            <div className="flex gap-1">
              <button type="button" onClick={() => onAddTrack("V")} className="px-1 rounded bg-[#00CAE0]/15 text-[#00CAE0]">+V</button>
              <button type="button" onClick={() => onAddTrack("T")} className="px-1 rounded bg-amber-500/15 text-amber-300">+T</button>
              <button type="button" onClick={() => onAddTrack("A")} className="px-1 rounded bg-sky-500/15 text-sky-300">+A</button>
            </div>
          </div>
          {tracks.map((tr) => {
            const st = trackStates[tr.id] || {};
            return (
              <div key={tr.id} className="flex-1 border-b border-[#1F2937]/70 px-2 flex items-center justify-between text-[10px] font-bold">
                <span className={st.hidden ? "opacity-40" : "text-slate-300"}>{tr.label}</span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => onToggleTrackState(tr.id, "hidden")} className={st.hidden ? "text-rose-400" : "text-slate-500 hover:text-white"}>
                    {st.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                  <button type="button" onClick={() => onToggleTrackState(tr.id, "muted")} className={st.muted ? "text-amber-400" : "text-slate-500 hover:text-white"}>
                    {st.muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                  </button>
                  <button type="button" onClick={() => onToggleTrackState(tr.id, "locked")} className={st.locked ? "text-[#00CAE0]" : "text-slate-500 hover:text-white"}>
                    {st.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div ref={scrollRef} className="flex-1 overflow-x-auto overflow-y-hidden relative bg-[#080C14]">
          <div style={{ width: `${width}px` }} className="h-full flex flex-col relative">
            {/* Ruler */}
            <div onPointerDown={seekPointer} className="h-6 border-b border-[#1F2937] relative cursor-pointer bg-[#0D131F]">
              {ticks.map((t) => (
                <div key={t} style={{ left: `${t * pxPerSec}px` }} className="absolute top-0 bottom-0 border-l border-slate-700/70 pl-1 text-[9px] text-slate-400 flex items-center tabular-nums">
                  {fmtTime(t)}
                </div>
              ))}
            </div>

            {/* Lanes */}
            {tracks.map((tr) => {
              const laneClips = clips.filter((c) => c.track === tr.id);
              const colorCls = tr.id.startsWith("V")
                ? "from-[#00CAE0]/30 to-teal-700/35 border-[#00CAE0]/60"
                : tr.id.startsWith("T")
                  ? "from-amber-500/30 to-orange-600/35 border-amber-400/60"
                  : "from-sky-500/30 to-indigo-600/35 border-sky-400/60";
              return (
                <div key={tr.id} onPointerDown={seekPointer} className="flex-1 border-b border-[#1F2937]/50 relative">
                  {laneClips.map((c) => {
                    const isSel = c.id === selectedClipId;
                    return (
                      <div
                        key={c.id}
                        onPointerDown={(e) => {
                          if (toolMode === "razor") {
                            e.stopPropagation();
                            const el = scrollRef.current;
                            const rect = el.getBoundingClientRect();
                            onSplitAt(c.id, (e.clientX - rect.left + el.scrollLeft) / pxPerSec);
                            return;
                          }
                          startDrag(e, c, "move");
                        }}
                        style={{ left: `${c.start * pxPerSec}px`, width: `${Math.max(24, c.duration * pxPerSec)}px` }}
                        className={`absolute top-1 bottom-1 rounded-md bg-gradient-to-r ${colorCls} border px-2 flex items-center overflow-hidden ${
                          toolMode === "razor" ? "cursor-crosshair" : "cursor-grab"
                        } ${isSel ? "ring-2 ring-amber-400 border-amber-300 z-10" : ""} ${c.disabled ? "opacity-35" : ""}`}
                      >
                        <div onPointerDown={(e) => startDrag(e, c, "left")} className="absolute left-0 top-0 bottom-0 w-1.5 cursor-ew-resize hover:bg-amber-300 z-10" />
                        {/* Real Audio Waveform Overlay */}
                        {c.mediaId && waveformMap[c.mediaId]?.length > 0 && (
                          <div className="absolute inset-0 flex items-end gap-[1px] px-1 opacity-40 pointer-events-none">
                            {waveformMap[c.mediaId].map((pk, idx) => (
                              <div key={idx} className="flex-1 bg-cyan-300 rounded-t-sm" style={{ height: `${Math.round(pk * 82)}%` }} />
                            ))}
                          </div>
                        )}
                        {/* Keyframe Diamonds */}
                        {(c.keyframes || []).map((kf, idx) => (
                          <span
                            key={idx}
                            style={{ left: `${Math.min(96, Math.max(2, (kf.t / Math.max(0.1, c.duration)) * 100))}%` }}
                            className="absolute top-0.5 text-[9px] text-amber-300 pointer-events-none leading-none"
                            title={`Keyframe ${kf.t}s`}
                          >
                            ◆
                          </span>
                        ))}
                        <span className="relative z-10 text-[10px] font-bold text-white truncate pointer-events-none drop-shadow">{c.name || c.text}</span>
                        <div onPointerDown={(e) => startDrag(e, c, "right")} className="absolute right-0 top-0 bottom-0 w-1.5 cursor-ew-resize hover:bg-amber-300 z-10" />
                      </div>
                    );
                  })}
                  {/* Captions strip on T1 */}
                  {tr.id === "T1" &&
                    (captions || []).map((cap) => (
                      <div
                        key={cap.id}
                        style={{ left: `${(cap.startMs / 1000) * pxPerSec}px`, width: `${Math.max(20, ((cap.endMs - cap.startMs) / 1000) * pxPerSec)}px` }}
                        className="absolute bottom-0.5 h-3 rounded bg-fuchsia-500/45 border border-fuchsia-400/70 px-1 text-[8px] text-white truncate pointer-events-none"
                      >
                        {cap.text}
                      </div>
                    ))}
                </div>
              );
            })}

            {/* Beat / Chapter Markers */}
            {markers.map((m, idx) => (
              <div key={idx} style={{ left: `${m.time * pxPerSec}px` }} className="absolute top-0 bottom-0 w-px bg-amber-400/60 pointer-events-none z-10">
                <div className="w-2 h-2 -ml-[3.5px] bg-amber-400 rotate-45 mt-1" />
              </div>
            ))}

            {/* Playhead */}
            <div style={{ left: `${playheadSec * pxPerSec}px` }} className="absolute top-0 bottom-0 w-0.5 bg-[#00CAE0] shadow-[0_0_8px_#00CAE0] pointer-events-none z-20">
              <div className="w-3 h-3 -ml-[5px] bg-[#00CAE0] rounded-b-sm" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
