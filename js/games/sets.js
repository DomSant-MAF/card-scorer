/* Card scores · Sets: as many rounds as you like. Type each player's score every round;
   the highest total wins when you press Finish game. */
{
  const blank = g => ({sc: Array(n_(g)).fill(null)});

  function play(g) {
    if (V.r == null && g.status === 'done') return results(g, ' <button class="link" data-act="reopen">Carry on playing</button>');
    const L = g.rounds.length, n = n_(g), r = curR(g), arr = g.rounds[r].sc;
    enterRound(g, r);
    const o = orderOf(g, r), d = dealerOf(g, r), left = arr.filter(v => v == null).length, tb = totals(g, r - 1);
    const rows = o.map(p => {
      const v = arr[p], shown = p === V.sel && V.buf === '-' ? '−' : v == null ? null : (v < 0 ? '−' + (-v) : v), run = tb[p] + (v || 0);
      return playerRow(g, p, d, p === o[0] ? 'Starts' : '', shown, 'Score', '<span></span>', `<span class="pt ${run < 0 ? 'neg' : ''}" title="Running total">${run}</span>`);
    }).join('');
    let pad = '';
    if (V.sel != null) {
      const ne = nextEmpty(g, r, V.sel);
      pad = `<div class="pad"><p>Score for ${esc(pname(g.seats[V.sel]))}</p>
        <div class="keys skeys">${['1','2','3','4','5','6','7','8','9','neg','0','back'].map(k => `<button data-act="skey" data-k="${k}" aria-label="${k === 'neg' ? 'Plus or minus' : k === 'back' ? 'Delete digit' : k}">${k === 'neg' ? '±' : k === 'back' ? '⌫' : k}</button>`).join('')}</div>
        <button class="btn w padgo" data-act="snext">${ne != null && ne !== V.sel ? 'Next: ' + esc(pname(g.seats[ne])) : 'Done'}</button></div>`;
    }
    const fo = Math.min(firstOpen(g), L - 1);
    let next = '';
    if (g.status === 'done') next = `<p class="next"><button class="btn w" data-act="goto" data-r="end">Back to final results</button></p>`;
    else if (sets.complete(g, r) && r === L - 1) next = `<p class="next"><button class="btn w" data-act="addround">Next round: Round ${L + 1} →</button></p>`;
    else if (r < L - 1 && sets.complete(g, r)) next = `<p class="next"><button class="btn w" data-act="goto" data-r="${fo}">Back to round ${fo + 1} →</button></p>`;
    const fin = g.status === 'done' ? '' : `<p style="margin-top:10px"><button class="btn ghost w" data-act="ask" data-q="finish" ${lastDone(g) < 0 ? 'disabled' : ''}>Finish game</button></p>`;
    return roundFrame(g, r, `
      <div class="rh"><h2>Round ${r + 1}</h2></div>
      <p><b>${esc(pname(g.seats[d]))}</b> deals · <b>${esc(pname(g.seats[o[0]]))}</b> starts</p>
      <div class="counter ${left ? '' : 'good'}"><span>Scores entered <b>${n - left}</b> of ${n}</span><span>${left ? left + ' to go' : 'round complete'}</span></div>
      <p class="mut" style="font-size:14px;margin:0 0 6px;text-align:right">Running total →</p>
      ${rows}${roundQuip(g, r)}${next}${fin}`, pad);
  }

  const sets = roundGame({
    id: 'sets', name: 'Sets', min: 2, max: 5,
    color: '#1f4fd1', icon: '♠', short: '2–5 players<br>Any rounds',
    blurb: '2 to 5 players · as many rounds as you like. Enter each player’s score every round; the highest total wins.',
    dealQ: 'Who got the first jack?', dealHint: 'The first person dealt a jack.',
    create: n => ({rounds: [{sc: Array(n).fill(null)}]}),
    rounds: g => g.rounds.map((_, i) => ({label: String(i + 1), name: `Round ${i + 1}`})),
    entries: (g, r) => g.rounds[r].sc,
    pts: (g, r, p) => g.rounds[r].sc[p],
    complete: (g, r) => g.rounds[r].sc.every(v => v != null),
    play,
    cell: (g, r, p) => { const pt = g.rounds[r].sc[p]; return [pt < 0 ? 'neg' : '', `<div class="c c1"><span class="s">${pt ?? ''}</span></div>`]; },
    legend: 'Each cell shows the score for that round.',
    modal(g, q) {
      if (q !== 'finish') return '';
      const nd = g.rounds.filter((_, r) => sets.complete(g, r)).length, last = g.rounds.length - 1;
      return `<h3>Finish game</h3><p>End the game after ${nd} round${nd === 1 ? '' : 's'}? The highest total wins.${!sets.complete(g, last) ? ` Round ${last + 1} isn’t complete and will be left out.` : ''}</p><div class="row"><button class="btn ghost" data-act="noask">Keep playing</button><button class="btn" data-act="finish">Finish game</button></div>`;
    },
    actions: {
      finish(g) {
        while (g.rounds.length > 1 && !sets.complete(g, g.rounds.length - 1)) g.rounds.pop();
        finishGame(g); V.ask = null; V.r = null; V.sel = null; V.selR = undefined; V.tab = 'round'; window.scrollTo(0, 0); saveGame(g);
      },
      reopen(g) { reopenGame(g); g.rounds.push(blank(g)); V.r = null; V.selR = undefined; saveGame(g); },
      addround(g) { g.rounds.push(blank(g)); V.r = null; V.selR = undefined; window.scrollTo(0, 0); saveGame(g); },
      skey(g, el) {
        if (V.sel == null) return;
        const r = curR(g), k = el.dataset.k; let b = V.buf || '';
        if (k === 'neg') b = b.startsWith('-') ? b.slice(1) : '-' + b;
        else if (k === 'back') b = b.slice(0, -1);
        else if (b.replace('-', '').length < 6) b = (b === '0' ? '' : b === '-0' ? '-' : b) + k;
        V.buf = b; g.rounds[r].sc[V.sel] = /^-?\d+$/.test(b) ? parseInt(b, 10) : null; V.r = r; V.selR = r;
        saveGame(g);
      },
      snext(g) { const r = curR(g); V.sel = nextEmpty(g, r, V.sel); V.buf = ''; V.r = r; V.selR = r; scrollSel = true; render(); }
    }
  });
  register(sets);
}
