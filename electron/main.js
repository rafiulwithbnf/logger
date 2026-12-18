// B&F Logger: the standalone Windows app. It opens app/index.html (the same page as the
// Claude version) in a small frameless window and gives it the desktop abilities it asks for
// through preload.js. See docs/specs/008 and docs/decisions/0002.
const { app, BrowserWindow, ipcMain, globalShortcut, Notification, nativeImage, screen } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { exec } = require('child_process');

let win = null;
const shortcuts = new Map();

if (!app.requestSingleInstanceLock()) app.quit();          // one copy at a time
app.on('second-instance', () => { if (win) { win.show(); win.focus(); } });
app.setAppUserModelId('com.bnf.logger');                   // Windows notifications show the app name

// window position and size are remembered between runs
const boundsFile = () => path.join(app.getPath('userData'), 'window.json');
const loadBounds = () => { try { return JSON.parse(fs.readFileSync(boundsFile(), 'utf8')); } catch (e) { return null; } };
const saveBounds = () => { try { if (win && !win.isMinimized()) fs.writeFileSync(boundsFile(), JSON.stringify(win.getBounds())); } catch (e) {} };

function createWindow() {
  const b = loadBounds() || { width: 240, height: 400 };
  win = new BrowserWindow({
    ...b, minWidth: 100, minHeight: 100, frame: false, alwaysOnTop: true, show: false,
    title: 'B&F Logger', backgroundColor: '#1A1E26',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false }
  });
  win.on('page-title-updated', e => e.preventDefault());   // keep "B&F Logger" as the window name
  win.on('moved', saveBounds); win.on('resized', saveBounds);
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { require('electron').shell.openExternal(url); return { action: 'deny' }; });
  win.loadFile(path.join(__dirname, '..', 'app', 'index.html'));
}

// '~/x' and relative paths start at the home folder, as in the Claude app
const full = p => (p.startsWith('~/') || p === '~') ? path.join(os.homedir(), p.slice(2)) : path.isAbsolute(p) ? p : path.join(os.homedir(), p);

ipcMain.handle('fs', async (_e, op, p, a, b) => {
  const f = full(p);
  if (op === 'readFile') return fs.promises.readFile(f, a || undefined).then(x => typeof x === 'string' ? x : new Uint8Array(x));
  if (op === 'writeFile') return fs.promises.writeFile(f, a, b || 'utf8');
  if (op === 'mkdir') return fs.promises.mkdir(f, a || {});
  if (op === 'exists') return fs.existsSync(f);
  throw new Error('EINVAL: ' + op);
});

// only the app's own sending command may run (curl to the sheet); anything else is refused
ipcMain.handle('exec', (_e, command, opts = {}) => new Promise(resolve => {
  if (!/^curl(\.exe)? -sL /.test(command)) return resolve({ stdout: '', stderr: 'EPERM: only curl is allowed', code: 1, signal: null, truncated: false });
  const child = exec(command, { timeout: opts.timeout || 65000, maxBuffer: 4 * 1024 * 1024, windowsHide: true }, (err, stdout, stderr) =>
    resolve({ stdout: String(stdout || ''), stderr: String(stderr || ''), code: err ? (err.code ?? 1) : 0, signal: err && err.signal || null, truncated: false }));
  if (opts.input != null) { child.stdin.write(opts.input); }
  child.stdin.end();
}));

ipcMain.handle('os', (_e, what) => what === 'platform' ? process.platform : what === 'homedir' ? os.homedir() : null);

ipcMain.handle('win', (_e, op, arg) => {
  if (!win) return null;
  if (op === 'show') { if (win.isMinimized()) win.restore(); win.show(); win.focus(); return; }
  if (op === 'hide') { win.minimize(); return; }
  if (op === 'setOptions') {
    win.setAlwaysOnTop(!!(arg && arg.alwaysOnTop));      // the page's pin button: on top or not
    if (arg && arg.minWidth) win.setMinimumSize(arg.minWidth, arg.minHeight || 100);
    return { applied: 'now', reloading: false, options: arg };
  }
  if (op === 'place') {
    if (loadBounds()) return win.getSize();            // the person already placed it: keep their spot
    const wa = screen.getPrimaryDisplay().workArea, w = arg.width || 240, h = arg.height || 400, m = arg.margin || 16;
    win.setBounds({ x: wa.x + wa.width - w - m, y: wa.y + wa.height - h - m, width: w, height: h });
    saveBounds(); return { width: w, height: h };
  }
});

ipcMain.handle('shortcut', (e, acc) => globalShortcut.register(acc, () => e.sender.send('shortcut', acc)));
ipcMain.handle('notify', (_e, body) => { if (Notification.isSupported()) new Notification({ title: 'B&F Logger', body: String(body).slice(0, 300) }).show(); });
ipcMain.handle('icon', (_e, dataUrl) => { try { win && win.setIcon(nativeImage.createFromDataURL(dataUrl)); } catch (e) {} return { written: true }; });

app.whenReady().then(() => {
  createWindow();
  // automatic updates from GitHub Releases (only in the installed app)
  if (app.isPackaged) {
    const { autoUpdater } = require('electron-updater');
    const check = () => autoUpdater.checkForUpdatesAndNotify().catch(() => {});
    check(); setInterval(check, 4 * 60 * 60 * 1000);
  }
});
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
