/* Card scores · the app: drawing the screen, buttons and forms, and start-up. */

function render() {
  const a = document.activeElement;
  if (a && /INPUT|SELECT/.test(a.tagName) && $('#app').contains(a)) { pendingRender = true; return; }
  pendingRender = false;
  const sx = $('#strip') ? $('#strip').scrollLeft : null;
  POOL = V.s === 'game' && game() ? game().seats : V.s === 'setup' && V.seats ? V.seats.filter(Boolean) : null;
  const html = V.s === 'setup' ? setup() : V.s === 'game' ? gameScreen() : V.s === 'records' ? records() : V.s === 'h2h' ? h2h() : V.s === 'backup' ? backupScreen() : V.s === 'players' ? playersScreen() : home();
  $('#app').innerHTML = html + modal();
  try { localStorage.setItem(VK, JSON.stringify(V)); } catch (e) {}
  const st = $('#strip');
  if (st) { const on = st.querySelector('.on'); if (sx != null) st.scrollLeft = sx; if (on && (on.offsetLeft < st.scrollLeft || on.offsetLeft + on.offsetWidth > st.scrollLeft + st.clientWidth)) st.scrollLeft = on.offsetLeft - st.clientWidth / 2 + on.offsetWidth / 2; }
  if (scrollSel) { scrollSel = false; const sr = $('.pr.sel'); if (sr) sr.scrollIntoView({block: 'nearest'}); }
  if (chartRO) { chartRO.disconnect(); chartRO = null; }
  const svg = $('#chart');
  if (svg) { chartRO = new ResizeObserver(drawChart); chartRO.observe(svg.parentNode); drawChart(); }
}
document.addEventListener('focusout', () => setTimeout(() => { if (pendingRender) render(); }, 0));

