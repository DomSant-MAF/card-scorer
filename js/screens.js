/* Card scores · screens shared by every game: home, new game, the game frame and chart,
   records, head to head, players, backup and the pop-up questions. */

function statusLine() {
  return saveOk ? `<p class="status ok"><i></i>Saved on this device. Works with no signal. Use Sync to share scores with your other devices.</p>`
    : `<p class="status warn"><i></i>This browser isn’t letting the app save (private browsing?). Use a normal window or the Home Screen app.</p>`;
}
function home() {
  const active = Object.values(store.games).filter(g => g.status === 'active').sort((a, b) => (b.updated || 0) - (a.updated || 0));
  const fin = doneGames().slice(0, 15);
  const mods = `<div class="tiles">${Object.values(MODULES).map(M => `
    <div class="hero" style="--c:${M.color}"><div class="tico ${M.icon === '♠' ? 'k' : ''}" aria-hidden="true">${M.icon}</div>
      <h2>${esc(M.name)}</h2><p>${M.short}</p>
      <button class="btn inv" data-act="setup" data-m="${M.id}">New game</button></div>`).join('')}</div>`;
  const gi = (g, title, sub) => inPool(g.seats, () => {
    const t = totals(g), mx = Math.max(...t), lead = g.seats.filter((_, i) => t[i] === mx).map(id => pname(id));
    return `<button class="gi" style="--m:${MOD(g).color}" data-act="open" data-id="${g.id}"><span><b>${title}</b><span class="avs">${g.seats.map((id, i) => av(i, id)).join('')}</span><span class="mut">${sub}</span></span><span class="rt_"><small>${lead.length > 2 ? 'Tied top' : esc(lead.join(' & ')) + (g.status === 'done' ? ' won' : lead.length > 1 ? ' lead' : ' leads')}</small><b>${mx}</b></span></button>`;
  });
  const carry = g => inPool(g.seats, () => { const {title, sub} = MOD(g).progress(g); return gi(g, title, (sub ? sub + ' · ' : '') + esc(g.seats.map(id => pname(id)).join(', '))); });
  return `<header class="top hd"><h1 class="big"><small>Game night</small>Card scores</h1></header>
  <main class="wide"><div class="cols"><div>
    <section>${mods}</section>
    <nav class="quick"><button class="btn" data-act="go" data-s="records">Records</button><button class="btn" data-act="go" data-s="h2h">Head to head</button><button class="btn ghost" data-act="go" data-s="backup">Sync${syncInfo().at && unsynced() ? '<i class="dot" title="Changes not synced yet"></i>' : ''}</button></nav>
    </div><div>
    ${active.length ? `<section><h3>Carry on</h3><div class="list">${active.map(g => `<div class="sw"><button class="swdel" data-act="delgame" data-id="${g.id}" tabindex="-1">Delete</button><div class="swf">${carry(g)}</div></div>`).join('')}</div><p class="mut" style="font-size:14px;margin-top:8px">Swipe a game to the right to delete it.</p></section>` : ''}
    <section><h3>Finished games</h3>${fin.length ? `<div class="list">${fin.map(g => { const t = totals(g), mx = Math.max(...t); return inPool(g.seats, () => gi(g, `${esc(g.seats.filter((_, i) => t[i] === mx).map(id => pname(id)).join(' & '))} won ${esc(MOD(g).name)}`, `${fmtDate(g.finished)} · ${g.seats.length} players`)); }).join('')}</div>` : `<p class="empty">No finished games yet. Wins and head-to-head records build up from here.</p>`}</section>
    ${statusLine()}
    <p class="mut" style="font-size:14px">To install: in Safari tap Share → Add to Home Screen. In Chrome on iPhone tap Share → Add to Home Screen; on Android or a computer use the menu → Install app. Each browser keeps its own scores.</p>
  </div></div></main>`;
}

