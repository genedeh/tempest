# Tempest Colony — Game Design Direction

**Status:** direction draft 0.2. The visual direction is now set for the first playable slice; later changes should come from browser playtests.

## High concept

A single-player, browser-based colony and adventure game set in a Tensura-inspired world. The player reincarnates as a low-power creature, explores a seeded world, learns what their body and skills can do, and gradually builds a settlement into a civilization. The player remains a character in the world while also making the decisions that shape its people, trade, alliances, and wars.

## Design pillars

1. **Play one life and build a society.** Explore and fight as the reincarnated character, then grow into a founder, leader, or another role as the settlement develops.
2. **Make important choices; delegate routine work.** Policies and appointed agents handle ordinary trade and colony tasks. Cards bring the player decisions with real consequences.
3. **Let progression feel earned and uncertain.** Race and starting profile are rolled from the opening choices. Skills are discovered, trained, and evolved; the player does not pick a starting skill from a menu.
4. **Keep the world persistent without punishing absence unfairly.** Offline catch-up advances construction and production. A major crisis stops catch-up and waits for the player; territory cannot be lost before the player returns.
5. **Preserve the world map's recognizable structure.** Five selectable seeds retain the main land shape and the relative positions of major domains. Terrain details and nature/resource placements vary by seed.

## Decisions recorded so far

### Reincarnation and progression

- The opening is a fading-thought scene. The Voice of the World echoes the player's thoughts in a personal way while remaining truthful.
- The player's choices influence a profile and a weighted roll for a low-power starting race. Timing can affect starting stats, traits, or aptitude, but is not the sole determinant of race or access to essential content. Accessibility options must provide an equivalent route through this scene.
- A player can receive up to two Unique Skills at reincarnation, and may earn more later through qualifying actions. Qualifying deeds can raise the chance of a grant but do not guarantee one.
- Intrinsic passives stay connected to race and evolve with it. Common and Extra skills can be learned and trained. Learned skills remain in the skillbook; the player favorites skills on a quick bar.
- Ultimate Skills are rare milestones granted through progression. The lifetime limit is three; they cannot be replaced. They may be merged, with the fused result becoming the sole remaining Ultimate Skill.
- Death returns the same soul in the same race/evolution with memory fragments. The player loses carried money and gear but keeps major skills, the settlement, and established relationships. Death does not happen while offline.

### World, time, and colony

- Each new game selects one of five predefined seeds. The major map silhouette and nations/domains stay in their reference positions; local nature, resources, and other seed details can change.
- The player wakes in a random valid location, explores, tests their abilities, and can fight before founding a settlement. The opening should create curiosity about what to do and build next.
- The intended arc points toward building a civilization in a Rimuru-like progression, then opens into a sandbox after major milestones. Light-novel events can form the backdrop, while player decisions change local and political outcomes.
- Active game time is real-time with a faster game clock, approximately fifteen real minutes per in-game day. The player can pause at any time.
- While away, elapsed time is calculated from the last saved timestamp and the next return. Construction and production can progress. If war, an alliance decision, or a serious city emergency needs player input, catch-up stops at that event and queues a decision; the world does not simulate through an unattended territory loss.
- Public reputation, faction standing/criminal notoriety, and individual NPC trust are separate relationship measures.

### Cards, trade, and battles

- Cards are the main format for consequential choices, not a collectible deck.
- Merchant agents follow policies for routine buying, selling, and routes. Low-risk trade decisions have no timer. Important negotiations or risks can ask for the player's decision.
- Battles run in real time. The player directly controls their own character and uses learned skills with costs and cooldowns. Troops follow rules set in advance.
- Troop orders use both reusable commands (advance, hold, retreat, focus target) and situation-specific objective cards.
- Troop decision cards pause the battle and can have a countdown. The countdown should be adjustable or disableable; if it expires, the system chooses using the player's doctrine and relevant commander/army stats.

## First-pass play loop

