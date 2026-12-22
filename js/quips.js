/* Card scores · funny comments when a round (or cribbage hand) is in. Shared by every game.
   Each comment is about the round's best or worst scorer, and is picked from the list that fits
   where they stand in the whole game after that round, so a good round for someone who is
   losing overall is a comeback, not "the cards love you today".
   {name}: the player (or "Team Dom & Abi"). {leader}: whoever is top of the game.
   {gap}: points between the player and the top. Add more lines to any list. */
const QUIPS = {
  /* best round, and top of the game (already leading, or the first round) */
  leadGood: [
    '{name} is on fire, and out in front. Someone fetch a bucket of water.',
    'The cards love {name} today. Top of the table and staying there.',
    '{name} is making leading look easy.',
    'Top of the table and still scoring. Steady on, {name}.',
    '{name} is the one to beat, and that round shows why.',
    'Somebody check the leader’s sleeves for extra aces. Looking at you, {name}.',
    'All hail {name}, still top of the pile!',
    '{name} has the golden touch tonight.',
    'Leading and still pulling away. Classic {name}.',
    'Legend status: confirmed. {name} stays on top.',
    '{name} is having the night of their life.',
    'Points, points, glorious points. {name} keeps the top spot.',
    'The crowd goes wild for the leader, {name}!',
    '{name} is in the zone and refuses to leave the top spot.',
    'Everyone else is playing for second place. Nice one, {name}.',
    '{name} is making the rest of the table nervous.',
    'Rumour has it the leader, {name}, can see through the cards.',
    'The luck fairy has moved in with {name}, and it shows on the scoreboard.',
    'Top of the class, {name}. Gold star.',
    '{name} is on a roll at the top. Somebody butter it.',
    'Champion behaviour from our leader, {name}.',
    '{name} brought their A game. And their K, Q and J.',
    'Who taught {name} to play like that? The rest of the table wants a word.',
    'Front-runner {name} just made that look far too easy.',
    'Hats off to {name}: best round and best total.'
  ],
  /* best round, and level at the top with someone else */
  jointGood: [
    '{name} has a share of the lead. Now to make it all theirs.',
    'Level at the top! {name} and company, it’s on.',
    '{name} has caught up. It’s neck and neck at the top.',
    'Joint first for {name}. Somebody has to blink first.',
    '{name} is sharing the top spot. Sharing is caring, apparently.',
    'Nothing between them! {name} is joint leader.',
    'All square at the top, and {name} is in the mix.',
    'Good round, {name}. Top spot, shared for now.',
    '{name} pulls level. This is getting tense.',
    'Joint leaders! {name} is not letting anyone get away.'
  ],
  /* best round, and it put them top of the game */
  newLead: [
    '{name} takes the lead! Everybody else, look sharp.',
    'New leader alert: it’s {name}!',
    'And just like that, {name} is top of the table.',
    '{name} has climbed to the top. Enjoy the view!',
    'All change at the top: {name} is in front.',
    '{name} just snatched the lead. Cheeky.',
    'Breaking news: {name} leads the game!',
    'The crown has a new owner: {name}.',
    '{name} has sneaked into first place. Did anyone see that coming?',
    'Up, up and away. {name} goes top.',
    'Watch out, everyone: {name} is out in front now.',
    '{name} is the new leader. Let the gloating begin.',
    'What a time to hit form. {name} takes first place!',
    'Top spot secured. Well played, {name}.',
    'From chasing to leading. Take a bow, {name}.'
  ],
  /* best round, but still behind in the game */
  chaseGood: [
    'Great round, {name}! Still {gap} behind {leader}, but the chase is on.',
    'Is this the start of a comeback, {name}? It could be.',
    '{name} is climbing. {leader}, watch your back.',
    'Best round of the lot for {name}. Now do that a few more times.',
    'That’s more like it, {name}! The gap to the top is {gap}.',
    '{name} has woken up. Better late than never.',
    'Look out, {leader}: {name} is coming for you.',
    'A cracking round from {name}. The comeback starts here.',
    '{name} just chipped away at the lead. {gap} to go.',
    'Nice one, {name}! One good round down, a few more needed.',
    '{name} is fighting back. {leader} won’t like this.',
    'Top round for {name}. The table had better keep an eye on that.',
    'There’s life in {name} yet!',
    '{name} has remembered how to play. Excellent timing.',
    'Good round, {name}. {gap} behind {leader} and closing.',
    'Comeback mode: activated. Go on, {name}!',
    '{name} won that round. Now for the rest of the game.',
    'Keep that up, {name}, and {leader} will be sweating.',
    'Best round for {name}. The leaderboard is getting interesting.',
    '{name} is on the move. Next stop: the top.',
    'Don’t count {name} out just yet.',
    'Well played, {name}! The chase for {leader} is on.',
    'Momentum is building for {name}.',
    '{name} took that round. {gap} more and it’s all square.',
    'Proof that {name} can do it. Now to catch {leader}.'
  ],
  /* worst round, but still top of the game */
  leadBad: [
    'A wobble at the top for {name}. Still in front, though.',
    '{name} is still leading, but that round was a bit of a slip.',
    'Even leaders have off days. Hang on in there, {name}.',
    'Careful, {name}. The others are catching up.',
    '{name} gave a few points back to the pack. Still top for now.',
    'Not the best round for {name}, but the lead survives.',
    'The leader stumbled! {name} is still in front, for now.',
    'Uh-oh, {name}. The chasers smell blood.',
    '{name} is still top, but that was a gift to everyone else.',
    'A quiet round for the leader. Don’t get comfy, {name}.',
    'Still in first place, {name}, but nobody’s impressed by that round.',
    'Leading, yes. Convincing, no. Come on, {name}.',
    '{name} took their foot off the gas. Still ahead, for now.',
    'Top of the table, bottom of that round. Mixed fortunes for {name}.',
    'The lead is safe this time, {name}. Don’t make a habit of that.'
  ],
  /* worst round, and it cost them the lead */
  lostLead: [
    'Oh no, {name}! That round cost the lead.',
    '{name} has slipped off the top. {leader} leads now.',
    'The crown has fallen. Sorry, {name}: {leader} is in front.',
    '{name} was top. Was. {leader} has taken over.',
    'Goodbye first place, {name}. Hello, {leader}.',
    'That’s the lead gone, {name}. Time to win it back.',
    '{name} dropped the lead faster than a hot potato.',
    'All change at the top. {name} drops behind {leader}.',
    '{name} let the lead slip. {gap} to win it back.',
    'Plot twist! {name} is no longer leading.',
    'Hand the crown to {leader}, {name}. For now.',
    'The leader has been toppled. Chin up, {name}.'
  ],
  /* worst round, and behind in the game */
  chaseBad: [
    'Oh {name}. Oh dear, oh dear.',
    '{name}, the cards would like a word.',
    'Don’t worry, {name}. Losing builds character. Lots of character.',
    '{name} is saving the good cards for later. Much later.',
    'The cards have turned against {name}. Mutiny!',
    'Even the dealer feels sorry for {name}.',
    '{name}, have you tried turning your cards off and on again?',
    'That round was about as useful as a chocolate teapot for {name}.',
    'Ouch. That one’s going to leave a mark, {name}.',
    'Somebody check on {name}. Blink twice if you need help.',
    'Bold strategy from {name}. Let’s see if it pays off. It didn’t.',
    'The scoreboard just sighed at {name}.',
    'Has anyone seen {name}’s luck? It’s gone missing.',
    'Keep calm and blame the dealer, {name}.',
    '{name} is collecting sympathy instead of points.',
    'Error 404: {name}’s points not found.',
    '{name}’s cards were clearly shuffled by gremlins.',
    'Someone get {name} a cup of tea. That was a tough round.',
    'Whoops-a-daisy, {name}. {leader} is getting away.',
    '{name} is building suspense for an epic comeback. Any minute now.',
    'The gap to {leader} is now {gap}. Ouch, {name}.',
    '{name} is making everyone else look good. Thank you for your service.',
    'Brave, bold and completely wrong. Classic {name}.',
    '{name} has been dealt a lemon. Time to make lemonade.',
    'That was less of a round and more of a wobble, {name}.',
    'Not {name}’s finest round. {leader} says thanks.'
  ]
};
const hashStr = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const gcd = (a, b) => b ? gcd(b, a % b) : a;
/* One comment for round r: praise the best scorer or tease the worst, picked at random, from
   the list that fits their place in the game.
   round: points this round, after: game totals after it, before: totals before it (null for the
   first), all one per player or side; who(i) → {name, col}. The same round always gets the same
   comment, and a game works through a list before repeating one. Nothing if everyone tied. */
