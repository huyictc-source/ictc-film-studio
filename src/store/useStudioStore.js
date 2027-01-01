// ICTC Film Studio v2.5 — Zustand Global Studio Store (Workspace, Brand Kit, Auto-Update, Overlays)
import { create } from "zustand";
import { ICTC_APP_META } from "../data/catalogs";

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export const useStudioStore = create((set) => ({
  lang: "vi",
  dark: true,
  appVersion: ICTC_APP_META.version,
  updateRepo: (() => {
    try { return localStorage.getItem("ictc_update_repo") || ICTC_APP_META.defaultUpdateRepo; }
    catch { return ICTC_APP_META.defaultUpdateRepo; }
  })(),
  updateInfo: null,
  checkingUpdate: false,
  downloadProgress: null,
  downloadedFilePath: "",
  downloadedSha256: "",

  layout: { leftPct: 26, rightPct: 24, timelineH: 235 },
  overlays: { grid3x3: false, safeZone: false, scopes: false },
  brandBug: { enabled: false, text: "ICTC FILM • 4K", position: "top-right", opacity: 0.78 },
  brandKit: readJson("ictc_brand_kit_v2", { orgName: "ICTC FILM STUDIO", accentColor: "#00CAE0" }),

  toggleLang: () => set((s) => ({ lang: s.lang === "vi" ? "en" : "vi" })),
  toggleDark: () => set((s) => ({ dark: !s.dark })),
  setAppVersion: (appVersion) => set({ appVersion }),
  setUpdateRepo: (updateRepo) => {
    try { localStorage.setItem("ictc_update_repo", updateRepo); } catch {}
    set({ updateRepo });
  },
  setUpdateInfo: (updateInfo) => set({ updateInfo }),
  setCheckingUpdate: (checkingUpdate) => set({ checkingUpdate }),
  setDownloadProgress: (downloadProgress) => set({ downloadProgress }),
  setDownloadedRelease: (downloadedFilePath, downloadedSha256 = "") => set({ downloadedFilePath, downloadedSha256 }),
  setLayout: (updater) => set((s) => ({ layout: typeof updater === "function" ? updater(s.layout) : updater })),
  setOverlays: (updater) => set((s) => ({ overlays: typeof updater === "function" ? updater(s.overlays) : updater })),
  setBrandBug: (updater) => set((s) => ({ brandBug: typeof updater === "function" ? updater(s.brandBug) : updater })),
  setBrandKit: (brandKit) => {
    try { localStorage.setItem("ictc_brand_kit_v2", JSON.stringify(brandKit)); } catch {}
    set({ brandKit });
  },
}));