/* New game: the game's own options (if any), how many players, seating, first dealer. */
function setup() {
  const M = MODULES[V.m], S = V, opts = V.opts || {};
  const all = Object.values(store.players).sort((a, b) => fullName(a.id).localeCompare(fullName(b.id)));
  const seated = new Set(S.seats.filter(Boolean));
  const last = Object.values(store.games).filter(g => g.module === M.id).sort((a, b) => (b.created || 0) - (a.created || 0))[0];
  let body = (M.options || []).map(o => { const v = opts[o.key] ?? o.choices[0]; return `<section><h2>${esc(o.label)}</h2><div class="seg">${o.choices.map(c => `<button data-act="opt" data-k="${o.key}" data-v="${c}" class="${v === c ? 'on' : ''}">${esc(c)}</button>`).join('')}</div>${o.note ? `<p class="mut" style="margin-top:8px">${o.note(v)}</p>` : ''}</section>`; }).join('');
  body += `<section><h2>How many players?</h2><div class="seg">${Array.from({length: M.max - M.min + 1}, (_, i) => M.min + i).map(k => `<button data-act="count" data-v="${k}" class="${S.n === k ? 'on' : ''}">${k}</button>`).join('')}</div>
  ${last && !S.n ? `<p style="margin-top:12px"><button class="link" data-act="lastseats">Same seating as last game (${esc(inPool(last.seats, () => last.seats.map(id => pname(id))).join(', '))})</button></p>` : ''}</section>`;
  if (S.n) {
    const nextSeat = S.seats.findIndex(v => !v);
    const full = nextSeat === -1;
    const seats = S.seats.map((id, i) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / S.n, x = 50 + 40 * Math.cos(a), y = 50 + 40 * Math.sin(a);
      const cls = ['seat', id ? 'full' : '', i === nextSeat ? 'next' : '', full && S.dealer === i ? 'dealer' : ''].join(' ');
      return `<button class="${cls}" style="left:${x}%;top:${y}%;${id ? 'box-shadow:inset 0 -7px 0 ' + pc(id) : ''}" data-act="seat" data-i="${i}"><span><small>Seat ${i + 1}${full && S.dealer === i ? ' · deals' : ''}</small><b>${id ? esc(pname(id)) : (i === nextSeat ? 'Next' : '–')}</b></span></button>`;
    }).join('');
    const note = M.seatNote ? M.seatNote(S.n) : '';
    body += `<section class="seating"><h2>Seating</h2><p class="mut">${full ? 'Tap a seat, or a name below, to choose who deals first. <button class="link" data-act="clearseats">Change seating</button>' : 'Tap names in seating order, going clockwise. Tap a filled seat to clear it.'}${note ? ' ' + note : ''}</p>
      <div class="tbl"><div class="felt">${full ? (S.dealer == null ? esc(M.dealQ) : esc(pname(S.seats[S.dealer])) + ' deals first') : 'Clockwise →'}</div>${seats}</div>`;
    if (!full) {
      const free = all.filter(p => !seated.has(p.id));
      body += `${free.length ? `<div class="chips">${free.map(p => `<button data-act="pick" data-id="${p.id}">${okHex(p.color) ? `<span class="cdot" style="background:${p.color}"></span>` : ''}${esc(fullName(p.id))}</button>`).join('')}</div>` : ''}
        <form class="add names" id="addform" novalidate><p class="lbl">New player</p><input id="newfirst" value="${esc(V.nf || '')}" placeholder="First name" autocomplete="off" autocapitalize="words" maxlength="24" aria-label="First name"><input id="newlast" value="${esc(V.nl || '')}" placeholder="Second name" autocomplete="off" autocapitalize="words" maxlength="24" aria-label="Second name"><p class="lbl">Their colour</p>${palette(V.newCol, null, 'new')}<button class="btn" type="submit">Add player</button>${V.addErr ? `<p class="err">${esc(V.addErr)}</p>` : ''}</form>`;
    } else {
      body += `<h3>Who deals first?</h3><p class="mut">${esc(M.dealHint)}</p><div class="chips">${S.seats.map((id, i) => `<button data-act="dealer" data-i="${i}" style="${S.dealer === i ? 'background:#fff8e1;border-color:#e2b93b' : ''}">${esc(pname(id))}</button>`).join('')}</div>
        <p style="margin-top:16px"><button class="btn w" data-act="start" ${S.dealer == null ? 'disabled' : ''}>Start game</button></p>`;
    }
    body += `</section>`;
  }
  return `<header class="top hd"><button class="ib" data-act="home" aria-label="Back">‹</button><h1>New game<small>${esc(M.name)}</small></h1></header><main class="wide"><p class="mut">${esc(M.blurb)}</p>${body}</main>`;
}

