const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("ictcDesktop", {
  isDesktop: true,
  platform: process.platform,
  versions: {
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
  },
  getAppInfo: () => ipcRenderer.invoke("ictc:get-app-info"),
  loadVaultProjects: () => ipcRenderer.invoke("ictc:load-vault-projects"),
  saveVaultProjects: (payload) => ipcRenderer.invoke("ictc:save-vault-projects", payload),
  pickMediaFiles: (opts) => ipcRenderer.invoke("ictc:pick-media-files", opts),
  checkUpdate: (repo) => ipcRenderer.invoke("ictc:check-update", repo),
  downloadUpdate: (payload) => ipcRenderer.invoke("ictc:download-update", payload),
  installUpdate: (filePath) => ipcRenderer.invoke("ictc:install-update", filePath),
  transcodeMp4: (payload) => ipcRenderer.invoke("ictc:transcode-mp4", payload),
  ttsVietnamese: (payload) => ipcRenderer.invoke("ictc:tts-vietnamese", payload),
  whisperTranscribe: (payload) => ipcRenderer.invoke("ictc:whisper-transcribe", payload),
  onUpdateProgress: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on("ictc:update-progress", handler);
    return () => ipcRenderer.removeListener("ictc:update-progress", handler);
  },
  onUpdateAvailable: (cb) => {
    const handler = (_e, data) => cb(data);
    ipcRenderer.on("ictc:update-available", handler);
    return () => ipcRenderer.removeListener("ictc:update-available", handler);
  },
});
