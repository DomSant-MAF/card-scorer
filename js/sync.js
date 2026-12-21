/* Card scores · sync and backup. A web app can't keep a file in iCloud Drive open, so syncing is:
   pick the shared file → combine it with this device → save the combined file back over it. */

const SYNCF = 'card-scores-sync.json', SK = 'cardscores:sync';
const backupJSON = () => JSON.stringify({app: 'card-scores', version: 1, saved: Date.now(), players: store.players, games: store.games, deleted: store.deleted, alias: store.alias});
const syncInfo = () => { try { return JSON.parse(localStorage.getItem(SK) || '{}') || {}; } catch (e) { return {}; } };
/* anything changed or deleted on this device since it last synced? */
const unsynced = () => { const at = syncInfo().at || 0; return ['players', 'games'].some(c => Object.values(store[c]).some(o => (o.updated || 0) > at) || Object.values(store.deleted[c]).some(t => t > at)); };

/* Combine a backup or sync file with this device. For each game and player the most recently
   changed copy wins; deletions on either side are applied. Returns what changed. */
function mergeData(d) {
  const n = {players: 0, games: 0, gone: 0};
  Object.assign(store.alias, d.alias && typeof d.alias === 'object' ? d.alias : {});
  for (const col of ['players', 'games']) {
    const dead = store.deleted[col];
    for (const [id, t] of Object.entries((d.deleted || {})[col] || {})) if (typeof t === 'number' && t > (dead[id] || 0)) dead[id] = t;
    for (const o of Object.values(d[col] || {})) {
      if (!o || typeof o.id !== 'string') continue;
      if (col === 'players' && (typeof o.name !== 'string' || (o.last != null && typeof o.last !== 'string'))) continue;
      if (col === 'games' && (!Array.isArray(o.seats) || !MODULES[o.module || 'tricks'] || !(Array.isArray(o.rounds) || Array.isArray(o.log)))) continue;
      if (col === 'players' && o.color != null && !okHex(o.color)) delete o.color;
      if ((dead[o.id] || 0) >= (o.updated || 0)) continue;
      const cur = store[col][o.id];
      if (!cur || (o.updated || 0) > (cur.updated || 0)) { store[col][o.id] = o; n[col]++; }
    }
  }
  for (const [id, g] of Object.entries(store.games)) if ((store.deleted.games[id] || 0) >= (g.updated || 0)) { delete store.games[id]; n.gone++; }
  joinDuplicates();
  const inUse = new Set(Object.values(store.games).flatMap(g => g.seats));
  for (const [id, p] of Object.entries(store.players)) {
    const t = store.deleted.players[id] || 0;
    if (t && t >= (p.updated || 0)) { if (inUse.has(id)) delete store.deleted.players[id]; else { delete store.players[id]; n.gone++; } }
  }
  lsSave();
  return n;
}
/* The same person added on two devices gets two ids. Join them, keeping the earlier id,
   the same way on every device, and point their games at the kept one. */
function joinDuplicates() {
  const key = p => (p.name + ' ' + (p.last || '')).trim().toLowerCase(), keep = {};
  Object.values(store.players).sort((a, b) => a.id < b.id ? -1 : 1).forEach(p => { const k = key(p); if (keep[k]) store.alias[p.id] = keep[k]; else keep[k] = p.id; });
  const to = id => { for (let i = 0; i < 20 && store.alias[id]; i++) id = store.alias[id]; return id; };
  for (const g of Object.values(store.games)) if (g.seats.some(id => to(id) !== id)) g.seats = g.seats.map(to);
  for (const id of Object.keys(store.alias)) {
    const p = store.players[id], k = store.players[to(id)];
    if (!p || !k || p === k) continue;
    if (!okHex(k.color) && okHex(p.color)) k.color = p.color;
    delete store.players[id];
  }
}

function restore(txt) {
  let d;
  try { d = JSON.parse(txt); } catch (e) { return say('That isn’t a backup: the text couldn’t be read.', true); }
  if (!d || typeof d !== 'object' || !d.players || !d.games) return say('That isn’t a Card scores backup.', true);
  const n = mergeData(d);
  say(`Restored ${n.players} player${n.players === 1 ? '' : 's'} and ${n.games} game${n.games === 1 ? '' : 's'}.`);
}
/* step 1: the shared file has been picked */
function syncFrom(txt) {
  let d;
  try { d = JSON.parse(txt); } catch (e) { d = null; }
  if (!d || typeof d !== 'object' || !d.players || !d.games) return say('That isn’t the sync file. Pick ' + SYNCF + '.', true);
  const n = mergeData(d), bits = [];
  if (n.games) bits.push(`${n.games} game${n.games === 1 ? '' : 's'}`);
  if (n.players) bits.push(`${n.players} player${n.players === 1 ? '' : 's'}`);
  V.syncSave = true;
  say((bits.length ? `Brought in ${bits.join(' and ')} from the other device` : 'Nothing new from the other device') + (n.gone ? `, and removed ${n.gone} deleted there` : '') + '.');
}
/* step 2: save the combined file back. iPhone and iPad: the Share sheet → Save to Files.
   Elsewhere: a download. Needs a tap of its own, so it can't run straight after step 1. */
async function saveSyncFile() {
  const file = new File([backupJSON()], SYNCF, {type: 'application/json'});
  const done = () => { localStorage.setItem(SK, JSON.stringify({at: Date.now()})); V.syncSave = false; };
  if (navigator.canShare && navigator.canShare({files: [file]})) {
    try { await navigator.share({files: [file]}); done(); say('Sync file saved. Your other device will get these scores when it syncs.'); }
    catch (e) { say(e.name === 'AbortError' ? 'Not saved yet. Tap Save sync file to try again.' : 'Couldn’t save the file. Try again.', true); }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = SYNCF;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  done(); say('Sync file saved to Downloads. Move it to iCloud Drive in place of the old one.');
}
