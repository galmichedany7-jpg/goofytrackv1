// The Goofy Coins (GC, 2.27): the money of the game, earned by playing, spent on crates that give garage items.
// Kept with each account (account.eco), worked out here only: the game never says "give me so many coins", it says
// what happened (a race finished, a track finished) and the server decides what that is worth, with caps on
// whatever it cannot check.
//
// Earned:
//   - each day the game is opened (presence), a streak of days: 20, 30, 40... up to 70;
//   - a race between players, by place (race(): every player of the race reports the standings the host gave, and
//     they count once two accounts of the race agree): 20 for finishing, 15 per driver beaten, 30 more for the win;
//     ×1.5 from 3 minutes, ×2 from 8 minutes or in endurance; ×1.5 in a tournament; the first RACES_FULL races of
//     the day in full, then half, then a quarter from RACES_HALF on;
//   - a track finished alone (finish()): 5 (CLIENT_CAP a day), 25 more the first time on each official track, 150 and
//     a free crate the first time on the Track of the Week, each week;
//   - a new personal best on a track of the mod (records.js): 30, RECORDS_CAP a day;
//   - a special tournament (a creator's) once it ends (tournaments.js): 600 for the winner, 300 on the podium, 100 to
//     every other player, and a Secret crate to each;
//   - each tier of a counted badge (distance, time, wins, tournaments, tracks), once: 100 to 1000;
//   - a creator gives some (POST /account/coins).
// Spent: crates (chest()). Every card is drawn among all the items of its rarity, owned or not: a duplicate is just
// that. The fragments (an item owned twice turned into fragments, fragments making the item of one's choice, craft())
// are off for now (FRAGMENTS_ON); the balances already kept stay in the accounts. The common items are everybody's;
// the icons are never in a crate: they are given (POST /account/unlock). The copies of an item drawn again are kept
// (dups): SCRAP of them are mixed into one card (scrap()), drawn with better odds than a crate's, never of a lower rarity.
//
// The items are those of the garage (apex-rarity.js), listed by build.js in catalogue.json: { id: 'pattern:12', rarity,
// unlock, reward }. Everyone starts again from the commons and the F1's own body (RESET: the items won before are taken
// back once, but those of KEEP; the icons stay, they are the account's unlocks).
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const LOGIN = [20, 30, 40, 50, 60, 70];                 // by day of the streak, the last one from then on
const RACE_FINISH = 20, RACE_PER_BEATEN = 15, RACE_WIN = 30;
const RACE_MIN_SECONDS = 60;                            // shorter races count for nothing (an endurance race always counts)
const RACES_FULL = 10, RACES_HALF = 25;                 // races a day paid in full, then half, then a quarter
const RACE_WAIT = 15 * 60 * 1000;                       // a race's reports wait this long for a second account to agree
const FINISH = 5, CLIENT_CAP = 100;                     // a track finished alone, and the most it gives a day
const FIRST_FINISH = 25, WEEKLY = 150;
const FINISH_EVERY = 8000;                              // ms between two finishes counted (a run takes longer)
const RECORD = 30, RECORDS_CAP = 5;
const TOURNAMENT = [600, 300, 300], TOURNAMENT_ENTRY = 100;
const BADGE_TIERS = [100, 200, 300, 500, 750, 1000];    // by tier of a counted badge (the last one from then on)
const NEWS = 20;                                        // gains kept for the game to announce

