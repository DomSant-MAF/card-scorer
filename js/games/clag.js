/* Card scores · Clag: 25 fixed rounds. Call your tricks; 10 + 2 a trick if you make your call exactly.
   Misère rounds: +10 for taking no tricks, −2 for each trick taken. */
{
  const R = (label, cards, type, name, note) => ({label, cards, type, name, note});
  const ROUNDS = [];
  const normal = i => `${i} card${i > 1 ? 's' : ''} each. Guess how many tricks you'll win.`;
  for (let i = 1; i <= 10; i++) ROUNDS.push(R(String(i), i, 'bid', `Round ${i}`, normal(i)));
  ROUNDS.push(R('Hb', 10, 'bid', 'Half blind', 'Look at half your cards only, then guess your tricks.'));
  ROUNDS.push(R('B', 10, 'bid', 'Blind', 'Guess your tricks before looking at any of your cards.'));
  ROUNDS.push(R('NT', 10, 'bid', 'No trumps', 'No trump card, so high card wins. Guess your tricks.'));
  ROUNDS.push(R('MW', 10, 'mis', 'Misère', 'With a trump card. Win no tricks: +10 for none, −2 for each trick taken.'));
  ROUNDS.push(R('MWo', 10, 'mis', 'Misère, no trumps', 'No trump card. Win no tricks: +10 for none, −2 for each trick taken.'));
  for (let i = 10; i >= 1; i--) ROUNDS.push(R(String(i), i, 'bid', `Round ${i}`, normal(i)));
  const L = ROUNDS.length;
  const isMis = r => ROUNDS[r].type === 'mis';
  /* trumps: picked each round before anyone calls (not in No trumps or Misère, no trumps) */
  /* suits are drawn, not typed, so no phone turns the heart into an emoji */
  const ico = d => `<svg class="sico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
  const SUITS = [
    ['S', ico('M12 2C9 5 4 8.6 4 13.2a4 4 0 0 0 6.9 2.8L10 21.5h4l-.9-5.5a4 4 0 0 0 6.9-2.8C20 8.6 15 5 12 2z'), 'Spades'],
    ['H', ico('M12 21.3C7.6 17.6 3 14 3 9.1A4.9 4.9 0 0 1 12 6.4a4.9 4.9 0 0 1 9 2.7c0 4.9-4.6 8.5-9 12.2z'), 'Hearts'],
    ['D', ico('M12 2l7.5 10L12 22 4.5 12z'), 'Diamonds'],
    ['C', ico('M12 2.5a4.3 4.3 0 0 0-3.9 6.1A4.3 4.3 0 1 0 10.6 16L10 21.5h4l-.6-5.5a4.3 4.3 0 1 0 2.5-7.4A4.3 4.3 0 0 0 12 2.5z'), 'Clubs']];
  const suit = k => SUITS.find(x => x[0] === k);
  const red = k => k === 'H' || k === 'D';
  const hasTrump = r => !['NT', 'MWo'].includes(ROUNDS[r].label);
  /* calls wait for the trump suit; rounds already started (or from before suits were kept) don't */
  const locked = (g, r) => r < L && hasTrump(r) && !g.rounds[r].trump && clag.entries(g, r).every(v => v == null);
  const suitTag = k => k ? `<span class="tsuit ${red(k) ? 'r' : ''}" title="${suit(k)[2]} trumps">${suit(k)[1]}</span>` : '';
  const picker = (g, r) => `<div class="trumps"><p><b>What’s trumps?</b> Turn up the trump card, then tap its suit.</p><div class="suits">${SUITS.map(([k, sym, nm]) => `<button data-act="trump" data-v="${k}" class="${red(k) ? 'r' : ''} ${g.rounds[r].trump === k ? 'on' : ''}" aria-label="${nm}">${sym}<small>${nm}</small></button>`).join('')}</div></div>`;

  /* the round being entered: calls (or tricks taken in Misère), then ✓/✗ */
  function play(g) {
    const fo = firstOpen(g);
    if (V.r == null && fo >= L) return results(g);
    const r = V.r == null ? fo : V.r, rd = ROUNDS[r], x = g.rounds[r], mis = isMis(r);
    enterRound(g, r);
    const lock = locked(g, r), pick = lock || (V.trumpEdit === r && hasTrump(r));
    if (lock) V.sel = null;
    const o = orderOf(g, r), d = dealerOf(g, r), arr = mis ? x.taken : x.bids, s = sum(arr), allIn = arr.every(v => v != null);
    const ok = mis ? allIn && s === rd.cards : allIn && s !== rd.cards;
    let cls = '', right = '';
    if (allIn) {
      cls = ok ? 'good' : 'bad';
      if (mis) right = ok ? 'adds up' : (s > rd.cards ? (s - rd.cards) + ' too many' : (rd.cards - s) + ' missing');
      else right = ok ? (s > rd.cards ? (s - rd.cards) + ' over' : (rd.cards - s) + ' under') : 'not allowed';
    } else right = `${arr.filter(v => v == null).length} still to ${mis ? 'enter' : 'call'}`;
    const err = allIn && !ok ? `<p class="err">${mis ? `Tricks taken add up to ${s}, but there are ${rd.cards} tricks in this round. Check the numbers.` : `Calls add up to ${s}, the same as the number of cards. Someone must change their call.`}</p>` : '';
    const showMk = !mis && ok;
    const rows = o.map(p => {
      const pt = clag.pts(g, r, p), m = x.made[p];
      const mk = mis ? '<span></span>' : `<div class="mk ${showMk ? '' : 'off'}"><button class="y ${m === true ? 'on' : ''}" data-act="made" data-p="${p}" data-v="1" aria-label="Made it">${TICK}</button><button class="n ${m === false ? 'on' : ''}" data-act="made" data-p="${p}" data-v="0" aria-label="Missed">${CROSS}</button></div>`;
      return playerRow(g, p, d, p === o[0] ? (mis ? 'Leads' : 'Calls first') : '', arr[p], mis ? 'Tricks taken' : 'Call', mk,
        `<span class="pt ${pt < 0 ? 'neg' : pt === 0 ? 'z' : ''}">${pt == null ? '' : sign(pt)}</span>`);
    }).join('');
    let pad = '';
    if (V.sel != null) {
      const p = V.sel; let no = -1;
      if (!mis && p === d) { const others = x.bids.filter((_, i) => i !== p); if (others.every(v => v != null)) no = rd.cards - sum(others); }
      pad = `<div class="pad"><p>${mis ? 'Tricks taken by' : 'Call for'} ${esc(pname(g.seats[p]))}${no >= 0 && no <= rd.cards ? ` <span class="mis-tag">· can’t call ${no}</span>` : ''}</p>
        <div class="keys">${Array.from({length: rd.cards + 1}, (_, k) => `<button data-act="key" data-v="${k}" class="${arr[p] === k ? 'cur' : ''} ${k === no ? 'no' : ''}">${k}</button>`).join('')}</div></div>`;
    }
    let next = '';
    if (clag.complete(g, r)) {
      const nf = firstOpen(g);
      next = `<p class="next"><button class="btn w" data-act="goto" data-r="${nf >= L ? 'end' : nf}">${nf >= L ? 'See final results' : r === nf - 1 || V.r == null ? 'Next round: ' + esc(ROUNDS[nf].name) + ' →' : 'Back to round ' + (nf + 1) + ' →'}</button></p>`;
    } else if (!mis && ok) next = `<p class="mut" style="margin-top:10px">After the hand, mark each player ✓ if they won exactly what they called.</p>`;
    return roundFrame(g, r, `
      <div class="rh"><h2>${esc(rd.name)}</h2><span class="rtags">${x.trump && hasTrump(r) ? `<button class="tchip ${red(x.trump) ? 'r' : ''}" data-act="trumpedit" aria-label="${suit(x.trump)[2]} are trumps. Change">${suit(x.trump)[1]} ${suit(x.trump)[2]}</button>` : ''}<span class="cards">${rd.cards} card${rd.cards > 1 ? 's' : ''}</span></span></div>
      <p class="note">Round ${r + 1} of ${L}${mis ? ' · <span class="mis-tag">no calling</span>' : ''}. ${esc(rd.note)}</p>
      <p><b>${esc(pname(g.seats[d]))}</b> deals · <b>${esc(pname(g.seats[o[0]]))}</b> ${mis ? 'leads' : 'calls first'}</p>
      ${pick ? picker(g, r) : ''}${lock ? '' : `<div class="counter ${cls}"><span>${mis ? 'Tricks taken' : 'Called'} <b>${s}</b> of ${rd.cards}</span><span>${right}</span></div>`}
      ${err}<div class="${lock ? 'locked' : ''}">${rows}</div>${roundQuip(g, r)}${next}`, pad);
  }

  const clag = roundGame({
    id: 'tricks', name: 'Clag', min: 3, max: 5, fixed: true, seps: [9, 14],
    color: '#d62839', icon: '♥', short: '3–5 players<br>25 rounds',
    blurb: '3 to 5 players · 25 rounds: 1 up to 10, Half blind, Blind, No trumps, two Misère rounds, then 10 back down to 1.',
    dealQ: 'Who got the first jack?', dealHint: 'The first person dealt a jack.',
    create: n => ({rounds: ROUNDS.map(() => ({bids: Array(n).fill(null), made: Array(n).fill(null), taken: Array(n).fill(null)}))}),
    rounds: () => ROUNDS,
    entries: (g, r) => isMis(r) ? g.rounds[r].taken : g.rounds[r].bids,
    pts(g, r, p) {
      const x = g.rounds[r];
      if (isMis(r)) { const t = x.taken[p]; return t == null ? null : (t === 0 ? 10 : -2 * t); }
      const b = x.bids[p], m = x.made[p];
      return b == null || m == null ? null : m ? 10 + 2 * b : 0;
    },
    complete(g, r) {
      const x = g.rounds[r], cards = ROUNDS[r].cards;
      if (isMis(r)) return x.taken.every(v => v != null) && sum(x.taken) === cards;
      return x.bids.every(v => v != null) && sum(x.bids) !== cards && x.made.every(v => v != null);
    },
    /* finished once every round is complete; unfinished again if a round is cleared */
    update(g) { if (firstOpen(g) >= L) finishGame(g); else reopenGame(g); },
    play,
    cell(g, r, p) {
      const x = g.rounds[r], v = isMis(r) ? x.taken[p] : x.bids[p], pt = clag.pts(g, r, p);
      return [`${!isMis(r) && x.made[p] === false ? 'miss' : ''} ${pt < 0 ? 'neg' : ''}`,
        `<div class="c"><span class="b">${isMis(r) ? (v == null ? '' : v + 't') : (v ?? '')}</span><span class="s">${pt == null ? '' : pt}</span></div>`];
    },
    legend: 'Each cell shows the call, then the points. The suit beside each round is trumps. Red marks a missed call or minus points, and “t” in Misère rounds is tricks taken.',
    rowHead: (g, r) => esc(ROUNDS[r].label) + (hasTrump(r) ? suitTag(g.rounds[r].trump) : ''),
    /* Records: how often each suit has been trumps, across every Clag game */
    stats() {
      const n = {S: 0, H: 0, D: 0, C: 0};
      Object.values(store.games).filter(g => g.module === 'tricks').forEach(g => g.rounds.forEach(x => { if (n[x.trump] != null) n[x.trump]++; }));
      const all = n.S + n.H + n.D + n.C, top = Math.max(...Object.values(n));
      return `<section class="suitstats"><h3>Clag trump suits</h3>${all ? `<p class="mut">Rounds played with each suit as trumps, in every Clag game (${all} round${all === 1 ? '' : 's'} so far).</p>
        <div class="sst">${SUITS.map(([k, sym, nm]) => `<div class="${red(k) ? 'r' : ''} ${n[k] === top ? 'top' : ''}"><span class="sym">${sym}</span><b>${n[k]}</b><span class="mut">${nm}<br>${Math.round(100 * n[k] / all)}%</span><i style="width:${100 * n[k] / (top || 1)}%"></i></div>`).join('')}</div>` : `<p class="empty">Trump suits show here once they’ve been recorded in a Clag game.</p>`}</section>`;
    },
    actions: {
      sel(g, el) { if (!locked(g, curR(g))) ROUND_ACTIONS.sel(g, el); },
      trump(g, el) {
        const r = curR(g);
        g.rounds[r].trump = el.dataset.v; V.trumpEdit = null; V.r = V.r == null ? null : r; V.selR = r;
        if (V.sel == null) V.sel = nextEmpty(g, r, null);
        scrollSel = true; saveGame(g);
      },
      trumpedit(g) { const r = curR(g); V.trumpEdit = V.trumpEdit === r ? null : r; render(); },
      key(g, el) {
        if (V.sel == null || locked(g, curR(g))) return;
        const r = curR(g);
        clag.entries(g, r)[V.sel] = +el.dataset.v;
        V.sel = nextEmpty(g, r, V.sel); V.r = r; V.selR = r; scrollSel = true;
        saveGame(g);
      },
      made(g, el) {
        const r = curR(g), p = +el.dataset.p, v = el.dataset.v === '1', x = g.rounds[r];
        x.made[p] = x.made[p] === v ? null : v;
        V.sel = null; V.r = r; V.selR = r;
        saveGame(g);
      }
    }
  });
  register(clag);
}
