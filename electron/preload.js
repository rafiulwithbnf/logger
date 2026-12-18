// Gives the page the same `claude.use("desktop")` it gets inside the Claude app, so
// app/index.html runs unchanged. Every ability is answered by main.js.
const { contextBridge, ipcRenderer } = require('electron');

const keys = new Map();
ipcRenderer.on('shortcut', (_e, acc) => { const f = keys.get(acc); if (f) f(); });
const allGranted = { notifications: 'granted', shortcuts: 'granted', overlay: 'granted', 'menu-bar': 'unavailable', 'full-access': 'granted' };

const desktop = {
  install: { state: async () => 'installed' },
  permissions: { state: async n => n ? allGranted[n] : allGranted, request: async () => allGranted, manage: async () => {} },
  window: {
    setOptions: o => ipcRenderer.invoke('win', 'setOptions', o),
    place: p => ipcRenderer.invoke('win', 'place', p),
    show: () => ipcRenderer.invoke('win', 'show'),
    hide: () => ipcRenderer.invoke('win', 'hide')
  },
  app: { dock: { setIcon: u => ipcRenderer.invoke('icon', u) } },
  fs: {
    readFile: (p, enc) => ipcRenderer.invoke('fs', 'readFile', p, enc),
    writeFile: (p, d, enc) => ipcRenderer.invoke('fs', 'writeFile', p, d, enc),
    mkdir: (p, o) => ipcRenderer.invoke('fs', 'mkdir', p, o),
    exists: p => ipcRenderer.invoke('fs', 'exists', p)
  },
  childProcess: { exec: (c, o) => ipcRenderer.invoke('exec', c, o) },
  os: { platform: () => ipcRenderer.invoke('os', 'platform'), homedir: () => ipcRenderer.invoke('os', 'homedir') },
  globalShortcut: { register: (acc, cb) => { keys.set(acc, cb); return ipcRenderer.invoke('shortcut', acc); } },
  notification: { show: o => ipcRenderer.invoke('notify', o && o.body) }
};

contextBridge.exposeInMainWorld('claude', {
  standalone: true,
  use: async name => (name === 'desktop' ? desktop : null)
});
