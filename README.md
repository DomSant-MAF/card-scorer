# Card scores

A scorepad for card games that works offline. It is installed from the browser and needs no app store.

Open it at **https://domsant-maf.github.io/card-scorer/**

## Install on a phone

- **iPhone, Safari:** open the link, tap Share, then **Add to Home Screen**.
- **iPhone, Chrome:** open the link, tap Share, then **Add to Home Screen**.
- **Android or a computer, Chrome:** open the link, then use the menu and choose **Install app**.

Open it once while you have a connection. After that it opens and works with no signal.

## Where scores are kept

Scores and players are saved in the browser on that device. Each browser keeps its own copy, so Safari and Chrome don't share scores. To move records or keep a safe copy, use **Backup** on the home screen to save a file or copy the text, then **Restore** on the other device.

## Games

- **Clag:** 3 to 5 players and 25 rounds: 1 up to 10, Half blind, Blind, No trumps, Misère (with and without trumps), then 10 back down to 1. A correct call scores 10 plus 2 per trick called, and a missed call scores 0. In the Misère rounds a player scores +10 for taking no tricks, otherwise −2 per trick taken.

- **Sets:** 2 to 5 players and as many rounds as you like. Enter each player's score every round, then press **Finish game** when you stop. The highest total wins.

- **Cribbage:** 2 or 3 players, or 4 as two pairs of partners (seats 1 and 3 against seats 2 and 4). Play to 121 or 61. Each player or team has a lane on the board: tap a hole to move the front peg there, or type the points, then confirm. The app tracks the deal and crib, ends the game the moment someone reaches the target, and announces skunks. At the end you can turn the game into a best of 3, 5 or 7 match; the loser of each game deals first in the next. **Chart** shows each side's total after every hand, and **Guide** lists every way to score in each phase.

Records and head-to-head can be filtered by game.

## Players

- New players need a first and a second name, and pick a colour from the palette. Each colour belongs to one player at a time and follows them through every game. Players added before colours existed are asked to pick one the next time they start a game.
- The app shows first names only. When two players share a first name, it adds just enough of the second name to tell them apart: Dom Sant and Dom Stevens show as "Dom Sa" and "Dom St". In a game, only the people playing are compared.
- Records and Head to head only list players who have finished a game. Everyone is listed under Records → Edit players, where names and colours can be changed and unused players deleted. Deleting a player frees their colour.

## Files

| File | Purpose |
|---|---|
| `index.html` | The whole app: game modules, scoring, screens and storage |
| `sw.js` | Offline support. **Change `VERSION` in it whenever any file changes**, so installed copies update |
| `manifest.webmanifest` | App name, icon and how it opens when installed |
| `icon-*.png`, `apple-touch-icon.png` | Home Screen icons |
| `nunito.woff2` | The Nunito font (SIL Open Font License), stored with the app so it looks the same offline |

Installed copies pick up a new version the next time they're opened with a connection.
