# Lantern Ferry — Every Rival Reads Your Last Crossing

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/geeldorus/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/geeldorus/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An entry for the [make.fun best card game bounty](https://make.fun/bounty/best-card-game-20261218-0000).

Five ferrymen hold the last crossing of the river, and each one reads
your last round before you play the next. Lantern Ferry is a three-lane
card duel on a lantern-lit ferry deck at dusk: read the rival's
telegraphed intent, commit your toll budget across the lanes, check the
exact PLAN settlement, then reveal.

## The twist

- **Named rivals own the rules.** Mireille Brisk (Bloom, Clover Toll),
  Tomas Salt (Tide, Salt Mending), Asha Kiln (Ember, Kiln Heat),
  Vesper Thorn (Sting, Thorn Read — her counters score +3) and
  Captain Nocturne, who counters your two most-played suits.
- **Intent is fully telegraphed.** Before you commit, the banner states
  how many cards the rival plays in each lane, the heaviest suit there,
  and the read: "2× Sting last round → brings Ember". The heaviest
  face-down card wears its suit seal on the table.
- **The counter wheel.** Bloom drinks Tide, Tide douses Ember, Ember
  smokes out Sting, Sting pricks Bloom. Countering scores +2, lane
  favour +2, and one lane's favour swings to Sting every round.
- **Exact PLAN forecast.** The banner prices your commitment with the
  engine's own numbers — every lane total, toll dealt and taken, and
  both life totals after reveal. HINT searches every legal commitment
  (up to 65,536) and applies the provably best one, stating its exact
  outcome.
- **A campaign of crossings.** Six rounds per rival, a choice of boons
  after each win (suit charms, a second lantern, the toll bell…),
  crossing stamps, win and loss screens, and a ferryman's codex.

## Content, counted from the tables

- **48 illustrated cards** — 12 per suit, each with its own painted
  scene, value, toll cost and one of **8 abilities** (Predator,
  Kindred, Anchor, Surge, Bulwark, Mender, Toll-taker, Steady)
- **5 named rivals**, **3 lanes** (Clover Rise, Salt Steps, Kiln Deck),
  **4 suits** on the counter wheel, **12 boons**
- Canvas-painted ferry scene and portraits, synthesised WebAudio
  sounds, localStorage best stamps. No network, no assets.

## Play

Open `game/index.html` in a browser. Click a card, then a lane.
Keys: 1–8 select, Q/W/E commit to a lane, Enter reveal / next round,
H hint, C codex, M mute, Esc back. Click a placed card to lift it.

Hand in the make.fun way: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
