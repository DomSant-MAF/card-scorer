/* Card scores · core: helpers, colours, storage, player names and the game registry.
   Nothing in here knows about any particular card game. */

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const sum = a => a.reduce((t, v) => t + (v || 0), 0);
const ord = n => n + ((n % 100 > 10 && n % 100 < 14) ? 'th' : (['th','st','nd','rd'][n % 10] || 'th'));
const sign = v => v > 0 ? '+' + v : v < 0 ? '−' + Math.abs(v) : '0';
const fmtDate = t => t ? new Date(t).toLocaleDateString(undefined, {day:'numeric', month:'short', year:'numeric'}) : '';
const ini = name => (Array.from(String(name).trim())[0] || '?').toUpperCase();
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
const CROSS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

/* ---------- colours: each player picks their own; no two players share one ---------- */
const PALETTE = [
  ['#d62839', 'Red'], ['#b3122e', 'Crimson'], ['#ff4d6d', 'Watermelon'], ['#8b1e3f', 'Burgundy'],
  ['#ff6b1a', 'Orange'], ['#c2410c', 'Rust'], ['#ff9f1c', 'Tangerine'], ['#ffb4a2', 'Peach'],
  ['#f5b700', 'Gold'], ['#ffd60a', 'Lemon'], ['#e9c46a', 'Sand'], ['#b08900', 'Mustard'],
  ['#a3d900', 'Lime'], ['#6abf4b', 'Grass'], ['#138a4b', 'Green'], ['#0b6e4f', 'Forest'],
  ['#52b788', 'Mint'], ['#808000', 'Olive'], ['#00a88f', 'Teal'], ['#0f8a9a', 'Petrol'],
  ['#2ec4b6', 'Turquoise'], ['#7bdff2', 'Ice'], ['#00b4d8', 'Aqua'], ['#41b6e6', 'Sky'],
  ['#3a86ff', 'Azure'], ['#1f4fd1', 'Royal blue'], ['#4361ee', 'Cobalt'], ['#0b3a99', 'Navy'],
  ['#1e3a5f', 'Midnight'], ['#7a3fd1', 'Purple'], ['#9d4edd', 'Violet'], ['#c77dff', 'Lilac'],
  ['#5b2a86', 'Plum'], ['#4a1d6e', 'Aubergine'], ['#b5179e', 'Magenta'], ['#f72585', 'Hot pink'],
  ['#ff5ca8', 'Pink'], ['#ff8fab', 'Rose'], ['#e5989b', 'Blush'], ['#8d5524', 'Chocolate'],
  ['#a0522d', 'Sienna'], ['#6f4e37', 'Coffee'], ['#c68b59', 'Caramel'], ['#d4a373', 'Biscuit'],
  ['#6b7280', 'Slate'], ['#94a3b8', 'Silver'], ['#374151', 'Charcoal'], ['#111827', 'Black']];
