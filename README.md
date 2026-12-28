# Tempest — World Explorer

A browser based, third-person exploration of a source-informed reconstruction of the Jura-Tempest region. The playable view is a Three.js world with rolling terrain, textured ground, forest canopy, river, Lake Siss, mountain ridges, and a human-scaled interpretation of Rimuru City.

## Run locally

```sh
npm ci
npm run dev
```

The 3D view needs WebGL. If WebGL is unavailable, the app shows an illustrated low-poly overview and keeps the regional atlas, place cards, and map selection available.

## Controls

- **WASD**: move the capsule traveler
- **Mouse**: orbit the over-the-shoulder camera and turn the traveler
- **Mouse wheel**: zoom in or out while pointer-locked
- **← / →**: turn the traveler; **↑ / ↓**: tilt the camera
- Click **Enter world** once to capture the pointer automatically; press **Esc** to release it
- **Atlas** or **M**: open the regional map
- **Atlas map**: click a named marker or a map section to spawn at its coordinate; drag to pan; use the wheel or zoom buttons to change scale
- Click a visible city building, resident, or regional marker to open its information card

## Map and world notes

The 31 named map anchors use the pixel coordinates published in the linked community map project. The map keeps those positions stable in the atlas and 3D scene. It is a fan-maintained reference, not an official publisher map; local city streets, exact terrain heights, coastline contours, and building footprints are an authored reconstruction because no canonical street plan is available.

- [3D world research and coordinate method](docs/3d-world-research.md)
- [World experience direction](docs/game-design-direction-v0.md)
- [Art direction](docs/art-direction-v0.md)
- [Implementation plan](docs/implementation-plan-v0.md)
- [Tensura knowledge base](docs/knowledge.md)

The scene uses procedural original low-poly geometry. It does not reuse light-novel illustrations or anime screenshots.
