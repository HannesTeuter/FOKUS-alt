const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronSplash', {
  finish: () => ipcRenderer.send('splash-finished')
});

contextBridge.exposeInMainWorld('electronAPI', {
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
  downloadUpdate: () => ipcRenderer.send('download-update'),
  installUpdate: () => ipcRenderer.send('install-update'),
  onUpdateStatus: (callback) => {
    ipcRenderer.removeAllListeners('update-status');
    ipcRenderer.on('update-status', (_event, data) => callback(data));
  },
  onUpdateProgress: (callback) => {
    ipcRenderer.removeAllListeners('update-progress');
    ipcRenderer.on('update-progress', (_event, percent) => callback(percent));
  },

  toggleFullScreen: () => ipcRenderer.send('toggle-fullscreen'),
  refocusWindow: () => ipcRenderer.send('refocus-main-window'),
  quitApp: () => ipcRenderer.send('app-quit'),
  saveEtbPdfArchive: (payload) => ipcRenderer.invoke('save-etb-pdf-archive', payload),
  exportMissionHandoverBundle: (payload) => ipcRenderer.invoke('export-mission-handover-bundle', payload),

  syncStartServer: (opts) => ipcRenderer.invoke('sync-start-server', opts),
  syncStopServer: () => ipcRenderer.invoke('sync-stop-server'),
  syncNotifyMissionClosed: (data) => ipcRenderer.invoke('sync-notify-mission-closed', data),
  syncGetStatus: () => ipcRenderer.invoke('sync-get-status'),
  syncHostPush: (payload) => ipcRenderer.invoke('sync-host-push', payload),
  syncHostPull: () => ipcRenderer.invoke('sync-host-pull'),
  syncHostChat: (msg) => ipcRenderer.invoke('sync-host-chat', msg),
  syncUpdateClient: (data) => ipcRenderer.invoke('sync-update-client', data),
  syncRemoveClient: (data) => ipcRenderer.invoke('sync-remove-client', data),

  tilesDownloadArea: (opts) => ipcRenderer.invoke('tiles-download-area', opts),
  tilesGetStats: () => ipcRenderer.invoke('tiles-get-stats'),
  tilesClearCache: () => ipcRenderer.invoke('tiles-clear-cache'),
  onTilesDownloadProgress: (cb) => {
    ipcRenderer.removeAllListeners('tiles-download-progress');
    ipcRenderer.on('tiles-download-progress', (_e, data) => cb(data));
  },

  // Lizenz- & Admin-Zentrale
  licenseGetStatus: () => ipcRenderer.invoke('license-get-status'),
  licenseActivate: (data) => ipcRenderer.invoke('license-activate', data),
  licenseImportFile: () => ipcRenderer.invoke('license-import-file'),
  licenseRemove: () => ipcRenderer.invoke('license-remove'),
  licenseRefreshRemote: () => ipcRenderer.invoke('license-refresh-remote'),
  onLicenseStatusChanged: (cb) => {
    ipcRenderer.removeAllListeners('license-status-changed');
    ipcRenderer.on('license-status-changed', (_e, data) => cb(data));
  },
  licenseAdminSetSimTier: (data) => ipcRenderer.invoke('license-admin-set-sim-tier', data),
  openExternalUrl: (data) => ipcRenderer.invoke('open-external-url', data)
});
