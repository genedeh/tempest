# Tempest Colony — Art Direction

**Status:** visual direction for the first playable slice.

## One-sentence target

A lush, low-poly 3D fantasy atlas that feels like a miniature world you can pan across, with compact readable settlements and detailed, expressive light-novel-inspired portraits for important characters.

## What the references contribute

- The blocky city/island reference sets the terrain and building language: modular forms, visible height, bright land, and a strong silhouette.
- The outdoor exploration references set the environmental mood: rich grass, clustered trees, clear blue water, landmarks that stand out at a distance, and enough empty space to read the player's route.
- The colony and strategy references set the settlement scale and information hierarchy: the map stays central, ownership and resource layers can be toggled, and details appear when the player selects a location.
- The light-novel illustrations set the portrait treatment: confident linework, expressive faces, dramatic but restrained lighting, and strong character silhouettes. Portraits are original art; no anime screenshots or copied book illustration.

## World and camera

- Render a real 3D map with an orthographic oblique camera. Pan and zoom freely within map bounds; keep tilt and rotation limited so north, regions, and routes remain easy to understand.
- Keep the broad reference-map outline and relative positions of major domains. Add shallow terrain relief, forests, rivers, mountain ridges, roads, and town clusters above that geography.
- Use low-poly meshes with broad color regions and a little faceted shading. The camera should make the world feel tactile without needing realistic terrain simulation.
- At world scale, settlements read as compact clusters and clear faction markers. Zooming toward a settlement changes to a closer diorama view with buildings, roads, people, and buildable plots.
- Seed variation changes local trees, rocks, water details, resource nodes, and some settlement decoration. It must not move the major domains or alter the base silhouette.

## Discovery and map interaction states

| State | Appearance | Information shown |
|---|---|---|
| Discovered region | Full color and visible terrain | Known region name, faction/owner if known, settlements, routes, and available actions |
| Known settlement | Small 3D building cluster with a readable marker | Settlement name, faction, status, and an action to inspect or travel |
| Undiscovered region | Cool gray-green fog, lower contrast, no place labels | “Unknown territory” only; offer scouting if reachable, with no hidden faction or settlement details |
| Selected destination | Gold/teal pin with an outlined landing ring | Destination, route, estimated travel time, and travel/scout command |
| Active route | Dotted line with directional marks and a moving position marker | Current location, next stop, and whether the player is traveling or scouting |
| Faction overlay | Light territory wash plus emblem/pattern | Ownership or influence where the player has discovered it |

The map should not rely on color alone. Pair faction colors with crests or patterns, and undiscovered fog with labels and shape cues. A text location list must provide an alternate way to inspect and select destinations.

## Shape, material, and lighting rules

- Terrain uses large readable silhouettes: broad plateaus, rounded tree canopies, stepped cliffs, clear river bends, and a few landmark peaks.
- Buildings are small modular pieces with distinct roof shapes and warm material accents. Keep each settlement's footprint legible from the strategic view.
- Use simple, soft lighting and baked-style ambient shading. Keep water movement subtle. Avoid dense grass, realistic foliage simulation, heavy post-processing, and constant particles.
- Reserve brighter glow for magic, discoveries, active routes, and major event cards. Ordinary buildings and idle NPCs should stay visually quiet.
- Keep the map's natural colors rich but controlled. Avoid making the fresh greens neon; use the gold and teal UI accents to draw attention to actions.

## Palette

| Token | Hex | Use |
|---|---|---|
| Canopy | `#4D8B57` | Forests and mature vegetation |
| Fresh leaf | `#9CCB59` | Grass, new growth, positive settlement cues |
| River | `#42B9C8` | Rivers, lakes, route highlights |
| Deep forest | `#18342F` | Main UI surfaces |
| Slate | `#394548` | Secondary panels, stone, map controls |
| Warm cream | `#F2E8D4` | Main text, map labels, card faces |
| Gold | `#D4AD63` | Focus, selected destinations, important actions |
| Magic violet | `#9274D8` | Skills and magicule effects |
| Danger coral | `#C95752` | Threat and urgent warnings |

## UI composition

- Keep the 3D canvas as the main surface. Put date and key resources in a slim top strip, navigation in a compact left rail, selected place details in a right inspector, and the avatar skill bar/event queue along the bottom.
- Use translucent dark forest panels with warm cream text, thin gold borders, and teal selection cues. Keep cards readable, with the options and consequences stated in plain language.
- Show a small pointer and dotted path when the player sets a destination. Make the travel action visible in the selected-place inspector as well as on the map.
- Use a world-map scale and a local-settlement scale. The local view can show more building detail but keeps the same palette, marker language, and panels.
- Keep display lettering decorative only for titles. Body, resource values, buttons, and cards use a clear sans-serif with strong contrast and comfortable size.

## Character portraits

- Portraits carry the detail that the low-poly world intentionally leaves out. Use expressive faces, deliberate hair and clothing silhouettes, clean linework, and a restrained painterly finish.
- Give each major faction and NPC a distinct silhouette, palette accent, and emblem so their small map badge and portrait feel related.
- Use portraits for the player, leaders, diplomats, and high-impact card speakers. Routine log messages can use small faction or job icons instead.

## Animation and feedback

- Map pan and zoom ease briefly and stop without overshoot. Focus rings and route pins pulse once when selected, then settle.
- Trees and flags can have small idle motion; keep ambient animation low amplitude. The map should still read when animation is reduced or disabled.
- Discovery reveals terrain with a brief soft fade. Do not flash the screen or hide text during discovery.
- Route changes use a short, clear marker movement and path update. Do not turn travel into a long camera animation that blocks choosing another task.

## Asset production rules

- Build original low-poly environment assets and export glTF/GLB. Reuse modular trees, rocks, bridges, roofs, and building parts to keep the browser build light.
- Keep the first asset batch to a small terrain set, 3–5 building silhouettes, a few faction markers, and a few character portraits. Expand only after the first map slice reads well in browser.
- Compress textures and geometry where useful; load distant/detail assets on demand. Prefer a few strong silhouettes to a large quantity of small props.
- Do not place UI text directly into the 3D artwork. Render labels and interactive controls in the HTML UI layer so they stay crisp and accessible.