```text
Last thoughts and Voice
        ↓
Weighted race/profile roll → wake at a seeded location
        ↓
Explore, learn skills, meet people, fight, and survive
        ↓
Choose a place and establish a first settlement
        ↓
Set priorities and appoint/enable agents
        ↓
Watch the settlement develop; handle high-impact cards
        ↓
Trade, build trust, form alliances, and respond to threats
        ↓
Join battles personally while troops follow doctrine
        ↓
Reach milestones, evolve, and branch into a larger sandbox
```

## UI direction

Keep the world map visible as the main play surface. The player should be able to pan around it like a 3D tabletop map, inspect places without leaving the map, and zoom toward a settlement for local colony actions.

```text
┌ Day / season ─ food ─ materials ─ money ─ magicules ─ pause / speed ┐
│ Map / colony /  │       Low-poly 3D world map                  │ Place │
│ trade / army    │   drag to pan · wheel to zoom · click places   │ info  │
│ skills          │   faction borders · settlements · route pin    │ panel │
├ Avatar skill bar / cooldowns ─ event queue ─ decision cards ─────────┤
```

- Dragging open map space pans the map; the wheel or plus/minus controls zoom. The camera uses a stable oblique view, with tilt kept limited so the map's geography remains legible.
- Clicking a discovered region, settlement, faction marker, or route opens a focused inspector on the right. A settlement can be opened into its local view from that inspector or by zooming in.
- Discovered places show known names and details. Faction ownership uses a subtle territory tint plus an icon or pattern so meaning is not conveyed by color alone.
- Undiscovered locations are visibly desaturated and covered by exploration fog. They reveal no name, settlement, or faction details. Clicking one only offers an exploration/scouting action if the player can reach it.
- Choosing **Set waypoint / Travel** places a bright pointer at the destination and draws the route from the player's current location. Previously explored places can use fast travel; unknown places require scouting and reveal the map as the player travels.
- Selecting a building, NPC, army, or route opens the same focused inspector with actions relevant to that object.
- Building uses a transparent placement preview, clear cost, and a simple placement confirmation.
- A decision card states what happened, who is asking, the stakes, resource/reputation costs, and the available options. Timed cards are visually distinct from untimed cards.
- The return-from-offline summary reports elapsed game days, completed work, changed stocks, and any event that stopped catch-up.
- Character, settlement, and council tools share the same navigation, status bar, map selection, and card treatment.
- A text location list mirrors map selection for keyboard users and players who need a non-spatial route through the world.

## Hardened visual direction

**Set direction: a lush, low-poly 3D fantasy atlas with compact colony dioramas and detailed light-novel-inspired character portraits.** The attached references establish the target: blocky miniature terrain and modular buildings, bright natural exploration spaces, readable strategy-map information, and expressive illustrated character portraits.

- **World view:** render the reference map's large land shapes and domain positions as a readable 3D landscape. Use an orthographic, oblique camera with pan and zoom; do not turn this into a third-person walking game. Keep terrain and buildings low-poly, with broad readable forms rather than dense realism.
- **Terrain and settlements:** use layered plateaus, forest clusters, rivers, ridges, bridges, walls, and compact building groups. Give buildings distinct roof and silhouette shapes so a settlement reads at map scale. The city-diorama reference guides the density and overhead readability.
- **Exploration:** discovered land uses saturated greens, river cyan, and warm stone. Unknown land uses cool gray-green fog, reduced contrast, and no hidden labels. A faction border is a restrained color wash with an emblem/pattern; the current destination uses a high-contrast gold or teal pin and dotted route.
- **Character art:** use original, detailed illustrated portraits for the player, leaders, and important NPCs, drawing on the linework, expressive faces, and dramatic posing of light-novel covers. The world models stay low-poly while portrait panels carry the detailed character illustration. Do not use anime screenshots or copy a particular book illustration.
- **UI finish:** use dark forest/slate translucent panels with warm cream text, fine gold borders, and teal selection states. Cards should feel like clear strategy orders, not collectible cards. Keep the map bright enough that panels and markers remain easy to read.
- **Color tokens:** canopy `#4D8B57`, fresh leaf `#9CCB59`, river `#42B9C8`, deep forest UI `#18342F`, slate `#394548`, warm cream `#F2E8D4`, gold `#D4AD63`, magic violet `#9274D8`, danger coral `#C95752`.
- **Materials and effects:** use flat or gently faceted materials, soft baked-style shadows, restrained ambient occlusion, and limited water motion. Save luminous particles and stronger highlights for magic, arrivals, discoveries, and major events. Keep ordinary settlement simulation quiet.
- **Typography and access:** use an expressive display face for titles and a plain high-legibility sans serif for UI and numbers. Pair faction colors with emblems, use a visible focus ring, support keyboard map selection, and provide a text list of places. Do not use gray alone to distinguish undiscovered locations.
- The colorful outdoor references guide the landscape's mood and clarity; the strategy references guide information hierarchy. They do not define exact assets, logos, or copied screen layouts.

