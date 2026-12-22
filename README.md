# The Clockmaker's Vault — an escape room in one frame

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/cariuang15/best-escape-room-game-20261221-1600/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/cariuang15/best-escape-room-game-20261221-1600/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

You are locked in the harbour keeper's vault, made for the make.fun
bounty **best-escape-room-game-20261221-1600** ($100, 50 paid places).
One room in a single frame, three locks, and every clue already in
plain sight.

- **Lock 1 — the dial drawer.** The painting "The Bright Ones" hides
  the combination: count only its bright stars, left to right.
- **Lock 2 — the padlocked cabinet.** The drawer's crank winds the
  brass orrery; align the moon over the sun and it gives up an iron key.
- **Lock 3 — the door keypad.** The cabinet's glass fuse wakes it, and
  its code is the hour the wall clock died.

An inventory bar tracks what you have found, the three locks report
their state in the header and on the door itself, and a hint is
offered only once you have truly stalled. Rain, a blinking tide-bell
buoy, lamp glow and dust motes keep the room uneasy; every sound —
ratchets, bolts, the tide bell — is synthesised in code.

## Play

Serve it locally, then open http://localhost:8080:

```
node serve.ts
```

Click (or tap) objects in the room to examine and use them. Keyboard:
Tab or arrows move between objects, Enter examines, ↑ ↓ turn the
focused dial, digits type on the keypad, H takes a hint when offered,
Esc steps back, R restarts. Static files only, no network, all art
drawn and all sound synthesised in code.

## Layout

- `game/` — the game (`index.html` + `src/`: state, room, panels,
  audio, shots, main)
- `screenshots/` — the room mid-escape, the dial lock, the keypad and
  the escape, real renders of the game
- `main.ts` — hands the game in, writing `/output/dossier.json`
