# Tempest World Explorer — Implementation Plan

**Scope:** a browser based 3D world explorer. This plan deliberately leaves the colony simulator, game economy, combat, and progression out.

## Current implementation

- React + TypeScript + Vite application shell.
- React Three Fiber / Three.js world renderer with an elevated third-person follow camera, a smooth capsule traveler, WASD movement, pointer-locked mouse orbit, keyboard camera controls, a single-SVG reticle, a detailed terrain mesh, instanced Jura forest, river, Lake Siss, mountain ranges, Tempest building cluster, city residents, and map markers.
- The default follow camera is 8.5 units from the roughly 1.8-unit traveler at 48° FOV. Terrain uses smooth multi-scale procedural relief, elevation and slope shading, tiled ground grain, close-up instanced grass tufts, directional sunlight, and local shadows. Atlas placements stay fixed while the walkable scale gives the city, forests, and travel distances more room.
- Repeated forest objects, mountain peaks, 21 decorative homes, six city trees, and 7,600 grass tufts use instanced meshes. The scene caps device pixel ratio at 1.2, uses a 1024 shadow map, and memoizes the WebGL scene so player-position HUD updates do not rebuild the 3D hierarchy.
- City buildings and forest trees have been enlarged to read above a 1.7 m eye-height camera.
- 31 reference-map anchors share one source pixel coordinate space in both the atlas and 3D world.
- Atlas has click-to-spawn for named markers and arbitrary map sections, pan, wheel and button zoom, search, and a location list.
- Place, building, and resident inspection cards use HTML UI over the canvas.
- Error boundary switches to an illustrated low-poly overview when WebGL cannot initialize.

### Camera and performance pass

- Reduced the default camera distance from 15.5 to 8.5 world units, about 4.7 traveler-heights. Scroll zoom ranges from 6.2 to 15.5 units.
- Batches repeated scenery and decorative city structures, removes shadow casting from forest canopy and grass, halves the directional shadow map resolution, and caps pixel ratio at 1.2.
- Adds a tiled procedural ground texture and low-cost instanced grass blades around the starting region. These are stylized material details, not scanned or photogrammetric assets.
- The atlas coordinate plane is an authored renderer scale rather than a real-world distance model. The camera was too distant relative to the player; local buildings and trees are already several times the traveler's height, so increasing all world geometry would have made the composition less consistent.
- No reliable WebGL frame-time measurement is available in the current browser environment; lint/build checks and the explicit geometry/render-cost reductions are the verification criteria for this pass.

## Next implementation passes

### 1. Deepen the playable Tempest region

- Split Rimuru City into readable districts: civic center, market streets, workshops, outer homes, gates, riverside paths, and nearby farm clearings where they fit the known setting.
- Add more recognizable structures and city props using original low-poly geometry: bridges, docks, signs, fences, wells, lamps, roof variations, wagons, and street stalls.
- Keep the Sealed Cave, Lake Siss, and nearby forest as distinct areas with their own terrain and lighting cues.
- Add a short walkable route that connects the city, forest edge, cave approach, and lake shore.

### 2. Improve exploration controls

- Add smooth acceleration, a subtle step/terrain response, and obstacle collision around buildings and cliffs.
- Add touch-friendly movement and look controls for tablets, plus reduced-motion and sensitivity settings.
- Keep movement within known walkable land; show a short boundary hint instead of allowing a fall into empty space.

### 3. Improve regional visual reading

- Replace the intentionally simplified atlas coast shape with a properly sourced or carefully authored regional outline; retain the exact coordinate placement of every marker.
- Add clear biome/region labels, a compass, scale notes, and selected-player position indicator.
- Build local relief from authored ridgelines and river geometry. Preserve the known relation between Lake Siss, the Jura forest, and the Great Ameld River.

### 4. Improve scene scale and loading

- Add close, middle, and far-detail tiers for buildings and vegetation.
- Reuse shared materials and instance repeated props. Dispose of temporary map textures and geometry when no longer used.
- Load optional city detail only for city-near views, with a visible progress state and a low-detail fallback.
- Check desktop and mobile GPU behavior, including WebGL-disabled browsing and low-memory devices.

### 5. Verify the player route

Repeat these manual browser checks after scene and control changes:

1. Enter Rimuru City and verify the pointer locks, the reticle appears, and the traveler stays visible in the elevated follow view.
2. Move with WASD, orbit with the mouse, adjust the camera with the arrow keys, zoom with the wheel, and release pointer lock with Escape.
3. Click the reticle and verify it contracts without losing camera alignment; click the city hall and a resident to inspect their cards.
4. Open the atlas, select Lake Siss, the Sealed Cave, and a distant capital; verify the traveler and camera follow the new position.
5. Click blank map land, pan, zoom in and out, and use the search list; confirm a drag never triggers a spawn.
6. Resize to mobile, test all map controls and cards, and confirm WebGL failure leaves a usable fallback.

## Accuracy and scope boundaries

Named source markers remain at the linked community map's coordinates. City street geometry, precise topography, elevation, footprints, and building architecture are not established by that atlas and remain interpretive until a reliable textual or primary visual source is found. The map itself is a fan resource; the app labels that attribution and does not describe the reconstruction as official or canon-exact.
