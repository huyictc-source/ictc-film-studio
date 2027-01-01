const { app, BrowserWindow, shell, session, Menu, ipcMain, dialog } = require("electron");
const path = require("path");
const fs = require("fs");
const os = require("os");
const https = require("https");
const { spawn } = require("child_process");

// Enable hardware acceleration and WebGL/WebCodecs features for smooth 60fps 4K editing
app.commandLine.appendSwitch("enable-gpu-rasterization");
app.commandLine.appendSwitch("enable-zero-copy");
app.commandLine.appendSwitch("ignore-gpu-blocklist");

const DEFAULT_UPDATE_REPO = "huyictc-source/ictc-film-studio";
let mainWindow = null;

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
          if (res.statusCode !== 200) {
            return reject(new Error(`HTTP ${res.statusCode}`));
          }
          try {
            resolve(JSON.parse(body));
          } catch (err) {
            reject(err);
          }
        });
      }
    );
    req.on("error", reject);
    req.on("timeout", () => {
      req.destroy();
      reject(new Error("Request timeout"));
    });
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
    return {
      status: available ? "available" : "up-to-date",
      currentVersion,
      latestVersion,
      releaseName: data.name || `ICTC Film Studio v${latestVersion}`,
      releaseNotes: data.body || "Bản cập nhật mới cải thiện hiệu năng, giao diện và tính năng dựng phim ICTC Film.",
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
      {
        headers: { "User-Agent": `ICTC-Film-Studio/${app.getVersion()}` },
        timeout: 30000,
      },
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
        out.on("error", (err) => {
          fs.unlink(destPath, () => {});
          reject(err);
        });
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
  }));

  ipcMain.handle("ictc:check-update", async (_evt, repo) => {
    return checkGitHubRelease(repo || DEFAULT_UPDATE_REPO);
  });

  ipcMain.handle("ictc:download-update", async (evt, { url, fileName }) => {
    if (!url || !/^https:\/\//i.test(url)) {
      return { ok: false, error: "Đường dẫn tải xuống không hợp lệ." };
    }
    const safeName = String(fileName || `ICTC_Film_Studio_Update_${Date.now()}.exe`).replace(/[<>:"/\\|?*]+/g, "_");
    const destPath = path.join(app.getPath("downloads"), safeName);
    try {
      await downloadFileWithProgress(url, destPath, (progress) => {
        if (!evt.sender.isDestroyed()) {
          evt.sender.send("ictc:update-progress", progress);
        }
      });
      return { ok: true, filePath: destPath };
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

  // v2.0: Direct FFmpeg MP4 H.264/HEVC GPU Export (with automatic libx264 fallback)
  ipcMain.handle("ictc:transcode-mp4", async (_evt, { bytes, fileName, fps = 60, encoder = "libx264" }) => {
    const safeBase = String(fileName || `ICTC_Film_${Date.now()}`).replace(/\.[^.]+$/, "").replace(/[<>:"/\\|?*]+/g, "_");
    const { canceled, filePath: chosenPath } = await dialog.showSaveDialog(mainWindow, {
      title: "Lưu Video MP4 — ICTC Film Studio v2.0",
      defaultPath: path.join(app.getPath("videos") || app.getPath("downloads"), `${safeBase}.mp4`),
      filters: [{ name: "MP4 Video (H.264)", extensions: ["mp4"] }],
    });
    if (canceled || !chosenPath) return { ok: false, canceled: true };

    const tmpIn = path.join(os.tmpdir(), `ictc_in_${Date.now()}.webm`);
    fs.writeFileSync(tmpIn, Buffer.from(bytes));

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
        const child = spawn("ffmpeg", args, { windowsHide: true });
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
    if (!res.ok) return { ok: false, error: `FFmpeg lỗi (${res.error || "chưa cài FFmpeg trong PATH"})` };
    shell.showItemInFolder(chosenPath);
    return { ok: true, filePath: chosenPath, usedEncoder };
  });

  // v2.0: Vietnamese AI Voice Synthesis via local Python edge-tts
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

  // v2.0: Real Vietnamese Auto-Subtitles via local Python faster-whisper
  ipcMain.handle("ictc:whisper-transcribe", async (_evt, { bytes, ext = "mp4", modelSize = "base" }) => {
    const tmpMedia = path.join(os.tmpdir(), `ictc_wh_${Date.now()}.${ext}`);
    fs.writeFileSync(tmpMedia, Buffer.from(bytes));
    const pyCode = [
      "import sys, json",
      "from faster_whisper import WhisperModel",
      "model = WhisperModel(sys.argv[2], device='auto', compute_type='int8')",
      "segs, _ = model.transcribe(sys.argv[1], language='vi', vad_filter=True)",
      "out = [{'startMs': int(s.start*1000), 'endMs': int(s.end*1000), 'text': s.text.strip()} for s in segs if s.text.strip()]",
      "print(json.dumps(out, ensure_ascii=False))",
    ].join("\n");
    return new Promise((resolve) => {
      const child = spawn("python", ["-c", pyCode, tmpMedia, modelSize], { windowsHide: true });
      let out = "", err = "";
      child.stdout.on("data", (d) => (out += d.toString()));
      child.stderr.on("data", (d) => (err += d.toString()));
      child.on("error", (e) => { try { fs.unlinkSync(tmpMedia); } catch {} resolve({ ok: false, error: e.message }); });
      child.on("close", (code) => {
        try { fs.unlinkSync(tmpMedia); } catch {}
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
      sandbox: false,
      webSecurity: true,
      backgroundThrottling: false,
    },
  });

  Menu.setApplicationMenu(null);

  // Grant microphone/media permissions for Voiceover Recording & Teleprompter inside NLE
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
  if (isDev) {
    mainWindow.loadURL("http://localhost:5175");
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  mainWindow.once("ready-to-show", () => {
    mainWindow.maximize();
    mainWindow.show();
  });

  // Silent background update check 6 seconds after launch
  mainWindow.webContents.once("did-finish-load", () => {
    setTimeout(async () => {
      if (!mainWindow || mainWindow.isDestroyed()) return;
      const res = await checkGitHubRelease(DEFAULT_UPDATE_REPO);
      if (res.status === "available" && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("ictc:update-available", res);
      }
    }, 6000);
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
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
    registerIpcHandlers();
    createWindow();
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}
