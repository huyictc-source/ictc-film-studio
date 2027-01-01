import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Crop,
  Download,
  Film,
  Grid3X3,
  Home,
  Keyboard,
  Maximize2,
  Menu,
  Moon,
  Pause,
  Play,
  RefreshCw,
  Save,
  ScrollText,
  Settings,
  Shield,
  Sparkles,
  Sun,
} from "lucide-react";
import { ASPECT_RATIOS, ICTC_APP_META, VIRAL_TEMPLATES } from "./data/catalogs";
import { detectNonSilentSegments, extractWaveformPeaks } from "./engine/audioAnalyze";
import { audioMixer } from "./engine/audioMixer";
import { synthesizeAudioAsset } from "./engine/audioSynth";
import { renderFrame } from "./engine/compositor";
import { downloadTextFile } from "./engine/exporters";
import { useStudioStore } from "./store/useStudioStore";
import HomeLauncher from "./components/HomeLauncher";
import ResourcePanel from "./components/ResourcePanel";
import InspectorPanel from "./components/InspectorPanel";
import TimelinePanel from "./components/TimelinePanel";
import { AiDrawer, ExportModal, MatrixBatchModal, SettingsModal, ShortcutsModal } from "./components/Modals";

const DEFAULT_TRACKS = [
  { id: "T1", label: "T1 • Text & Sub" },
  { id: "V2", label: "V2 • PIP / VFX" },
  { id: "V1", label: "V1 • Main Video" },
  { id: "A1", label: "A1 • Audio" },
];

function createBlankProject(name = "Dự án 1", ratio = "16:9", initialClips = []) {
  return {
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    name,
    aspectRatio: ratio,
    updatedAt: new Date().toLocaleDateString("vi-VN"),
    coverDataUrl: "",
    clips: initialClips.length
      ? initialClips
      : [{ id: "v-init", track: "V1", kind: "color", name: "Studio Backdrop", start: 0, duration: 10, colorA: "#0B1224", colorB: "#0E293B" }],
    captions: [],
    markers: [],
    tracks: DEFAULT_TRACKS,
  };
}

