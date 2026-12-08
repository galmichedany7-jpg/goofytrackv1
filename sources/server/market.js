// The Marché (2.30): the players sell each other the garage items of the crates, for Goofy Coins.
//
// An item put on sale leaves its seller at once (a copy drawn again first, else the item itself, which the garage then
// locks): the server holds it until somebody buys it, its seller takes it back, or the listing runs out (it then goes
// back to its seller). A sale pays the seller the price less FEE % (those coins leave the game: they keep the
// crates worth their price). Only the items a crate can give are traded: no commons (everybody's), no icons (the
// account's unlocks), no rewards. Nothing is ever bought with real money.
//
// The listings and the sales are kept with each account (a.eco.market), saved with it (accounts.js):
//   { list: [{ id, item, price, created, expires, copy }], sold: [{ item, price, time }], bought: [{ item, price, time }] }
// Over all accounts, the sales of the last STATS_DAYS days give each item its average price and trend.
//
//   GET  /account/market                        -> { listings, stats, mine, rules, coins }
//   POST /account/market { action: 'list', item, price, days }
//   POST /account/market { action: 'buy', listing }
//   POST /account/market { action: 'cancel', listing }
const crypto = require('crypto');

const FEE = 5;                                  // % of the price, paid by the seller
const MIN_PRICE = 50, MAX_PRICE = 20000;
const MAX_LISTINGS = 10;                        // per player at a time
const DAYS = [1, 3, 7];                         // how long a listing may stay
const STATS_DAYS = 30, KEEP_SALES = 50;
const DAY = 24 * 3600 * 1000;

