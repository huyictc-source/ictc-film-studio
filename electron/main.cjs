const { app, BrowserWindow, shell, session, Menu, ipcMain, dialog, protocol, net } = require("electron");
const path = require("path");
const fs = require("fs");
const os = require("os");
const https = require("https");
const crypto = require("crypto");
const { pathToFileURL } = require("url");
const { spawn } = require("child_process");

// Register custom scheme for persistent local media playback across app restarts
protocol.registerSchemesAsPrivileged([
  { scheme: "ictc-media", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

// Enable hardware acceleration and WebGL/WebCodecs features for smooth 60fps 4K editing
app.commandLine.appendSwitch("enable-gpu-rasterization");
app.commandLine.appendSwitch("enable-zero-copy");
app.commandLine.appendSwitch("ignore-gpu-blocklist");

const DEFAULT_UPDATE_REPO = "huyictc-source/ictc-film-studio";
let mainWindow = null;
const allowedMediaPaths = new Set();

function resolveFfmpegPath() {
  const candidates = [
    path.join(process.resourcesPath || "", "bin", "ffmpeg.exe"),
    path.join(__dirname, "..", "resources", "bin", "ffmpeg.exe"),
  ];
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return "ffmpeg";
}

function getVaultPath() {
  return path.join(app.getPath("userData"), "ictc_vault_v2.json");
}

function registerAllowedMediaPath(filePath) {
  if (typeof filePath === "string" && filePath.trim()) {
    allowedMediaPaths.add(path.resolve(filePath));
  }
}

function hydrateAllowedPathsFromVault() {
  try {
    const vp = getVaultPath();
    if (!fs.existsSync(vp)) return;
    const data = JSON.parse(fs.readFileSync(vp, "utf8"));
    const allProjs = [...(data.projects || []), ...(data.trashed || [])];
    for (const p of allProjs) {
      for (const c of p.clips || []) {
        if (c.diskPath) registerAllowedMediaPath(c.diskPath);
      }
      for (const m of p.mediaBin || []) {
        if (m.diskPath) registerAllowedMediaPath(m.diskPath);
      }
    }
  } catch {}
}

function parseSemver(v = "0.0.0") {
  const clean = String(v).replace(/^[^0-9]*/, "").split("-")[0];
  const parts = clean.split(".").map((n) => parseInt(n, 10) || 0);
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

function isNewerVersion(latest, current) {
  const a = parseSemver(latest);
  const b = parseSemver(current);
  for (let i = 0; i < 3; i++) {
    if (a[i] > b[i]) return true;
    if (a[i] < b[i]) return false;
  }
  return false;
}

function extractExpectedSha256(releaseNotes = "") {
  const m = String(releaseNotes).match(/SHA256[:\s]+([a-fA-F0-9]{64})/);
  return m ? m[1].toLowerCase() : "";
}

function computeFileSha256(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    const stream = fs.createReadStream(filePath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("end", () => resolve(hash.digest("hex")));
    stream.on("error", reject);
  });
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          "User-Agent": `ICTC-Film-Studio/${app.getVersion()}`,
          Accept: "application/vnd.github+json",
        },
        timeout: 12000,
      },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return fetchJson(res.headers.location).then(resolve, reject);
        }
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => (body += chunk));
        res.on("end", () => {
          if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode}`));
          try { resolve(JSON.parse(body)); } catch (err) { reject(err); }
        });
      }
    );
    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("Request timeout")); });
  });
}

async function checkGitHubRelease(repo = DEFAULT_UPDATE_REPO) {
  const currentVersion = app.getVersion();
  const cleanRepo = String(repo || DEFAULT_UPDATE_REPO).trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\/+$/, "");
  try {
    const data = await fetchJson(`https://api.github.com/repos/${cleanRepo}/releases/latest`);
    const latestTag = data.tag_name || data.name || currentVersion;
    const latestVersion = String(latestTag).replace(/^v/i, "");
    const assets = Array.isArray(data.assets) ? data.assets : [];
    const exeAsset =
      assets.find((a) => /ICTC.*Film.*Studio.*\.exe$/i.test(a.name)) ||
      assets.find((a) => /Setup.*\.exe$/i.test(a.name)) ||
      assets.find((a) => /\.exe$/i.test(a.name)) ||
      null;

    const available = isNewerVersion(latestVersion, currentVersion);
    const notes = data.body || "Bản cập nhật mới từ hệ sinh thái ICTC Film.";
    return {
      status: available ? "available" : "up-to-date",
      currentVersion,
      latestVersion,
      releaseName: data.name || `ICTC Film Studio v${latestVersion}`,
      releaseNotes: notes,
      expectedSha256: extractExpectedSha256(notes),
      downloadUrl: exeAsset ? exeAsset.browser_download_url : data.html_url,
      assetName: exeAsset ? exeAsset.name : `ICTC_Film_Studio_Setup_v${latestVersion}.exe`,
      assetSize: exeAsset ? exeAsset.size : 0,
      htmlUrl: data.html_url || `https://github.com/${cleanRepo}/releases`,
      publishedAt: data.published_at || "",
      repo: cleanRepo,
    };
  } catch (err) {
    return {
      status: "error",
      currentVersion,
      latestVersion: currentVersion,
      error: err.message || "Không thể kết nối máy chủ cập nhật",
      htmlUrl: `https://github.com/${cleanRepo}/releases`,
      repo: cleanRepo,
    };
  }
}