## Browser stack

| Need | Chosen direction | Reason |
|---|---|---|
| App shell and accessible controls | React + TypeScript + Vite | The project needs a rich web UI, forms, panels, cards, and a quick local development loop. |
| 3D world map and settlement scene | Three.js through `@react-three/fiber` | The reference images and requested panning 3D map need actual 3D geometry and a WebGL renderer. React Three Fiber is a React renderer for Three.js. |
| Camera and scene helpers | `@react-three/drei` | Use its camera controls for bounded pan/zoom and its helpers selectively; the camera remains map-like and controlled. |
| Styling | CSS variables + CSS Modules | This gives the game its own visual identity without imposing a generic component theme. Use accessible primitives such as Radix only where they help with dialogs, menus, and focus behavior. |
| UI state | Zustand, kept separate from simulation rules | Useful for selected objects, open panels, and card queues. The world simulation itself should remain plain TypeScript so it can advance deterministically. |
| Local saves | IndexedDB through Dexie | Suitable for a larger single-player save and offline catch-up. A cloud account is unnecessary for the first version. |
| Map and 3D art data | Typed region/POI data plus lightweight glTF/GLB assets | Keep the main map silhouette and domain positions authored; apply deterministic seed changes to allowed terrain, resource, and nature placements. |

Use a real 3D renderer, but keep geometry low-poly and the camera controls bounded. A free-roaming 3D character camera, physics, and WebGPU-specific features are outside the first slice. See the [React Three Fiber overview](https://github.com/pmndrs/react-three-fiber) and [Drei camera controls](https://drei.docs.pmnd.rs/controls/camera-controls).

## First playable slice

The first slice should prove the character-and-colony loop before adding the full skill catalog or grand strategy:

1. Opening thoughts, accessibility setting, rolled starting profile, and one low-power race.
2. One low-poly 3D seed with several regions, a few discovered locations, desaturated undiscovered land, settlement/faction markers, and camera pan/zoom.
3. Click a known location to inspect it; click a reachable unknown area to scout; set a waypoint and follow its route.
4. Found a settlement, open its local view, place a few buildings, assign a basic job, and see food/material production.
5. Add a small skillbook/quick bar, one simple encounter, construction/merchant/battle order cards, and local save/offline catch-up behavior.

This slice should answer whether the map feels like a place to inhabit and whether cards keep the management light without turning the game into a popup queue.

## Current implementation boundaries

- The first version is desktop-first, with responsive support for narrower windows after the map interaction model is stable.
- The first map is one playable seeded region using the fixed world outline and a small authored set of locations. The data model should support all five seeds later.
- Local save data stays in the player's browser. Vercel will host the app, not the save database; clearing browser storage can remove local saves, so export/import backup is a planned safeguard before long saves matter.
- The first slice uses a deliberately small skill and faction sample. The full lore catalog should inform extensible data structures, not force the first build to implement every ability and story event.
