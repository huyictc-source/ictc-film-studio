const { app, BrowserWindow, shell, session, Menu, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");
const https = require("https");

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