/* The game frame: title, the game's tabs, and the chosen tab. The Chart tab is the same for every game. */
function gameScreen() {
  const g = game();
  if (!g) return `<header class="top hd"><button class="ib" data-act="home" aria-label="Back">‹</button><h1>Game</h1></header><main><p class="empty">This game isn’t available any more.</p></main>`;
  const M = MOD(g), tabs = M.tabs(g), tab = tabs.some(t => t[0] === V.tab) ? V.tab : tabs[0][0];
  return `<div class="hd"><header class="top"><button class="ib" data-act="home" aria-label="Home">‹</button><h1>${esc(M.name)}<small>${M.subtitle(g)}</small></h1></header>
  ${tabBtns(tabs, tab)}</div>
  <main class="wide">${tab === 'chart' ? chartTab(g) : M.view(g, tab)}</main>`;
}
function chartTab(g) {
  const u = MOD(g).unit;
  return MOD(g).series(g).lines.every(o => o.pts.length < 2) ? `<p class="empty">The score chart fills in once the first ${u} is scored.</p>` :
    `<h3>Total score after each ${u}</h3><p class="mut" style="font-size:14px">Swipe the chart sideways to see earlier ${u}s.</p><div class="chartwrap"><div class="scroll"><svg class="chart" id="chart" role="img" aria-label="Line chart of total scores after every ${u}"></svg></div><svg class="chartax" id="chartax" aria-hidden="true"></svg></div>`;
}
function niceStep(range) {
  const raw = range / 5, mag = 10 ** Math.floor(Math.log10(raw || 1)), f = raw / mag;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
}
let chartRO = null;
function drawChart() {
  const svg = $('#chart'); if (!svg) return; const g = game(); if (!g) return;
  const {labels, seps, mis, lines} = MOD(g).series(g), L = labels.length;
  const all = lines.flatMap(o => o.pts.map(q => q[1]));
  const hi = Math.max(0, ...all), lo = Math.min(0, ...all);
  const step = niceStep(Math.max(hi - lo, 10)), top = Math.ceil(hi / step) * step || step, bot = Math.floor(lo / step) * step;
  const l = 52, rm = 150, tp = 20, bt = 44;
  const W = Math.max(svg.parentNode.clientWidth, l + rm + (L - 1) * 38), H = 380;
  const xs = i => l + 22 + i * (W - l - 22 - rm) / Math.max(L - 1, 1), ys = v => tp + (top - v) * (H - tp - bt) / (top - bot);
  let s = '', ax = '';
  for (let v = bot; v <= top + step / 2; v += step) {
    const y = ys(v);
    s += `<line x1="${l}" x2="${W - rm + 8}" y1="${y}" y2="${y}" stroke="${v === 0 ? '#9ca3af' : '#e5e7eb'}" stroke-width="${v === 0 ? 1.5 : 1}"/>`;
    ax += `<text x="${l - 10}" y="${y + 5}" text-anchor="end" font-size="13" font-weight="800" fill="#4b5563">${Math.round(v * 10) / 10}</text>`;
  }
  seps.forEach(r => { const x = (xs(r) + xs(r + 1)) / 2; s += `<line x1="${x}" x2="${x}" y1="${tp - 8}" y2="${H - bt + 8}" stroke="#c3c8d2" stroke-dasharray="4 4"/>`; });
  labels.forEach((t, i) => { const m = mis.includes(i); s += `<text x="${xs(i)}" y="${H - 14}" text-anchor="middle" font-size="13" font-weight="${m || t.length > 2 ? 700 : 400}" fill="${m ? '#d62839' : '#4b5563'}">${esc(t)}</text>`; });
  lines.forEach(o => {
    s += `<polyline points="${o.pts.map(q => xs(q[0]) + ',' + ys(q[1])).join(' ')}" fill="none" stroke="${o.col}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`;
    s += o.pts.map(q => `<circle cx="${xs(q[0])}" cy="${ys(q[1])}" r="4" fill="#fff" stroke="${o.col}" stroke-width="2.5"><title>${esc(o.name)}: ${q[1]}</title></circle>`).join('');
  });
  const labs = lines.map(o => { const q = o.pts[o.pts.length - 1]; return {o, x: xs(q[0]), y: ys(q[1]), v: q[1]}; }).sort((a, b) => a.y - b.y);
  for (let i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 18) labs[i].y = labs[i - 1].y + 18;
  labs.forEach(k => { s += `<text x="${k.x + 10}" y="${k.y + 5}" font-size="15" font-weight="900" fill="${txtOf(k.o.col)}">${esc(k.o.name)} · ${k.v}</text>`; });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.style.width = W + 'px'; svg.style.height = H + 'px';
  svg.innerHTML = s;
  const axe = $('#chartax');
  if (axe) { axe.setAttribute('viewBox', `0 0 ${l} ${H}`); axe.style.width = l + 'px'; axe.style.height = H + 'px'; axe.innerHTML = `<rect width="${l}" height="${H}" fill="#fff"/><line x1="${l - 1}" x2="${l - 1}" y1="${tp - 6}" y2="${H - bt + 6}" stroke="#e5e7eb"/>` + ax; }
  const sc = svg.parentNode; if (!svg.dataset.sc) { svg.dataset.sc = 1; sc.scrollLeft = sc.scrollWidth; }
}
function playerStats() {
  const S = {};
  for (const p of Object.values(store.players)) S[p.id] = {played: 0, wins: 0, sum: 0, best: null};
  for (const g of doneGames(V.f)) {
    const t = totals(g), mx = Math.max(...t);
    g.seats.forEach((id, i) => { const s = S[id]; if (!s) return; s.played++; s.sum += t[i]; if (t[i] === mx) s.wins++; s.best = s.best == null ? t[i] : Math.max(s.best, t[i]); });
  }
  return S;
}
const fbar = () => `<div class="fbar">${[['all', 'All games'], ...Object.values(MODULES).map(M => [M.id, M.name])].map(([k, t]) => `<button data-act="filt" data-f="${k}" class="${(V.f || 'all') === k ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>`;
const fname = () => !V.f || V.f === 'all' ? 'all games' : MODULES[V.f].name + ' games';
function records() {
  const S = playerStats(), ps = Object.values(store.players).sort((a, b) => S[b.id].wins - S[a.id].wins || (S[b.id].played ? S[b.id].wins / S[b.id].played : 0) - (S[a.id].played ? S[a.id].wins / S[a.id].played : 0) || a.name.localeCompare(b.name));
  const shown = ps.filter(p => S[p.id].played);
  POOL = shown.map(p => p.id);
  return `<header class="top hd"><button class="ib" data-act="home" aria-label="Back">‹</button><h1>Records<small>Finished ${fname()}</small></h1><button class="ib" data-act="go" data-s="h2h">Head to head</button></header>
  <main>${fbar()}${!shown.length ? `<p class="empty">No finished ${esc(fname())} yet.</p>` : ''}${shown.length ? `<table class="rec stack"><thead><tr><th>Player</th><th>Wins</th><th>Played</th><th>Win rate</th><th>Average</th><th>Best</th></tr></thead><tbody>${shown.map(p => { const s = S[p.id]; return `<tr><td><b>${esc(pname(p.id))}</b></td><td class="n">${s.wins}</td><td class="n">${s.played}</td><td class="n">${s.played ? Math.round(100 * s.wins / s.played) + '%' : '–'}</td><td class="n">${s.played ? Math.round(s.sum / s.played) : '–'}</td><td class="n">${s.best ?? '–'}</td></tr>`; }).join('')}</tbody></table>
  <p class="mut" style="font-size:14px;margin-top:10px">Shared wins count as a win for each player. Abandoned games don’t count. Players appear once they’ve finished a game.</p>` : ''}
  ${Object.values(MODULES).filter(M => M.stats && (!V.f || V.f === M.id)).map(M => M.stats()).join('')}
  <p style="margin-top:16px"><button class="btn ghost w" data-act="go" data-s="players">Edit players</button></p></main>`;
}
function h2h() {
  const pl = playedIds(V.f), ps = Object.values(store.players).filter(p => pl.has(p.id)).sort((a, b) => fullName(a.id).localeCompare(fullName(b.id)));
  POOL = ps.map(p => p.id);
  if (V.a && !pl.has(V.a)) V.a = null;
  if (V.b && !pl.has(V.b)) V.b = null;
  const opt = sel => `<option value="">Choose…</option>` + ps.map(p => `<option value="${p.id}" ${sel === p.id ? 'selected' : ''}>${esc(pname(p.id))}</option>`).join('');
  const A = V.a, B = V.b;
  let out = '';
  if (A && B && A !== B) {
    const gs = doneGames(V.f).filter(g => g.seats.includes(A) && g.seats.includes(B));
    if (!gs.length) out = `<p class="empty">${esc(pname(A))} and ${esc(pname(B))} haven’t finished any ${esc(fname())} together yet.</p>`;
    else {
      let aA = 0, bA = 0, lv = 0, wA = 0, wB = 0, sA = 0, sB = 0, bestA = 0, bestB = 0;
      const rows = gs.map(g => {
        const t = totals(g), mx = Math.max(...t), rk = ranksOf(t), i = g.seats.indexOf(A), j = g.seats.indexOf(B);
        if (t[i] > t[j]) { aA++; bestA = Math.max(bestA, t[i] - t[j]); } else if (t[j] > t[i]) { bA++; bestB = Math.max(bestB, t[j] - t[i]); } else lv++;
        if (t[i] === mx) wA++; if (t[j] === mx) wB++;
        sA += t[i]; sB += t[j];
        return `<tr><td>${fmtDate(g.finished)}</td><td>${esc(MOD(g).name)}</td><td class="n">${t[i]} (${place(rk[i], rk)})</td><td class="n">${t[j]} (${place(rk[j], rk)})</td><td>${t[i] > t[j] ? esc(pname(A)) : t[j] > t[i] ? esc(pname(B)) : 'Level'}</td></tr>`;
      }).join('');
      const N = gs.length, pa = 100 * aA / N, pb = 100 * bA / N, pl = 100 - pa - pb;
      const c = (l, x, y) => `<div class="cmp"><b class="${x > y ? 'lead' : ''}">${x}</b><span class="l">${l}</span><b class="${y > x ? 'lead' : ''}">${y}</b></div>`;
      out = `<section><div class="big"><div><b>${N}</b><span>games played together</span></div><div><b>${aA}–${bA}${lv ? '–' + lv : ''}</b><span>finished higher${lv ? ' (then level)' : ''}</span></div></div>
        <div class="bar" role="img" aria-label="${esc(pname(A))} higher ${aA}, ${esc(pname(B))} higher ${bA}, level ${lv}">${aA ? `<div style="width:${pa}%;background:${pc(A)}">${aA}</div>` : ''}${lv ? `<div style="width:${pl}%;background:#9ca3af">${lv}</div>` : ''}${bA ? `<div style="width:${pb}%;background:${pc(B)}">${bA}</div>` : ''}</div>
        <div class="vs" style="margin-top:12px"><b style="color:${txtOf(pc(A))}">${esc(pname(A))}</b><span class="x">v</span><b style="color:${txtOf(pc(B))};text-align:right">${esc(pname(B))}</b></div>
        ${c('Finished higher', aA, bA)}${c('Game wins', wA, wB)}${c('Average score', Math.round(sA / N), Math.round(sB / N))}${c('Biggest margin', bestA, bestB)}</section>
        <section><h3>Games</h3><table class="rec stack"><thead><tr><th>Date</th><th>Game</th><th>${esc(pname(A))}</th><th>${esc(pname(B))}</th><th>Higher</th></tr></thead><tbody>${rows}</tbody></table></section>`;
    }
  } else if (A && A === B) out = `<p class="empty">Pick two different players.</p>`;
  else out = `<p class="empty">Pick two players to compare every finished game they’ve both played.</p>`;
  return `<header class="top hd"><button class="ib" data-act="home" aria-label="Back">‹</button><h1>Head to head</h1></header>
  <main>${fbar()}${ps.length < 2 ? `<p class="empty">Head to head fills in once at least two players have finished a game together.</p>` : ''}<section class="vs"><select id="h2ha" aria-label="First player">${opt(A)}</select><span class="x">v</span><select id="h2hb" aria-label="Second player">${opt(B)}</select></section>${out}</main>`;
}
function playersScreen() {
  const ps = Object.values(store.players).sort((a, b) => fullName(a.id).localeCompare(fullName(b.id)));
  const count = id => Object.values(store.games).filter(g => g.seats.includes(id)).length;
  let edit = '';
  if (V.edit && store.players[V.edit]) {
    const p = store.players[V.edit], n = count(p.id);
    edit = `<div class="card ed-card"><h3>Edit ${esc(fullName(p.id))}</h3><form class="add names" id="renameform" novalidate style="margin-top:0"><input id="renfirst" value="${esc(V.ef ?? p.name)}" placeholder="First name" maxlength="24" aria-label="First name" autocapitalize="words"><input id="renlast" value="${esc(V.el ?? (p.last || ''))}" placeholder="Second name" maxlength="24" aria-label="Second name" autocapitalize="words"><p class="lbl">Colour${okHex(V.editCol || p.color) ? '' : ' <span class="need">· not chosen yet</span>'}</p>${palette(V.editCol || p.color, p.id, 'edit')}<button class="btn" type="submit">Save</button>${V.addErr ? `<p class="err">${esc(V.addErr)}</p>` : ''}</form>
      <div class="row">${n ? `<p class="mut" style="margin:8px 0 0;font-size:14px">In ${n} game${n === 1 ? '' : 's'}, so can be renamed but not deleted.</p>` : `<button class="link red" data-act="rmplayer" data-id="${p.id}">Delete ${esc(fullName(p.id))}</button>`}<button class="link" data-act="noedit">Cancel</button></div></div>`;
  }
  return `<header class="top hd"><button class="ib" data-act="go" data-s="records" aria-label="Back">‹</button><h1>Players<small>${ps.length} saved</small></h1></header>
  <main>${edit}${ps.length ? `<div class="list">${ps.map(p => { const n = count(p.id); return `<button class="gi pl-i" data-act="edit" data-id="${p.id}"><span class="plrow">${av(0, p.id)}<span><b>${esc(fullName(p.id))}</b><span class="mut">${n ? n + ' game' + (n === 1 ? '' : 's') : 'No games yet'}${p.last ? '' : ' · <span class="need">second name needed</span>'}${okHex(p.color) ? '' : ' · <span class="need">no colour yet</span>'}</span></span></span><span class="mut">Edit ›</span></button>`; }).join('')}</div>` : `<p class="empty">No players yet. Add them when you start a new game.</p>`}
  <p class="mut" style="font-size:14px;margin-top:10px">Players without a finished game are kept here but don’t show on Records or Head to head.</p></main>`;
}
function backupScreen() {
  const np = Object.keys(store.players).length, ng = Object.keys(store.games).length, last = syncInfo().at;
  return `<header class="top"><button class="ib" data-act="home" aria-label="Back">‹</button><h1>Sync and backup</h1></header>
  <main>${V.msg ? `<p class="msg ${V.msgBad ? 'bad' : ''}" role="status">${esc(V.msg)}</p>` : ''}
    <section class="sync"><h2>Sync with your other devices</h2>
      <p class="mut">Keeps one file in iCloud Drive that your phone and iPad both use. ${last ? `This device last synced ${fmtDate(last)} at ${new Date(last).toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'})}${unsynced() ? ', and has changes since then' : ''}.` : 'This device hasn’t synced yet.'}</p>
      ${V.syncSave ? `<div class="step"><b>Step 2 of 2:</b> save the file back to iCloud Drive so your other device gets these scores. Choose <b>Save to Files</b>, pick the same folder, and tap <b>Replace</b>.</div>
      <button class="btn w" data-act="syncsave">Save sync file</button>` : `<label class="btn w" for="syncfile">Sync now: choose the sync file…</label><input type="file" id="syncfile" accept=".json,application/json,text/plain" hidden>
      <p style="margin-top:10px"><button class="link" data-act="syncsave">No sync file yet? Save one now</button></p>`}
      <details class="how"><summary>How it works</summary><ol>
        <li><b>First time, on the device with your scores:</b> tap <i>Save one now</i>, choose <b>Save to Files</b>, then <b>iCloud Drive</b>. Keep the name <code>${SYNCF}</code>.</li>
        <li><b>Each time after</b>, on either device: tap <b>Sync now</b> and pick that file. The app combines it with this device’s scores.</li>
        <li>Then tap <b>Save sync file</b> and replace the old file, so the other device gets everything next time it syncs.</li></ol>
        <p class="mut">Where a game or a player’s name or colour was changed on both devices, the most recent change wins. Games and players deleted on one device are deleted on the other. If the same person was added on both devices, they’re joined into one player.</p></details></section>
    <section><h2>Backup</h2><p class="mut">This device holds ${np} player${np === 1 ? '' : 's'} and ${ng} game${ng === 1 ? '' : 's'}. Scores live only in this browser, so keep a backup somewhere safe (Files, Notes or email) every so often.</p>
      <div class="list"><button class="btn ghost w" data-act="dl">Save backup file</button><button class="btn ghost w" data-act="copybk">Copy backup as text</button></div></section>
    <section><h2>Restore</h2><p class="mut">Adds players and games from a backup. Anything already here is kept; where the same game is in both, the most recently changed copy wins.</p>
      <div class="list"><label class="btn ghost w" for="restorefile">Choose backup file…</label><input type="file" id="restorefile" accept=".json,application/json,text/plain" hidden>
      <textarea id="restoretext" placeholder="…or paste backup text here" aria-label="Backup text"></textarea><button class="btn ghost w" data-act="restoretext">Restore from pasted text</button></div></section>
  </main>`;
}
function say(m, bad) { V.msg = m; V.msgBad = !!bad; render(); window.scrollTo(0, 0); }
function modal() {
  if (!V.ask) return '';
  const g = game(), q = V.ask, box = (inner, label) => `<div class="modal" role="dialog" aria-modal="true"${label ? ` aria-label="${label}"` : ''}><div class="card">${inner}</div></div>`;
  if (q === 'colour' && store.players[V.pickFor])
    return box(`<h3>Pick a colour for ${esc(fullName(V.pickFor))}</h3><p class="mut">They’ll keep this colour in every game. You can change it later in Edit players.</p>${palette(null, V.pickFor, 'modal')}<div class="row"><button class="btn ghost" data-act="noask">Not now</button></div>`, 'Pick a colour');
  const own = g && MOD(g).modal ? MOD(g).modal(g, q) : '';
  if (own) return box(own);
  const dl = q === 'delete';
  return box(`<h3>${dl ? 'Delete game' : 'Abandon game'}</h3><p>${dl ? 'Delete this finished game? It will be removed from wins and head-to-head records.' : 'Abandon this game? It will be deleted and won’t count towards any records.'}</p><div class="row"><button class="btn ghost" data-act="noask">Keep it</button><button class="btn red" data-act="doask">${dl ? 'Delete' : 'Abandon'}</button></div>`);
}