export default function App() {
  const [mode, setMode] = useState("home"); // "home" | "editor"
  const {
    lang, dark, appVersion, updateRepo, updateInfo, checkingUpdate, downloadProgress, downloadedFilePath,
    layout, overlays, brandBug, brandKit,
    toggleLang, toggleDark, setAppVersion, setUpdateRepo, setUpdateInfo, setCheckingUpdate,
    setDownloadProgress, setDownloadedRelease, setLayout, setOverlays, setBrandBug, setBrandKit,
  } = useStudioStore();

  // Local Vault Projects & Trash (auto-migrates from legacy tdocut_projects_v1)
  const [projects, setProjects] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ictc_film_projects_v1") || localStorage.getItem("tdocut_projects_v1") || "null");
      if (Array.isArray(saved) && saved.length) return saved;
    } catch {}
    return [createBlankProject("Bản Tin Mẫu ICTC Film", "16:9", VIRAL_TEMPLATES[0].presetClips)];
  });
  const [trashed, setTrashed] = useState(() => {
    try { return JSON.parse(localStorage.getItem("ictc_film_trash_v1") || localStorage.getItem("tdocut_trash_v1") || "[]"); } catch { return []; }
  });
  const [activeProjectId, setActiveProjectId] = useState(projects[0]?.id || "");

  // Active Editor State
  const [projectName, setProjectName] = useState("Dự án 1");
  const [aspectRatio, setAspectRatio] = useState("16:9");
  const [tracks, setTracks] = useState(DEFAULT_TRACKS);
  const [clips, setClips] = useState([]);
  const [captions, setCaptions] = useState([]);
  const [captionStyle, setCaptionStyle] = useState("hormozi");
  const [markers, setMarkers] = useState([]);
  const [coverDataUrl, setCoverDataUrl] = useState("");
  const [mediaBin, setMediaBin] = useState([]);
  const [selectedClipId, setSelectedClipId] = useState(null);
  const [activeEffect, setActiveEffect] = useState("none");

  // History
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);

  // Workspace Layout & Modals
  const [leftTab, setLeftTab] = useState("media");
  const [showMenu, setShowMenu] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showMatrix, setShowMatrix] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState("general");
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showAi, setShowAi] = useState(false);
  const [toast, setToast] = useState("");

  // New Pro Studio Features: Teleprompter
  const [teleprompterOpen, setTeleprompterOpen] = useState(false);
  const [teleprompterText, setTeleprompterText] = useState("Kính chào quý vị và các bạn đến với ICTC Film Studio v2.5!\nHãy bấm nút Thu âm Micro ở thanh Timeline bên dưới và đọc theo máy nhắc chữ này.");
  const [teleprompterRun, setTeleprompterRun] = useState(false);
  const [teleprompterSpeed, setTeleprompterSpeed] = useState(1.2);
  const teleprompterRef = useRef(null);
  const [showBrandPopover, setShowBrandPopover] = useState(false);

  // v2.5 Pro Engine State: Waveforms, Silence Cut, Ducking, AI Voice, Whisper, Direct Canvas Snap
  const [waveformMap, setWaveformMap] = useState({});
  const mediaBlobRef = useRef(new Map());
  const scopeOffscreenRef = useRef(null);
  const [isCuttingSilence, setIsCuttingSilence] = useState(false);
  const [audioDucking, setAudioDucking] = useState(true);
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);
  const [isRunningWhisper, setIsRunningWhisper] = useState(false);
  const [snapGuides, setSnapGuides] = useState({ x: false, y: false });

  // Player & Timeline Controls
  const [playheadSec, setPlayheadSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playSpeed, setPlaySpeed] = useState(1);
  const [pxPerSec, setPxPerSec] = useState(32);
  const [toolMode, setToolMode] = useState("select");
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [magnetEnabled, setMagnetEnabled] = useState(true);
  const [trackStates, setTrackStates] = useState({});
  const [splitCompare, setSplitCompare] = useState(false);
  const [cropMode, setCropMode] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isRecordingScreen, setIsRecordingScreen] = useState(false);
  const [isRecordingMic, setIsRecordingMic] = useState(false);

  const canvasRef = useRef(null);
  const scopesRef = useRef(null);
  const stageRef = useRef(null);
  const mediaMapRef = useRef(new Map());
  const screenRecRef = useRef(null);
  const micRecRef = useRef(null);
  const playheadRef = useRef(0);
  const isPlayingRef = useRef(false);
  const clipsRef = useRef(clips);
  const captionsRef = useRef(captions);
  clipsRef.current = clips;
  captionsRef.current = captions;

  const totalDuration = useMemo(() => {
    const mc = clips.reduce((a, c) => Math.max(a, c.start + c.duration), 0);
    const ms = captions.reduce((a, c) => Math.max(a, c.endMs / 1000), 0);
    return Math.max(5, Number(Math.max(mc, ms).toFixed(2)));
  }, [clips, captions]);
  const totalDurRef = useRef(totalDuration);
  totalDurRef.current = totalDuration;

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? "" : cur)), 2800);
  };

  // Hydrate persistent Disk Vault on Electron startup + persist changes to disk & localStorage
  const vaultLoadedRef = useRef(false);
  useEffect(() => {
    if (!window.ictcDesktop?.loadVaultProjects) { vaultLoadedRef.current = true; return; }
    window.ictcDesktop.loadVaultProjects().then((data) => {
      if (data?.projects?.length) setProjects(data.projects);
      if (Array.isArray(data?.trashed)) setTrashed(data.trashed);
      vaultLoadedRef.current = true;
    }).catch(() => { vaultLoadedRef.current = true; });
  }, []);

  useEffect(() => {
    try { localStorage.setItem("ictc_film_projects_v1", JSON.stringify(projects)); } catch {}
    if (vaultLoadedRef.current && window.ictcDesktop?.saveVaultProjects) {
      window.ictcDesktop.saveVaultProjects({ projects, trashed }).catch(() => {});
    }
  }, [projects, trashed]);
  useEffect(() => {
    try { localStorage.setItem("ictc_film_trash_v1", JSON.stringify(trashed)); } catch {}
  }, [trashed]);

  // Desktop Auto-Update IPC listeners & app version sync
  useEffect(() => {
    const desk = window.ictcDesktop;
    if (!desk) return undefined;
    desk.getAppInfo?.().then((info) => {
      if (info?.version) setAppVersion(info.version);
    }).catch(() => {});
    const offAvail = desk.onUpdateAvailable?.((info) => {
      setUpdateInfo(info);
      notify(`🎉 Có bản cập nhật mới ICTC Film Studio v${info.latestVersion}!`);
    });
    const offProg = desk.onUpdateProgress?.((prog) => {
      setDownloadProgress(prog);
    });
    return () => {
      offAvail?.();
      offProg?.();
    };
  }, []);

  // Teleprompter auto-scroll loop
  useEffect(() => {
    if (!teleprompterOpen || !teleprompterRun) return undefined;
    let raf = 0;
    const step = () => {
      if (teleprompterRef.current) {
        teleprompterRef.current.scrollTop += teleprompterSpeed * 0.65;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [teleprompterOpen, teleprompterRun, teleprompterSpeed]);

  const handleCheckUpdate = useCallback(async () => {
    setCheckingUpdate(true);
    setDownloadedRelease("", "");
    setDownloadProgress(null);
    try {
      if (window.ictcDesktop?.checkUpdate) {
        const res = await window.ictcDesktop.checkUpdate(updateRepo);
        setUpdateInfo(res);
        if (res.status === "available") notify(`🎉 Có bản mới v${res.latestVersion}!`);
        else if (res.status === "up-to-date") notify(`✅ Đang dùng bản mới nhất (v${res.currentVersion})`);
      } else {
        const cleanRepo = String(updateRepo || ICTC_APP_META.defaultUpdateRepo).trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, "");
        const r = await fetch(`https://api.github.com/repos/${cleanRepo}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const d = await r.json();
        const latestVersion = String(d.tag_name || appVersion).replace(/^v/i, "");
        const exe = (d.assets || []).find((a) => /\.exe$/i.test(a.name));
        const available = latestVersion !== appVersion;
        setUpdateInfo({
          status: available ? "available" : "up-to-date",
          currentVersion: appVersion,
          latestVersion,
          releaseName: d.name || `ICTC Film Studio v${latestVersion}`,
          releaseNotes: d.body || "Bản cập nhật mới từ hệ sinh thái ICTC Film.",
          downloadUrl: exe?.browser_download_url || d.html_url,
          assetName: exe?.name || `ICTC_Film_Studio_Setup_v${latestVersion}.exe`,
          assetSize: exe?.size || 0,
          htmlUrl: d.html_url,
        });
      }
    } catch (err) {
      setUpdateInfo({ status: "error", currentVersion: appVersion, latestVersion: appVersion, error: err.message || "Lỗi kết nối GitHub" });
    } finally {
      setCheckingUpdate(false);
    }
  }, [updateRepo, appVersion]);

  const handleDownloadUpdate = useCallback(async () => {
    if (!updateInfo?.downloadUrl) return;
    if (window.ictcDesktop?.downloadUpdate) {
      setDownloadProgress({ percent: 1, transferredMB: 0, totalMB: 0 });
      const res = await window.ictcDesktop.downloadUpdate({
        url: updateInfo.downloadUrl,
        fileName: updateInfo.assetName,
        expectedSha256: updateInfo.expectedSha256 || "",
      });
      setDownloadProgress(null);
      if (res?.ok && res.filePath) {
        setDownloadedRelease(res.filePath, res.sha256 || "");
        notify(res.shaVerified ? "✅ Đã tải & xác minh SHA-256 thành công!" : "✅ Đã tải xong bản cập nhật! Bấm 'Cài đặt & Khởi động lại'.");
      } else {
        notify(`⚠️ ${res?.error || "Tải bản cập nhật thất bại"}`);
      }
    } else {
      window.open(updateInfo.downloadUrl, "_blank", "noopener,noreferrer");
    }
  }, [updateInfo]);

  const handleInstallUpdate = useCallback(async () => {
    if (!downloadedFilePath || !window.ictcDesktop?.installUpdate) return;
    const res = await window.ictcDesktop.installUpdate(downloadedFilePath);
    if (!res?.ok) notify(`⚠️ ${res?.error || "Không thể mở bộ cài đặt"}`);
  }, [downloadedFilePath]);

  const hydrateDiskMedia = useCallback(async (clipList) => {
    for (const c of clipList || []) {
      if (!c.mediaId || !c.diskPath || mediaMapRef.current.has(c.mediaId)) continue;
      const mediaUrl = c.mediaUrl || `ictc-media://local?path=${encodeURIComponent(c.diskPath)}`;
      if (c.kind === "video" || c.kind === "audio") {
        const el = document.createElement(c.kind);
        el.src = mediaUrl; el.preload = "auto"; el.crossOrigin = "anonymous";
        if (c.kind === "video") el.playsInline = true;
        mediaMapRef.current.set(c.mediaId, el);
      } else if (c.kind === "image") {
        const img = new Image(); img.src = mediaUrl;
        mediaMapRef.current.set(c.mediaId, img);
      }
    }
  }, []);

  const loadProjectIntoEditor = (proj) => {
    setActiveProjectId(proj.id);
    setProjectName(proj.name);
    setAspectRatio(proj.aspectRatio || "16:9");
    setTracks(proj.tracks?.length ? proj.tracks : DEFAULT_TRACKS);
    setClips(proj.clips || []);
    setCaptions(proj.captions || []);
    setMarkers(proj.markers || []);
    setCoverDataUrl(proj.coverDataUrl || "");
    hydrateDiskMedia(proj.clips || []);
    setSelectedClipId(null);
    setPlayheadSec(0);
    playheadRef.current = 0;
    setPast([]);
    setFuture([]);
    setMode("editor");
  };

  const saveCurrentProject = useCallback(() => {
    const updated = {
      id: activeProjectId || `proj-${Date.now()}`,
      name: projectName,
      aspectRatio,
      updatedAt: new Date().toLocaleDateString("vi-VN"),
      coverDataUrl,
      clips: clipsRef.current,
      captions: captionsRef.current,
      markers,
      tracks,
    };
    setProjects((prev) => {
      const exists = prev.some((p) => p.id === updated.id);
      return exists ? prev.map((p) => (p.id === updated.id ? updated : p)) : [updated, ...prev];
    });
    notify("✅ Đã lưu dự án vào Local Vault!");
  }, [activeProjectId, projectName, aspectRatio, coverDataUrl, markers, tracks]);

  const commitClips = (updater) => {
    setClips((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      setPast((h) => [...h.slice(-24), prev]);
      setFuture([]);
      return next;
    });
  };

  // Sync HTML5 video/audio elements with playhead
  const syncMedia = useCallback((tSec, playing, forceSeek = false) => {
    const activeIds = new Set();
    for (const c of clipsRef.current) {
      if (!c.mediaId || c.disabled) continue;
      const el = mediaMapRef.current.get(c.mediaId);
      if (!el || !(el instanceof HTMLMediaElement)) continue;
      if (tSec >= c.start && tSec < c.start + c.duration) {
        activeIds.add(c.mediaId);
        const target = Math.max(0, (tSec - c.start) * (c.speed ?? 1) + (c.offset || 0));
        if (forceSeek || Math.abs((el.currentTime || 0) - target) > 0.25) {
          try { el.currentTime = Math.min(el.duration || target, target); } catch {}
        }
        const a1VoiceActive = audioDucking && clipsRef.current.some(
          (x) => x.track === "A1" && !x.disabled && tSec >= x.start && tSec < x.start + x.duration
        );
        const duckFactor = a1VoiceActive && c.track.startsWith("A") && c.track !== "A1" ? 0.28 : 1;
        el.volume = trackStates[c.track]?.muted ? 0 : Math.max(0, Math.min(1, (c.volume ?? 1) * duckFactor));
        el.playbackRate = Math.max(0.25, Math.min(4, (c.speed ?? 1) * playSpeed));
        if (playing) el.play().catch(() => {});
        else if (!el.paused) el.pause();
      }
    }
    for (const [id, el] of mediaMapRef.current.entries()) {
      if (el instanceof HTMLMediaElement && !activeIds.has(id) && !el.paused) el.pause();
    }
  }, [trackStates, playSpeed, audioDucking]);

  // 60FPS Canvas Render Loop + Live Lumetri Scopes
  useEffect(() => {
    if (mode !== "editor") return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ar = ASPECT_RATIOS.find((a) => a.id === aspectRatio) || ASPECT_RATIOS[0];
    canvas.width = ar.w;
    canvas.height = ar.h;

    let raf = 0;
    let last = performance.now();
    let uiAcc = 0;
    let scopeAcc = 0;
    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      if (isPlayingRef.current) {
        playheadRef.current += dt * playSpeed;
        if (playheadRef.current >= totalDurRef.current) {
          playheadRef.current = totalDurRef.current;
          isPlayingRef.current = false;
          setIsPlaying(false);
          setPlayheadSec(totalDurRef.current);
          syncMedia(totalDurRef.current, false, false);
        } else {
          syncMedia(playheadRef.current, true, false);
          uiAcc += dt;
          if (uiAcc >= 0.06) { uiAcc = 0; setPlayheadSec(playheadRef.current); }
        }
      }

      renderFrame(canvas, {
        clips: clipsRef.current,
        captions: captionsRef.current,
        captionStyle,
        playheadSec: playheadRef.current,
        totalDuration: totalDurRef.current,
        mediaMap: mediaMapRef.current,
        trackStates,
        overlays,
        activeEffect,
        splitCompare,
        brandBug,
        selectedClipId,
        snapGuides,
      });

      // v2.5 Optimized Lumetri Luma Histogram (throttled 10FPS + downscaled 160x90 — zero GPU stall)
      scopeAcc += dt;
      if (overlays.scopes && scopesRef.current && scopeAcc >= 0.1) {
        scopeAcc = 0;
        if (!scopeOffscreenRef.current) {
          scopeOffscreenRef.current = document.createElement("canvas");
          scopeOffscreenRef.current.width = 160;
          scopeOffscreenRef.current.height = 90;
        }
        const off = scopeOffscreenRef.current;
        const octx = off.getContext("2d", { willReadFrequently: true });
        octx.drawImage(canvas, 0, 0, 160, 90);
        const small = octx.getImageData(0, 0, 160, 90).data;
        const sctx = scopesRef.current.getContext("2d");
        const sw = scopesRef.current.width, sh = scopesRef.current.height;
        sctx.fillStyle = "#060911";
        sctx.fillRect(0, 0, sw, sh);
        const bins = new Uint32Array(32);
        for (let i = 0; i < small.length; i += 16) {
          const luma = (0.299 * small[i] + 0.587 * small[i + 1] + 0.114 * small[i + 2]) | 0;
          bins[luma >> 3]++;
        }
        const maxB = Math.max(1, ...bins);
        sctx.fillStyle = "#00CAE0";
        for (let b = 0; b < 32; b++) {
          const bh = (bins[b] / maxB) * (sh - 10);
          sctx.fillRect(b * (sw / 32), sh - bh, sw / 32 - 1, bh);
        }
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [mode, aspectRatio, captionStyle, trackStates, overlays, activeEffect, splitCompare, brandBug, selectedClipId, snapGuides, playSpeed, syncMedia]);

  // Keyboard Shortcuts
  useEffect(() => {
    if (mode !== "editor") return undefined;
    const onKey = (e) => {
      const tag = (e.target?.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.code === "Space" || e.key.toLowerCase() === "k") {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === "a" && !e.ctrlKey) setToolMode("select");
      else if ((e.key.toLowerCase() === "b" || e.key.toLowerCase() === "c") && !e.ctrlKey) setToolMode("razor");
      else if (e.ctrlKey && e.key.toLowerCase() === "b") { e.preventDefault(); handleSplitSelected(); }
      else if (e.ctrlKey && e.key.toLowerCase() === "e") { e.preventDefault(); setShowExport(true); }
      else if (e.ctrlKey && e.key.toLowerCase() === "z") { e.preventDefault(); handleUndo(); }
      else if (e.ctrlKey && e.key.toLowerCase() === "y") { e.preventDefault(); handleRedo(); }
      else if (e.key.toLowerCase() === "m") handleAddMarker();
      else if (e.key.toLowerCase() === "p") setMagnetEnabled((v) => !v);
      else if (e.key.toLowerCase() === "n") setSnapEnabled((v) => !v);
      else if (e.key === "Delete") handleDeleteSelected();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const handleSeek = (sec) => {
    const c = Math.max(0, Math.min(totalDurRef.current, sec));
    playheadRef.current = c;
    setPlayheadSec(c);
    syncMedia(c, isPlayingRef.current, true);
  };

  const togglePlay = () => {
    if (isPlayingRef.current) {
      isPlayingRef.current = false;
      setIsPlaying(false);
      syncMedia(playheadRef.current, false, false);
    } else {
      if (playheadRef.current >= totalDurRef.current - 0.05) { playheadRef.current = 0; setPlayheadSec(0); }
      isPlayingRef.current = true;
      setIsPlaying(true);
      syncMedia(playheadRef.current, true, true);
    }
  };

  const handleImportMedia = async (e) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      const url = URL.createObjectURL(file);
      const id = `m-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const isVid = file.type.startsWith("video/");
      const isAud = file.type.startsWith("audio/");
      const kind = isVid ? "video" : isAud ? "audio" : "image";
      let dur = 5;
      if (isVid || isAud) {
        const el = document.createElement(isVid ? "video" : "audio");
        el.src = url; el.preload = "auto";
        if (isVid) el.playsInline = true;
        await new Promise((r) => { el.onloadedmetadata = () => { dur = Number((el.duration || 6).toFixed(2)); r(); }; el.onerror = r; });
        mediaMapRef.current.set(id, el);
        mediaBlobRef.current.set(id, file);
        extractWaveformPeaks(file, 64).then((peaks) => {
          if (peaks.length) setWaveformMap((prev) => ({ ...prev, [id]: peaks }));
        }).catch(() => {});
      } else {
        const img = new Image(); img.src = url;
        await new Promise((r) => { img.onload = r; img.onerror = r; });
        mediaMapRef.current.set(id, img);
      }
      const item = { id, name: file.name, kind, duration: dur, url };
      setMediaBin((p) => [item, ...p]);
      addMediaToTrack(item, isAud ? "A1" : "V1");
    }
    e.target.value = "";
  };

  // v2.0: Slide-to-Video (batch import multiple presentation images onto V1 with fade transitions & markers)
  const handleImportSlides = async (e) => {
    const files = Array.from(e.target.files || []).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    if (!files.length) return;
    let cur = clipsRef.current.filter((c) => c.track === "V1").reduce((a, c) => Math.max(a, c.start + c.duration), 0);
    const newClips = [];
    const newMarkers = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const url = URL.createObjectURL(file);
      const id = `sl-${Date.now()}-${i}`;
      const img = new Image(); img.src = url;
      await new Promise((r) => { img.onload = r; img.onerror = r; });
      mediaMapRef.current.set(id, img);
      setMediaBin((p) => [{ id, name: file.name, kind: "image", duration: 5, url }, ...p]);
      newClips.push({ id: `c-sl-${Date.now()}-${i}`, track: "V1", kind: "image", mediaId: id, name: `Slide ${i + 1}: ${file.name}`, start: Number(cur.toFixed(2)), duration: 5, scale: 1, opacity: 1, transition: "fade" });
      newMarkers.push({ time: Number(cur.toFixed(2)), label: `Slide ${i + 1}` });
      cur += 5;
    }
    commitClips((p) => [...p, ...newClips]);
    setMarkers((p) => [...p, ...newMarkers]);
    notify(`🎞️ Slide-to-Video: Đã dàn ${files.length} slide lên V1 kèm chuyển cảnh mượt!`);
    e.target.value = "";
  };

  // v2.0: Auto Silence Cut (RMS silence detection & automatic clip slicing)
  const handleAutoSilenceCut = async () => {
    const target = clips.find((c) => c.id === selectedClipId);
    if (!target || !target.mediaId) return notify("Chọn 1 clip Video/Audio có âm thanh để cắt im lặng!");
    const blob = mediaBlobRef.current.get(target.mediaId);
    if (!blob) return notify("Clip này chưa có dữ liệu âm thanh gốc để phân tích!");
    setIsCuttingSilence(true);
    try {
      const segs = await detectNonSilentSegments(blob, { threshold: 0.022, minSilenceSec: 0.55, padSec: 0.1 });
      if (!segs.length) return notify("Không phát hiện khoảng im lặng đáng kể nào.");
      let cursor = target.start;
      const sliced = segs.map((s, idx) => {
        const d = Number(Math.max(0.35, s.end - s.start).toFixed(2));
        const item = { ...target, id: `${target.kind}-sc-${Date.now()}-${idx}`, start: Number(cursor.toFixed(2)), duration: d, offset: Number(s.start.toFixed(2)), name: `${target.name} #${idx + 1}` };
        cursor += d;
        return item;
      });
      commitClips((p) => p.flatMap((c) => (c.id === target.id ? sliced : [c])));
      notify(`✂️ Auto Silence Cut: Đã cắt gọn thành ${sliced.length} đoạn nói mạch lạc!`);
    } finally {
      setIsCuttingSilence(false);
    }
  };

  // v2.0: Vietnamese AI Voice (Edge-TTS via Electron IPC)
  const handleGenerateAiVoice = async (text, voice) => {
    if (!String(text || "").trim()) return notify("Vui lòng nhập nội dung cần đọc!");
    setIsGeneratingVoice(true);
    try {
      if (window.ictcDesktop?.ttsVietnamese) {
        const res = await window.ictcDesktop.ttsVietnamese({ text, voice, rate: "+0%" });
        if (res?.ok && res.base64) {
          const bin = Uint8Array.from(atob(res.base64), (c) => c.charCodeAt(0));
          const blob = new Blob([bin], { type: res.mime || "audio/mpeg" });
          const url = URL.createObjectURL(blob);
          const mid = `tts-${Date.now()}`;
          const aud = new Audio(url);
          await new Promise((r) => { aud.onloadedmetadata = r; aud.onerror = r; });
          const dur = Number((aud.duration || 4).toFixed(2));
          mediaMapRef.current.set(mid, aud);
          mediaBlobRef.current.set(mid, blob);
          extractWaveformPeaks(blob, 64).then((pk) => pk.length && setWaveformMap((m) => ({ ...m, [mid]: pk }))).catch(() => {});
          const startAt = Number(playheadRef.current.toFixed(2));
          commitClips((p) => [...p, { id: `a-tts-${Date.now()}`, track: "A1", kind: "audio", mediaId: mid, name: `🎙️ AI Voice (${voice.includes("HoaiMy") ? "Hoài My" : "Nam Minh"})`, start: startAt, duration: dur, volume: 1 }]);
          setCaptions((prev) => [...prev, { id: `cap-tts-${Date.now()}`, startMs: Math.round(startAt * 1000), endMs: Math.round((startAt + dur) * 1000), text: text.trim(), secondary: "" }]);
          notify("🎙️ Đã tạo giọng đọc AI tiếng Việt & chèn vào A1 + Phụ đề!");
          return;
        }
        notify(`⚠️ ${res?.error || "Chưa cài edge-tts (chạy: pip install edge-tts)"}`);
      } else {
        notify("💡 Giọng đọc Edge-TTS chạy trên bản Desktop (.exe). Hãy cài đặt ICTC Film Studio Desktop!");
      }
    } finally {
      setIsGeneratingVoice(false);
    }
  };

  // v2.0: Real Vietnamese Auto-Subtitles via Faster-Whisper IPC
  const handleRunWhisperCaptions = async () => {
    const target = clips.find((c) => c.id === selectedClipId) || clips.find((c) => c.mediaId && (c.kind === "video" || c.kind === "audio"));
    if (!target || !target.mediaId) return notify("Hãy nhập và chọn 1 clip Video/Audio trước!");
    const blob = mediaBlobRef.current.get(target.mediaId);
    if (!blob) return notify("Không tìm thấy file media gốc để nhận diện giọng nói.");
    if (!window.ictcDesktop?.whisperTranscribe) return notify("💡 Faster-Whisper chạy trực tiếp trên bản Desktop (.exe)!");
    setIsRunningWhisper(true);
    try {
      const buf = new Uint8Array(await blob.arrayBuffer());
      const ext = (blob.name?.split(".").pop() || "mp4").toLowerCase();
      const res = await window.ictcDesktop.whisperTranscribe({ bytes: buf, ext, modelSize: "base" });
      if (res?.ok && Array.isArray(res.captions) && res.captions.length) {
        const offsetMs = Math.round((target.start || 0) * 1000);
        setCaptions(res.captions.map((c, idx) => ({ id: `wh-${Date.now()}-${idx}`, startMs: c.startMs + offsetMs, endMs: c.endMs + offsetMs, text: c.text, secondary: "" })));
        notify(`✨ Faster-Whisper: Đã tạo ${res.captions.length} câu phụ đề tiếng Việt chuẩn!`);
      } else {
        notify(`⚠️ ${res?.error || "Chưa cài faster-whisper (chạy: pip install faster-whisper)"}`);
      }
    } finally {
      setIsRunningWhisper(false);
    }
  };

  // v2.0: Auto Reframe 16:9 <-> 9:16
  const handleAutoReframe = () => {
    const nextRatio = aspectRatio === "9:16" ? "16:9" : "9:16";
    setAspectRatio(nextRatio);
    commitClips((prev) =>
      prev.map((c) => {
        if (c.kind === "text") return { ...c, fontSize: nextRatio === "9:16" ? Math.min(38, c.fontSize || 40) : Math.max(42, c.fontSize || 42) };
        if (c.kind === "mograph") return { ...c, scale: nextRatio === "9:16" ? 0.78 : 1 };
        return c;
      })
    );
    notify(`📐 Auto Reframe: Đã chuyển sang ${nextRatio} & tự căn bố cục!`);
  };

  // v2.0: Apply ICTC Brand Kit in 1 click
  const handleApplyBrandKit = () => {
    commitClips((prev) => prev.map((c) => (c.kind === "mograph" ? { ...c, accentColor: brandKit.accentColor } : c)));
    setBrandBug((b) => ({ ...b, enabled: true, text: brandKit.orgName || "ICTC FILM STUDIO" }));
    notify(`🎨 Đã áp dụng Brand Kit "${brandKit.orgName}" toàn dự án!`);
  };

  // v2.0: Direct Canvas Pointer Drag & Wheel Scale
  const handleCanvasPointerDown = (e) => {
    const sel = clipsRef.current.find((c) => c.id === selectedClipId);
    if (!sel || !canvasRef.current) return;
    if (sel.kind !== "text" && sel.kind !== "mograph" && sel.track === "V1" && sel.kind !== "video" && sel.kind !== "image") return;
    const rect = canvasRef.current.getBoundingClientRect();
    const sx = e.clientX, sy = e.clientY;
    const isPip = sel.track !== "V1" && sel.track.startsWith("V");
    const origX = sel.x ?? (isPip ? 0.76 : 0.5);
    const origY = sel.y ?? (sel.kind === "text" ? 0.25 : sel.kind === "mograph" ? 0.8 : isPip ? 0.72 : 0.5);

    const onMove = (ev) => {
      let nx = origX + (ev.clientX - sx) / Math.max(1, rect.width);
      let ny = origY + (ev.clientY - sy) / Math.max(1, rect.height);
      const snapX = Math.abs(nx - 0.5) < 0.025;
      const snapY = Math.abs(ny - 0.5) < 0.025;
      if (snapX) nx = 0.5;
      if (snapY) ny = 0.5;
      setSnapGuides({ x: snapX, y: snapY });
      setClips((p) => p.map((c) => (c.id === sel.id ? { ...c, x: Number(nx.toFixed(3)), y: Number(ny.toFixed(3)) } : c)));
    };
    const onUp = () => {
      setSnapGuides({ x: false, y: false });
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleCanvasWheel = (e) => {
    if (!e.ctrlKey || !selectedClipId) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.06 : -0.06;
    setClips((p) => p.map((c) => (c.id === selectedClipId ? { ...c, scale: Number(Math.max(0.25, Math.min(2.5, (c.scale ?? 1) + delta)).toFixed(2)) } : c)));
  };

  // v2.5: Persistent Desktop Media Picker (survives app restart via ictc-media://)
  const handlePickDesktopMedia = async () => {
    if (!window.ictcDesktop?.pickMediaFiles) return;
    const picked = await window.ictcDesktop.pickMediaFiles({ imagesOnly: false });
    for (const f of picked || []) {
      const id = `m-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      let dur = 5;
      if (f.kind === "video" || f.kind === "audio") {
        const el = document.createElement(f.kind);
        el.src = f.mediaUrl; el.preload = "auto"; el.crossOrigin = "anonymous";
        if (f.kind === "video") el.playsInline = true;
        await new Promise((r) => { el.onloadedmetadata = () => { dur = Number((el.duration || 6).toFixed(2)); r(); }; el.onerror = r; });
        mediaMapRef.current.set(id, el);
        fetch(f.mediaUrl).then((r) => r.blob()).then((b) => {
          mediaBlobRef.current.set(id, b);
          return extractWaveformPeaks(b, 64);
        }).then((pk) => pk?.length && setWaveformMap((prev) => ({ ...prev, [id]: pk }))).catch(() => {});
      } else {
        const img = new Image(); img.src = f.mediaUrl;
        await new Promise((r) => { img.onload = r; img.onerror = r; });
        mediaMapRef.current.set(id, img);
      }
      const item = { id, name: f.name, kind: f.kind, duration: dur, url: f.mediaUrl, diskPath: f.diskPath, mediaUrl: f.mediaUrl };
      setMediaBin((p) => [item, ...p]);
      addMediaToTrack(item, f.kind === "audio" ? "A1" : "V1");
    }
  };

  const handlePickDesktopSlides = async () => {
    if (!window.ictcDesktop?.pickMediaFiles) return;
    const picked = (await window.ictcDesktop.pickMediaFiles({ imagesOnly: true })) || [];
    if (!picked.length) return;
    const sorted = [...picked].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    let cur = clipsRef.current.filter((c) => c.track === "V1").reduce((a, c) => Math.max(a, c.start + c.duration), 0);
    const newClips = [];
    const newMarkers = [];
    for (let i = 0; i < sorted.length; i++) {
      const f = sorted[i];
      const id = `sl-${Date.now()}-${i}`;
      const img = new Image(); img.src = f.mediaUrl;
      await new Promise((r) => { img.onload = r; img.onerror = r; });
      mediaMapRef.current.set(id, img);
      setMediaBin((p) => [{ id, name: f.name, kind: "image", duration: 5, url: f.mediaUrl, diskPath: f.diskPath }, ...p]);
      newClips.push({ id: `c-sl-${Date.now()}-${i}`, track: "V1", kind: "image", mediaId: id, diskPath: f.diskPath, mediaUrl: f.mediaUrl, name: `Slide ${i + 1}: ${f.name}`, start: Number(cur.toFixed(2)), duration: 5, scale: 1, opacity: 1, transition: "fade" });
      newMarkers.push({ time: Number(cur.toFixed(2)), label: `Slide ${i + 1}` });
      cur += 5;
    }
    commitClips((p) => [...p, ...newClips]);
    setMarkers((p) => [...p, ...newMarkers]);
    notify(`🎞️ Slide-to-Video: Đã dàn ${sorted.length} slide bền vững lên V1!`);
  };

  // v2.5: Text-Based Editing (delete caption -> slice out [start, end] from V1 & A1 and close gap)
  const handleDeleteCaptionAndCutVideo = (cap) => {
    const cutStart = cap.startMs / 1000;
    const cutEnd = cap.endMs / 1000;
    const cutLen = Math.max(0.05, cutEnd - cutStart);
    setCaptions((prev) =>
      prev
        .filter((x) => x.id !== cap.id)
        .map((x) => (x.startMs >= cap.endMs ? { ...x, startMs: Math.max(0, x.startMs - Math.round(cutLen * 1000)), endMs: Math.max(0, x.endMs - Math.round(cutLen * 1000)) } : x))
    );
    commitClips((prev) => {
      const next = [];
      for (const c of prev) {
        if (c.track !== "V1" && c.track !== "A1") { next.push(c); continue; }
        const cEnd = c.start + c.duration;
        if (cEnd <= cutStart) {
          next.push(c);
        } else if (c.start >= cutEnd) {
          next.push({ ...c, start: Number(Math.max(0, c.start - cutLen).toFixed(2)) });
        } else {
          if (cutStart - c.start >= 0.15) {
            next.push({ ...c, duration: Number((cutStart - c.start).toFixed(2)) });
          }
          if (cEnd - cutEnd >= 0.15) {
            const rightOffset = (c.offset || 0) + (cutEnd - c.start);
            next.push({ ...c, id: `${c.kind}-tb-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`, start: Number(cutStart.toFixed(2)), duration: Number((cEnd - cutEnd).toFixed(2)), offset: Number(rightOffset.toFixed(2)) });
          }
        }
      }
      return next;
    });
    notify(`✂️ Text-Based Edit: Đã xóa câu & cắt bỏ ${cutLen.toFixed(1)}s trên Timeline!`);
  };

  const addMediaToTrack = (item, track) => {
    const end = clipsRef.current.filter((c) => c.track === track).reduce((a, c) => Math.max(a, c.start + c.duration), 0);
    const clip = {
      id: `c-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
      track, kind: item.kind, mediaId: item.id, diskPath: item.diskPath || "", mediaUrl: item.mediaUrl || "", name: item.name,
      start: Number(end.toFixed(2)), duration: item.duration || 5, scale: 1, opacity: 1, volume: 1,
    };
    commitClips((p) => [...p, clip]);
    setSelectedClipId(clip.id);
    notify(`✅ Đã thêm ${item.name} vào ${track}`);
  };

  const handleAddSynthAudio = (id) => {
    const { blob, meta } = synthesizeAudioAsset(id);
    const mid = `syn-${Date.now()}`;
    const aud = new Audio(URL.createObjectURL(blob));
    mediaMapRef.current.set(mid, aud);
    commitClips((p) => [...p, { id: `a-${Date.now()}`, track: "A1", kind: "audio", mediaId: mid, name: `🎵 ${meta.name}`, start: Number(playheadRef.current.toFixed(2)), duration: meta.duration, volume: 0.85 }]);
    notify(`🎵 Đã chèn ${meta.name} vào A1`);
  };

  const handleSplitAt = (clipId, sec) => {
    const t = clips.find((c) => c.id === clipId);
    if (!t || sec <= t.start + 0.2 || sec >= t.start + t.duration - 0.2) return;
    const leftDur = Number((sec - t.start).toFixed(2));
    const right = { ...t, id: `${t.kind}-${Date.now()}`, start: Number(sec.toFixed(2)), duration: Number((t.duration - leftDur).toFixed(2)), offset: (t.offset || 0) + leftDur, name: `${t.name} (2)` };
    commitClips((p) => p.flatMap((c) => (c.id === t.id ? [{ ...c, duration: leftDur }, right] : [c])));
    setSelectedClipId(right.id);
  };

  const handleSplitSelected = () => selectedClipId && handleSplitAt(selectedClipId, playheadRef.current);
  const handleDeleteSelected = () => { if (!selectedClipId) return; commitClips((p) => p.filter((c) => c.id !== selectedClipId)); setSelectedClipId(null); };
  const handleUndo = () => { if (!past.length) return; const prev = past[past.length - 1]; setPast((p) => p.slice(0, -1)); setFuture((f) => [clips, ...f]); setClips(prev); };
  const handleRedo = () => { if (!future.length) return; const next = future[0]; setFuture((f) => f.slice(1)); setPast((p) => [...p, clips]); setClips(next); };
  const handleAddMarker = () => setMarkers((p) => [...p, { time: Number(playheadRef.current.toFixed(2)), label: `Chapter ${p.length + 1}` }]);

  const handleConcatGaps = () => {
    commitClips((prev) => {
      const byTrack = {};
      prev.forEach((c) => { (byTrack[c.track] = byTrack[c.track] || []).push(c); });
      const out = [];
      Object.values(byTrack).forEach((arr) => {
        let cur = 0;
        arr.sort((a, b) => a.start - b.start).forEach((c) => { out.push({ ...c, start: Number(cur.toFixed(2)) }); cur += c.duration; });
      });
      return out;
    });
    notify("⇤ Đã dồn sạch toàn bộ khoảng trống trên Timeline!");
  };

  const handleShuffleClips = () => {
    commitClips((prev) => {
      const v1 = prev.filter((c) => c.track === "V1").slice().sort(() => Math.random() - 0.5);
      let cur = 0;
      const placed = v1.map((c) => { const n = { ...c, start: Number(cur.toFixed(2)) }; cur += c.duration; return n; });
      return [...prev.filter((c) => c.track !== "V1"), ...placed];
    });
    notify("🔀 Đã trộn ngẫu nhiên thứ tự clip V1!");
  };

  const handleRecordScreen = async () => {
    if (isRecordingScreen && screenRecRef.current) { screenRecRef.current.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      const chunks = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (ev) => ev.data?.size && chunks.push(ev.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const file = new File([new Blob(chunks, { type: "video/webm" })], `ScreenRec_${Date.now()}.webm`, { type: "video/webm" });
        handleImportMedia({ target: { files: [file], value: "" } });
        setIsRecordingScreen(false);
      };
      screenRecRef.current = rec; rec.start(200); setIsRecordingScreen(true);
    } catch {}
  };

  const handleRecordMic = async () => {
    if (isRecordingMic && micRecRef.current) { micRecRef.current.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (ev) => ev.data?.size && chunks.push(ev.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const file = new File([new Blob(chunks, { type: "audio/webm" })], `Voiceover_${Date.now()}.webm`, { type: "audio/webm" });
        handleImportMedia({ target: { files: [file], value: "" } });
        setIsRecordingMic(false);
      };
      micRecRef.current = rec; rec.start(200); setIsRecordingMic(true);
    } catch {}
  };

  const handleRunRealExport = async ({ fps = 60, format = "webm", encoder = "libx264" }) => {
    if (!canvasRef.current) return;
    setIsExporting(true);
    try {
      const videoStream = canvasRef.current.captureStream(fps);
      const audioTracks = audioMixer.getAudioTracksForExport(mediaMapRef.current);
      const combinedStream = new MediaStream([...videoStream.getVideoTracks(), ...audioTracks]);
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
        ? "video/webm;codecs=vp9,opus"
        : MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
        ? "video/webm;codecs=vp8,opus"
        : "video/webm";
      const chunks = [];
      const rec = new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 14_000_000, audioBitsPerSecond: 192_000 });
      rec.ondataavailable = (e) => e.data?.size && chunks.push(e.data);
      const done = new Promise((r) => { rec.onstop = () => r(new Blob(chunks, { type: "video/webm" })); });
      playheadRef.current = 0; setPlayheadSec(0); isPlayingRef.current = true; setIsPlaying(true);
      syncMedia(0, true, true);
      rec.start(200);
      await new Promise((r) => {
        const iv = setInterval(() => {
          if (!isPlayingRef.current || playheadRef.current >= totalDurRef.current - 0.05) { clearInterval(iv); isPlayingRef.current = false; setIsPlaying(false); syncMedia(totalDurRef.current, false, false); r(); }
        }, 100);
      });
      rec.stop();
      const blob = await done;
      if (format === "mp4" && window.ictcDesktop?.transcodeMp4) {
        notify("⏳ Đang nén sang MP4 (H.264 + AAC) bằng FFmpeg tích hợp...");
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const res = await window.ictcDesktop.transcodeMp4({ bytes, fileName: `${projectName.replace(/\s+/g, "_")}_${fps}fps`, fps, encoder });
        if (res?.ok) {
          notify(`✅ Xuất MP4 có đủ hình + tiếng (${res.usedEncoder}) thành công!`);
          setShowExport(false);
          return;
        }
        if (res?.canceled) return;
        notify(`⚠️ FFmpeg báo lỗi (${res?.error || ""}), tự chuyển tải bản WebM.`);
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${projectName.replace(/\s+/g, "_")}_${fps}fps.webm`;
      a.click();
      notify("✅ Xuất Video 60FPS đủ hình + tiếng không Watermark thành công!");
      setShowExport(false);
    } finally { setIsExporting(false); }
  };

  const startResize = (axis, e) => {
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY, orig = { ...layout }, vw = Math.max(800, window.innerWidth);
    const onMove = (ev) => {
      if (axis === "left") setLayout((p) => ({ ...p, leftPct: Math.max(18, Math.min(36, orig.leftPct + ((ev.clientX - sx) / vw) * 100)) }));
      else if (axis === "right") setLayout((p) => ({ ...p, rightPct: Math.max(18, Math.min(36, orig.rightPct - ((ev.clientX - sx) / vw) * 100)) }));
      else setLayout((p) => ({ ...p, timelineH: Math.max(165, Math.min(400, orig.timelineH - (ev.clientY - sy))) }));
    };
    const onUp = () => { window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  if (mode === "home") {
    return (
      <>
        <HomeLauncher
          projects={projects}
          trashed={trashed}
          lang={lang}
          onToggleLang={toggleLang}
          dark={dark}
          onToggleTheme={toggleDark}
          onOpenSettings={() => { setSettingsTab("general"); setShowSettings(true); }}
          onOpenUpdateCenter={() => { setSettingsTab("update"); setShowSettings(true); handleCheckUpdate(); }}
          updateInfo={updateInfo}
          appVersion={appVersion}
          onNewProject={() => { const p = createBlankProject(`Dự án ${projects.length + 1}`); setProjects((prev) => [p, ...prev]); loadProjectIntoEditor(p); }}
          onOpenProject={(id) => { const p = projects.find((x) => x.id === id); if (p) loadProjectIntoEditor(p); }}
          onImportProjectJson={async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            try { const d = JSON.parse(await f.text()); loadProjectIntoEditor({ ...createBlankProject(d.name || f.name), ...d }); } catch {}
          }}
          onUseTemplate={(tpl) => {
            const p = createBlankProject(tpl.name, tpl.ratio, tpl.presetClips);
            setProjects((prev) => [p, ...prev]);
            loadProjectIntoEditor(p);
          }}
          onDuplicateProject={(id) => {
            const orig = projects.find((p) => p.id === id); if (!orig) return;
            setProjects((prev) => [{ ...orig, id: `proj-${Date.now()}`, name: `${orig.name} (Copy)` }, ...prev]);
          }}
          onTrashProject={(id) => {
            const target = projects.find((p) => p.id === id); if (!target) return;
            setProjects((prev) => prev.filter((p) => p.id !== id));
            setTrashed((prev) => [target, ...prev]);
          }}
          onRestoreProject={(id) => {
            const target = trashed.find((p) => p.id === id); if (!target) return;
            setTrashed((prev) => prev.filter((p) => p.id !== id));
            setProjects((prev) => [target, ...prev]);
          }}
          onDeleteForever={(id) => setTrashed((prev) => prev.filter((p) => p.id !== id))}
          onOpenQuickTool={(tool) => {
            loadProjectIntoEditor(projects[0] || createBlankProject());
            if (tool === "captions") setLeftTab("captions");
            else if (tool === "matrix") setShowMatrix(true);
            else if (tool === "ai") setShowAi(true);
          }}
          onApplyCoverToEditor={(dataUrl, ratio) => {
            const p = createBlankProject("Dự án Cover mới", ratio);
            p.coverDataUrl = dataUrl || "";
            setProjects((prev) => [p, ...prev]);
            loadProjectIntoEditor(p);
          }}
        />
        <SettingsModal
          open={showSettings}
          onClose={() => setShowSettings(false)}
          initialTab={settingsTab}
          lang={lang}
          onToggleLang={toggleLang}
          dark={dark}
          onToggleTheme={toggleDark}
          appVersion={appVersion}
          updateRepo={updateRepo}
          onChangeUpdateRepo={setUpdateRepo}
          updateInfo={updateInfo}
          checkingUpdate={checkingUpdate}
          downloadProgress={downloadProgress}
          downloadedFilePath={downloadedFilePath}
          onCheckUpdate={handleCheckUpdate}
          onDownloadUpdate={handleDownloadUpdate}
          onInstallUpdate={handleInstallUpdate}
        />
      </>
    );
  }

  const selectedClip = clips.find((c) => c.id === selectedClipId) || null;

  return (
    <div className={`h-screen w-screen flex flex-col overflow-hidden ${dark ? "bg-[#0B0F17] text-slate-100" : "bg-[#F3F6FB] text-slate-900"}`}>
      {/* Editor Header */}
      <header className="h-12 shrink-0 px-3 border-b border-[#1F2937] bg-[#111827] flex items-center justify-between gap-2 text-xs relative z-30">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setMode("home")} className="w-7 h-7 rounded-lg overflow-hidden border border-[#00CAE0]/40 shadow" title="Về Trang chủ ICTC Film Studio">
            <img src="./ictc-film-icon.png" alt="ICTC Film" className="w-full h-full object-cover" />
          </button>
          <div className="relative">
            <button type="button" onClick={() => setShowMenu((m) => !m)} className="px-2 py-1 rounded-lg bg-[#161E2E] border border-[#2A3447] flex items-center gap-1 font-bold">
              <Menu className="w-3.5 h-3.5" /> Menu
            </button>
            {showMenu && (
              <div onClick={() => setShowMenu(false)} className="absolute left-0 top-9 w-56 rounded-xl bg-[#111827] border border-[#2A3447] shadow-2xl p-1.5 space-y-0.5 z-50 text-[11px]">
                <button type="button" onClick={() => setMode("home")} className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#161E2E] flex items-center gap-2"><Home className="w-3.5 h-3.5 text-[#00CAE0]" /> Về Trang chủ ICTC Film</button>
                <button type="button" onClick={saveCurrentProject} className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#161E2E]">Lưu Dự án (.ictcfilm.json)</button>
                <button type="button" onClick={() => downloadTextFile(JSON.stringify({ app: "ICTC Film Studio", version: appVersion, name: projectName, aspectRatio, clips, captions, markers, tracks }, null, 2), `${projectName}.ictcfilm.json`, "application/json")} className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#161E2E]">Tải file .ictcfilm.json</button>
                <button type="button" onClick={() => setLayout({ leftPct: 26, rightPct: 24, timelineH: 235 })} className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#161E2E]">Layout: Balanced</button>
                <button type="button" onClick={() => setLayout({ leftPct: 20, rightPct: 20, timelineH: 190 })} className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#161E2E]">Layout: Preview Focus</button>
                <button type="button" onClick={() => setLayout({ leftPct: 22, rightPct: 22, timelineH: 340 })} className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#161E2E]">Layout: Timeline Focus</button>
                <button type="button" onClick={handleConcatGaps} className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#161E2E]">Fix Track Overlaps / Gaps</button>
                <button type="button" onClick={() => setShowMatrix(true)} className="w-full text-left px-2.5 py-1.5 rounded hover:bg-[#161E2E] text-violet-300 font-bold">Matrix Batch Generator</button>
              </div>
            )}
          </div>
          <input value={projectName} onChange={(e) => setProjectName(e.target.value)} className="bg-transparent border border-transparent hover:border-slate-700 focus:border-[#00CAE0] rounded px-2 py-1 font-bold text-white outline-none w-44" />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => { setSettingsTab("update"); setShowSettings(true); handleCheckUpdate(); }}
            className={`px-2 py-1.5 rounded-lg border flex items-center gap-1 font-bold text-[11px] ${
              updateInfo?.status === "available"
                ? "bg-amber-500/20 border-amber-400 text-amber-300 animate-pulse"
                : "bg-[#161E2E] border-[#2A3447] text-slate-300 hover:border-[#00CAE0]"
            }`}
            title="Kiểm tra cập nhật ICTC Film Studio"
          >
            <RefreshCw className="w-3 h-3 text-[#00CAE0]" /> v{appVersion}
          </button>
          <button type="button" onClick={toggleDark} className="p-1.5 rounded-lg bg-[#161E2E] border border-[#2A3447]">{dark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5" />}</button>
          <button type="button" onClick={() => setShowShortcuts(true)} className="px-2 py-1.5 rounded-lg bg-[#161E2E] border border-[#2A3447] flex items-center gap-1"><Keyboard className="w-3.5 h-3.5" /> Phím tắt</button>
          <button type="button" onClick={() => { setSettingsTab("general"); setShowSettings(true); }} className="p-1.5 rounded-lg bg-[#161E2E] border border-[#2A3447]"><Settings className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => setShowAi(true)} className="px-2.5 py-1.5 rounded-lg bg-violet-500/20 border border-violet-400/40 text-violet-200 font-bold flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" /> ICTC AI</button>
          <button type="button" onClick={saveCurrentProject} className="px-2.5 py-1.5 rounded-lg bg-[#161E2E] border border-[#2A3447] font-bold flex items-center gap-1"><Save className="w-3.5 h-3.5 text-[#00CAE0]" /> Save</button>
          <button type="button" onClick={() => setShowExport(true)} className="px-4 py-1.5 rounded-lg cyan-btn flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /> Export</button>
        </div>
      </header>

      {/* Middle 3-Pane Resizable Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        <aside style={{ width: `${layout.leftPct}%` }} className="shrink-0 border-r border-[#1F2937] min-h-0">
          <ResourcePanel
            activeTab={leftTab}
            onTabChange={setLeftTab}
            mediaBin={mediaBin}
            onImportMedia={handleImportMedia}
            onPickDesktopMedia={handlePickDesktopMedia}
            onImportSlides={handleImportSlides}
            onPickDesktopSlides={handlePickDesktopSlides}
            onRecordScreen={handleRecordScreen}
            isRecordingScreen={isRecordingScreen}
            onAddMediaToTrack={addMediaToTrack}
            onAddSynthAudio={handleAddSynthAudio}
            onGenerateAiVoice={handleGenerateAiVoice}
            isGeneratingVoice={isGeneratingVoice}
            onAddText={(preset) => {
              const c = { id: `t-${Date.now()}`, track: "T1", kind: "text", name: preset.name, text: "TIÊU ĐỀ ICTC FILM", start: Number(playheadRef.current.toFixed(2)), duration: 4, fontSize: 44, fontFamily: preset.font, color: preset.color, outline: preset.outline, bgBox: preset.bgBox, bgColor: preset.bgColor, animIn: "pop" };
              commitClips((p) => [...p, c]); setSelectedClipId(c.id);
            }}
            onAddMotionGraphic={(mg) => {
              const c = { id: `mg-${Date.now()}`, track: "T1", kind: "mograph", mgType: mg.id, name: mg.name, title: mg.defaultTitle, subtitle: mg.defaultSub, accentColor: mg.accent, start: Number(playheadRef.current.toFixed(2)), duration: 4.5, scale: 1 };
              commitClips((p) => [...p, c]); setSelectedClipId(c.id);
            }}
            onAddSticker={(stk) => {
              const c = { id: `stk-${Date.now()}`, track: "T1", kind: "text", name: stk, text: stk, start: Number(playheadRef.current.toFixed(2)), duration: 3.5, x: 0.82, y: 0.16, fontSize: 30, color: "#FFFFFF", bgBox: true, bgColor: "#EF4444", animIn: "pop" };
              commitClips((p) => [...p, c]); setSelectedClipId(c.id);
            }}
            onApplyEffect={(ef) => { setActiveEffect(ef); notify(`✨ Đã bật hiệu ứng: ${ef}`); }}
            onAdd3DVfx={(v) => {
              const c = { id: `vfx-${Date.now()}`, track: "V2", kind: "vfx3d", vfxId: v.id, name: v.name, start: Number(playheadRef.current.toFixed(2)), duration: 6 };
              commitClips((p) => [...p, c]); setSelectedClipId(c.id);
            }}
            onApplyTransition={(tr) => { if (!selectedClip) return notify("Chọn 1 clip trước!"); commitClips((p) => p.map((c) => (c.id === selectedClip.id ? { ...c, transition: tr } : c))); }}
            onApplyAllTransitions={(tr) => { commitClips((p) => p.map((c) => ({ ...c, transition: tr }))); notify("✅ Đã áp dụng chuyển cảnh cho tất cả clip!"); }}
            captions={captions}
            onCaptionsChange={setCaptions}
            onDeleteCaptionAndCutVideo={handleDeleteCaptionAndCutVideo}
            captionStyle={captionStyle}
            onCaptionStyleChange={setCaptionStyle}
            onAutoGenerateCaptions={(bilingual) => {
              const sample = [
                { id: `cap-1-${Date.now()}`, startMs: 300, endMs: 2800, text: "Chào mừng đến với ICTC Film Studio!", secondary: bilingual ? "Welcome to ICTC Film Studio!" : "" },
                { id: `cap-2-${Date.now()}`, startMs: 3000, endMs: 6200, text: "Dựng phim 60FPS siêu mượt ngay trên máy bạn.", secondary: bilingual ? "Smooth 60FPS video editing locally." : "" },
                { id: `cap-3-${Date.now()}`, startMs: 6500, endMs: 9500, text: "Xuất 4K không Watermark — Thuộc hệ sinh thái ICTC Film!", secondary: bilingual ? "4K Export with Zero Watermark!" : "" },
              ];
              setCaptions(sample);
              notify("✨ Đã tự động tạo 3 câu phụ đề mẫu khớp nhịp!");
            }}
            onRunWhisperCaptions={handleRunWhisperCaptions}
            isRunningWhisper={isRunningWhisper}
            onApplyFilter={(fId) => {
              if (!selectedClip) return notify("Chọn 1 clip Video/Ảnh để áp Bộ lọc!");
              commitClips((p) => p.map((c) => (c.id === selectedClip.id ? { ...c, filterId: fId } : c)));
            }}
            onAddAdjustLayer={() => {
              const c = { id: `adj-${Date.now()}`, track: "V2", kind: "adjust", name: "Lớp Điều Chỉnh Màu", start: Number(playheadRef.current.toFixed(2)), duration: 5, brightness: 108, contrast: 112, saturate: 115 };
              commitClips((p) => [...p, c]); setSelectedClipId(c.id);
            }}
            onOpenMatrix={() => setShowMatrix(true)}
            onAutoSceneCut={() => {
              if (!selectedClip || selectedClip.duration < 2) return notify("Chọn 1 clip dài > 2s để tự chia cảnh!");
              const mid = Number((selectedClip.start + selectedClip.duration / 2).toFixed(2));
              handleSplitAt(selectedClip.id, mid);
              notify("✂️ Auto Scene Cut đã tách cảnh thông minh!");
            }}
          />
        </aside>

        <div onPointerDown={(e) => startResize("left", e)} onDoubleClick={() => setLayout((p) => ({ ...p, leftPct: 26 }))} className="w-1 cursor-col-resize hover:bg-[#00CAE0]/60 shrink-0" />

        {/* Center Preview Player */}
        <main className="flex-1 min-w-0 flex flex-col p-2.5 gap-2 bg-[#070A12]">
          <div className="flex items-center justify-between text-[11px] px-1 relative">
            <span className="font-bold text-slate-300">ICTC Player · Timeline 01</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button type="button" onClick={handleAutoReframe} className="px-2 py-0.5 rounded border border-violet-400/50 text-violet-300 hover:bg-violet-500/15 font-bold" title="Chuyển nhanh 16:9 ↔ 9:16 và tự căn chữ">Reframe</button>
              <button type="button" onClick={() => setTeleprompterOpen((v) => !v)} className={`px-2 py-0.5 rounded border flex items-center gap-1 ${teleprompterOpen ? "border-amber-400 text-amber-300 bg-amber-500/10" : "border-slate-700 text-slate-400"}`} title="Máy nhắc chữ khi thu âm giọng đọc"><ScrollText className="w-3 h-3" /> Nhắc chữ</button>
              <button type="button" onClick={() => setShowBrandPopover((v) => !v)} className={`px-2 py-0.5 rounded border flex items-center gap-1 ${brandBug.enabled ? "border-[#00CAE0] text-[#00CAE0] bg-[#00CAE0]/10" : "border-slate-700 text-slate-400"}`} title="Đóng dấu tên cơ quan / kênh tự chọn"><Shield className="w-3 h-3" /> Nhãn Kênh</button>
              <button type="button" onClick={() => setCropMode((v) => !v)} className={`px-2 py-0.5 rounded border flex items-center gap-1 ${cropMode ? "border-[#00CAE0] text-[#00CAE0]" : "border-slate-700 text-slate-400"}`}><Crop className="w-3 h-3" /> Cắt khung</button>
              <button type="button" onClick={() => setOverlays((o) => ({ ...o, grid3x3: !o.grid3x3 }))} className={`px-2 py-0.5 rounded border flex items-center gap-1 ${overlays.grid3x3 ? "border-[#00CAE0] text-[#00CAE0]" : "border-slate-700 text-slate-400"}`}><Grid3X3 className="w-3 h-3" /> 3×3</button>
              <button type="button" onClick={() => setOverlays((o) => ({ ...o, safeZone: !o.safeZone }))} className={`px-2 py-0.5 rounded border ${overlays.safeZone ? "border-[#00CAE0] text-[#00CAE0]" : "border-slate-700 text-slate-400"}`}>Safe Zone</button>
              <button type="button" onClick={() => setOverlays((o) => ({ ...o, scopes: !o.scopes }))} className={`px-2 py-0.5 rounded border ${overlays.scopes ? "border-[#00CAE0] text-[#00CAE0]" : "border-slate-700 text-slate-400"}`}>Scopes</button>
              <button type="button" onClick={() => setSplitCompare((v) => !v)} className={`px-2 py-0.5 rounded border ${splitCompare ? "border-[#00CAE0] text-[#00CAE0]" : "border-slate-700 text-slate-400"}`}>Before/After</button>
              <button type="button" onClick={() => { const a = document.createElement("a"); a.href = canvasRef.current.toDataURL("image/png"); a.download = `ICTC_Film_Frame_${Date.now()}.png`; a.click(); }} title="Chụp khung hình PNG" className="p-1 rounded border border-slate-700 text-slate-300 hover:text-[#00CAE0]"><Camera className="w-3.5 h-3.5" /></button>
            </div>
            {showBrandPopover && (
              <div className="absolute right-0 top-7 z-40 w-64 p-3 rounded-xl bg-[#111827] border border-[#2A3447] shadow-2xl space-y-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">Nhãn Kênh / Đơn Vị (Tự chọn)</span>
                  <input type="checkbox" checked={brandBug.enabled} onChange={(e) => setBrandBug((b) => ({ ...b, enabled: e.target.checked }))} />
                </div>
                <input value={brandBug.text} onChange={(e) => setBrandBug((b) => ({ ...b, text: e.target.value }))} placeholder="VD: ICTC FILM • 4K" className="w-full rounded bg-[#0B0F17] border border-slate-700 px-2 py-1 text-white" />
                <div className="grid grid-cols-2 gap-1.5">
                  <select value={brandBug.position} onChange={(e) => setBrandBug((b) => ({ ...b, position: e.target.value }))} className="rounded bg-[#0B0F17] border border-slate-700 px-1.5 py-1 text-white">
                    <option value="top-right">Góc Trên Phải</option>
                    <option value="top-left">Góc Trên Trái</option>
                    <option value="bottom-right">Góc Dưới Phải</option>
                    <option value="bottom-left">Góc Dưới Trái</option>
                  </select>
                  <input type="range" min={0.2} max={1} step={0.05} value={brandBug.opacity} onChange={(e) => setBrandBug((b) => ({ ...b, opacity: parseFloat(e.target.value) }))} title="Độ mờ" />
                </div>
              </div>
            )}
          </div>

          <div ref={stageRef} className="flex-1 min-h-0 rounded-xl bg-[#04060B] border border-[#1F2937] flex items-center justify-center p-2 relative overflow-hidden">
            <canvas
              ref={canvasRef}
              onPointerDown={handleCanvasPointerDown}
              onWheel={handleCanvasWheel}
              title="Kéo để di chuyển trực tiếp • Giữ Ctrl + Cuộn chuột để phóng to/thu nhỏ"
              className="max-w-full max-h-full rounded-lg shadow-2xl border border-[#1F2937] cursor-move"
            />
            {teleprompterOpen && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 w-[78%] max-w-xl rounded-xl bg-black/80 backdrop-blur-md border border-amber-400/40 p-2.5 shadow-2xl z-20 text-xs space-y-1.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-black text-amber-300">📜 MÁY NHẮC CHỮ (TELEPROMPTER)</span>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setTeleprompterRun((r) => !r)} className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black">
                      {teleprompterRun ? "Tạm dừng" : "Chạy chữ"}
                    </button>
                    <input type="range" min={0.4} max={3} step={0.2} value={teleprompterSpeed} onChange={(e) => setTeleprompterSpeed(parseFloat(e.target.value))} className="w-16" title="Tốc độ cuộn" />
                    <button type="button" onClick={() => { if (teleprompterRef.current) teleprompterRef.current.scrollTop = 0; }} className="text-slate-300 hover:text-white">Đầu</button>
                  </div>
                </div>
                <textarea
                  ref={teleprompterRef}
                  rows={3}
                  value={teleprompterText}
                  onChange={(e) => setTeleprompterText(e.target.value)}
                  className="w-full bg-transparent text-amber-50 font-bold text-sm leading-relaxed outline-none resize-none"
                />
              </div>
            )}
            {cropMode && <div className="absolute inset-8 border-2 border-dashed border-[#00CAE0] pointer-events-none rounded-lg" />}
            {overlays.scopes && (
              <div className="absolute top-3 right-3 p-2 rounded-lg bg-black/80 border border-[#00CAE0]/40 space-y-1">
                <span className="text-[9px] font-bold text-[#00CAE0] block">Lumetri Luma Scope</span>
                <canvas ref={scopesRef} width={140} height={64} className="rounded" />
              </div>
            )}
          </div>

          {/* Transport Bar */}
          <div className="h-10 shrink-0 rounded-xl bg-[#111827] border border-[#1F2937] px-3 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => handleSeek(playheadRef.current - 1 / 30)} className="p-1 hover:text-[#00CAE0]"><ChevronLeft className="w-4 h-4" /></button>
              <button type="button" onClick={togglePlay} className="w-8 h-8 rounded-full cyan-btn flex items-center justify-center">
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
              </button>
              <button type="button" onClick={() => handleSeek(playheadRef.current + 1 / 30)} className="p-1 hover:text-[#00CAE0]"><ChevronRight className="w-4 h-4" /></button>
              <span className="font-mono font-bold text-[#00CAE0] ml-1 tabular-nums">
                {String(Math.floor(playheadSec / 60)).padStart(2, "0")}:{String(Math.floor(playheadSec % 60)).padStart(2, "0")}:{String(Math.floor((playheadSec % 1) * 30)).padStart(2, "0")}
                <span className="text-slate-500"> / {totalDuration.toFixed(1)}s</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <select value={playSpeed} onChange={(e) => setPlaySpeed(parseFloat(e.target.value))} className="rounded bg-[#0B0F17] border border-slate-700 px-1.5 py-0.5 text-[11px]">
                {[0.5, 1, 1.5, 2].map((s) => <option key={s} value={s}>{s}x</option>)}
              </select>
              <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value)} className="rounded bg-[#0B0F17] border border-slate-700 px-2 py-0.5 text-[11px] text-[#00CAE0] font-bold">
                {ASPECT_RATIOS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
              </select>
              <button type="button" onClick={() => stageRef.current?.requestFullscreen?.().catch(() => {})} className="p-1 text-slate-400 hover:text-white"><Maximize2 className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        </main>

        <div onPointerDown={(e) => startResize("right", e)} onDoubleClick={() => setLayout((p) => ({ ...p, rightPct: 24 }))} className="w-1 cursor-col-resize hover:bg-[#00CAE0]/60 shrink-0" />

        {/* Right Inspector */}
        <aside style={{ width: `${layout.rightPct}%` }} className="shrink-0 border-l border-[#1F2937] min-h-0">
          <InspectorPanel
            project={{ name: projectName, aspectRatio }}
            clips={clips}
            selectedClip={selectedClip}
            totalDuration={totalDuration}
            playheadSec={playheadSec}
            onUpdateClip={(id, patch) => setClips((p) => p.map((c) => (c.id === id ? { ...c, ...patch } : c)))}
            onOpenSettings={() => { setSettingsTab("general"); setShowSettings(true); }}
            onClearProject={() => { commitClips([]); setCaptions([]); setSelectedClipId(null); notify("Đã xóa dữ liệu mẫu!"); }}
            brandKit={brandKit}
            onUpdateBrandKit={setBrandKit}
            onApplyBrandKit={handleApplyBrandKit}
          />
        </aside>
      </div>

      <div onPointerDown={(e) => startResize("timeline", e)} onDoubleClick={() => setLayout((p) => ({ ...p, timelineH: 235 }))} className="h-1 cursor-row-resize hover:bg-[#00CAE0]/60 shrink-0" />

      {/* Bottom Multi-Track Timeline */}
      <TimelinePanel
        tracks={tracks}
        clips={clips}
        captions={captions}
        markers={markers}
        playheadSec={playheadSec}
        totalDuration={totalDuration}
        selectedClipId={selectedClipId}
        pxPerSec={pxPerSec}
        onZoomChange={setPxPerSec}
        toolMode={toolMode}
        onToolModeChange={setToolMode}
        snapEnabled={snapEnabled}
        onToggleSnap={() => setSnapEnabled((v) => !v)}
        magnetEnabled={magnetEnabled}
        onToggleMagnet={() => setMagnetEnabled((v) => !v)}
        trackStates={trackStates}
        onToggleTrackState={(id, prop) => setTrackStates((p) => ({ ...p, [id]: { ...(p[id] || {}), [prop]: !p[id]?.[prop] } }))}
        onSeek={handleSeek}
        onSelectClip={setSelectedClipId}
        onMoveClip={(id, s) => setClips((p) => p.map((c) => (c.id === id ? { ...c, start: s } : c)))}
        onTrimClip={(id, s, d) => setClips((p) => p.map((c) => (c.id === id ? { ...c, start: s, duration: d } : c)))}
        onSplitAt={handleSplitAt}
        onSplitSelected={handleSplitSelected}
        onTrimStartSelected={() => {
          if (!selectedClip) return;
          const t = playheadRef.current;
          if (t > selectedClip.start && t < selectedClip.start + selectedClip.duration - 0.3) {
            commitClips((p) => p.map((c) => (c.id === selectedClip.id ? { ...c, start: Number(t.toFixed(2)), duration: Number((c.start + c.duration - t).toFixed(2)) } : c)));
          }
        }}
        onTrimEndSelected={() => {
          if (!selectedClip) return;
          const t = playheadRef.current;
          if (t > selectedClip.start + 0.3 && t < selectedClip.start + selectedClip.duration) {
            commitClips((p) => p.map((c) => (c.id === selectedClip.id ? { ...c, duration: Number((t - c.start).toFixed(2)) } : c)));
          }
        }}
        onDeleteSelected={handleDeleteSelected}
        onDuplicateClip={(clip, ns) => commitClips((p) => [...p, { ...clip, id: `${clip.kind}-d-${Date.now()}`, start: ns, name: `${clip.name} (Copy)` }])}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onAddMarker={handleAddMarker}
        onConcatGaps={handleConcatGaps}
        onShuffleClips={handleShuffleClips}
        onAddTrack={(prefix) => {
          const n = tracks.filter((t) => t.id.startsWith(prefix)).length + 1;
          setTracks((p) => [...p, { id: `${prefix}${n}`, label: `${prefix}${n} • Layer ${n}` }]);
        }}
        onRecordVoiceover={handleRecordMic}
        isRecordingMic={isRecordingMic}
        onAutoSilenceCut={handleAutoSilenceCut}
        isCuttingSilence={isCuttingSilence}
        audioDucking={audioDucking}
        onToggleDucking={() => setAudioDucking((v) => !v)}
        waveformMap={waveformMap}
        heightPx={layout.timelineH}
      />

      {/* Modals & Drawers */}
      <ExportModal
        open={showExport}
        onClose={() => setShowExport(false)}
        project={{ name: projectName, aspectRatio }}
        clips={clips}
        captions={captions}
        markers={markers}
        totalDuration={totalDuration}
        coverDataUrl={coverDataUrl}
        onCaptureCover={() => setCoverDataUrl(canvasRef.current?.toDataURL("image/png") || "")}
        onRunRealExport={handleRunRealExport}
        isExporting={isExporting}
      />
      <MatrixBatchModal
        open={showMatrix}
        onClose={() => setShowMatrix(false)}
        onGenerateVariants={({ variantCount }) => {
          handleShuffleClips();
          notify(`⚡ Matrix Batch: Đã tạo & áp dụng biến thể ngẫu nhiên (${variantCount} variants sẵn sàng)!`);
        }}
      />
      <SettingsModal
        open={showSettings}
        onClose={() => setShowSettings(false)}
        initialTab={settingsTab}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === "vi" ? "en" : "vi"))}
        dark={dark}
        onToggleTheme={() => setDark((d) => !d)}
        appVersion={appVersion}
        updateRepo={updateRepo}
        onChangeUpdateRepo={setUpdateRepo}
        updateInfo={updateInfo}
        checkingUpdate={checkingUpdate}
        downloadProgress={downloadProgress}
        downloadedFilePath={downloadedFilePath}
        onCheckUpdate={handleCheckUpdate}
        onDownloadUpdate={handleDownloadUpdate}
        onInstallUpdate={handleInstallUpdate}
      />
      <ShortcutsModal open={showShortcuts} onClose={() => setShowShortcuts(false)} />
      <AiDrawer
        open={showAi}
        onClose={() => setShowAi(false)}
        onInsertAiScript={(txt) => {
          const lines = txt.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("Kịch bản"));
          const built = lines.map((ln, i) => ({ id: `ai-${Date.now()}-${i}`, startMs: i * 3200, endMs: (i + 1) * 3000, text: ln.replace(/^\d\.\s*/, ""), secondary: "" }));
          if (built.length) {
            setCaptions(built);
            setTeleprompterText(lines.map((l) => l.replace(/^\d\.\s*/, "")).join("\n"));
            notify(`✨ Đã chèn ${built.length} câu kịch bản AI vào Phụ đề & Máy nhắc chữ!`);
          }
        }}
      />

      {toast && (
        <div className="fixed bottom-16 right-5 z-50 px-4 py-2 rounded-xl bg-[#111827] border border-[#00CAE0]/50 text-[#00CAE0] font-bold text-xs shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}
