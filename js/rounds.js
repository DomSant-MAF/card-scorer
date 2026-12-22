/* Card scores · the kit for round-by-round games (Clag, Sets).
   A round game says what its rounds are, how a round is scored and how a round is entered;
   roundGame() fills in the rest: totals, live standings, the round strip, results,
   the scoreboard, the chart and the home-screen summary. */

const rlist = g => MOD(g).rounds(g);
const complete = (g, r) => MOD(g).complete(g, r);
const pts = (g, r, p) => MOD(g).pts(g, r, p);
function firstOpen(g) { const L = rlist(g).length; for (let r = 0; r < L; r++) if (!complete(g, r)) return r; return L; }
const lastDone = g => { let l = -1; rlist(g).forEach((_, r) => { if (complete(g, r)) l = r; }); return l; };
/* the round on screen: the one picked from the strip, else the first unfinished one */
const curR = g => V.r != null ? V.r : Math.min(firstOpen(g), rlist(g).length - 1);

function roundTotals(g, upto) {
  const L = upto == null ? rlist(g).length - 1 : upto;
  return g.seats.map((_, p) => { let t = 0; for (let r = 0; r <= L; r++) if (complete(g, r)) t += pts(g, r, p); return t; });
}
/* the next player in playing order with nothing entered yet */
function nextEmpty(g, r, from) {
  const arr = MOD(g).entries(g, r), o = orderOf(g, r);
  const start = from == null ? 0 : o.indexOf(from) + 1;
  for (let k = 0; k < o.length; k++) { const p = o[(start + k) % o.length]; if (arr[p] == null) return p; }
  return null;
}
/* pick up a new round on screen: select its first empty player */
function enterRound(g, r) { if (V.selR !== r) { V.selR = r; V.sel = nextEmpty(g, r, null); V.buf = ''; } }

function standings(g) {
  const t = totals(g), rk = ranksOf(t), ld = lastDone(g), rl = rlist(g), mx = Math.max(...t);
  const idx = g.seats.map((_, i) => i).sort((a, b) => t[b] - t[a] || a - b);
  return `<div class="stand"><h3>Live standings <span>${ld < 0 ? 'before round 1' : 'after round ' + (ld + 1) + (rl[ld].label !== String(ld + 1) ? ' (' + esc(rl[ld].label) + ')' : '')}</span></h3>
    ${idx.map(i => `<div class="sr"><span class="pl">${place(rk[i], rk)}</span>${av(i, g.seats[i])}<span class="nm">${esc(pname(g.seats[i]))}</span><span class="tt">${t[i]}</span><span class="bh">${t[i] === mx ? (ld < 0 ? '' : 'leads') : '−' + (mx - t[i])}</span></div>`).join('')}</div>`;
}
function strip(g, r) {
  const fo = firstOpen(g), seps = MOD(g).seps || [];
  return `<div class="strip" id="strip">${rlist(g).map((rd, i) => `${seps.includes(i - 1) ? '<span class="gap"></span>' : ''}<button data-act="goto" data-r="${i}" class="${i === r ? 'on' : complete(g, i) ? 'dn' : ''} ${rd.label.length > 2 || rd.type === 'mis' ? 'sp' : ''}" ${i > fo ? 'disabled' : ''} aria-label="Round ${i + 1}">${esc(rd.label)}</button>`).join('')}</div>`;
}
function results(g, extra) {
  const t = totals(g), rk = ranksOf(t), idx = g.seats.map((_, i) => i).sort((a, b) => t[b] - t[a] || a - b);
  const winners = idx.filter(i => rk[i] === 1).map(i => pname(g.seats[i]));
  return `${strip(g, -1)}<div class="done"><h2>${esc(winners.join(' & '))} ${winners.length > 1 ? 'share the win' : 'wins'}</h2><p class="mut">Finished ${fmtDate(g.finished)}. Tap any round above to correct it.${extra || ''}</p>
    <div class="podium">${idx.map(i => `<div class="pod ${rk[i] === 1 ? 'win' : ''}"><span class="pl">${place(rk[i], rk)}</span>${av(i, g.seats[i])}<b>${esc(pname(g.seats[i]))}</b><span class="tt">${t[i]}</span></div>`).join('')}</div></div>${footer(g)}`;
}
/* the round screen's frame: strip, standings beside (wide screens), the round, the keypad */
const roundFrame = (g, r, main, pad) => `${strip(g, r)}<div class="rt"><aside class="rside">${standings(g)}${pad}</aside>
  <section class="rmain">${main}${pad}</section></div>${pad ? '' : footer(g)}`;
