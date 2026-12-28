# Tempest World Explorer — Experience Direction

**Current product:** an explorable 3D setting study. The former colony simulation is out of scope for this build.

## Player promise

Open the browser and feel present in the Jura region. Walk out of Rimuru City into the forest, follow the Great Ameld River toward Lake Siss, look up at the mountain ridges, and use the regional atlas to jump to other mapped places.

## Core interaction loop

```text
Arrive in Rimuru City
        ↓
Walk with WASD; use arrow keys or Mouse Look to turn and look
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

- WASD walks; left/right arrows turn and up/down arrows look vertically. Mouse Look is an optional pointer-lock control; Escape releases it.
- Atlas shortcut **M**, visible button, zoom controls, drag panning, searchable place list, and click-to-spawn on named and unnamed map sections.
- Map markers are keyboard focusable; the location list provides a non-canvas navigation path.
- Cards use normal HTML text and controls so they stay readable when the 3D scene moves.
- When WebGL is blocked, render an illustrated overview and keep the map and inspection paths usable. Say clearly that first-person movement is unavailable in this fallback.

## Success criteria

- The map shows all source anchors at their recorded relative positions.
- A marker click spawns at that marker; a blank-area click spawns at that point.
- Drag and wheel zoom do not trigger accidental spawns.
- WASD moves the camera across terrain; arrow keys rotate the view and pointer lock provides optional mouse look.
- Nearby trees and buildings read at human scale from a 1.7 m eye-height camera.
- City landmarks, resident cards, forest, lake, and mountains are readable and recognizable as separate places.
- The browser does not render a blank screen when WebGL cannot initialize.
