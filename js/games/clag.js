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

  /* the round being entered: calls (or tricks taken in Misère), then ✓/✗ */
  function play(g) {
    const fo = firstOpen(g);
    if (V.r == null && fo >= L) return results(g);
    const r = V.r == null ? fo : V.r, rd = ROUNDS[r], x = g.rounds[r], mis = isMis(r);
    enterRound(g, r);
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
      <div class="rh"><h2>${esc(rd.name)}</h2><span class="cards">${rd.cards} card${rd.cards > 1 ? 's' : ''}</span></div>
      <p class="note">Round ${r + 1} of ${L}${mis ? ' · <span class="mis-tag">no calling</span>' : ''}. ${esc(rd.note)}</p>
      <p><b>${esc(pname(g.seats[d]))}</b> deals · <b>${esc(pname(g.seats[o[0]]))}</b> ${mis ? 'leads' : 'calls first'}</p>
      <div class="counter ${cls}"><span>${mis ? 'Tricks taken' : 'Called'} <b>${s}</b> of ${rd.cards}</span><span>${right}</span></div>
      ${err}${rows}${next}`, pad);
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
    legend: 'Each cell shows the call, then the points. Red marks a missed call or minus points, and “t” in Misère rounds is tricks taken.',
    actions: {
      key(g, el) {
        if (V.sel == null) return;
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