/* one row per player, in playing order */
function playerRow(g, p, d, label, val, ariaVal, mid, right) {
  return `<div class="pr ${p === d ? 'dl' : ''} ${V.sel === p ? 'sel' : ''}" style="${pv(g.seats[p])}">
      ${av(p, g.seats[p])}
      <button class="nm" data-act="sel" data-p="${p}">${esc(pname(g.seats[p]))}${p === d ? '<small>Dealer</small>' : label ? `<small>${label}</small>` : ''}</button>
      <button class="val ${val == null ? 'empty' : ''}" data-act="sel" data-p="${p}" aria-label="${ariaVal} for ${esc(pname(g.seats[p]))}">${val == null ? '–' : val}</button>
      ${mid}${right}</div>`;
}

/* the funny comment for a finished round */
const roundQuip = (g, r) => complete(g, r) ? quip(g, r, g.seats.map((_, p) => pts(g, r, p)), roundTotals(g, r), r > 0 ? roundTotals(g, r - 1) : null, i => ({name: pname(g.seats[i]), col: pc(g.seats[i])}), rlist(g)[r].name) : '';

function boardTab(g) {
  const M = MOD(g), t = totals(g), rk = ranksOf(t), fo = firstOpen(g), cur = curR(g), seps = M.seps || [];
  const head = g.seats.map((id, i) => `<th class="nm">${av(i, id, 'sm')} ${esc(pname(id))}</th>`).join('');
  const tot = `<tr class="tot"><th>Total</th>${t.map(v => `<td>${v}</td>`).join('')}</tr>`;
  const rows = rlist(g).map((rd, r) => {
    const d = dealerOf(g, r);
    const cells = g.seats.map((_, p) => { const [cls, inner] = M.cell(g, r, p); return `<td class="${p === d ? 'dl' : ''} ${cls}">${inner}</td>`; }).join('');
    return `<tr data-act="goto" data-r="${r}" class="${seps.includes(r) ? 'sep' : ''} ${r > fo ? 'fut' : ''} ${r === cur && !complete(g, r) ? 'cur' : ''}"><th>${M.rowHead ? M.rowHead(g, r) : esc(rd.label)}</th>${cells}</tr>`;
  }).join('');
  return `<div class="scroll"><table class="sb"><thead><tr><th></th>${head}</tr><tr><th>Place</th>${rk.map(v => `<td><b>${place(v, rk)}</b></td>`).join('')}</tr>${tot}</thead><tbody>${rows}</tbody><tfoot>${tot}</tfoot></table></div>
  <p class="legend">${M.legend} Grey shading marks the dealer. Tap a played round to change it.</p>`;
}
/* chart data: total score after each round. Fixed-length games show every round to come. */
function roundSeries(g) {
  const M = MOD(g), rl = M.fixed ? rlist(g) : rlist(g).slice(0, lastDone(g) + 1);
  const labels = ['Start', ...rl.map(rd => rd.label)], cum = g.seats.map(() => 0), pts_ = g.seats.map(() => [[0, 0]]);
  rl.forEach((rd, r) => { if (!complete(g, r)) return; g.seats.forEach((_, p) => { cum[p] += pts(g, r, p); pts_[p].push([r + 1, cum[p]]); }); });
  return {labels, seps: (M.seps || []).map(r => r + 1), mis: rl.map((rd, r) => rd.type === 'mis' ? r + 1 : -1).filter(x => x >= 0),
    lines: g.seats.map((id, p) => ({col: pc(id), name: pname(id), pts: pts_[p]}))};
}

const ROUND_ACTIONS = {
  goto(g, el) {
    const r = el.dataset.r;
    if (r === 'end') V.r = null;
    else { const ri = +r; if (ri > firstOpen(g)) return; V.r = ri === firstOpen(g) ? null : ri; }
    V.tab = 'round'; V.selR = undefined; render();
    if (el.closest('.next, tbody')) window.scrollTo(0, 0);
  },
  sel(g, el) {
    const p = +el.dataset.p; V.sel = V.sel === p ? null : p;
    if (V.sel != null) { const v = MOD(g).entries(g, curR(g))[p]; V.buf = v == null ? '' : String(v); }
    scrollSel = true; render();
  }
};

function roundGame(spec) {
  const fo = g => Math.min(firstOpen(g), rlist(g).length - 1) + 1;
  return {
    unit: 'round', totals: roundTotals, series: roundSeries,
    progress: g => { const rd = rlist(g)[fo(g) - 1]; return {title: `${esc(spec.name)} · round ${fo(g)}${spec.fixed ? ' of ' + rlist(g).length : ''}`, sub: rd.name === 'Round ' + rd.label ? '' : esc(rd.name)}; },
    subtitle: g => g.status === 'done' ? 'Finished ' + fmtDate(g.finished) : `Round ${fo(g)}${spec.fixed ? ' of ' + rlist(g).length : ''}`,
    tabs: g => [['round', g.status === 'done' && V.r == null ? 'Results' : 'Round'], ['board', 'Scoreboard'], ['chart', 'Chart']],
    view: (g, tab) => tab === 'board' ? boardTab(g) : spec.play(g),
    ...spec,
    actions: {...ROUND_ACTIONS, ...spec.actions}
  };
}