// the odds of each rarity, in % (the commons are everybody's: never in a crate)
const ODDS = { rare: 50, veryRare: 28, epic: 14, legendary: 6.5, mythic: 1.5 };
// the crates: price, items, the least rarity of one of them, and the odds of each card (each crate a little better at
// its own rarity; the legendary one at the mythics too)
const CHESTS = {
  daily: { price: 0, items: 3, floor: null, odds: ODDS },                   // the regular crate: free, one an hour (DAILY_EVERY)
  epic: { price: 1000, items: 3, floor: 'epic',                             // epic or better guaranteed among the three cards
    odds: { rare: 44, veryRare: 27, epic: 20, legendary: 7, mythic: 2 } },
  legendary: { price: 2000, items: 3, floor: 'epic',
    odds: { rare: 38, veryRare: 25, epic: 18, legendary: 14, mythic: 5 } },
  weekly: { price: 0, items: 3, floor: 'rare', odds: ODDS },                // free, one per Track of the Week finished
  secret: { price: 0, items: 3, floor: 'legendary',                         // free, one per special tournament played (a creator's)
    odds: { rare: 30, veryRare: 24, epic: 20, legendary: 17, mythic: 9 } },
};
// the packs of the shop's "À la une" (2.28): several items at once, for a price; only the items not owned yet are added
// (bought once: it cannot be bought again when all are owned)
const BUNDLES = {
  calibra: { price: 5000, items: ['body:4', 'rims:21', 'pattern:44'] },   // Coyotte's Calibra, its rims and its Ceramic Blue
  // 2.32, the one featured (apex-economy.js, FEATURED): the 2006 Renault R26, its four icon parts; an account that
  // has the r26 unlock (UNLOCKS, POST /account/unlock) already owns them all
  r26: { price: 5000, items: ['body:2', 'pattern:36', 'wing:9', 'rims:13'] },
};
// the badges sold in the shop (2.32): bought once, kept for good (the account's badges, accounts.js badgesOf)
const BADGE_SHOP = {
  og: { price: 1000 },                                   // OG: "J'étais là aux débuts."
};
const RANK = ['common', 'rare', 'veryRare', 'epic', 'legendary', 'mythic', 'icon'];
const PITY_EPIC = 10, PITY_LEGENDARY = 40;              // an epic or better at the 10th item at the latest, a legendary at the 40th
const FRAGMENTS_ON = false;                             // the fragments and the making: maybe later
const FRAGMENTS = { common: 5, rare: 10, veryRare: 20, epic: 40, legendary: 100, mythic: 300 };   // an item owned twice
const CRAFT = Object.fromEntries(Object.entries(FRAGMENTS).map(([r, n]) => [r, n * 4]));        // making one
const STARTER_STYLES = 6;
const RESET = '2.27';                                   // everyone's items taken back once, from this version
const KEEP = { 3: ['body:3'] };                         // ...but these: Dash (#0003) keeps their Laguna GT
const WELCOME = { coins: 5000, since: '2.28' };          // everyone's balance set to this once, all on an equal footing:
                                                        // the new accounts start with it, the others have it whatever they had
const SCRAP = 3;                                        // copies of an item mixed into one card
const SCRAP_ODDS = { rare: 20, veryRare: 26, epic: 27, legendary: 18, mythic: 9 };   // better than any crate's

const DAILY_EVERY = 3600 * 1000;                        // the regular crate (still 'daily' inside): again after this long

const day = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const yesterday = () => day(Date.now() - 24 * 3600 * 1000);

function loadCatalogue() {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'catalogue.json'), 'utf8')); } catch { return []; }
}

