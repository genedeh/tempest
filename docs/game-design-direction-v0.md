# Tempest World Explorer — Experience Direction

**Current product:** an explorable 3D setting study. The former colony simulation is out of scope for this build.

## Player promise

Open the browser and feel present in the Jura region. Enter into an over-the-shoulder view of a small capsule traveler, walk from Rimuru City into the forest, follow the Great Ameld River toward Lake Siss, look up at the mountain ridges, and use the regional atlas to jump to other mapped places.

## Core interaction loop

```text
Arrive in Rimuru City
        ↓
Enter once to capture the mouse, then move with WASD and orbit the camera with the mouse
        ↓
Notice terrain, landmarks, buildings, and residents
        ↓
Open a readable information card
        ↓
Use the atlas to pan, zoom, and choose a new map coordinate
        ↓
Spawn at that place and keep exploring
```

There is no resource loop, settlement management, combat, reincarnation roll, offline simulation, or progression system in this version. The interaction target is relaxed, self-directed exploration.

## World hierarchy

1. **Regional scale:** the atlas contains all 31 currently sourced capitals, settlements, and landmarks. A marker click moves the player to the exact source coordinate. A click on open map space moves them to that coordinate too.
2. **Landscape scale:** broad forest, plains, river basin, lake, and mountain areas make the large map feel like a physical place. Trees and terrain detail can vary while source marker positions stay fixed.
3. **City scale:** Rimuru City is the detailed starting area. The current pass includes a central civic hall, market, forge, inn, archive, gatehouse, homes, paths, and a few residents as a readable first reconstruction.
4. **Inspection scale:** clicking a marker, building, or resident opens a compact card with a name, region/role, and short setting context.

## Navigation and accessibility

- WASD moves the capsule traveler; mouse movement turns the traveler and orbits an elevated over-the-shoulder camera. Left/right arrows turn, up/down arrows tilt, and the wheel zooms while pointer-locked.
- A single SVG reticle stays fixed on the camera aim point, to the right of the offset traveler, and briefly shrinks when clicked.
- The **Enter world** click starts pointer lock because browsers require a user gesture; Escape releases it and the top button can relock it.
- Atlas shortcut **M**, visible button, zoom controls, drag panning, searchable place list, and click-to-spawn on named and unnamed map sections.
- Map markers are keyboard focusable; the location list provides a non-canvas navigation path.
- Cards use normal HTML text and controls so they stay readable when the 3D scene moves.
- When WebGL is blocked, render an illustrated overview and keep the map and inspection paths usable. Say clearly that first-person movement is unavailable in this fallback.

## Success criteria

- The map shows all source anchors at their recorded relative positions.
- A marker click spawns at that marker; a blank-area click spawns at that point.
- Drag and wheel zoom do not trigger accidental spawns.
- WASD moves the traveler across terrain; mouse movement follows the traveler with a high third-person camera.
- The rounded avatar and nearby trees and buildings read at human scale.
- City landmarks, resident cards, forest, lake, and mountains are readable and recognizable as separate places.
- The browser does not render a blank screen when WebGL cannot initialize.
