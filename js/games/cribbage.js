/* Card scores · Cribbage: peg round a 60-hole board, first to 121 (twice round) or 61 (once round).
   2 or 3 players, or 4 as two pairs of partners. Scores are kept as a log of pegs, so undo is easy:
   {t:'pts', s: side, n: points} and {t:'next'} between hands. */
{
  const sidesOf = g => g.seats.length === 4 ? [[0, 2], [1, 3]] : g.seats.map((_, i) => [i]);
  const sideOfSeat = (g, i) => g.seats.length === 4 ? i % 2 : i;
  const sideName = (g, s) => sidesOf(g)[s].map(i => pname(g.seats[i])).join(' & ');
  const sideCol = (g, s) => pc(g.seats[sidesOf(g)[s][0]]);
  const sideWin = (g, s) => sidesOf(g)[s].length > 1 ? 'win' : 'wins';

  function cribState(g) {
    const S = sidesOf(g), sc = S.map(() => 0), back = S.map(() => -1), last = S.map(() => 0), hands = [[]];
    let h = 0;
    for (const m of g.log || []) {
      if (m.t === 'next') { h++; hands.push([]); continue; }
      if (!S[m.s]) continue;
      back[m.s] = sc[m.s]; sc[m.s] += m.n; last[m.s] = m.n; hands[h].push(m);
    }
    return {S, sc, back, last, hand: h, hands};
  }

  /* ---------- a match: best of 3, 5 or 7. The loser of each game deals first in the next. ---------- */
  function nextGame(g) {
    const later = Object.values(store.games).find(x => x.match && g.match && x.match.id === g.match.id && x.created > g.created);
    if (later) return go({s: 'game', id: later.id, tab: 'round'});
    const st = cribState(g), lo = st.sc.indexOf(Math.min(...st.sc));
    const ng = newGame('crib', g.seats.slice(), st.S[lo][0], {target: g.target});
    ng.match = Object.assign({}, g.match);
    saveGame(ng); go({s: 'game', id: ng.id, tab: 'round'});
  }
  function matchInfo(g) {
    if (!g.match) return null;
    const gs = Object.values(store.games).filter(x => x.match && x.match.id === g.match.id).sort((a, b) => a.created - b.created);
    const wins = sidesOf(g).map(() => 0);
    gs.forEach(x => { if (x.status === 'done' && x.winSide != null && wins[x.winSide] != null) wins[x.winSide]++; });
    const need = Math.floor(g.match.best / 2) + 1, top = Math.max(...wins);
    return {gs, wins, need, done: top >= need, leader: wins.indexOf(top), num: gs.indexOf(g) + 1};
  }

  /* ---------- the board ----------
     Upright, like a real board. Each side has a track of two columns: up the outer column
     (holes 1–30), round the top and down the inner one (31–60). Holes are in fives.
     121 goes round twice, 61 once. Start holes and the game hole are at the bottom. */
  const HOLES = 60, PITCH = 15, FIVE = 8, BW = 300;
  function board(g, st) {
    const T = g.target, L = st.S.length, M = 44, CP = 34, SG = (BW - 2 * M - L * CP) / (L - 1);
    const top = 50, yb = top + 29 * PITCH + 5 * FIVE, H = yb + 92, gx = BW / 2, gy = yb + 52;
    const colX = (s, down) => M + s * (CP + SG) + (down ? CP : 0);
    const rowY = j => yb - (j - 1) * PITCH - Math.floor((j - 1) / 5) * FIVE;   // j = 1 at the bottom
    /* where a peg at score p sits (p ≤ 0: start holes; p ≥ T: the game hole) */
    const xy = (p, s) => {
      if (p <= 0) return [colX(s, false), yb + 22 + (p < 0 ? 16 : 0)];
      if (p >= T) return [gx + (s - (L - 1) / 2) * 14, gy];
      const h = (p - 1) % HOLES + 1;
      return h <= 30 ? [colX(s, false), rowY(h)] : [colX(s, true), rowY(61 - h)];
    };
    const cols = st.S.map((_, s) => sideCol(g, s));
    let o = `<defs><linearGradient id="wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2ad72"/><stop offset=".5" stop-color="#cf9459"/><stop offset="1" stop-color="#b87a42"/></linearGradient></defs>
      <rect width="${BW}" height="${H}" rx="${BW / 2 - 10}" ry="44" fill="url(#wood)"/>`;
    for (let k = 0; k < 7; k++) { const x = 20 + k * (BW - 40) / 6; o += `<path d="M${x} 20 C ${x - 10} ${H / 3}, ${x + 12} ${2 * H / 3}, ${x - 4} ${H - 20}" stroke="#a8692f" stroke-opacity=".16" fill="none" stroke-width="2"/>`; }
    if (SG > 100) o += `<text x="${gx}" y="${(top + yb) / 2}" text-anchor="middle" font-size="120" fill="#7a4518" fill-opacity=".14">♣</text>`;
    // tracks: a groove in the side's colour, up, round the top and down
    st.S.forEach((_, s) => {
      const a = colX(s, false), b = colX(s, true), y1 = rowY(30), r = CP / 2;
      o += `<path d="M${a} ${yb + 38} V${y1} A${r} ${r} 0 0 1 ${b} ${y1} V${yb}" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="20" stroke-linecap="round"/>`;
      o += `<path d="M${a} ${yb + 38} V${y1} A${r} ${r} 0 0 1 ${b} ${y1} V${yb}" fill="none" stroke="${cols[s]}" stroke-opacity=".8" stroke-width="2.5"/>`;
      for (let j = 1; j <= 30; j++) o += [a, b].map(x => `<circle cx="${x}" cy="${rowY(j)}" r="3.4" fill="#3a210d"/>`).join('');
      o += [22, 38].map(dy => `<circle cx="${a}" cy="${yb + dy}" r="3.4" fill="#3a210d"/>`).join('');
      // skunk line: past hole 30 on the way up (30 in a 61 game, 90 on the second lap of 121)
      o += `<line x1="${a - 9}" x2="${a + 9}" y1="${y1 - 9}" y2="${y1 - 9}" stroke="#d62839" stroke-width="3" stroke-linecap="round"/>`;
    });
    for (let j = 5; j <= 30; j += 5) o += `<text x="${M - 24}" y="${rowY(j) + 4}" text-anchor="middle" font-size="10.5" font-weight="900" fill="#4a2a10">${j}</text>`;
    for (let j = 1; j <= 26; j += 5) o += `<text x="${BW - M + 24}" y="${rowY(j) + 4}" text-anchor="middle" font-size="10.5" font-weight="900" fill="#4a2a10">${61 - j}</text>`;
    o += `<text x="${gx}" y="${top - 26}" text-anchor="middle" font-size="10" font-weight="900" fill="#b3122e">— SKUNK LINE · ${T === 121 ? 90 : 30} —</text>`;
    o += `<text x="${M - 24}" y="${yb + 33}" text-anchor="middle" font-size="9.5" font-weight="900" fill="#4a2a10">START</text>`;
    o += `<circle cx="${gx}" cy="${gy}" r="12" fill="#3a210d"/><text x="${gx}" y="${gy + 29}" text-anchor="middle" font-size="12" font-weight="900" fill="#3a210d">${T}</text>`;
    if (T > HOLES + 1) o += `<text x="${BW - M + 24}" y="${yb + 33}" text-anchor="middle" font-size="9.5" font-weight="900" fill="#4a2a10">×2</text>`;
    // pegs: back peg (last score), front peg (now), and a dashed preview of where the next score lands
    let ghost = null;
    if (g.status !== 'done' && V.side != null && st.S[V.side]) { const n = parseInt(V.buf || '0', 10) || 0; if (n > 0) ghost = Math.min(st.sc[V.side] + n, T); }
    st.S.forEach((_, s) => {
      const col = cols[s], peg = (p, r, op) => { const [x, y] = xy(p, s); return `<circle cx="${x + 1.2}" cy="${y + 1.8}" r="${r + 1}" fill="#000" opacity="${.3 * op}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="#fff" stroke-width="2.2" opacity="${op}"/>`; };
      o += peg(st.back[s], 5.2, .6) + peg(st.sc[s], 7, 1);
      if (st.sc[s] > HOLES && st.sc[s] < T) { const [x, y] = xy(st.sc[s], s); o += `<text x="${x}" y="${y + 3.5}" text-anchor="middle" font-size="9" font-weight="900" fill="${fgOf(col)}">2</text>`; }
      if (ghost != null && V.side === s) { const [x, y] = xy(ghost, s); o += `<circle cx="${x}" cy="${y}" r="9" fill="${col}" fill-opacity=".45" stroke="#111827" stroke-width="2.2" stroke-dasharray="4 3"/>`; }
    });
    // tap targets: data-v is the hole (1–60); the tap picks the lap
    if (g.status !== 'done') {
      st.S.forEach((_, s) => {
        for (let h = 1; h <= HOLES; h++) { const [x, y] = xy(h, s); o += `<rect x="${x - CP / 2}" y="${y - PITCH / 2}" width="${CP}" height="${PITCH}" fill="#000" fill-opacity="0" data-act="hole" data-s="${s}" data-v="${h}"><title>${esc(sideName(g, s))}: hole ${h}</title></rect>`; }
        o += `<rect x="${gx - 36 + s * 72 / L}" y="${gy - 18}" width="${72 / L}" height="36" fill="#000" fill-opacity="0" data-act="hole" data-s="${s}" data-v="${T}"><title>${esc(sideName(g, s))} to ${T}</title></rect>`;
      });
    }
    return `<svg class="cbsvg" viewBox="0 0 ${BW} ${H}" style="--ar:${BW / H}" role="img" aria-label="Cribbage board. ${st.S.map((_, s) => esc(sideName(g, s)) + ' on ' + st.sc[s]).join(', ')}.">${o}</svg>`;
  }
  /* a tapped hole → the score it means: the first lap of that hole ahead of the front peg */
  function holeScore(g, h, cur) {
    if (h >= g.target) return g.target;
    for (let p = h; p < g.target; p += HOLES) if (p > cur) return p;
    return h;
  }

  /* ---------- screens ---------- */
  function strip_(g, st, done, ds) {
    return `<div class="cstrip" style="--n:${st.S.length}">${st.S.map((seats, s) => `<button class="cs ${V.side === s && !done ? 'sel' : ''}" data-act="cside" data-s="${s}" style="${pvc(sideCol(g, s))}" ${done ? 'disabled' : ''} aria-label="Add points for ${esc(sideName(g, s))}">
      <span class="avs">${seats.map(i => av(i, g.seats[i])).join('')}</span><span class="cn">${esc(sideName(g, s))}</span><b>${st.sc[s]}</b><small>${!done && s === ds ? 'Deals · crib' : st.last[s] ? 'Last +' + st.last[s] : '&nbsp;'}</small></button>`).join('')}</div>`;
  }
  function result(g, st) {
    const S = st.S, w = g.winSide != null ? g.winSide : st.sc.indexOf(Math.max(...st.sc)), line = g.target === 121 ? 91 : 31;
    const skunks = S.map((_, s) => s === w ? '' : g.target === 121 && st.sc[s] < 61 ? 'double skunked' : st.sc[s] < line ? 'skunked' : '').map((t, s) => t ? `<p class="skunk">🦨 ${esc(sideName(g, s))} ${S[s].length > 1 ? 'were' : 'was'} ${t}! (${st.sc[s]} points)</p>` : '').join('');
    const order = S.map((_, s) => s).sort((a, b) => st.sc[b] - st.sc[a]);
    const mi = matchInfo(g);
    let match = '';
    if (!mi) match = `<div class="carry"><h3>Carry on?</h3><p class="mut">Make this game 1 of a match.</p><div class="bo">${[3, 5, 7].map(b => `<button class="btn" data-act="match" data-b="${b}">Best of ${b}</button>`).join('')}</div><button class="btn ghost w" data-act="home" style="margin-top:8px">No thanks, game complete</button></div>`;
    else {
      const later = mi.gs.find(x => x.created > g.created);
      match = `<div class="carry"><h3>Best of ${g.match.best} · game ${mi.num}</h3><p class="mscore">${S.map((_, s) => `${esc(sideName(g, s))} <b>${mi.wins[s]}</b>`).join(' – ')}</p>${mi.done ? `<p class="mwin">🏆 ${esc(sideName(g, mi.leader))} ${sideWin(g, mi.leader)} the match!</p><button class="btn ghost w" data-act="home">Done</button>` : `<button class="btn w" data-act="cnextgame">${later ? 'Go to game ' + (mi.gs.indexOf(later) + 1) : 'Next game: game ' + (mi.num + 1)} →</button><p class="mut" style="font-size:14px;margin-top:6px">${later ? '' : 'The loser of this game deals first.'}</p>`}</div>`;
    }
    return `<div class="done"><h2>${esc(sideName(g, w))} ${sideWin(g, w)}!</h2><p class="mut">Finished ${fmtDate(g.finished)} · to ${g.target}. <button class="link" data-act="cundo">Undo last score</button></p>${skunks}
      <div class="podium">${order.map((s, k) => `<div class="pod ${s === w ? 'win' : ''}"><span class="pl">${ord(k + 1)}</span><span class="avs">${S[s].map(i => av(i, g.seats[i])).join('')}</span><b>${esc(sideName(g, s))}</b><span class="tt">${st.sc[s]}</span></div>`).join('')}</div>${match}</div>`;
  }
  function play(g) {
    const st = cribState(g), done = g.status === 'done', h = st.hand, d = dealerOf(g, h), ds = sideOfSeat(g, d), first = orderOf(g, h)[0];
    let pad = '';
    if (!done && V.side != null && st.S[V.side]) {
      const s = V.side, cur = st.sc[s], n = Math.min(parseInt(V.buf || '0', 10) || 0, g.target - cur);
      pad = `<div class="pad cpad"><p>Points for ${esc(sideName(g, s))}</p>
        <div class="prev ${n ? '' : 'none'}">${V.cmsg ? `<span class="bad">${esc(V.cmsg)}</span>` : n ? `<b>+${n}</b> moves the peg from ${cur} to ${cur + n}${cur + n >= g.target ? ' and wins the game!' : ''}` : 'Tap a hole on the board, or type the points.'}</div>
        <div class="keys ckeys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'back'].map(k => `<button data-act="ckey" data-k="${k}" aria-label="${k === 'back' ? 'Delete digit' : k}">${k === 'back' ? '⌫' : k}</button>`).join('')}</div>
        <div class="row cbtns"><button class="btn ghost" data-act="ccancel">Cancel</button><button class="btn" data-act="cok" ${n ? '' : 'disabled'}>Confirm</button></div></div>`;
    }
    /* the funny comment for the hand just finished, shown through the next hand */
    const handPts = k => st.S.map((_, s) => sum(st.hands[k].filter(m => m.s === s).map(m => m.n)));
    const upTo = k => { const t = st.S.map(() => 0); for (let j = 0; j <= k; j++) handPts(j).forEach((v, s) => { t[s] += v; }); return t; };
    const last = !done && h > 0 ? quip(g, h - 1, handPts(h - 1), upTo(h - 1), h > 1 ? upTo(h - 2) : null, s => ({name: (st.S[s].length > 1 ? 'Team ' : '') + sideName(g, s), col: sideCol(g, s)}), 'Last hand') : '';
    const info = done ? result(g, st) : `${last}<div class="hline"><p><b>Hand ${h + 1}</b> · ${esc(pname(g.seats[d]))} deals and has the crib · ${esc(pname(g.seats[first]))} counts first</p><div class="row"><button class="btn ghost" data-act="cundo" ${(g.log || []).length ? '' : 'disabled'}>Undo</button><button class="btn" data-act="cnext">Next hand →</button></div></div>
      ${V.side == null ? `<p class="mut hint">${V.cmsg ? esc(V.cmsg) : 'Tap a hole in your track to move your front peg there, or tap your name to type points.'}</p>` : ''}`;
    return `<div class="rt"><aside class="rside">${strip_(g, st, done, ds)}${pad}</aside>
    <section class="rmain">${info}<div class="cboard">${board(g, st)}</div>${pad}${footer(g)}</section></div>`;
  }
  function scores(g) {
    const st = cribState(g), S = st.S, run = S.map(() => 0);
    const rows = st.hands.map((ms, h) => {
      const d = sideOfSeat(g, dealerOf(g, h));
      return `<tr><th>${h + 1}</th>${S.map((_, s) => { const n = ms.filter(m => m.s === s).reduce((t, m) => t + m.n, 0); run[s] += n; return `<td class="${s === d ? 'dl' : ''}"><div class="c"><span class="s">${n || (ms.length || h < st.hand ? '0' : '')}</span><span class="b">${run[s]}</span></div></td>`; }).join('')}</tr>`;
    }).join('');
    const head = S.map((seats, s) => `<th class="nm">${seats.map(i => av(i, g.seats[i], 'sm')).join('')} ${esc(sideName(g, s))}</th>`).join('');
    const tot = `<tr class="tot"><th>Total</th>${st.sc.map(v => `<td>${v}</td>`).join('')}</tr>`;
    return `<div class="scroll"><table class="sb"><thead><tr><th>Hand</th>${head}</tr>${tot}</thead><tbody>${rows}</tbody></table></div>
    <p class="legend">Each cell shows the points scored in that hand, then the running total. Grey shading marks whose crib it was.</p>`;
  }
  const crd = (t, red) => `<span class="pcard ${red ? 'r' : ''}">${t}</span>`;
  function guide(g) {
    const T = g.target;
    const row = (what, eg, pts, note) => `<div class="gr"><div><b>${what}</b>${note ? `<span class="mut">${note}</span>` : ''}${eg ? `<span class="cards_">${eg}</span>` : ''}</div><span class="pts">${pts}</span></div>`;
    return `<div class="guide">
    <section style="--gc:#d62839"><h3>1 · The deal</h3><p class="mut">Dealer gives 6 cards each (5 each with 3 players). Everyone puts 2 in the dealer’s <b>crib</b> (1 each with 3 players, plus one from the pack). Cut for the <b>starter</b> card.</p>
      ${row('His heels', crd('J♠') + ' as starter', '2', 'Starter is a jack: the dealer pegs straight away.')}</section>
    <section style="--gc:#1f4fd1"><h3>2 · The play (pegging)</h3><p class="mut">Take turns laying cards, calling the running total. It can’t go past 31. Ace is 1, picture cards are 10.</p>
      ${row('Fifteen', crd('7♣') + crd('8♥', 1), '2', 'Running total hits 15.')}
      ${row('Thirty-one', '', '2', 'Running total hits exactly 31.')}
      ${row('Go / last card', '', '1', 'You play the last card when no one else can.')}
      ${row('Pair', crd('9♠') + crd('9♦', 1), '2')}
      ${row('Three of a kind', crd('4♣') + crd('4♥', 1) + crd('4♠'), '6')}
      ${row('Four of a kind', '', '12')}
      ${row('Run of 3 or more', crd('5♦', 1) + crd('3♠') + crd('4♣'), '1 a card', 'In any order, as long as the last cards played make the run.')}</section>
    <section style="--gc:#138a4b"><h3>3 · The show (counting)</h3><p class="mut">Count in order: the player left of the dealer first, then round the table, then the dealer’s hand, then the crib. The starter counts with every hand.</p>
      ${row('Fifteens', crd('K♠') + crd('5♥', 1), '2 each', 'Every different combination adding to 15.')}
      ${row('Pairs', crd('Q♦', 1) + crd('Q♣'), '2 · 6 · 12', 'Pair, three of a kind, four of a kind.')}
      ${row('Runs', crd('6♠') + crd('7♦', 1) + crd('8♣'), '1 a card', 'Each run counts. A double run of 3 (like 6 6 7 8) is 8 with its pairs.')}
      ${row('Flush in hand', crd('2♥', 1) + crd('6♥', 1) + crd('9♥', 1) + crd('Q♥', 1), '4 or 5', 'Four hand cards of one suit; 5 if the starter matches too.')}
      ${row('Flush in crib', '', '5', 'The crib only scores a flush if all 5 cards (with the starter) match.')}
      ${row('His nobs', crd('J♦', 1) + ' + starter ' + crd('3♦', 1), '1', 'A jack in your hand of the same suit as the starter.')}</section>
    <section style="--gc:#111827"><h3>Winning</h3>${row('First to ' + T, '', 'Win', 'The game ends the moment someone reaches ' + T + ', even mid-hand. That’s why counting order matters.')}
      ${row('Skunk', '', '🦨', T === 121 ? 'The loser finishes below 91. Below 61 is a double skunk.' : 'The loser finishes below 31.')}</section></div>`;
  }
  /* chart data: each side's total after every hand */
  function series(g) {
    const st = cribState(g), cum = st.S.map(() => 0), pts_ = st.S.map(() => [[0, 0]]), labels = ['Start'];
    st.hands.forEach((ms, h) => {
      if (!ms.length && h === st.hand) return;
      ms.forEach(m => { cum[m.s] += m.n; });
      labels.push(String(h + 1));
      cum.forEach((v, s) => pts_[s].push([labels.length - 1, v]));
    });
    return {labels, seps: [], mis: [], lines: st.S.map((_, s) => ({col: sideCol(g, s), name: sideName(g, s), pts: pts_[s]}))};
  }
  const clearEntry = () => { V.buf = ''; V.cmsg = null; };

  register({
    id: 'crib', name: 'Cribbage', min: 2, max: 4, color: '#138a4b', icon: '♣', short: '2–4 players<br>To 121 or 61',
    blurb: '2 or 3 players, or 4 as two pairs of partners. Peg your points round the board; first to 121 (or 61) wins.',
    dealQ: 'Who cut the lowest card?', dealHint: 'Cut the cards: the lowest card deals first. Aces are low.',
    options: [{key: 'target', label: 'Play to', choices: [121, 61], note: t => t === 121 ? 'A full game: twice round the board.' : 'A short game: once round the board.'}],
    seatNote: n => n === 4 ? '<b>Partners sit opposite:</b> seats 1 &amp; 3 play seats 2 &amp; 4.' : '',
    create: (n, o) => ({target: o.target === 61 ? 61 : 121, log: []}),
    totals: g => { const st = cribState(g); return g.seats.map((_, i) => st.sc[sideOfSeat(g, i)]); },
    progress: g => ({title: `Cribbage · to ${g.target}${g.match ? ' · best of ' + g.match.best : ''}`, sub: `Hand ${cribState(g).hand + 1}`}),
    subtitle: g => g.status === 'done' ? 'Finished ' + fmtDate(g.finished) : `To ${g.target} · hand ${cribState(g).hand + 1}${g.match ? ' · best of ' + g.match.best : ''}`,
    tabs: g => [['round', g.status === 'done' ? 'Result' : 'Board'], ['board', 'Scores'], ['chart', 'Chart'], ['guide', 'Guide']],
    view: (g, tab) => tab === 'board' ? scores(g) : tab === 'guide' ? guide(g) : play(g),
    unit: 'hand', series,
    actions: {
      cside(g, el) { if (g.status === 'done') return; const s = +el.dataset.s; V.side = V.side === s ? null : s; clearEntry(); render(); },
      hole(g, el) {
        if (g.status === 'done') return;
        const s = +el.dataset.s, cur = cribState(g).sc[s], p = holeScore(g, +el.dataset.v, cur);
        V.side = s; clearEntry();
        if (p <= cur) V.cmsg = 'Pegs only move forward. Tap a hole ahead of the front peg.';
        else V.buf = String(p - cur);
        render();
      },
      ckey(g, el) { const k = el.dataset.k, b = V.buf || ''; V.buf = k === 'back' ? b.slice(0, -1) : b.length < 3 ? (b === '0' ? '' : b) + k : b; V.cmsg = null; render(); },
      ccancel() { clearEntry(); V.side = null; render(); },
      cok(g) {
        if (g.status === 'done' || V.side == null) return;
        const st = cribState(g), s = V.side, n = Math.min(parseInt(V.buf || '0', 10) || 0, g.target - st.sc[s]);
        if (n <= 0) return;
        g.log.push({t: 'pts', s, n}); clearEntry();
        if (st.sc[s] + n >= g.target) { finishGame(g); g.winSide = s; V.side = null; window.scrollTo(0, 0); }
        saveGame(g);
      },
      cnext(g) { if (g.status === 'done') return; g.log.push({t: 'next'}); V.side = null; clearEntry(); saveGame(g); },
      cundo(g) { if (!g.log.length) return; g.log.pop(); if (g.status === 'done') { reopenGame(g); delete g.winSide; } clearEntry(); saveGame(g); },
      match(g, el) { g.match = {id: g.id, best: +el.dataset.b}; saveGame(g); nextGame(g); },
      cnextgame: nextGame
    }
  });
}
