# Card scores

A scorepad for card games that works offline. It is installed from the browser and needs no app store.

Open it at **https://domsant-maf.github.io/card-scorer/**

## Install on a phone

- **iPhone, Safari:** open the link, tap Share, then **Add to Home Screen**.
- **iPhone, Chrome:** open the link, tap Share, then **Add to Home Screen**.
- **Android or a computer, Chrome:** open the link, then use the menu and choose **Install app**.

Open it once while you have a connection. After that it opens and works with no signal.

## Where scores are kept

Scores and players are saved in the browser on that device. Each browser keeps its own copy, so Safari and Chrome don't share scores. To move records or keep a safe copy, use **Sync** (below), or save a backup file or copy the backup text and use **Restore** on the other device.

## Sync between your phone and iPad

Tap **Sync** on the home screen. The two devices share one file, `card-scores-sync.json`, in iCloud Drive.

1. **First time, on the device that has your scores:** tap *No sync file yet? Save one now*, choose **Save to Files**, then **iCloud Drive**.
2. **Each time after, on either device:** tap **Sync now** and pick the file. The app combines it with that device's scores.
3. Then tap **Save sync file**, choose **Save to Files**, pick the same folder and **Replace** the old file.

Where a game or a player's name or colour was changed on both devices, the most recent change wins. Deleted games and players are deleted on the other device too. If the same person was added on both devices, they are joined into one player. A red dot on the Sync button means this device has changes the file hasn't got yet.

A web app can't keep a file in iCloud open in the background, so syncing is a button press rather than automatic.

## Games

- **Clag:** 3 to 5 players and 25 rounds: 1 up to 10, Half blind, Blind, No trumps, Misère (with and without trumps), then 10 back down to 1. A correct call scores 10 plus 2 per trick called, and a missed call scores 0. In the Misère rounds a player scores +10 for taking no tricks, otherwise −2 per trick taken. Each round, the trump suit is picked before anyone calls (except in No trumps and Misère, no trumps); tap the suit badge to change it. The scoreboard shows each round's trumps, and Records shows how often each suit has been trumps.

- **Sets:** 2 to 5 players and as many rounds as you like. Enter each player's score every round, then press **Finish game** when you stop. The highest total wins.

- **Cribbage:** 2 or 3 players, or 4 as two pairs of partners (seats 1 and 3 against seats 2 and 4). Play to 121 or 61. The board is shaped like a real one: each player or team has a track that runs up one column and back down the other, 60 holes in fives. A game to 121 goes round twice and a game to 61 goes round once. Tap a hole to move the front peg there, or type the points, then confirm. On the second lap a "2" shows on the peg. The app tracks the deal and crib, ends the game the moment someone reaches the target, and announces skunks. At the end you can turn the game into a best of 3, 5 or 7 match; the loser of each game deals first in the next. **Chart** shows each side's total after every hand, and **Guide** lists every way to score in each phase.

Records and head-to-head can be filtered by game.

When a round is complete (or, in Cribbage, when the next hand starts), a speech bubble in the player's colour either praises that round's best scorer or teases the worst. Each comment also fits where that player stands in the whole game: a good round for someone who is behind is a comeback, not "the cards love you today". There are separate lists for leading, joint top, just taking the lead, chasing, a wobble while leading, losing the lead, and a bad round while behind. The 128 comments are in `js/quips.js`, so more can be added to any list. The same round always shows the same comment, and a game works through the whole list before repeating one.

## Players

- New players need a first and a second name, and pick a colour from the palette. Each colour belongs to one player at a time and follows them through every game. Players added before colours existed are asked to pick one the next time they start a game.
- The app shows first names only. When two players share a first name, it adds just enough of the second name to tell them apart: Dom Sant and Dom Stevens show as "Dom Sa" and "Dom St". In a game, only the people playing are compared.
- Records and Head to head only list players who have finished a game. Everyone is listed under Records → Edit players, where names and colours can be changed and unused players deleted. Deleting a player frees their colour.

## Files

| File | Purpose |
|---|---|
| `index.html` | The page. It loads the files below in order |
| `app.css` | All the styles |
| `js/core.js` | Shared helpers: storage, player names and colours, and the game registry |
| `js/quips.js` | The funny comments after each round, shared by every game |
| `js/rounds.js` | Shared kit for round-by-round games: totals, standings, round strip, results, scoreboard, chart data |
| `js/games/clag.js` | Clag |
| `js/games/sets.js` | Sets |
| `js/games/cribbage.js` | Cribbage, including the board |
| `js/sync.js` | Sync with the shared iCloud Drive file, backup and restore |
| `js/screens.js` | Screens shared by every game: home, new game, game frame, chart, records, head to head, players, backup |
| `js/app.js` | Drawing the screen, button handling and start-up |
| `sw.js` | Offline support. **Change `VERSION` in it whenever any file changes**, so installed copies update |
| `manifest.webmanifest` | App name, icon and how it opens when installed |
| `icon-*.png`, `apple-touch-icon.png` | Home Screen icons |
| `nunito.woff2` | The Nunito font (SIL Open Font License), stored with the app so it looks the same offline |

Installed copies pick up a new version the next time they're opened with a connection.

## Adding a game

Each game is one file in `js/games/` that calls `register({...})`. Shared code never checks which game it is running; it only asks the game. To add one:

1. Create `js/games/<name>.js`.
2. Add a `<script>` line for it in `index.html` (before `screens.js`) and add the file to `FILES` in `sw.js`.
3. Bump `VERSION` in `sw.js`.

The fields a game gives `register`:

| Field | What it is |
|---|---|
| `id`, `name`, `min`, `max` | Saved id, display name, and the fewest and most players |
| `color`, `icon`, `short`, `blurb` | Home tile colour, suit symbol, two-line tile text, and the description on the New game screen |
| `dealQ`, `dealHint` | How the first dealer is chosen |
| `options` | Optional choices on the New game screen, e.g. Cribbage's `{key: 'target', label: 'Play to', choices: [121, 61]}` |
| `seatNote(n)` | Optional seating advice, e.g. partners sit opposite |
| `create(n, options)` | The game's own saved fields, e.g. its empty rounds |
| `totals(g)` | One total per seat: records, head to head and the home screen use it |
| `update(g)` | Optional: mark the game finished before it's saved |
| `progress(g)`, `subtitle(g)` | Home "Carry on" line and the header line |
| `tabs(g)`, `view(g, tab)` | The game's tabs and what each one shows. A `'chart'` tab is drawn for you |
| `unit`, `series(g)` | "round" or "hand", and the chart's data |
| `actions` | The game's own buttons, by their `data-act` name |
| `modal(g, question)` | Optional pop-up questions, e.g. Sets' Finish game |

**Round-by-round games** (like Clag and Sets) wrap their fields in `roundGame({...})` from `js/rounds.js`. Then they only need `rounds(g)`, `entries(g, r)`, `pts(g, r, p)`, `complete(g, r)`, `play(g)` (the round entry screen), `cell(g, r, p)` and `legend` (the scoreboard). Totals, standings, the round strip, results, the scoreboard, the chart and the home and header lines come from the kit. A new game where everyone writes down a score each round can start as a copy of `sets.js`.
