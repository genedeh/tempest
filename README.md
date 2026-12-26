# Tempest — Colony Chronicle

A desktop-first, single-player browser prototype about arriving in the Central World, exploring its regions, and growing a small Tempest settlement. It uses original character art and an original low-poly map treatment inspired by the project's broad fantasy direction.

## Run locally

```sh
npm install
npm run dev
```

## Checks

```sh
npm test
npm run lint
npm run build
```

## Current slice

- Five deterministic world seeds with stable regional anchors and varied local nature.
- Clickable regional map, unknown-region fog, scouting waypoints, and travel discovery.
- Settlement view with NPC cards, portraits, trust conversations, and details that unlock through play.
- Building cards with current output, condition, workers, assignment, repair, and upgrades; the resource strip uses the same production totals.
- Reincarnation thought cards, rolled low-power race/profile, race passive growth, skill cooldowns, personal encounters, and a recoverable death loop.
- Accelerated day clock, pause control, offline return report, and merchant decisions that pause catch-up when input is needed.
- Army doctrine and objective cards with timed or no-timer decisions; the player can join a fight personally.
- Three local IndexedDB save slots with JSON export/import.
- A low-poly 3D scene on WebGL-capable browsers and an interactive illustrated map when WebGL is unavailable.

Character portraits and map art are original assets guided by the project art direction; no light-novel illustration or anime screenshot is reused.

Game saves stay in the current browser and site origin. A Vercel preview and production URL have separate browser storage; this prototype does not upload saves to a server.

## Design notes

- [Game design direction](docs/game-design-direction-v0.md)
- [Art direction](docs/art-direction-v0.md)
- [Implementation plan](docs/implementation-plan-v0.md)
- [World knowledge](docs/knowledge.md)
- [Skill catalog](docs/skill-catalog.md)