/* ---------- actions ---------- */
const clean = v => String(v || '').trim().replace(/\s+/g, ' ').slice(0, 24);
function addPlayer(first, last, color) {
  first = clean(first); last = clean(last);
  if (!first || !last) return null;
  const ex = Object.values(store.players).find(p => p.name.toLowerCase() === first.toLowerCase() && (p.last || '').toLowerCase() === last.toLowerCase());
  if (ex) return ex.id;
  const p = {id: uid(), name: first, last};
  if (okHex(color)) p.color = color;
  put('players', p);
  return p.id;
}
function seatPlayer(id) {
  if (V.seats.includes(id)) return;
  const i = V.seats.findIndex(v => !v);
  if (i >= 0) V.seats[i] = id;
}
/* swipe right on an in-progress game to reveal Delete */
const SW = 104;
let sw = null, lastSwipe = 0;
const setX = (f, x, anim) => { f.classList.toggle('anim', !!anim); f.style.transform = x ? `translateX(${x}px)` : ''; f.dataset.x = x; f.parentNode.classList.toggle('on', x > 0); };
const closeAll = except => document.querySelectorAll('.swf').forEach(f => { if (f !== except && +f.dataset.x) setX(f, 0, true); });
document.addEventListener('pointerdown', e => {
  const f = e.target.closest('.swf'); if (!f) { if (!e.target.closest('.swdel')) closeAll(); return; }
  sw = {f, x0: e.clientX, y0: e.clientY, base: +f.dataset.x || 0, drag: false, id: e.pointerId};
});
document.addEventListener('pointermove', e => {
  if (!sw || e.pointerId !== sw.id) return;
  const dx = e.clientX - sw.x0, dy = e.clientY - sw.y0;
  if (!sw.drag) { if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) { sw.drag = true; closeAll(sw.f); } else if (Math.abs(dy) > 10) { sw = null; return; } else return; }
  setX(sw.f, Math.max(0, Math.min(SW + 20, sw.base + dx)));
});
const endSwipe = e => {
  if (!sw || e.pointerId !== sw.id) return;
  if (sw.drag) { lastSwipe = Date.now(); setX(sw.f, (+sw.f.dataset.x || 0) > SW / 2 ? SW : 0, true); }
  sw = null;
};
document.addEventListener('pointerup', endSwipe);
document.addEventListener('pointercancel', endSwipe);
document.addEventListener('click', e => {
  const f = e.target.closest('.swf');
  if (f && (Date.now() - lastSwipe < 400 || +f.dataset.x)) { e.preventDefault(); if (Date.now() - lastSwipe >= 400) setX(f, 0, true); return; }
  const el = e.target.closest('[data-act]'); if (!el) return;
  const act = el.dataset.act, g = V.s === 'game' ? game() : null;
  /* the game's own buttons first (each game file lists its actions) */
  const own = g && MOD(g).actions && MOD(g).actions[act];
  if (own) return own(g, el);
  switch (act) {
    case 'home': go({s: 'home'}); break;
    case 'go': go({s: el.dataset.s, f: V.f}); break;
    case 'setup': go({s: 'setup', m: el.dataset.m, n: null, seats: [], dealer: null, opts: {}}); break;
    case 'opt': { const o = MODULES[V.m].options.find(x => x.key === el.dataset.k); V.opts = {...V.opts, [o.key]: o.choices.find(c => String(c) === el.dataset.v)}; render(); break; }
    case 'count': { const k = +el.dataset.v; const old = V.seats.filter(Boolean); V.n = k; V.seats = Array.from({length: k}, (_, i) => old[i] || null); V.dealer = null; render(); break; }
    case 'lastseats': { const last = Object.values(store.games).filter(x => x.module === V.m).sort((a, b) => (b.created || 0) - (a.created || 0))[0]; if (last) { V.n = last.seats.length; V.seats = last.seats.slice(); V.dealer = null; } render(); break; }
    case 'pick': seatPlayer(el.dataset.id); render(); break;
    case 'seat': { const i = +el.dataset.i; if (V.seats.every(Boolean)) V.dealer = i; else if (V.seats[i]) V.seats[i] = null; render(); break; }
    case 'clearseats': V.seats = V.seats.map(() => null); V.dealer = null; render(); break;
    case 'dealer': V.dealer = +el.dataset.i; render(); break;
    case 'start': startGame(); break;
    case 'delgame': del('games', el.dataset.id); break;
    case 'open': go({s: 'game', id: el.dataset.id, tab: 'round', r: null}); break;
    case 'tab': V.tab = el.dataset.t; render(); break;
    case 'ask': V.ask = el.dataset.q; render(); break;
    case 'noask': V.ask = null; render(); break;
    case 'doask': { const id = V.id; V.ask = null; go({s: 'home'}); if (id) del('games', id); break; }
    case 'col': {
      const c = el.dataset.c, ctx = el.dataset.ctx;
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      if (ctx === 'new') { V.newCol = c; V.addErr = null; render(); }
      else if (ctx === 'edit') { V.editCol = c; render(); }
      else if (ctx === 'modal' && store.players[V.pickFor]) { const p = store.players[V.pickFor]; V.ask = null; put('players', Object.assign({}, p, {color: c})); startGame(); }
      break;
    }
    case 'filt': V.f = el.dataset.f === 'all' ? null : el.dataset.f; render(); break;
    case 'edit': V.edit = el.dataset.id; V.addErr = null; V.ef = V.el = V.editCol = null; window.scrollTo(0, 0); render(); break;
    case 'noedit': V.edit = null; V.addErr = null; V.ef = V.el = V.editCol = null; render(); break;
    case 'dl': {
      const a = document.createElement('a'), d = new Date();
      a.href = URL.createObjectURL(new Blob([backupJSON()], {type: 'application/json'}));
      a.download = `card-scores-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      say('Backup file saved. On iPhone it goes to Files → Downloads.'); break;
    }
    case 'syncsave': saveSyncFile(); break;
    case 'copybk': navigator.clipboard.writeText(backupJSON()).then(() => say('Backup copied. Paste it into Notes or an email to keep it.'), () => say('Couldn’t copy. Use Save backup file instead.', true)); break;
    case 'restoretext': { const t = $('#restoretext').value.trim(); if (t) restore(t); else say('Paste backup text into the box first.', true); break; }
    case 'rmplayer': { const id = el.dataset.id; V.edit = null; del('players', id); break; }
  }
});
document.addEventListener('input', e => {
  const k = {newfirst: 'nf', newlast: 'nl', renfirst: 'ef', renlast: 'el'}[e.target.id];
  if (k) V[k] = e.target.value;
});
function startGame() {
  if (V.s !== 'setup' || V.dealer == null || !V.seats.every(Boolean)) return render();
  const miss = V.seats.find(id => !(store.players[id] && okHex(store.players[id].color)));
  if (miss) { V.ask = 'colour'; V.pickFor = miss; return render(); }
  const M = MODULES[V.m], opts = {};
  (M.options || []).forEach(o => { opts[o.key] = (V.opts || {})[o.key] ?? o.choices[0]; });
  const ng = newGame(V.m, V.seats.slice(), V.dealer, opts);
  saveGame(ng); go({s: 'game', id: ng.id, tab: 'round', r: null});
}
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'addform') {
    const f = $('#newfirst'), l = $('#newlast');
    f.blur(); l.blur();
    if (!clean(f.value) || !clean(l.value)) { V.addErr = 'Enter both a first and a second name.'; render(); return; }
    const ex = Object.values(store.players).find(p => p.name.toLowerCase() === clean(f.value).toLowerCase() && (p.last || '').toLowerCase() === clean(l.value).toLowerCase());
    if (!ex && !V.newCol) { V.addErr = 'Pick a colour for ' + clean(f.value) + '.'; render(); return; }
    const id = addPlayer(f.value, l.value, V.newCol);
    V.addErr = null; V.nf = V.nl = V.newCol = null;
    if (id) seatPlayer(id);
    render();
  } else if (e.target.id === 'renameform') {
    const p = store.players[V.edit], first = clean($('#renfirst').value), last = clean($('#renlast').value);
    $('#renfirst').blur(); $('#renlast').blur();
    if (!p) return render();
    if (!first || !last) { V.addErr = 'Enter both a first and a second name.'; return render(); }
    const dup = Object.values(store.players).find(q => q.id !== p.id && q.name.toLowerCase() === first.toLowerCase() && (q.last || '').toLowerCase() === last.toLowerCase());
    if (dup) { V.addErr = `There’s already a player called ${first} ${last}.`; return render(); }
    const color = okHex(V.editCol) ? V.editCol : p.color; V.edit = null; V.addErr = null; V.ef = V.el = V.editCol = null; put('players', Object.assign({}, p, {name: first, last}, okHex(color) ? {color} : {}));
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'syncfile' && e.target.files[0]) { e.target.files[0].text().then(syncFrom, () => say('Couldn’t read that file.', true)); return; }
  if (e.target.id === 'restorefile' && e.target.files[0]) { e.target.files[0].text().then(restore, () => say('Couldn’t read that file.', true)); return; }
  if (e.target.id === 'h2ha' || e.target.id === 'h2hb') { V[e.target.id === 'h2ha' ? 'a' : 'b'] = e.target.value || null; e.target.blur(); render(); }
});

/* ---------- boot ---------- */
/* small screens: label each table cell with its column heading */
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true});
try { const v = JSON.parse(localStorage.getItem(VK) || 'null'); if (v && v.s) V = v; } catch (e) {}
V.ask = null;
if (V.s === 'game' && !store.games[V.id]) V = {s: 'home'};
render();
if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
