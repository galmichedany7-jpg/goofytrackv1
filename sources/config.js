// Where the game lives: in the GoofyTrack folder, above this one (put there by setup.js; the code is in sources/).
// On Windows, GoofyTrack.exe and its files; on macOS, GoofyTrack.app, whose files are inside the app
// (Contents/Resources). GOOFYTRACK_DIR points the build at another copy, e.g. for a local test.
const fs = require('fs');
const path = require('path');

const MAC = process.platform === 'darwin';
const ROOT = path.join(__dirname, '..');                     // the GoofyTrack folder: the game, the launcher, sources/
const GAME = path.resolve(process.env.GOOFYTRACK_DIR || ROOT);
// Windows: Electron's electron.exe, renamed and given the GoofyTrack icon (goofytrack_core.js, setup.js). macOS: Electron.app, the same.
const EXE = path.join(GAME, MAC ? 'GoofyTrack.app' : 'GoofyTrack.exe');
const RESOURCES = MAC ? path.join(EXE, 'Contents', 'Resources') : path.join(GAME, 'resources');

module.exports = {
  MAC,
  ROOT,
  GAME,
  RESOURCES,
  EXE,
  ARCHIVE: path.join(RESOURCES, 'app.asar'),                  // an archive would be loaded before resources/app: none is kept
  ARCHIVE_BACKUP: path.join(RESOURCES, 'app.asar.original'),  // the archive installs up to 2.28 started from (build.js removes it)
  APP: path.join(RESOURCES, 'app'),                           // the game the app loads, built from GAME_FILES and the mod
  GAME_FILES: path.join(__dirname, 'game'),                   // the game's base files, before the mod's changes (committed)
  ORIGINALS: path.join(__dirname, 'original'),                // copies of the base files the build transforms (build cache, never committed)
  SUPPORTED_VERSION: '0.6.3',                                 // the PolyTrack version GAME_FILES come from (the code patches target it)
  EDITOR_CHUNK: '112.bundle.js',                              // the game's editor, loaded on demand (patched for the Riviera environment)
  GARAGE_CHUNK: '604.bundle.js',                              // the garage, loaded on demand (patched for the liveries, apex-livery.js)
  MOD_NAME: 'GoofyTrack',                                     // shown on the home screen, with the version
  MOD_VERSION: '2.31',                                        // home screen badge, menu footer, build fingerprint
  // The GitHub repository whose releases the launcher installs (update.js) and the game checks at launch (apex-update.js)
  GITHUB_REPO: 'galmichedany7-jpg/goofytrackv1',
  // Our matchmaking server (server/), in place of the PolyTrack one. GOOFY_SERVER overrides it, e.g. for a local test.
  SERVER_URL: process.env.GOOFY_SERVER || 'https://goofytrack.onrender.com/',
  // The version built into the game, or null: build.js writes it at the top of the theme
  installedVersion: () => {
    try { return /--apx-version: "VERSION ([^"]+)"/.exec(fs.readFileSync(path.join(RESOURCES, 'app', 'apex-theme.css'), 'utf8'))[1]; } catch { return null; }
  },
};