const NOCOL = '#c9ced6';
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lumOf = h => { const c = hexRgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const crOf = (a, b) => { const x = lumOf(a), y = lumOf(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const fgOf = c => crOf(c, '#ffffff') >= 3 ? '#fff' : '#111827';
const txtOf = c => { let rgb = hexRgb(c), h = c; for (let k = 0; k < 14 && crOf(h, '#ffffff') < 3.5; k++) { rgb = rgb.map(v => Math.round(v * 0.86)); h = '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join(''); } return h; };
const okHex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const pc = id => (store.players[id] && okHex(store.players[id].color) && store.players[id].color) || NOCOL;
const pvc = c => `--c:${c};--f:${fgOf(c)};--t:${txtOf(c)}`;
const pv = id => pvc(pc(id));

/* ---------- storage: kept on this device ---------- */
/* deleted: when each removed game or player went, so a sync can remove it on the other device too.
   alias: players joined after the same person was added on two devices (old id → kept id). */
const store = {players: {}, games: {}, deleted: {players: {}, games: {}}, alias: {}};
const LSK = 'cardscores:v1', VK = 'cardscores:view';
let saveOk = true;
try {
  const d = JSON.parse(localStorage.getItem(LSK) || 'null');
  if (d) { Object.assign(store.players, d.players || {}); Object.assign(store.games, d.games || {}); Object.assign(store.deleted.players, (d.deleted || {}).players); Object.assign(store.deleted.games, (d.deleted || {}).games); Object.assign(store.alias, d.alias); }
} catch (e) {}
const lsSave = () => {
  try { localStorage.setItem(LSK, JSON.stringify({players: store.players, games: store.games, deleted: store.deleted, alias: store.alias})); saveOk = true; }
  catch (e) { saveOk = false; }
};
function put(col, obj) { obj.updated = Date.now(); store[col][obj.id] = obj; lsSave(); render(); }
function del(col, id) { delete store[col][id]; store.deleted[col][id] = Date.now(); lsSave(); render(); }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

/* ---------- names: show the first name, adding just enough of the second name to tell
   apart players with the same first name. POOL is who to compare against. ---------- */
let POOL = null;
const fullName = id => { const p = store.players[id]; return p ? [p.name, p.last].filter(Boolean).join(' ') : 'Player'; };
const inPool = (pool, f) => { const o = POOL; POOL = pool; try { return f(); } finally { POOL = o; } };
function pname(id, pool) {
  const p = store.players[id]; if (!p) return 'Player';
  pool = pool || POOL || Object.keys(store.players);
  const key = q => q.name.trim().toLowerCase();
  const same = [...new Set(pool)].map(x => store.players[x]).filter(q => q && key(q) === key(p));
  if (same.length < 2 || !same.includes(p)) return p.name;
  const lasts = same.map(q => (q.last || '').trim());
  const mx = Math.max(...lasts.map(l => l.length));
  let k = 1;
  for (; k < mx; k++) { const sl = lasts.map(l => l.slice(0, k).toLowerCase()); if (new Set(sl).size === sl.length) break; }
  const mine = (p.last || '').trim().slice(0, k);
  return mine ? p.name + ' ' + mine : p.name;
}
const inits = id => { const p = store.players[id]; if (!p) return '?'; const n = pname(id); return ini(p.name) + (n !== p.name ? n.slice(p.name.length + 1) : ''); };
const av = (i, id, cls) => { const t = inits(id); return `<span class="av ${cls || ''} ${t.length > 2 ? 'three' : t.length > 1 ? 'two' : ''}" style="${pv(id)}" aria-hidden="true">${esc(t)}</span>`; };
function palette(sel, forId, ctx) {
  const taken = new Map();
  Object.values(store.players).forEach(p => { if (okHex(p.color) && p.id !== forId) taken.set(p.color.toLowerCase(), p); });
  return `<div class="pal" role="radiogroup" aria-label="Colour">${PALETTE.map(([c, nm]) => { const t = taken.get(c); return `<button type="button" role="radio" aria-checked="${sel === c}" aria-label="${nm}${t ? ', taken by ' + esc(fullName(t.id)) : ''}" title="${nm}${t ? ' (' + esc(fullName(t.id)) + ')' : ''}" class="${sel === c ? 'on' : ''} ${t ? 'tk' : ''}" style="--c:${c}" data-act="col" data-ctx="${ctx}" data-c="${c}" ${t ? 'disabled' : ''}></button>`; }).join('')}</div>`;
}

/* ---------- games: the registry ----------
   Each game file calls register({...}). See README "Adding a game" for the fields. */
const MODULES = {};
const register = M => { MODULES[M.id] = M; };
const MOD = g => MODULES[g.module] || MODULES.tricks;

/* Seating and dealing, shared by every game. r counts rounds or hands from 0. */
const n_ = g => g.seats.length;
const dealerOf = (g, r) => (g.dealer0 + r) % n_(g);
const orderOf = (g, r) => { const d = dealerOf(g, r), n = n_(g); return Array.from({length: n}, (_, k) => (d + 1 + k) % n); };

/* Scores, one total per seat. The game decides how they're added up. */
const totals = (g, upto) => MOD(g).totals(g, upto);
const ranksOf = t => t.map(v => 1 + t.filter(x => x > v).length);
const place = (rk, all) => (all.filter(x => x === rk).length > 1 ? '=' : '') + ord(rk);

function newGame(mod, seats, dealer0, opts) {
  return {id: uid(), module: mod, seats, dealer0, status: 'active', created: Date.now(), ...MODULES[mod].create(seats.length, opts || {})};
}
function saveGame(g) { if (MOD(g).update) MOD(g).update(g); put('games', g); }
const finishGame = g => { g.status = 'done'; if (!g.finished) g.finished = Date.now(); };
const reopenGame = g => { g.status = 'active'; delete g.finished; };
const doneGames = f => Object.values(store.games).filter(g => g.status === 'done' && (!f || f === 'all' || g.module === f)).sort((a, b) => (b.finished || 0) - (a.finished || 0));
const playedIds = f => { const s = new Set(); doneGames(f).forEach(g => g.seats.forEach(id => s.add(id))); return s; };

/* ---------- view state ---------- */
let V = {s: 'home'};
let pendingRender = false, scrollSel = false;
const go = v => { V = v; V.msg = null; window.scrollTo(0, 0); render(); };
const game = () => store.games[V.id];
const tabBtns = (tabs, cur) => `<nav class="tabs">${tabs.map(([k, t]) => `<button data-act="tab" data-t="${k}" class="${cur === k ? 'on' : ''}">${t}</button>`).join('')}</nav>`;
const footer = g => `<p style="margin-top:24px"><button class="link red" data-act="ask" data-q="${g.status === 'done' ? 'delete' : 'abandon'}">${g.status === 'done' ? 'Delete this game' : 'Abandon this game'}</button></p>`;