// all(): [{ key, account }] of every account; ecoOf(a); item(id) -> catalogue entry; tradable(id); pay(a, coins,
// reason, more); give(a, id): the item back to an account (a copy if owned); changed(key): save it
function createMarket({ all, ecoOf, item, tradable, owns, pay, changed, log = console.log }) {
  const marketOf = a => {
    const e = ecoOf(a), m = (e.market ??= {});
    m.list ??= []; m.sold ??= []; m.bought ??= [];
    return m;
  };
  // an item to an account: to its garage if it has not got it, else as a copy (Recycling)
  function receive(a, id) {
    const e = ecoOf(a);
    if (owns(a, id)) e.dups[id] = (e.dups[id] || 0) + 1;
    else e.inv.push(id);
  }
  // the listings run out: back to their sellers
  function sweep() {
    const now = Date.now();
    for (const { key, account } of all()) {
      const m = account.eco?.market;
      if (!m?.list?.length) continue;
      const left = m.list.filter(l => l.expires > now);
      if (left.length === m.list.length) continue;
      for (const l of m.list) if (l.expires <= now) receive(account, l.item);
      m.list = left;
      changed(key);
    }
  }
  const sellerOf = a => ({ id: a.id, name: a.profile?.nickname || a.name, countryCode: a.profile?.countryCode ?? null });
  const publicListing = (l, a) => ({ id: l.id, item: l.item, rarity: item(l.item)?.rarity, price: l.price, created: l.created, expires: l.expires, seller: sellerOf(a) });

  // each item's sales of the last STATS_DAYS days: average, count, trend (last week against the weeks before),
  // and the average by day (oldest first) for the chart
  function stats() {
    const since = Date.now() - STATS_DAYS * DAY, by = new Map();
    for (const { account } of all()) for (const s of account.eco?.market?.sold || []) {
      if (s.time < since) continue;
      (by.get(s.item) ?? by.set(s.item, []).get(s.item)).push(s);
    }
    const out = {};
    for (const [id, sales] of by) {
      const avg = list => (list.length ? Math.round(list.reduce((t, s) => t + s.price, 0) / list.length) : null);
      const week = Date.now() - 7 * DAY, recent = avg(sales.filter(s => s.time >= week)), before = avg(sales.filter(s => s.time < week));
      const days = Array.from({ length: STATS_DAYS }, (_, i) => avg(sales.filter(s => Math.floor((s.time - since) / DAY) === i)));
      out[id] = { avg: avg(sales), count: sales.length, trend: recent != null && before ? Math.round((recent - before) / before * 100) : 0, days };
    }
    return out;
  }
  const rules = { fee: FEE, minPrice: MIN_PRICE, maxPrice: MAX_PRICE, maxListings: MAX_LISTINGS, days: DAYS };

  function view(a) {
    sweep();
    const listings = [];
    for (const { account } of all()) for (const l of account.eco?.market?.list || []) if (account !== a) listings.push(publicListing(l, account));
    listings.sort((x, y) => y.created - x.created);
    const m = marketOf(a);
    return [200, { listings, stats: stats(), mine: { list: m.list.map(l => publicListing(l, a)), sold: m.sold.slice(-20), bought: m.bought.slice(-20) }, rules, coins: ecoOf(a).coins }];
  }

  function list(a, key, body) {
    const id = String(body.item || ''), price = Number(body.price), days = Number(body.days), e = ecoOf(a), m = marketOf(a);
    if (!tradable(id)) return [400, { error: 'not tradable' }];
    if (!Number.isInteger(price) || price < MIN_PRICE || price > MAX_PRICE) return [400, { error: 'bad price' }];
    if (!DAYS.includes(days)) return [400, { error: 'bad duration' }];
    if (m.list.length >= MAX_LISTINGS) return [409, { error: 'too many listings' }];
    // a copy first (nothing changes on the car), else the item itself
    let copy = false;
    if ((e.dups[id] || 0) > 0) { e.dups[id]--; if (!e.dups[id]) delete e.dups[id]; copy = true; }
    else if (e.inv.includes(id)) e.inv = e.inv.filter(i => i !== id);
    else return [403, { error: 'not yours' }];
    const now = Date.now(), l = { id: crypto.randomBytes(6).toString('hex'), item: id, price, created: now, expires: now + days * DAY, copy };
    m.list.push(l);
    changed(key);
    log(`market: #${a.id} sells ${id} for ${price} GC (${days} d)`);
    return view(a);
  }

  function find(listingId) {
    for (const { key, account } of all()) {
      const l = account.eco?.market?.list?.find(x => x.id === listingId);
      if (l) return { key, account, l };
    }
    return null;
  }

  function buy(a, key, body) {
    sweep();
    const found = find(String(body.listing || ''));
    if (found == null) return [404, { error: 'gone', ...view(a)[1] }];
    const { account: seller, key: sellerKey, l } = found;
    if (seller === a) return [409, { error: 'your own' }];
    const e = ecoOf(a);
    if (e.coins < l.price) return [402, { error: 'not enough', ...view(a)[1] }];
    e.coins -= l.price;
    receive(a, l.item);
    const sm = marketOf(seller), now = Date.now();
    sm.list = sm.list.filter(x => x !== l);
    const net = l.price - Math.floor(l.price * FEE / 100);
    pay(seller, net, 'sale', { item: l.item, price: l.price });
    sm.sold.push({ item: l.item, price: l.price, time: now });
    if (sm.sold.length > KEEP_SALES) sm.sold.splice(0, sm.sold.length - KEEP_SALES);
    const bm = marketOf(a);
    bm.bought.push({ item: l.item, price: l.price, time: now });
    if (bm.bought.length > KEEP_SALES) bm.bought.splice(0, bm.bought.length - KEEP_SALES);
    changed(key); changed(sellerKey);
    log(`market: #${a.id} bought ${l.item} from #${seller.id} for ${l.price} GC`);
    const [, out] = view(a);
    return [200, { bought: { item: l.item, rarity: item(l.item)?.rarity, price: l.price }, ...out }];
  }

  function cancel(a, key, body) {
    const m = marketOf(a), l = m.list.find(x => x.id === String(body.listing || ''));
    if (l == null) return [404, { error: 'gone', ...view(a)[1] }];
    m.list = m.list.filter(x => x !== l);
    receive(a, l.item);
    changed(key);
    return view(a);
  }

  function post(a, key, body) {
    switch (body.action) {
      case 'list': return list(a, key, body);
      case 'buy': return buy(a, key, body);
      case 'cancel': return cancel(a, key, body);
      default: return [400, { error: 'bad action' }];
    }
  }
  return { view, post, sweep, rules };
}

module.exports = { createMarket, FEE };
