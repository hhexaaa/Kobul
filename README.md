<div align="center">

# Kobul

**A memory card game you play online with friends.**
Peek at your cards, remember them, and call Kobul when you think your hand is the lowest.

### [Play now](https://hhexaaa.github.io/Kobul/)

Free, in the browser, on phone or computer. No account and nothing to install.

[How to play](#how-to-play) · [Features](#features) · [Screenshots](#screenshots) · [Run it yourself](#run-it-yourself) · [Bahasa Indonesia](#bahasa-indonesia)

<img src="docs/gameplay.webp" alt="A round of Kobul: cards are dealt and peeked at, a drawn 2 is dragged onto a king, a matching 4 is snapped, and calling Kobul ends the round with a recap" width="900">

</div>

## Features

- **Online tables for 2 to 6 players.** Create a table and send the invite link, or join an open one from the lobby.
- **A two-minute tutorial** that teaches the game by playing it.
- **Chat** at your table and in the lobby.
- **Bots** on easy, normal or hard, to practise against or to fill empty seats. If a player drops out, a bot plays for them until they return.
- **House rules** the host can switch on or off for each table.
- **Daily challenge.** Everyone gets the same cards each day, three rounds against bots, with a result to share.
- **Awards and match statistics,** such as your fastest snap in milliseconds.
- **The game goes on if the host leaves.** Another player takes over with the same cards and scores.
- **A picture to share** after each match, with everyone's final cards, the scores round by round, a short analysis, a quick explanation of the game for newcomers, and a code to scan to play.
- **Watch a running match** from the lobby or an invite link. Watchers see only what everyone sees, show up in a small strip on the left, and can join the next round or just keep watching. Latecomers start with the same points as last place.
- **Fair snapping:** each player's reaction is timed on their own screen, so a slow connection doesn't lose you the snap. A ping badge shows everyone's connection.
- **Matches run on a server,** so nobody has the host's advantage and a match goes on when its creator leaves.
- **Private tables** that only people with the link or code can find.
- **An automatic recap** that acts out the best moments of each round and match in a small window at the side.
- **One-tap rematch** that keeps the whole group together.
- **Six hand sizes,** from 4 cards (2×2) to 16 cards (4×4).
- **Ten themes,** five of them unlocked by playing, with moving backgrounds. Each player picks their own, even at the same table.
- **Your wins are saved** on your device, without an account, and unlock 16 card backs.
- **English and Indonesian,** switchable at any time.

## How to play

Everyone gets a block of face-down cards. You peek at a few of them once, then rely on your memory. The lowest total wins.

**On your turn,** draw from the deck and either swap that card with one of yours or discard it. Nobody can pick up a discarded card.

**Powers** work when you draw a card and discard it:

| Card | Power | Points |
| :--- | :--- | ---: |
| A to 6 | None | 1 to 6 |
| 7, 8 | Look at one of your own cards | 7, 8 |
| 9, 10 | Swap a card with another player without looking | 9, 10 |
| J, Q | See another player's card | 11, 12 |
| Black K | See another player's card, then swap it if you want | 13 |
| Red K | None | −1 |

**Snap** at any time, even when it isn't your turn: drag a card onto the discard pile if it has the same rank as the top card. The first correct snap counts, and a wrong one costs you a penalty card.

- **Your own card:** you get rid of it.
- **Another player's card:** it goes, and you give them one of your cards in its place.
- **Double snap:** whoever snaps first, and nobody else, can snap one more card of that rank before the next discard.

**Call Kobul** at any time to end the round. Every card flips over. If your total is the lowest, you score 0. If somebody is lower or ties with you, you score your total plus 10. Everyone else scores their own total, and the lowest score wins the match.

**House rules:** the host can switch off snapping, double snaps, snapping other players' cards, giving a card after a snap, and losing on a tie.

## Screenshots

| Home | Online table |
| :---: | :---: |
| <img src="docs/home.png" alt="Home screen with name, animal picker and lobby"> | <img src="docs/table.png" alt="Waiting room with four players, table settings and house rules"> |
| **Using a black king** | **End of a match** |
| <img src="docs/power.png" alt="Looking at another player's card before deciding to swap"> | <img src="docs/result.png" alt="Final scores after calling Kobul, with the recap playing in the corner"> |

### On your phone

<p align="center"><img src="docs/phones.png" alt="Kobul on a phone: a turn in progress, a 3×3 hand in Indonesian, and table chat" width="760"></p>

### Awards, daily challenge and card backs

<p align="center"><img src="docs/extras.png" alt="Match awards and statistics, a daily challenge result, and the card backs you can unlock" width="760"></p>

### Share your match

<p align="center"><img src="docs/share.png" alt="The picture you can share after a match: final hands, analysis, a chart of points per round, and awards" width="420"></p>

### Themes

<p align="center"><img src="docs/themes.png" alt="The same turn in the Dawn, Studio, Velvet, Block and Mist themes" width="900"></p>

**Special themes you unlock by playing:** Sakura, Arcade, Batik, Cosmos and Royal.

<p align="center"><img src="docs/special.png" alt="The Sakura, Arcade, Batik, Cosmos and Royal themes" width="900"></p>

## Run it yourself

Kobul is plain HTML, CSS and JavaScript with no build step.

```sh
git clone https://github.com/hhexaaa/Kobul.git
cd Kobul
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

| File | What it does |
| :--- | :--- |
| `engine.js` | Rules, scoring, statistics, recap and bots |
| `app.js` | Drawing, animation, sound and tables |
| `share.js` | The match picture |
| `net.js` | Online connection |
| `server/` | Runs online matches on Cloudflare's free plan |
| `visits.js` | Anonymous count of visits and matches, without cookies, names or table codes |
| `lang.js` | All text in both languages |
| `themes.css` | The themes |

**How online play works:** a small server on Cloudflare's free plan runs each match. It shuffles, deals, checks every move, and sends each player only the cards that player may see. If the server can't be reached, the browser of the player who made the table runs the game instead, over direct WebRTC connections and two public MQTT servers, with private cards encrypted for the player who may see them. Table and lobby chat are not encrypted, so don't share private details there. See `server/README.md` to run your own.

## Bahasa Indonesia

Kobul adalah permainan kartu ingatan yang dimainkan online bersama teman. Intip beberapa kartumu, ingat baik-baik, lalu bilang Kobul kalau kamu yakin nilaimu paling rendah. Gratis, langsung di browser, tanpa akun. [Main sekarang](https://hhexaaa.github.io/Kobul/) dan tekan **ID** di bagian atas untuk bahasa Indonesia.
