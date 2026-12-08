// The leaderboards of the game: the tracks shipped with the mod (Killer Loop, Monaco GP...) and, since 2.29, the
// official tracks too. The game sends every record here (see patch_bundle.js, "leaderboards"), never to PolyTrack's
// server. The four requests speak the same format as PolyTrack's server, so the game's own leaderboard screen shows
// them unchanged:
//
//   GET  /leaderboard?trackId=&skip=&amount=&userTokenHash=     a page of the board, and the player's own entry
//   GET  /leaderboardUserEntry?trackId=&userTokenHash=          the player's own entry, or null
//   GET  /recordings?ids=1,2                                    runs to replay (ghosts, "Watch")
//   POST /leaderboard   userToken, userTokenHash, nickname, countryCode, carStyle, trackId, frames, recording, [input=pad]
//
// The car shown on a record is the one it was set with: a slower run refreshes the name and flag, not the car.
//
// Builds up to 2.28 sent their official records to PolyTrack, and only the car of each run here, to show it on those
// boards. Kept for them until everyone runs 2.29:
//
//   POST /carStyle      userToken, userTokenHash, trackId, frames, carStyle      the car of a run on an official board
//   GET  /carStyles?trackId=&users=hash1,hash2                                    { hash: [frames, carStyle] }
//
// Only the game's tracks and the mod's circuits have a board (knownTrack): a record on another track (one made in the
// editor) is refused and stays in the player's game. Coins for a personal best (onRecord), the best place on the
// profile cards and the podium badges only count the mod's own circuits (modTrack), as before the official boards came here.
//
// One entry per player and track: their best time. A player is known by the hash of their PolyTrack
// token (the same public id as on the official boards). That hash is public, so a record is only
// accepted with a secret derived from the token itself; the first record of a player ties the two.
//
// Storage: a secret GitHub Gist when GITHUB_TOKEN is set (free hosts wipe their disk on every
// restart), a local JSON file otherwise.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const MAX_FRAMES = 6e6;                 // the game's own limit is 100 minutes
const MAX_RECORDING = 10000;            // characters, as in the game
const MAX_ENTRIES_PER_TRACK = 1000;
const MAX_STYLES = 50000;               // cars of official records kept, all tracks together
const MAX_STYLE_USERS = 100;            // players asked about at once
const FIRST_ID = 8e15;                  // far above the official record ids: the game tells them apart by value
const GIST_FILE = 'goofytrack-records.json';
const GIST_DESCRIPTION = 'GoofyTrack records';
const SAVE_DELAY = 5000;

// "Anonymous": the name the game gives a new profile. Since 2.24 the game asks for a real one: such records are
// dropped as the server starts, and refused.
const anonymous = nickname => String(nickname ?? '').trim().toLowerCase() === 'anonymous';
// Records the team takes off the boards, by name and time in ms (the frames): "Julio:13985". By default those of an
// old account named Julio that no longer exists (Killer Loop 13.985, Monaco GP 1:48.884, Montbéliard 34.299): its
// player drives as Julio #7777 now. And Julio's Monaco GP 52.898, set before 2.19 put the car on the road at the
// start (it dropped from 0.35 m then): its ghost no longer replays, and its player will set a new one. Dropped as the
// server starts.
const PURGED_RECORDS = (process.env.PURGED_RECORDS ?? 'Julio:13985,Julio:108884,Julio:34299,Julio:52898').split(',').filter(Boolean)
  .map(item => { const k = item.lastIndexOf(':'); return { nickname: item.slice(0, k).trim().toLowerCase(), frames: Number(item.slice(k + 1)) }; })
  .filter(p => p.nickname && Number.isFinite(p.frames));
const purged = e => PURGED_RECORDS.some(p => p.frames === e.frames && p.nickname === String(e.nickname ?? '').trim().toLowerCase());

const sha256 = text => crypto.createHash('sha256').update(text).digest('hex');
const HEX64 = /^[0-9a-f]{64}$/;

