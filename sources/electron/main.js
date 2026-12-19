// GoofyTrack's desktop app (Electron main process): the game's window (build.js puts it in resources/app/electron/):
// one instance, full screen (F11 or Alt+Enter), links to kodub.com opened in the browser. The page may reload itself.
// The game only speaks to the GoofyTrack server (server/), which answers any origin.
//
// The app is named "GoofyTrack": its saves (times, tracks, settings, the
// PolyTrack token the account and the records sign with) are in its own profile, %APPDATA%\GoofyTrack
// (~/Library/Application Support/GoofyTrack). Installs up to 2.28 kept them in the profile of PolyTrack: the first
// launch copies that one (PolyTrack's own saves stay where they are, for PolyTrack).
const { app, BrowserWindow, shell, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

app.setName('GoofyTrack');
{
  const profile = path.join(app.getPath('appData'), 'GoofyTrack');
  const old = path.join(app.getPath('appData'), 'PolyTrack');
  if (!fs.existsSync(profile) && fs.existsSync(old)) {
    const copy = profile + '.copying';
    try {
      fs.rmSync(copy, { recursive: true, force: true });
      // not the locks of a PolyTrack that would be running (its storage is copied as it was last written)
      fs.cpSync(old, copy, { recursive: true, filter: file => !/^(Singleton|lockfile$|LOCK$)/.test(path.basename(file)) });
      fs.renameSync(copy, profile);
    } catch (e) {
      // copy failed (disk full, file in use…): this time the game plays on the old profile, the copy is tried again next time
      console.log('GoofyTrack: could not copy the PolyTrack profile: ' + e.message);
      fs.rmSync(copy, { recursive: true, force: true });
    }
    app.setPath('userData', fs.existsSync(profile) ? profile : old);
  } else {
    app.setPath('userData', profile);
  }
}

let win = null;

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => {
  if (win == null) return;
  if (win.isMinimized()) win.restore();
  win.focus();
});

// no other page in the window: the game's own links to kodub.com (and its music's credits) open in the browser
// (and the studio's Discord invite, 2.32: apex-notes.js)
const EXTERNAL = url => url.startsWith('https://www.kodub.com/') || url === 'https://opengameart.org/content/sci-fi-theme-1'
  || url.startsWith('https://discord.gg/') || url.startsWith('https://discord.com/invite/');
app.on('web-contents-created', (event, contents) => {
  contents.setWindowOpenHandler(({ url }) => {
    if (EXTERNAL(url)) setImmediate(() => shell.openExternal(url));
    return { action: 'deny' };
  });
  // the page itself, reloaded (the account reloads the game once the save is written: apex-account.js), stays
  contents.on('will-navigate', (e, url) => { if ((e.url ?? url) !== contents.getURL()) e.preventDefault(); });
});

// what the game asks the desktop app (preload.js)
ipcMain.on('get-argv', e => { e.returnValue = process.argv; });
ipcMain.on('log-message', (e, text) => console.log(text));
ipcMain.on('quit', () => app.quit());
ipcMain.on('is-fullscreen', e => { e.returnValue = win != null && win.isFullScreen(); });
ipcMain.on('set-fullscreen', (e, on) => { if (win) win.setFullScreen(!!on); });
// a new release is out (apex-update.js): open GoofyTrack Launcher, next to the game, then quit so that it can update it
// (Windows: GoofyTrack.exe and the launcher in the GoofyTrack folder; macOS: GoofyTrack.app/Contents/MacOS/GoofyTrack,
// the launcher being the "GoofyTrack Launcher.command" script next to the app)
ipcMain.handle('open-launcher', async () => {
  const mac = process.platform === 'darwin';
  const folder = mac ? path.resolve(path.dirname(process.execPath), '..', '..', '..') : path.dirname(process.execPath);
  const launcher = path.join(folder, mac ? 'GoofyTrack Launcher.command' : 'GoofyTrack Launcher.exe');
  if (!fs.existsSync(launcher)) return `${path.basename(launcher)} introuvable dans ${folder}`;
  const error = await shell.openPath(launcher);
  if (error) return error;
  setTimeout(() => app.quit(), 300);
  return null;
});
app.on('window-all-closed', () => app.quit());

app.whenReady().then(() => {
  win = new BrowserWindow({
    width: 1024, height: 800, minWidth: 320, minHeight: 200, fullscreen: true, useContentSize: true, autoHideMenuBar: true,
    // the theme's ink from the first frame (no white flash), and the window shown once the page has painted: the
    // GoofyGames card (apex-splash.html)
    backgroundColor: '#07080b', show: false,
    icon: path.join(__dirname, '..', 'images', 'goofytrack_icon.ico'),   // the taskbar and Alt+Tab (Windows)
    webPreferences: { devTools: false, preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  });
  win.removeMenu();
  win.once('ready-to-show', () => win.show());
  setTimeout(() => { if (win && !win.isDestroyed() && !win.isVisible()) win.show(); }, 3000);   // never left hidden
  win.webContents.on('before-input-event', (event, input) => {
    if (input.isAutoRepeat || input.type !== 'keyDown') return;
    if (input.code === 'F11' || (input.alt && input.code === 'Enter')) {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    }
  });
  win.webContents.on('will-prevent-unload', e => e.preventDefault());
  win.on('enter-full-screen', () => win.webContents.send('fullscreen-change', true));
  win.on('leave-full-screen', () => win.webContents.send('fullscreen-change', false));
  win.loadFile(path.join(__dirname, '..', 'index.html'));
});