function quip(g, r, round, after, before, who, label) {
  const hi = Math.max(...round), lo = Math.min(...round);
  if (!round.length || hi === lo) return '';
  const h = hashStr(g.id + ':' + r), good = !!(h & 1);
  const pick = round.map((v, i) => i).filter(i => round[i] === (good ? hi : lo));
  const i = pick[h % pick.length], {name, col} = who(i);
  const top = Math.max(...after), leads = after[i] === top;
  const led = before ? before[i] === Math.max(...before) : leads;
  const joint = leads && after.filter(v => v === top).length > 1;
  const cat = good ? (joint ? 'jointGood' : leads ? (led ? 'leadGood' : 'newLead') : 'chaseGood') : (leads ? 'leadBad' : (led ? 'lostLead' : 'chaseBad'));
  const list = QUIPS[cat], step = gcd(7, list.length) === 1 ? 7 : 1;
  const leader = after.map((v, j) => j).filter(j => after[j] === top).map(j => who(j).name).join(' & ');
  const text = esc(list[(hashStr(g.id + cat) + r * step) % list.length])
    .split('{name}').join(`<b>${esc(name)}</b>`).split('{leader}').join(esc(leader)).split('{gap}').join(String(top - after[i]));
  const rk = ranksOf(after);
  return `<div class="quip ${good ? 'good' : 'bad'}" style="${pvc(col)}" role="note"><span class="qh">${good ? '🔥' : '🙈'} ${esc(label)} · ${esc(name)} ${sign(round[i])} · ${place(rk[i], rk)} overall</span><p>${text}</p></div>`;
}