function createEconomy({ catalogue = loadCatalogue(), officialTracks = new Set(), weekly = () => null, hasUnlock = () => false, log = console.log } = {}) {
  const items = new Map(catalogue.map(i => [i.id, i]));
  // what a crate can give, by rarity
  const pool = {};
  for (const i of catalogue) if (!i.unlock && !i.reward && ODDS[i.rarity] != null) (pool[i.rarity] ??= []).push(i);
  if (!catalogue.length) log('economy: no catalogue.json, the crates are empty (run the build)');

  function ecoOf(a) {
    const e = (a.eco ??= {});
    e.coins ??= 0; e.frags ??= 0; e.inv ??= []; e.free ??= 0; e.secret ??= 0;
    e.daily ??= null;                                   // when its regular crate was last opened (ms; a day 'YYYY-MM-DD' before 2.29)
    e.pity ??= { e: 0, l: 0 };
    e.login ??= { day: null, streak: 0 };
    if (e.today?.day !== day()) e.today = { day: day(), races: 0, client: 0, records: 0 };
    e.maps ??= []; e.paid ??= []; e.races ??= []; e.news ??= [];
    e.dups ??= {};
    e.badges ??= [];                                    // the badges bought (BADGE_SHOP)                                      // the copies drawn again, by item: { 'pattern:12': 2 }
    // once (RESET): the items won before are taken back, everyone starts again from the commons (but KEEP; the
    // icons are the account's unlocks, apart)
    if (e.reset !== RESET) {
      const before = e.inv.length;
      e.inv = (KEEP[a.id] || []).filter(id => items.has(id));
      e.dups = {};
      e.reset = RESET;
      e.starter = true;
      if (before > e.inv.length) log(`economy: #${a.id} starts again from the commons (${before - e.inv.length} item(s) taken back)`);
    }
    // once (WELCOME): every balance set to the same, the coins gained announced as a gift from the team (the game
    // announces gains only)
    if (e.welcome !== WELCOME.since) {
      const gain = WELCOME.coins - e.coins;
      e.welcome = WELCOME.since;
      e.coins = WELCOME.coins;
      if (gain > 0) e.news.push({ coins: gain, reason: 'gift', time: Date.now() });
      log(`economy: #${a.id} set to ${WELCOME.coins} GC (${gain >= 0 ? '+' : ''}${gain})`);
    }
    return e;
  }
  // when the regular crate can be opened again (ms)
  const dailyNext = e => (typeof e.daily === 'number' ? e.daily : typeof e.daily === 'string' ? Date.parse(e.daily) || 0 : 0) + DAILY_EVERY;
  // this week's Track of the Week already finished (its GC and crate paid)
  const weekDone = e => { const week = weekly(); return week != null && e.week === week.endTime; };
  const owns = (a, id) => items.get(id)?.rarity === 'common' || ecoOf(a).inv.includes(id);
  function credit(a, coins, reason, more = {}, quiet = false) {   // quiet: the game announces it itself
    coins = Math.round(coins);
    if (!(coins > 0)) return 0;
    const e = ecoOf(a);
    e.coins += coins;
    if (!quiet) e.news.push({ coins, reason, ...more, time: Date.now() });
    if (e.news.length > NEWS) e.news.splice(0, e.news.length - NEWS);
    return coins;
  }
  // what the game shows: the balance, the items, the prices
  function state(a) {
    const e = ecoOf(a);
    return { coins: e.coins, frags: FRAGMENTS_ON ? e.frags : 0, free: e.free, secret: e.secret, dups: e.dups, badges: e.badges, daily: Date.now() >= dailyNext(e), dailyNext: dailyNext(e), weekDone: weekDone(e), inv: e.inv, streak: e.login.streak, starter: !!e.starter,
      today: { races: e.today.races, client: e.today.client, records: e.today.records },
      pity: { epic: PITY_EPIC - e.pity.e, legendary: PITY_LEGENDARY - e.pity.l },
      rules: { chests: CHESTS, bundles: BUNDLES, badges: BADGE_SHOP, odds: ODDS, scrap: SCRAP, scrapOdds: SCRAP_ODDS, making: FRAGMENTS_ON, fragments: FRAGMENTS, craft: CRAFT, clientCap: CLIENT_CAP, racesFull: RACES_FULL, racesHalf: RACES_HALF, recordsCap: RECORDS_CAP } };
  }
  // the gains since the game last asked, to announce (and forgotten)
  function news(a) {
    const e = ecoOf(a), out = e.news;
    e.news = [];
    return out;
  }

  // ---------------------------------------------------------------- earning
  // the first presence of the day (true: something changed)
  function login(a) {
    const e = ecoOf(a), today = day();
    if (e.login.day === today) return false;
    e.login.streak = e.login.day === yesterday() ? e.login.streak + 1 : 1;
    e.login.day = today;
    credit(a, LOGIN[Math.min(e.login.streak, LOGIN.length) - 1], 'login', { streak: e.login.streak });
    return true;
  }
  // the counted badges owned ([{ id: 'km:500', tier: 0 }]): each tier pays once
  function badges(a, owned) {
    const e = ecoOf(a);
    let any = false;
    for (const b of owned) {
      if (e.paid.includes(b.id)) continue;
      e.paid.push(b.id);
      credit(a, BADGE_TIERS[Math.min(b.tier, BADGE_TIERS.length - 1)], 'badge', { badge: b.id });
      any = true;
    }
    return any;
  }
  // a track finished alone
  function finish(a, body) {
    const trackId = String(body.trackId || '');
    if (!/^[0-9a-f]{64}$/.test(trackId)) return [400, { error: 'bad track' }];
    const e = ecoOf(a), now = Date.now();
    if (now - (e.lastFinish || 0) < FINISH_EVERY) return [200, { gained: 0, gains: [], ...state(a) }];
    e.lastFinish = now;
    const gains = [], pay = (n, reason, more = {}) => { const g = credit(a, n, reason, more, true); if (g) gains.push({ coins: g, reason, ...more }); return g; };   // announced by the game
    let gained = 0;
    if (e.today.client < CLIENT_CAP) {
      const n = Math.min(FINISH, CLIENT_CAP - e.today.client);
      e.today.client += n;
      gained += pay(n, 'finish');
    }
    const short = trackId.slice(0, 16);
    if (officialTracks.has(trackId) && !e.maps.includes(short)) {
      e.maps.push(short);
      gained += pay(FIRST_FINISH, 'firstFinish', { trackId });
    }
    const week = weekly();
    if (week != null && week.trackId === trackId && e.week !== week.endTime) {
      e.week = week.endTime;
      e.free++;
      gained += pay(WEEKLY, 'weekly', { trackId });
    }
    return [200, { gained, gains, ...state(a) }];
  }
  // a new personal best on a track of the mod (records.js)
  function record(a, trackId) {
    const e = ecoOf(a);
    if (e.today.records >= RECORDS_CAP) return false;
    e.today.records++;
    credit(a, RECORD, 'record', { trackId });
    return true;
  }
  // a special tournament ended (tournaments.js): its players' accounts, best first (null: no account)
  function tournament(accountsInOrder, x) {
    const paid = [];
    accountsInOrder.forEach((a, i) => {
      if (a == null) return;
      ecoOf(a).secret++;                // and a Secret crate to each player
      credit(a, TOURNAMENT[i] ?? TOURNAMENT_ENTRY, 'tournament', { place: i + 1, track: x.trackName, secret: 1 });
      paid.push(a);
    });
    return paid;
  }

  // ---------------------------------------------------------------- races between players
  // Each player of a race sends what the host gave: { uid (the race, drawn by the host), kind, special, grid (cars on
  // the grid), seconds (the winner's time), standings (account numbers by place, null for a player with no account) }.
  // Once two accounts of the race sent the same, every account in it is paid. Until then the reports wait RACE_WAIT.
  const pending = new Map();            // uid -> { time, reports: Map(account id -> key) }
  const settled = new Map();            // uid -> time (a late report is told it counted)
  const KINDS = ['race', 'tournament', 'endurance'];
  function payOf(place, grid, r, racesToday) {
    const beaten = Math.max(0, grid - place);
    const base = RACE_FINISH + RACE_PER_BEATEN * beaten + (place === 1 ? RACE_WIN : 0);
    let mult = r.kind === 'endurance' ? 2 : r.seconds >= 480 ? 2 : r.seconds >= 180 ? 1.5 : 1;
    if (r.special || r.kind === 'tournament') mult *= 1.5;
    const rate = racesToday < RACES_FULL ? 1 : racesToday < RACES_HALF ? 0.5 : 0.25;
    return Math.round(base * mult * rate);
  }
  // -> [status, body]; accountOf(id) -> { key, account } or null; paid(key) is told each account changed
  function race(a, body, accountOf, paid) {
    const now = Date.now();
    for (const [uid, p] of pending) if (now - p.time > RACE_WAIT) pending.delete(uid);
    for (const [uid, t] of settled) if (now - t > 2 * RACE_WAIT) settled.delete(uid);
    const uid = String(body.uid || ''), kind = String(body.kind || ''), grid = Number(body.grid), seconds = Math.round(Number(body.seconds));
    const standings = Array.isArray(body.standings) ? body.standings.map(id => (Number.isSafeInteger(id) && id > 0 ? id : null)) : null;
    if (!/^[0-9a-f]{16,32}$/.test(uid) || !KINDS.includes(kind) || !Number.isInteger(grid) || grid < 2 || grid > 64
      || !Number.isFinite(seconds) || seconds < 0 || seconds > 4 * 3600 || standings == null || standings.length === 0 || standings.length > grid) return [400, { error: 'bad race' }];
    const ids = standings.filter(id => id != null);
    if (new Set(ids).size !== ids.length) return [400, { error: 'bad race' }];
    if (!ids.includes(a.id)) return [403, { error: 'not in this race' }];
    if (settled.has(uid) || ecoOf(a).races.includes(uid)) return [200, { counted: true }];
    if (ids.length < 2) return [200, { counted: false, reason: 'alone' }];   // a race against players with no account pays nothing
    if (kind !== 'endurance' && seconds < RACE_MIN_SECONDS) return [200, { counted: false, reason: 'short' }];
    const r = { kind, special: body.special === true, grid, seconds, standings };
    const key = JSON.stringify([kind, r.special, grid, seconds, standings]);
    let p = pending.get(uid);
    if (p == null) { p = { time: now, reports: new Map() }; pending.set(uid, p); }
    p.reports.set(a.id, key);
    const agreeing = [...p.reports.values()].filter(k => k === key).length;
    if (agreeing < 2) return [202, { counted: false, reason: 'waiting' }];
    // agreed: everybody in the race is paid, by place
    pending.delete(uid);
    settled.set(uid, now);
    let mine = 0;
    standings.forEach((id, i) => {
      const found = id == null ? null : accountOf(id);
      if (found == null) return;
      const e = ecoOf(found.account);
      if (e.races.includes(uid)) return;
      e.races.push(uid);
      if (e.races.length > 50) e.races.splice(0, e.races.length - 50);
      const coins = payOf(i + 1, grid, r, e.today.races);
      e.today.races++;
      credit(found.account, coins, 'race', { place: i + 1, grid, kind, special: r.special }, id === a.id);   // the reporter's game announces its own
      if (id === a.id) mine = coins;
      paid(found.key);
    });
    log(`economy: race ${uid.slice(0, 8)} (${kind}, ${grid} cars, ${seconds} s) paid to ${ids.length} account(s)`);
    return [200, { counted: true, gained: mine }];
  }

  // ---------------------------------------------------------------- spending
  const pick = list => list[crypto.randomInt(list.length)];
  function rollRarity(e, floor, odds = ODDS) {
    let ranks = Object.keys(odds);
    const atLeast = r => ranks.filter(x => RANK.indexOf(x) >= RANK.indexOf(r));
    if (e.pity.l + 1 >= PITY_LEGENDARY) ranks = atLeast('legendary');
    else if (e.pity.e + 1 >= PITY_EPIC) ranks = atLeast('epic');
    if (floor) ranks = ranks.filter(x => RANK.indexOf(x) >= RANK.indexOf(floor));
    ranks = ranks.filter(x => pool[x]?.length);
    if (!ranks.length) return null;
    const total = ranks.reduce((s, x) => s + odds[x], 0);
    let roll = crypto.randomInt(1e9) / 1e9 * total;
    for (const x of ranks) { roll -= odds[x]; if (roll < 0) return x; }
    return ranks[ranks.length - 1];
  }
  function draw(a, floor, odds) {
    const e = ecoOf(a), rarity = rollRarity(e, floor, odds);
    if (rarity == null) return null;
    const rank = RANK.indexOf(rarity);
    e.pity.e = rank >= RANK.indexOf('epic') ? 0 : e.pity.e + 1;
    e.pity.l = rank >= RANK.indexOf('legendary') ? 0 : e.pity.l + 1;
    const item = pick(pool[rarity]);
    if (owns(a, item.id)) {
      if (!FRAGMENTS_ON) { e.dups[item.id] = (e.dups[item.id] || 0) + 1; return { id: item.id, rarity, duplicate: true, copies: e.dups[item.id] }; }
      e.frags += FRAGMENTS[rarity];
      return { id: item.id, rarity, duplicate: true, frags: FRAGMENTS[rarity] };
    }
    e.inv.push(item.id);
    return { id: item.id, rarity, duplicate: false };
  }
  function chest(a, body) {
    const type = String(body.type || ''), c = CHESTS[type], e = ecoOf(a);
    if (c == null) return [400, { error: 'no such crate' }];
    if (!Object.keys(pool).length) return [503, { error: 'no items' }];
    if (type === 'daily' && Date.now() < dailyNext(e)) return [409, { error: 'tomorrow', ...state(a) }];
    if (type !== 'daily' && (type === 'weekly' ? e.free < 1 : type === 'secret' ? e.secret < 1 : e.coins < c.price)) return [402, { error: 'not enough', ...state(a) }];
    if (type === 'daily') e.daily = Date.now(); else if (type === 'weekly') e.free--; else if (type === 'secret') e.secret--; else e.coins -= c.price;
    const got = [];
    for (let n = 0; n < c.items; n++) {
      // the floor: on the last item, if none of the others reached it
      const floor = c.floor && n === c.items - 1 && !got.some(g => RANK.indexOf(g.rarity) >= RANK.indexOf(c.floor)) ? c.floor : null;
      const g = draw(a, floor, c.odds);
      if (g) got.push(g);
    }
    log(`economy: #${a.id} opened a ${type} crate: ${got.map(g => g.id + (g.duplicate ? '(x2)' : '')).join(', ')}`);
    return [200, { items: got, ...state(a) }];
  }
  // a pack bought (BUNDLES): its items not owned yet, given at once, shown as cards
  function bundle(a, body) {
    const key = String(body.bundle || ''), b = BUNDLES[key], e = ecoOf(a);
    if (b == null) return [400, { error: 'no such pack' }];
    // an icon is owned too through its unlock (the account's, accounts.js unlocksOf)
    const missing = b.items.filter(id => items.has(id) && !owns(a, id) && !(items.get(id).unlock && hasUnlock(a, items.get(id).unlock)));
    if (!missing.length) return [409, { error: 'owned', ...state(a) }];
    if (e.coins < b.price) return [402, { error: 'not enough', ...state(a) }];
    e.coins -= b.price;
    e.inv.push(...missing);
    log(`economy: #${a.id} bought the ${key} pack: ${missing.join(', ')}`);
    return [200, { items: missing.map(id => ({ id, rarity: items.get(id).rarity, duplicate: false })), ...state(a) }];
  }
  // a badge of the shop bought (BADGE_SHOP): once
  function buyBadge(a, body) {
    const key = String(body.badge || ''), b = BADGE_SHOP[key], e = ecoOf(a);
    if (b == null) return [400, { error: 'no such badge' }];
    if (e.badges.includes(key)) return [409, { error: 'owned', ...state(a) }];
    if (e.coins < b.price) return [402, { error: 'not enough', ...state(a) }];
    e.coins -= b.price;
    e.badges.push(key);
    log(`economy: #${a.id} bought the ${key} badge`);
    return [200, { badge: key, ...state(a) }];
  }
  const badgesBought = a => ecoOf(a).badges.filter(b => BADGE_SHOP[b] != null);
  // SCRAP copies of an item mixed into one card: better odds than a crate's, at least the rarity of the item
  function scrap(a, body) {
    const e = ecoOf(a), id = String(body.item || ''), item = items.get(id);
    if (item == null || !pool[item.rarity]) return [400, { error: 'cannot be scrapped' }];
    if ((e.dups[id] || 0) < SCRAP) return [402, { error: 'not enough', ...state(a) }];
    e.dups[id] -= SCRAP;
    if (e.dups[id] === 0) delete e.dups[id];
    const g = draw(a, item.rarity, SCRAP_ODDS);
    log(`economy: #${a.id} scrapped ${SCRAP} ${id} into ${g?.id}${g?.duplicate ? '(x2)' : ''}`);
    return [200, { items: g ? [g] : [], ...state(a) }];
  }
  function craft(a, body) {
    if (!FRAGMENTS_ON) return [404, { error: 'not found' }];
    const item = items.get(String(body.item || '')), e = ecoOf(a);
    if (item == null || item.unlock || item.reward || CRAFT[item.rarity] == null) return [400, { error: 'cannot be made' }];
    if (owns(a, item.id)) return [409, { error: 'owned', ...state(a) }];
    if (e.frags < CRAFT[item.rarity]) return [402, { error: 'not enough', ...state(a) }];
    e.frags -= CRAFT[item.rarity];
    e.inv.push(item.id);
    log(`economy: #${a.id} made ${item.id}`);
    return [200, { item: item.id, ...state(a) }];
  }

  // ---------------------------------------------------------------- the cars already driven, and the gifts
  // once per account: the parts of the cars it drives (its liveries, sent by the game) were its own; since RESET
  // nobody keeps them (an older game still asks: nothing more)
  function starter(a, body) {
    const e = ecoOf(a);
    if (e.starter || e.reset === RESET) { e.starter = true; return [200, { kept: [], ...state(a) }]; }
    const styles = Array.isArray(body.styles) ? body.styles.filter(s => typeof s === 'string' && s.length <= 200).slice(0, STARTER_STYLES) : [];
    const kept = [];
    for (const style of styles) {
      let b;
      try { b = Buffer.from(style.replace(/-/g, '+').replace(/_/g, '/'), 'base64'); } catch { continue; }
      if (b.length < 16 || b[0] !== 0) continue;
      const parts = { pattern: b[1], rims: b[2], exhaust: b[3], wing: b.length >= 20 ? b[19] & 127 : 0, body: b.length >= 21 ? b[20] : 0 };
      for (const [kind, index] of Object.entries(parts)) {
        const item = items.get(kind + ':' + index);
        if (item == null || item.unlock || item.rarity === 'common' || e.inv.includes(item.id)) continue;
        e.inv.push(item.id);
        kept.push(item.id);
      }
    }
    e.starter = true;
    if (kept.length) log(`economy: #${a.id} keeps the parts of their cars: ${kept.join(', ')}`);
    return [200, { kept, ...state(a) }];
  }
  // a creator gives (or takes) an item that is not an icon (those are the account's unlocks)
  const isItem = id => items.has(id) && !items.get(id).unlock;
  function give(a, id, on) {
    const e = ecoOf(a);
    e.inv = on ? [...new Set([...e.inv, id])] : e.inv.filter(i => i !== id);
  }
  function gift(a, coins) {
    const e = ecoOf(a);
    if (coins >= 0) credit(a, coins, 'gift');
    else e.coins = Math.max(0, e.coins + coins);
  }

  // the Marché (market.js): the items a crate can give are the ones traded
  const item = id => items.get(id) ?? null;
  const tradable = id => { const i = items.get(id); return i != null && !i.unlock && !i.reward && ODDS[i.rarity] != null; };
  const pay = (a, coins, reason, more) => credit(a, coins, reason, more);

  return { ecoOf, state, news, login, badges, finish, record, tournament, race, chest, bundle, buyBadge, badgesBought, scrap, craft, starter, isItem, give, gift, items: () => catalogue.length, item, tradable, owns, pay };
}

module.exports = { createEconomy };
