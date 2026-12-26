# Tempest Colony — Implementation Plan

**Status:** build plan for the first playable browser slice.

## Product target

Build a desktop-first, single-player web game whose first release proves the world-map and settlement loop. The player selects a seed, wakes in the 3D map, discovers locations, inspects settlements and factions, sets a travel waypoint, establishes a small colony, handles a few consequential cards, and returns to a locally saved world.

This is a vertical slice. It should establish systems that can grow into the larger skill, faction, merchant, and war simulation without attempting to implement the entire light-novel catalog at once.

## Proposed app architecture

```text
React + TypeScript application shell
├── HTML/CSS interface: resource bar, navigation, context cards, skill bar
├── React Three Fiber world canvas
│   ├── Three.js terrain and settlement models
│   ├── bounded pan/zoom camera controls
│   ├── region and point-of-interest picking
│   └── fog, faction, selection, and route overlays
├── TypeScript simulation modules
│   ├── seed and world generation
│   ├── game clock and offline catch-up
│   ├── travel and discovery
│   ├── colony production and building
│   ├── skills and progression
│   └── event/card resolution
├── Zustand UI state
│   └── selected object, context card, queued decisions, camera targets
└── Dexie / IndexedDB saves
    └── versioned game slots and last simulated timestamp
```

Keep simulation rules out of render components. The same world state should render in React/Three.js, save to IndexedDB, and advance through a deterministic game-time function. Use glTF/GLB for reusable low-poly art and load detail assets only when needed.

## Build phases

### 1. App shell and style foundation

- Set up Vite, React, TypeScript, and the chosen design tokens from `art-direction-v0.md`.
- Create the top resource/time strip, left navigation, right context-card panel, bottom skill/event rail, and empty map canvas.
- Establish one responsive desktop layout and a narrower tablet layout.
- Add keyboard focus and accessible controls before attaching map interactions.

**Acceptance:** the shell is readable at desktop and tablet widths; navigation and card controls can be used by keyboard; the 3D canvas has an explicit loading state and switches to an interactive 2D fallback when WebGL is unavailable.

### 2. 3D world map and location inspection

- Create the fixed-shape reference geography with authored region and point-of-interest data.
- Add five seed presets. Keep major domain positions stable and vary only allowed terrain, resource, and nature details.
- Render low-poly terrain, simple water, forest clusters, and a small set of settlement/faction markers.
- Keep the 3D scene as the primary view, and render the same selectable locations, waypoint route, and settlement objects in an interactive 2D fallback when the browser cannot create a WebGL context.
- Add bounded camera pan/zoom, click picking, selection rings, and the right-side inspector.
- Use the same context-card shell for map places, NPCs, buildings, and other selectable objects; show a type-specific summary and only the actions that apply.
- Add discovered, unknown, and selected destination states.

**Acceptance:** clicking a discovered location opens correct details; an unknown region stays desaturated and exposes no hidden name or faction; pan and zoom work in 3D and fallback views without losing selection; all five seeds preserve the same domain anchors; context cards can be opened and closed without moving the camera unexpectedly.

### 3. Discovery, routes, and travel

- Add scouting and discovery state, a route preview, a visible destination pin, and travel-time display.
- Let the player fast travel to previously explored locations and scout toward reachable unknown areas.
- Add map overlays for faction influence and travel routes, with non-color cues.
- Make the location list mirror map selection for keyboard navigation.

**Acceptance:** a selected reachable destination creates a clear route; travel reveals unknown areas in order; known faction information appears only after discovery; map interactions remain usable without a mouse.

### 4. Local settlement view and colony loop

- Add a close settlement diorama that shares the world map's assets and visual rules.
- Implement a small build set, placement preview, cost check, a basic job assignment, food/material production, and settlement status.
- Add an initial set of native and reincarnated NPCs with simple trust and task data.
- Clicking or interacting with an NPC opens an NPC card with their portrait, name, race, role/job, faction if known, relationship/trust, and a short known-about-them summary. Add conversation and relevant action buttons; reveal personal details through play rather than showing hidden information immediately.
- Clicking a building opens a building card with its name/type, level, condition, workers/occupants, production or capacity, and relevant actions such as assign a worker, upgrade, repair, or inspect output.
- Keep the card layout consistent across NPCs, buildings, settlements, and map places while letting each type show different fields. Use keyboard focus, a clear close/back action, and avoid blocking the whole map for routine inspection.
- Add concise event cards for construction, resource issues, and one low-risk merchant interaction.

**Acceptance:** a player can choose a site, place buildings, assign a job, and understand why production changes; selecting an NPC or building opens a useful card with accurate, state-backed details and relevant actions; hidden NPC information stays hidden until discovered; ordinary tasks do not create a constant stream of decision popups.

