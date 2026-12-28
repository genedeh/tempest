# Tempest World Explorer — Art Direction

## Visual target

A naturalistic, stylized 3D landscape that feels human-scaled when explored from the ground. Use rolling terrain with continuous shading, visible soil and grass grain, varied tree silhouettes, layered mountain ridges, and architecture with believable height beside a 1.7 m player camera. Keep the world readable and lightweight enough for a browser; the goal is a convincing game environment rather than a photoreal scan.

The user's references set the qualities: bright green island-city terrain, friendly outdoor exploration, dense but readable small settlements, and a clean dark game interface. The light-novel art remains a lore reference only. World meshes and UI illustrations are original geometry; character art and copyrighted page imagery are not copied.

## Materials and color

| Use | Color direction |
|---|---|
| Jura canopy | varied natural greens, overlapping crowns, dark trunks, and soft sunlight |
| Open ground | subdued sage, moss, and dry-grass tones with tiled procedural grain and close-up instanced blade tufts |
| Water | cool blue-green water, quiet highlights, and a distinct shoreline |
| City | weathered timber, stone foundations, varied roof tones, and human-scale doors and streets |
| Mountains | layered gray-green rock, smooth relief, and pale high-elevation caps |
| Interface | near-black charcoal surfaces, cool white text, teal focus, gold map pins |

Avoid noisy photogrammetry, screen-filling fog, heavy bloom, and expensive grass simulation. The terrain should have natural variation without shimmering noise; its UI stays crisp, separate, and easy to read.

## Composition

- Keep the camera at a human-scaled follow distance; tree canopies and buildings should clearly tower above the player.
- Keep the traveler left of the aim point in an elevated over-the-shoulder composition; the angle should read as an isometric adventure camera while preserving perspective depth.
- The player is a simple smooth rounded capsule with one restrained luminous waist band, so movement reads clearly against the terrain.
- City buildings use modular wall, roof, door, and window shapes at believable human scale. The main civic hall and gates get larger silhouettes.
- Forest uses instanced trunks and clustered crowns so broad areas feel wooded without one draw call per tree; crowns and grass do not cast individual shadows.
- Grass uses sparse three-blade tufts around the starting region. The terrain texture adds smaller grain and blade marks underneath so open areas still read as ground at a distance.
- Lake Siss has a distinct cyan water plane, marsh-colored bank, and nearby limestone/cave cues.
- Region pins remain small in the 3D view; use the atlas and HTML cards for names and full descriptions.
- Use warm directional sunlight, soft ambient fill, restrained fog, and real-time shadows around the local exploration area.

## Interface

The scene is the full canvas. A slim top bar names the current place and exposes Atlas and camera lock. A single layered SVG reticle sits on the camera aim point, slightly to the right of the capsule traveler; it contracts on click. A small area badge and coordinates sit over the landscape. The inspection card is a separate opaque dark panel; it must not blend into the world art. The atlas is a dark framed panel with a high-contrast map, direct place list, zoom/pan, and a visible note that exact named anchors come from a community map.

## Web rendering budget

- Share a small set of low-poly geometries and materials.
- Instance forest trunks and crowns; avoid per-tree React components at regional scale.
- Generate the terrain mesh once and compute placement heights from one deterministic function.
- Cap device pixel ratio at 1.2 and keep antialiasing enabled for the current scene.
- Batch repeated buildings, trees, forest objects, grass tufts, and mountain peaks; keep the shadow map at 1024 pixels for this broad view.
- Start with a single scene; add detail based on distance or explicit local view before adding a large asset library.
- Keep a non-WebGL fallback so unsupported browsers can still inspect and navigate the atlas.
