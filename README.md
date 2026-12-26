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
- Settlement view with selectable NPC and building cards, trust conversations, construction, worker assignment, and repairs.
- Accelerated day clock, pause control, skill cooldowns, and local IndexedDB autosaves.
- A low-poly 3D scene on WebGL-capable browsers and an interactive illustrated map when WebGL is unavailable.

Game saves stay in the current browser and site origin. A Vercel preview and production URL have separate browser storage; this prototype does not upload saves to a server.

## Design notes

- [Game design direction](docs/game-design-direction-v0.md)
- [Art direction](docs/art-direction-v0.md)
- [Implementation plan](docs/implementation-plan-v0.md)
- [World knowledge](docs/knowledge.md)
- [Skill catalog](docs/skill-catalog.md)