function downloadFileWithProgress(url, destPath, onProgress) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { headers: { "User-Agent": `ICTC-Film-Studio/${app.getVersion()}` }, timeout: 30000 },
      (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return downloadFileWithProgress(res.headers.location, destPath, onProgress).then(resolve, reject);
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`Tải xuống thất bại (HTTP ${res.statusCode})`));
        }
        const totalBytes = parseInt(res.headers["content-length"] || "0", 10);
        let transferred = 0;
        const out = fs.createWriteStream(destPath);
        res.on("data", (chunk) => {
          transferred += chunk.length;
          if (onProgress) {
            onProgress({
              percent: totalBytes > 0 ? Math.min(100, Math.round((transferred / totalBytes) * 100)) : 0,
              transferredMB: Number((transferred / (1024 * 1024)).toFixed(2)),
              totalMB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
            });
          }
        });
        res.pipe(out);
        out.on("finish", () => out.close(() => resolve(destPath)));
        out.on("error", (err) => { fs.unlink(destPath, () => {}); reject(err); });
      }
    );
    req.on("error", reject);
  });
}

function registerIpcHandlers() {
  ipcMain.handle("ictc:get-app-info", () => ({
    name: "ICTC Film Studio",
    version: app.getVersion(),
    platform: process.platform,
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    defaultRepo: DEFAULT_UPDATE_REPO,
    ffmpegBundled: resolveFfmpegPath() !== "ffmpeg",
  }));

  // v2.5: Persistent Disk Project Vault (no 5MB localStorage ceiling)
  ipcMain.handle("ictc:load-vault-projects", () => {
    try {
      const vp = getVaultPath();
      if (!fs.existsSync(vp)) return null;
      const data = JSON.parse(fs.readFileSync(vp, "utf8"));
      hydrateAllowedPathsFromVault();
      return data;
    } catch {
      return null;
    }
  });

  ipcMain.handle("ictc:save-vault-projects", (_evt, payload) => {
    try {
      const vp = getVaultPath();
      fs.writeFileSync(vp, JSON.stringify(payload, null, 2), "utf8");
      hydrateAllowedPathsFromVault();
      return { ok: true, path: vp };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  // v2.5: Native Persistent Media Picker (returns ictc-media:// URLs that survive app restarts)
  ipcMain.handle("ictc:pick-media-files", async (_evt, { imagesOnly = false } = {}) => {
    const filters = imagesOnly
      ? [{ name: "Slide / Hình ảnh", extensions: ["png", "jpg", "jpeg", "webp", "bmp"] }]
      : [
          { name: "Tất cả Media (Video/Ảnh/Âm thanh)", extensions: ["mp4", "webm", "mov", "mkv", "avi", "mp3", "wav", "m4a", "ogg", "png", "jpg", "jpeg", "webp"] },
        ];
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: imagesOnly ? "Chọn ảnh Slide — ICTC Film Studio" : "Nhập Media vào dự án — ICTC Film Studio",
      properties: ["openFile", "multiSelections"],
      filters,
    });
    if (canceled || !filePaths.length) return [];
    return filePaths.map((fp) => {
      const resolved = path.resolve(fp);
      registerAllowedMediaPath(resolved);
      const ext = path.extname(resolved).toLowerCase();
      const isVid = [".mp4", ".webm", ".mov", ".mkv", ".avi"].includes(ext);
      const isAud = [".mp3", ".wav", ".m4a", ".ogg"].includes(ext);
      return {
        diskPath: resolved,
        name: path.basename(resolved),
        kind: isVid ? "video" : isAud ? "audio" : "image",
        mediaUrl: `ictc-media://local?path=${encodeURIComponent(resolved)}`,
      };
    });
  });

  ipcMain.handle("ictc:check-update", async (_evt, repo) => checkGitHubRelease(repo || DEFAULT_UPDATE_REPO));

  // v2.5: Verified Auto-Update Download with SHA-256 Checksum Integrity Check
  ipcMain.handle("ictc:download-update", async (evt, { url, fileName, expectedSha256 = "" }) => {
    if (!url || !/^https:\/\/(github\.com|objects\.githubusercontent\.com|release-assets\.githubusercontent\.com)\//i.test(url)) {
      return { ok: false, error: "Chỉ cho phép tải bản cập nhật từ máy chủ GitHub chính thức." };
    }
    const safeName = String(fileName || `ICTC_Film_Studio_Update_${Date.now()}.exe`).replace(/[<>:"/\\|?*]+/g, "_");
    const destPath = path.join(app.getPath("downloads"), safeName);
    try {
      await downloadFileWithProgress(url, destPath, (progress) => {
        if (!evt.sender.isDestroyed()) evt.sender.send("ictc:update-progress", progress);
      });
      const actualSha256 = await computeFileSha256(destPath);
      if (expectedSha256 && actualSha256.toLowerCase() !== expectedSha256.toLowerCase()) {
        try { fs.unlinkSync(destPath); } catch {}
        return { ok: false, error: "Cảnh báo bảo mật: SHA-256 không khớp! Đã hủy file cài đặt." };
      }
      return { ok: true, filePath: destPath, sha256: actualSha256, shaVerified: Boolean(expectedSha256) };
    } catch (err) {
      return { ok: false, error: err.message || "Lỗi tải bản cập nhật" };
    }
  });

  ipcMain.handle("ictc:install-update", async (_evt, filePath) => {
    if (!filePath || !fs.existsSync(filePath)) {
      return { ok: false, error: "Không tìm thấy file cài đặt đã tải." };
    }
    const openErr = await shell.openPath(filePath);
    if (openErr) return { ok: false, error: openErr };
    setTimeout(() => app.quit(), 800);
    return { ok: true };
  });

  // v2.5: Bundled Portable FFmpeg MP4 Export (works on clean PCs without system FFmpeg)
  ipcMain.handle("ictc:transcode-mp4", async (_evt, { bytes, fileName, fps = 60, encoder = "libx264" }) => {
    const safeBase = String(fileName || `ICTC_Film_${Date.now()}`).replace(/\.[^.]+$/, "").replace(/[<>:"/\\|?*]+/g, "_");
    const { canceled, filePath: chosenPath } = await dialog.showSaveDialog(mainWindow, {
      title: "Lưu Video MP4 — ICTC Film Studio v2.5",
      defaultPath: path.join(app.getPath("videos") || app.getPath("downloads"), `${safeBase}.mp4`),
      filters: [{ name: "MP4 Video (H.264 + AAC)", extensions: ["mp4"] }],
    });
    if (canceled || !chosenPath) return { ok: false, canceled: true };

    const tmpIn = path.join(os.tmpdir(), `ictc_in_${Date.now()}.webm`);
    fs.writeFileSync(tmpIn, Buffer.from(bytes));
    const ffmpegBin = resolveFfmpegPath();

    const runFfmpeg = (enc) =>
      new Promise((resolve) => {
        const args = [
          "-y", "-i", tmpIn,
          "-c:v", enc,
          "-r", String(fps || 60),
          "-pix_fmt", "yuv420p",
          "-c:a", "aac", "-b:a", "192k",
          "-movflags", "+faststart",
          chosenPath,
        ];
        const child = spawn(ffmpegBin, args, { windowsHide: true });
        let stderr = "";
        child.stderr.on("data", (d) => (stderr += d.toString()));
        child.on("error", (err) => resolve({ ok: false, error: err.message }));
        child.on("close", (code) => resolve({ ok: code === 0, error: stderr.slice(-300) }));
      });

    let usedEncoder = encoder || "libx264";
    let res = await runFfmpeg(usedEncoder);
    if (!res.ok && usedEncoder !== "libx264") {
      usedEncoder = "libx264";
      res = await runFfmpeg("libx264");
    }
    try { fs.unlinkSync(tmpIn); } catch {}
    if (!res.ok) return { ok: false, error: `FFmpeg lỗi (${res.error || "không thể nén MP4"})` };
    shell.showItemInFolder(chosenPath);
    return { ok: true, filePath: chosenPath, usedEncoder };
  });

  // Vietnamese AI Voice Synthesis via local Python edge-tts
  ipcMain.handle("ictc:tts-vietnamese", async (_evt, { text, voice = "vi-VN-HoaiMyNeural", rate = "+0%" }) => {
    const cleanText = String(text || "").trim();
    if (!cleanText) return { ok: false, error: "Chưa nhập nội dung cần đọc." };
    const tmpOut = path.join(os.tmpdir(), `ictc_tts_${Date.now()}.mp3`);
    return new Promise((resolve) => {
      const child = spawn("python", ["-m", "edge_tts", "--voice", voice, "--rate", rate, "--text", cleanText, "--write-media", tmpOut], { windowsHide: true });
      let errOut = "";
      child.stderr.on("data", (d) => (errOut += d.toString()));
      child.on("error", (err) => resolve({ ok: false, fallbackWebSpeech: true, error: err.message }));
      child.on("close", (code) => {
        if (code !== 0 || !fs.existsSync(tmpOut)) {
          return resolve({ ok: false, fallbackWebSpeech: true, error: errOut.slice(-240) || "Chưa cài edge-tts (pip install edge-tts)" });
        }
        try {
          const b64 = fs.readFileSync(tmpOut).toString("base64");
          fs.unlinkSync(tmpOut);
          resolve({ ok: true, base64: b64, mime: "audio/mpeg" });
        } catch (e) {
          resolve({ ok: false, error: e.message });
        }
      });
    });
  });

  // Real Vietnamese Auto-Subtitles via local Python faster-whisper
  ipcMain.handle("ictc:whisper-transcribe", async (_evt, { bytes, diskPath = "", ext = "mp4", modelSize = "base" }) => {
    let mediaPath = "";
    let cleanup = false;
    if (diskPath && allowedMediaPaths.has(path.resolve(diskPath)) && fs.existsSync(diskPath)) {
      mediaPath = path.resolve(diskPath);
    } else if (bytes) {
      mediaPath = path.join(os.tmpdir(), `ictc_wh_${Date.now()}.${ext}`);
      fs.writeFileSync(mediaPath, Buffer.from(bytes));
      cleanup = true;
    } else {
      return { ok: false, error: "Không tìm thấy file media để nhận diện giọng nói." };
    }
    const pyCode = [
      "import sys, json",
      "from faster_whisper import WhisperModel",
      "model = WhisperModel(sys.argv[2], device='auto', compute_type='int8')",
      "segs, _ = model.transcribe(sys.argv[1], language='vi', vad_filter=True)",
      "out = [{'startMs': int(s.start*1000), 'endMs': int(s.end*1000), 'text': s.text.strip()} for s in segs if s.text.strip()]",
      "print(json.dumps(out, ensure_ascii=False))",
    ].join("\n");
    return new Promise((resolve) => {
      const child = spawn("python", ["-c", pyCode, mediaPath, modelSize], { windowsHide: true });
      let out = "", err = "";
      child.stdout.on("data", (d) => (out += d.toString()));
      child.stderr.on("data", (d) => (err += d.toString()));
      child.on("error", (e) => { if (cleanup) try { fs.unlinkSync(mediaPath); } catch {} resolve({ ok: false, error: e.message }); });
      child.on("close", (code) => {
        if (cleanup) try { fs.unlinkSync(mediaPath); } catch {}
        if (code !== 0) return resolve({ ok: false, error: err.slice(-260) || "Chưa cài faster-whisper (pip install faster-whisper)" });
        try {
          const parsed = JSON.parse(out.trim().split("\n").pop() || "[]");
          resolve({ ok: true, captions: parsed });
        } catch (e) {
          resolve({ ok: false, error: e.message });
        }
      });
    });
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1120,
    minHeight: 700,
    title: `ICTC Film Studio v${app.getVersion()} — Phần mềm dựng phim chuyên nghiệp`,
    backgroundColor: "#0B0F17",
    icon: path.join(__dirname, "../build/icon.ico"),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      backgroundThrottling: false,
    },
  });

  Menu.setApplicationMenu(null);

  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    const allowed = ["media", "microphone", "audioCapture", "fullscreen", "clipboard-read", "clipboard-sanitized-write"];
    callback(allowed.includes(permission));
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url);
      return { action: "deny" };
    }
    return { action: "allow" };
  });

  const isDev = !app.isPackaged && process.env.ICTC_DEV === "1";
  if (isDev) mainWindow.loadURL("http://localhost:5175");
  else mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));

  mainWindow.once("ready-to-show", () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  mainWindow.webContents.once("did-finish-load", () => {
    setTimeout(async () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      const res = await checkGitHubRelease(DEFAULT_UPDATE_REPO);
      if (res.status === "available" && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("ictc:update-available", res);
      }
    }, 6000);
  });

  mainWindow.on("closed", () => { mainWindow = null; });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    hydrateAllowedPathsFromVault();
    protocol.handle("ictc-media", (request) => {
      try {
        const u = new URL(request.url);
        const rawPath = u.searchParams.get("path") || "";
        const resolved = path.resolve(rawPath);
        if (!allowedMediaPaths.has(resolved) || !fs.existsSync(resolved)) {
          return new Response("Forbidden or Not Found", { status: 403 });
        }
        return net.fetch(pathToFileURL(resolved).toString());
      } catch {
        return new Response("Bad Request", { status: 400 });
      }
    });
    registerIpcHandlers();
    createWindow();
  });

  app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
}
