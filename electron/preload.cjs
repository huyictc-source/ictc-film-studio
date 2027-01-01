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
  checkUpdate: (repo) => ipcRenderer.invoke("ictc:check-update", repo),
  downloadUpdate: (payload) => ipcRenderer.invoke("ictc:download-update", payload),
  installUpdate: (filePath) => ipcRenderer.invoke("ictc:install-update", filePath),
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