function createRecords({ githubToken = process.env.GITHUB_TOKEN, gistId = process.env.GIST_ID,
  file = process.env.RECORDS_FILE || path.join(__dirname, 'records.json'), log = console.log, onRecord = () => {}, knownTrack = () => true, modTrack = () => true } = {}) {
  // tracks: trackId -> [{ id, userId, nickname, countryCode, carStyle, frames, recording, time }]
  // keys:   userId -> sha256(secret)
  // styles: trackId -> userId -> [frames, carStyle], the car of each player's best run on the official boards
  let data = { nextId: FIRST_ID, tracks: {}, keys: {}, styles: {} };
  let styleCount = 0;
  let ready = false, saveTimer = null, saving = Promise.resolve();

  // ---------------------------------------------------------------- storage
  const github = async (method, url, body) => {
    const res = await fetch('https://api.github.com' + url, {
      method,
      headers: { Authorization: 'Bearer ' + githubToken, Accept: 'application/vnd.github+json', 'User-Agent': 'goofytrack-server' },
      body: body && JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`GitHub ${method} ${url}: ${res.status} ${await res.text()}`);
    return res.json();
  };

  async function load() {
    if (githubToken) {
      if (!gistId) {          // find the gist by its description, or make it
        const mine = await github('GET', '/gists?per_page=100');
        const found = mine.find(g => g.description === GIST_DESCRIPTION && g.files[GIST_FILE]);
        if (found) gistId = found.id;
        else {
          gistId = (await github('POST', '/gists', { description: GIST_DESCRIPTION, public: false, files: { [GIST_FILE]: { content: JSON.stringify(data) } } })).id;
          log(`records: new gist ${gistId}`);
        }
      }
      const gist = await github('GET', '/gists/' + gistId);
      const f = gist.files[GIST_FILE];
      if (f) data = JSON.parse(f.truncated ? await (await fetch(f.raw_url)).text() : f.content);
      log(`records: loaded from gist ${gistId}`);
    } else if (fs.existsSync(file)) {
      data = JSON.parse(fs.readFileSync(file, 'utf8'));
      log(`records: loaded from ${file}`);
    } else log(`records: none yet, will be saved to ${file} (set GITHUB_TOKEN to keep them in a gist)`);
    // a host that wipes its disk (Render free plan) forgets every record on each restart
    if (!githubToken && process.env.RENDER) console.error('records: WARNING no GITHUB_TOKEN on Render: the records are lost on every restart (every sleep)');
    let dropped = 0, removed = 0;
    for (const [trackId, entries] of Object.entries(data.tracks)) {
      const kept = entries.filter(e => !anonymous(e.nickname));
      dropped += entries.length - kept.length;
      const left = kept.filter(e => !purged(e));
      for (const e of kept) if (purged(e)) log(`records: ${e.nickname} ${e.frames} ms on ${trackId} taken off the board (PURGED_RECORDS)`);
      removed += kept.length - left.length;
      if (left.length) data.tracks[trackId] = left; else delete data.tracks[trackId];
    }
    if (dropped) log(`records: ${dropped} "Anonymous" record(s) dropped`);
    if (dropped || removed) scheduleSave();
    const count = Object.values(data.tracks).reduce((n, t) => n + t.length, 0);
    if (data.styles == null) data.styles = {};
    styleCount = Object.values(data.styles).reduce((n, t) => n + Object.keys(t).length, 0);
    log(`records: ${count} on ${Object.keys(data.tracks).length} track(s), ${styleCount} car(s) of official records`);
    ready = true;
  }

  function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = null;
    const content = JSON.stringify(data);
    saving = saving.then(async () => {
      if (githubToken) await github('PATCH', '/gists/' + gistId, { files: { [GIST_FILE]: { content } } });
      else fs.writeFileSync(file, content);
    }).catch(e => { console.error('records: save failed', e.message); scheduleSave(); });
    return saving;
  }
  function scheduleSave() {
    if (saveTimer == null) saveTimer = setTimeout(saveNow, SAVE_DELAY);
  }

  // ---------------------------------------------------------------- board
  const board = trackId => (Object.prototype.hasOwnProperty.call(data.tracks, trackId) ? data.tracks[trackId] : []);
  const sorted = entries => entries.sort((a, b) => a.frames - b.frames || a.time.localeCompare(b.time) || a.id - b.id);
  const positionOf = (entries, userId) => entries.findIndex(e => e.userId === userId) + 1;   // 0: not on the board
  const userEntry = (entries, userId) => {
    const i = entries.findIndex(e => e.userId === userId);
    return i < 0 ? null : { position: i + 1, frames: entries[i].frames, id: entries[i].id };
  };
  const publicEntry = e => ({
    id: e.id, userId: e.userId, nickname: e.nickname, countryCode: e.countryCode, frames: e.frames,
    time: e.time, carStyle: e.carStyle, verifiedState: 1,   // 1 = Verified: nobody re-simulates the runs here
    ...(e.input === 'pad' ? { input: 'pad' } : {}),         // set with a controller (2.31): a mark on the board
  });

  function getLeaderboard(q) {
    const entries = board(q.get('trackId'));
    const skip = Math.max(0, parseInt(q.get('skip'), 10) || 0);
    const amount = Math.max(0, Math.min(100, parseInt(q.get('amount'), 10) || 20));
    return {
      total: entries.length,
      entries: entries.slice(skip, skip + amount).map(publicEntry),
      userEntry: userEntry(entries, q.get('userTokenHash')),
    };
  }

  const getUserEntry = q => userEntry(board(q.get('trackId')), q.get('userTokenHash'));

  function getRecordings(q) {
    const ids = String(q.get('ids') || '').split(',').slice(0, 50).map(Number);
    const byId = new Map();
    for (const entries of Object.values(data.tracks)) for (const e of entries) byId.set(e.id, e);
    return ids.map(id => {
      const e = byId.get(id);
      return e ? { recording: e.recording, frames: e.frames, verifiedState: 1, carStyle: e.carStyle, ...(e.input === 'pad' ? { input: 'pad' } : {}) } : null;
    });
  }

  // the secret derived from the player's token: the first one sent ties it to their id
  function signedBy(userId, secret) {
    const key = sha256(secret);
    if (data.keys[userId] == null) data.keys[userId] = key;
    return data.keys[userId] === key;
  }

  // -> [status, body]
  function submit(form) {
    const trackId = form.get('trackId'), userId = form.get('userTokenHash'), secret = form.get('userToken');
    const frames = Number(form.get('frames')), recording = form.get('recording'), carStyle = form.get('carStyle');
    const nickname = String(form.get('nickname') || '').trim().slice(0, 32);
    const countryCode = form.get('countryCode');
    if (!HEX64.test(trackId || '') || !HEX64.test(userId || '') || !HEX64.test(secret || '')) return [400, 'bad request'];
    if (!Number.isSafeInteger(frames) || frames <= 0 || frames > MAX_FRAMES) return [400, 'bad frames'];
    if (typeof recording !== 'string' || recording.length === 0 || recording.length >= MAX_RECORDING) return [400, 'bad recording'];
    if (typeof carStyle !== 'string' || carStyle.length > 200 || nickname === '') return [400, 'bad profile'];
    if (anonymous(nickname)) return [400, 'anonymous'];
    if (countryCode != null && !/^[a-z]{2}$/i.test(countryCode)) return [400, 'bad country'];

    if (!knownTrack(trackId)) return [404, 'no board for this track'];
    if (!signedBy(userId, secret)) return [403, 'wrong token'];

    if (!Object.prototype.hasOwnProperty.call(data.tracks, trackId)) data.tracks[trackId] = [];
    const entries = data.tracks[trackId];
    const previousPosition = positionOf(entries, userId);
    const old = entries.find(e => e.userId === userId);
    if (old != null && old.frames <= frames) {
      // not better: keep the entry and the car it was set with, refresh the name shown on it
      if (old.nickname !== nickname || old.countryCode !== (countryCode || null)) {
        Object.assign(old, { nickname, countryCode: countryCode || null });
        scheduleSave();
      }
      return [200, { uploadId: old.id, previousPosition, newPosition: previousPosition }];
    }
    if (old == null && entries.length >= MAX_ENTRIES_PER_TRACK && frames >= entries[entries.length - 1].frames) return [507, 'board full'];
    // the build it was set with (2.26): a ghost that fails on the very same build is not the track's fault (invalidRecord)
    const build = String(form.get('build') || '').slice(0, 80) || null;
    // the controller it was driven with (2.31, apex-gamepad.js): the board shows a mark next to the name
    const input = form.get('input') === 'pad' ? 'pad' : undefined;
    const entry = { id: data.nextId++, userId, nickname, countryCode: countryCode || null, carStyle, frames, recording, time: new Date().toISOString(), build, input };
    if (old != null) entries.splice(entries.indexOf(old), 1);
    entries.push(entry);
    sorted(entries);
    if (entries.length > MAX_ENTRIES_PER_TRACK) entries.length = MAX_ENTRIES_PER_TRACK;
    scheduleSave();
    log(`records: ${nickname} ${frames} ms on ${trackId.slice(0, 8)} (P${positionOf(entries, userId)})`);
    if (modTrack(trackId)) try { onRecord(userId, trackId); } catch (e) { console.error('records: onRecord', e); }   // a personal best: coins (economy.js)
    return [200, { uploadId: entry.id, previousPosition, newPosition: positionOf(entries, userId) }];
  }

  // ---------------------------------------------------------------- ghosts that no longer replay (2.26)
  //   POST /invalidRecord   userToken, userTokenHash, trackId, nickname, frames, build
  // A player's game found that the ghost of this record does not reach the finish in its time (the track or the physics
  // changed since). The reporter must have signed a record before (their key is known). Once INVALID_REPORTS players
  // on a build other than the record's have reported it, it is taken off the board.
  const INVALID_REPORTS = 2;
  function reportInvalid(form) {
    const trackId = form.get('trackId'), userId = form.get('userTokenHash'), secret = form.get('userToken');
    const frames = Number(form.get('frames')), nickname = String(form.get('nickname') || '').trim().toLowerCase(), build = String(form.get('build') || '').slice(0, 80);
    if (!HEX64.test(trackId || '') || !HEX64.test(userId || '') || !HEX64.test(secret || '') || !Number.isSafeInteger(frames) || !nickname) return [400, 'bad request'];
    if (data.keys[userId] == null || data.keys[userId] !== sha256(secret)) return [403, 'unknown player'];
    const entries = board(trackId), entry = entries.find(e => e.frames === frames && String(e.nickname || '').trim().toLowerCase() === nickname);
    if (entry == null) return [200, { removed: false }];
    if (entry.build && build && entry.build === build) return [200, { removed: false, sameBuild: true }];
    entry.invalidBy = [...new Set([...(entry.invalidBy || []), userId])];
    if (entry.invalidBy.length < INVALID_REPORTS) { scheduleSave(); return [200, { removed: false, reports: entry.invalidBy.length }]; }
    entries.splice(entries.indexOf(entry), 1);
    if (entries.length === 0) delete data.tracks[trackId];
    scheduleSave();
    log(`records: ${entry.nickname} ${entry.frames} ms on ${trackId.slice(0, 8)} taken off the board (its ghost no longer replays)`);
    return [200, { removed: true }];
  }

  // ---------------------------------------------------------------- cars of the official records
  // -> [status, body]: kept when it is the player's best run seen on that track (the first car of a time stays)
  function submitStyle(form) {
    const trackId = form.get('trackId'), userId = form.get('userTokenHash'), secret = form.get('userToken');
    const frames = Number(form.get('frames')), carStyle = form.get('carStyle');
    if (!HEX64.test(trackId || '') || !HEX64.test(userId || '') || !HEX64.test(secret || '')) return [400, 'bad request'];
    if (!Number.isSafeInteger(frames) || frames <= 0 || frames > MAX_FRAMES) return [400, 'bad frames'];
    if (typeof carStyle !== 'string' || carStyle === '' || carStyle.length > 200) return [400, 'bad car'];
    if (!knownTrack(trackId)) return [404, 'no board for this track'];
    if (!signedBy(userId, secret)) return [403, 'wrong token'];
    const cars = Object.prototype.hasOwnProperty.call(data.styles, trackId) ? data.styles[trackId] : null;
    const old = cars && Object.prototype.hasOwnProperty.call(cars, userId) ? cars[userId] : null;
    if (old != null && old[0] <= frames) return [200, { kept: false }];
    if (old == null && styleCount >= MAX_STYLES) return [507, 'full'];
    if (old == null) styleCount++;
    (data.styles[trackId] = cars || {})[userId] = [frames, carStyle];
    scheduleSave();
    return [200, { kept: true }];
  }

  function getStyles(q) {
    const cars = Object.prototype.hasOwnProperty.call(data.styles, q.get('trackId')) ? data.styles[q.get('trackId')] : {};
    const out = {};
    for (const userId of String(q.get('users') || '').split(',').slice(0, MAX_STYLE_USERS))
      if (Object.prototype.hasOwnProperty.call(cars, userId)) out[userId] = cars[userId];
    return out;
  }

  // ---------------------------------------------------------------- http
  const reply = (res, status, body) => {
    res.writeHead(status, { 'Content-Type': typeof body === 'string' ? 'text/plain' : 'application/json' });
    res.end(typeof body === 'string' ? body : JSON.stringify(body));
  };

  // true when the request was one of ours
  function handle(req, res, url) {
    const routes = { '/leaderboard': true, '/leaderboardUserEntry': true, '/recordings': true, '/carStyle': true, '/carStyles': true, '/invalidRecord': true };
    if (!routes[url.pathname]) return false;
    if (!ready) { reply(res, 503, 'records not loaded yet'); return true; }
    if (req.method === 'GET' && url.pathname !== '/carStyle' && url.pathname !== '/invalidRecord') {
      if (url.pathname === '/leaderboard') reply(res, 200, getLeaderboard(url.searchParams));
      else if (url.pathname === '/leaderboardUserEntry') reply(res, 200, getUserEntry(url.searchParams));
      else if (url.pathname === '/carStyles') reply(res, 200, getStyles(url.searchParams));
      else reply(res, 200, getRecordings(url.searchParams));
      return true;
    }
    if (req.method === 'POST' && (url.pathname === '/leaderboard' || url.pathname === '/carStyle' || url.pathname === '/invalidRecord')) {
      let body = '';
      req.on('data', chunk => { body += chunk; if (body.length > 64 * 1024) req.destroy(); });
      req.on('end', () => { const [status, out] = ({ '/leaderboard': submit, '/carStyle': submitStyle, '/invalidRecord': reportInvalid })[url.pathname](new URLSearchParams(body)); reply(res, status, out); });
      return true;
    }
    reply(res, 405, 'method not allowed');
    return true;
  }

  // a player's best place on the mod's boards: { position, trackId } or null (profile cards, accounts.js)
  // (the circuit the player picked, among those where they hold that place: accounts.js, profile.bestTrack)
  function bestOf(userId, preferred) {
    let best = null;
    for (const [trackId, entries] of Object.entries(data.tracks)) {
      if (!modTrack(trackId)) continue;
      const position = positionOf(entries, userId);
      if (position > 0 && (best == null || position < best.position || (position === best.position && trackId === preferred))) best = { position, trackId };
    }
    return best;
  }

  // the mod's circuits where a player is on the podium: [{ trackId, position: 1..3 }], first places first
  // (their P1, P2 and P3 badges, accounts.js)
  function podiumOf(userId) {
    return Object.entries(data.tracks).filter(([trackId]) => modTrack(trackId)).map(([trackId, entries]) => ({ trackId, position: positionOf(entries, userId) }))
      .filter(p => p.position >= 1 && p.position <= 3).sort((a, b) => a.position - b.position);
  }

  const storage = () => (githubToken ? 'gist' : 'file');
  return { load, handle, bestOf, podiumOf, flush: () => (saveTimer != null ? saveNow() : saving), stats: () => ({ ready, tracks: Object.keys(data.tracks).length, storage: storage() }) };
}

module.exports = { createRecords };