### 5. Reincarnation, skills, and personal combat

- Add the fading-thought opening with accessible timing alternatives and a weighted low-power race/profile roll.
- Add a small race/passive sample, skillbook, quick bar, cooldown feedback, and one evolution milestone.
- Add one controllable encounter that demonstrates personal skills without making the player one-shot every threat.
- Add death/return with the agreed gear and money loss, memory fragments, and retained major progress.

**Acceptance:** the opening can be completed without fast input; skill feedback explains mastery and costs; the death loop preserves the agreed legacy while making the loss legible.

### 6. Colony time, cards, and local saves

- Implement the accelerated game clock, pause-anytime control, and save slots in IndexedDB.
- Persist a versioned save plus `lastSimulatedAt`; compute elapsed game time on return.
- Advance building and production while away. Stop catch-up at a major event requiring input; queue the card and do not resolve territory loss unattended.
- Add a return summary for elapsed days, completed work, resource changes, and any blocking event.
- Add export/import of a save file before long-term saves become important.

**Acceptance:** save/reload restores the same world; offline catch-up does not double-run on repeated reload; a blocked event is presented once and no war loss occurs before the player resolves it.

### 7. Battle orders and final first-slice polish

- Add a small battle scenario with automated troop doctrine and both reusable and situation-specific objective cards.
- Let a battle order pause combat, show the countdown setting, and use the saved doctrine/army stats if the timer expires.
- Tune map performance, asset loading, clear focus states, reduced-motion behavior, and browser error reporting.

**Acceptance:** the player can move/use skills while troops follow doctrine; objective cards pause and resume correctly; timeout behavior follows settings and doctrine.

### 8. Vercel preview and repeated browser playtests

- Push the build branch to GitHub and create a Vercel preview deployment.
- Open the preview in the available browser and repeat the critical player journeys after each substantial fix.
- Check the deployed build, not just the development server. Keep local saves in IndexedDB; no game account or remote database is required.
- Share the preview URL and a short list of verified journeys once it is ready.

## Browser playtest checklist

Repeat this loop on the deployed preview after major UI, save, or simulation changes:

1. Start a new slot with each seed and verify the same major map landmarks remain in place.
2. Pan, zoom, select known settlements, inspect faction details, and set/clear a waypoint.
3. Select an unknown area, confirm its details stay hidden, scout it, and confirm the reveal occurs after travel.
4. Select/interact with NPCs; verify identity, role, known faction, trust, conversation actions, and knowledge-gated details in their cards.
5. Select buildings; verify type, workers, condition, production, upgrades, and action buttons match the current settlement state.
6. Found a settlement, place and remove buildings, assign a job, and watch production through pause/resume.
7. Save, reload, and verify the selected seed, discovery state, settlement, skills, context card state, and event queue.
8. Test offline catch-up with controlled elapsed-time cases, including an emergency that stops catch-up and a second reload that must not replay the same interval.
9. Test a battle card with a timer, disabled timer, and doctrine fallback.
10. Repeat with keyboard-only navigation, reduced motion, and a smaller viewport.

Use the game's deterministic simulation hooks for repeatable time and state checks, then manually play the deployed browser build to catch interaction issues that state checks miss. Record each issue with the journey, expected result, observed result, and browser viewport before fixing it.

## Local data and deployment boundary

- Save games live in IndexedDB on the current browser and site origin. Vercel hosts the static game bundle; the first version does not upload player saves.
- A preview URL and a production URL have separate browser storage origins, so saves do not automatically transfer between them. Export/import provides a local bridge.
- Save schema versions must be migrated or rejected with a clear message; never silently reset an existing save after an app update.
- A crash, tab close, or browser restart should load the last completed autosave. The game must not depend on a tab running continuously in the background.

## Main risks and responses

| Risk | Response |
|---|---|
| Full 3D map becomes expensive | Keep low-poly counts small, use shared assets and one main scene, load details on demand, and avoid expensive real-time shadows. |
| The map looks good but feels hard to use | Add a text location list, clear selection rings, route previews, and direct inspect/travel buttons. Test with keyboard navigation early. |
| Many simulation systems overwhelm the player | Implement one small scenario per system; policy-driven agents handle routine work and cards are reserved for meaningful decisions. |
| Offline time behaves differently from active time | Use a deterministic simulation function and `lastSimulatedAt`, with explicit catch-up boundaries and duplicate-processing checks. |
| Browser-local saves are lost or appear missing | Add export/import and explain that previews and production deployments use separate browser origins. |
| Lore scope blocks a playable build | Start with a small verified subset and extensible data definitions; expand after the vertical slice is fun. |
