# Tempest World Explorer — Art Direction

## Visual target

A colorful, low-poly 3D diorama that a player can enter and walk through. The shape language is chunky and legible: stepped forest canopies, faceted mountain peaks, broad calm water, compact timber and stone buildings, and clear elevation changes. Keep silhouettes and place markers readable from both close range and the atlas scale.

The user's references set the qualities: bright green island-city terrain, friendly outdoor exploration, dense but readable small settlements, and a clean dark game interface. The light-novel art remains a lore reference only. World meshes and UI illustrations are original geometry; character art and copyrighted page imagery are not copied.

## Materials and color

| Use | Color direction |
|---|---|
| Jura canopy | layered forest greens with several low-poly leaf tones |
| Open ground | sage and moss green, with warmer grass in the south |
| Water | bright teal and cyan, with subdued reflective material |
| City | pale timber, warm roof tile, dark stone, a few turquoise accents |
| Mountains | muted gray-green rock; pale caps only on high northern peaks |
| Interface | near-black charcoal surfaces, cool white text, teal focus, gold map pins |

Avoid photorealism, screen-filling fog, heavy bloom, dense grass simulation, and high-frequency surface noise. The app should feel illustrated through geometry and color blocks, while its UI stays crisp, separate, and easy to read.

## Composition

- First person at human height for walking; keep the horizon visible and nearby objects large enough to read.
- City buildings use modular wall, roof, door, and window shapes. The main civic hall and gates get a slightly larger silhouette.
- Forest is built from instanced trunk and faceted crown geometry so broad areas feel wooded without one draw call per tree.
- Lake Siss has a distinct cyan water plane, marsh-colored bank, and nearby limestone/cave cues.
- Region pins remain small in the 3D view; use the atlas and HTML cards for names and full descriptions.
- Use simple sun and hemisphere lighting. Avoid real-time shadow maps in the first pass; keep the color palette stable across hardware.

## Interface

The scene is the full canvas. A slim top bar names the current place and exposes Atlas and Mouse Look. A small area badge and coordinates sit over the landscape. The inspection card is a separate opaque dark panel; it must not blend into the world art. The atlas is a dark framed panel with a high-contrast map, direct place list, zoom/pan, and a visible note that exact named anchors come from a community map.

## Web rendering budget

- Share a small set of low-poly geometries and materials.
- Instance forest trunks and crowns; avoid per-tree React components at regional scale.
- Generate the terrain mesh once and compute placement heights from one deterministic function.
- Cap device pixel ratio at 1.5 and keep antialiasing on only where available.
- Start with a single scene; add detail based on distance or explicit local view before adding a large asset library.
- Keep a non-WebGL fallback so unsupported browsers can still inspect and navigate the atlas.
