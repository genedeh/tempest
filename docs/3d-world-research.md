# Tempest 3D World Research

**Research target:** build a walkable regional 3D reconstruction around Rimuru City, the Great Jura Forest, Lake Siss, and the surrounding named Tensura locations.

**Evidence rule:** the 3D world uses the supplied community atlas for geographic marker placement and community lore pages for setting context. Its coordinate anchors are exact to that atlas data. The geography and street-level reconstruction are not official map material and are not presented as exact canon cartography.

## Sources checked

### Map positions

- [Tensura Map](https://tensura.j4n.net/) — the user supplied interactive map of the Magic Continent.
- [KartoffelChipss/TensuraMap source repository](https://github.com/KartoffelChipss/TensuraMap) — checked its map coordinate system and named place data. The site describes itself as an interactive map and its repository says the plotted map is assembled from map imagery and SVG location polygons. It is a fan project whose information is mainly drawn from the Tensura Wiki.

The reference coordinate space is **2641 × 2035**. The explorer maps its pixels to a flat world plane with one linear transform:

```text
world X = (map X − 1320.5) × 0.09
world Z = (1017.5 − map Y) × 0.09
```

That preserves the atlas's east/west and north/south arrangement and every relative marker distance. The `0.09` multiplier is an arbitrary renderer scale, not a claim about kilometers. It makes the full 2D atlas about **238 × 183 renderer units** across; the map's continental distances are compressed and should not be read as real-world travel distances. The local Tempest scene is authored around a roughly **1.8-unit traveler**, **3.6–5.2-unit civic buildings**, and forest trees roughly **7–10 units tall**. World elevation is procedurally authored and is not inferred from the 2D map.

### Setting context

- [Great Jura Forest](https://tensura.fandom.com/wiki/Great_Jura_Forest) — a large forest in the central Magic Continent; the Jura-Tempest Federation and many monster communities are associated with it. The pages discuss Veldora's presence, Dryads, and Treants as part of the forest's history and ecology.
- [Rimuru City](https://tensura.fandom.com/wiki/Rimuru_City) — Tempest's capital, which grows from a small monster settlement into a multi-race city. Descriptions mention roads, shops, farms, water infrastructure, civic buildings, and a location near the Sealed Cave.
- [Lake Siss](https://tensura.fandom.com/wiki/Lake_Siss) — a landmark in the Jura forest, described with marshland, limestone/cavern geography, and lizardman territory. The explorer treats the exact lake edge and bank shape as visual interpretation.
- [Sealed Cave](https://tensura.fandom.com/wiki/Sealed_Cave) — Veldora's sealed location and Rimuru's arrival point. The cave is associated with magicules, ore, healing plants, and an underground lake in the setting descriptions.
- [Great Ameld River](https://tensura.fandom.com/wiki/Great_Ameld_River) — the river system is described as rising in northern mountain country, crossing the Jura region and reaching the sea to the southeast. The scene uses that broad flow direction; its current course is a visual reconstruction.
- [Khusha Mountains](https://tensura.fandom.com/wiki/Khusha_Mountains) — mountainous country south of the Jura area, with Tengu communities associated with high peaks.
- [Divine Tree](https://tensura.fandom.com/wiki/Divine_Tree) — a Sarion landmark. It is kept separate from the Voice of the World; research did not establish a canon claim that this tree controls reincarnation or grants skills.

These wiki pages are useful community summaries, not primary light-novel editions. Names, summaries, and geography should be checked against a licensed novel translation or official material before making any stronger canon claim.

## Camera and browser performance research

There is no universal third-person follow distance; camera distance should be chosen relative to the character, field of view, and desired framing. Before the current adjustment, the camera sat **15.5 units** away from an approximately **1.8-unit** capsule (about **8.6 avatar-heights**), so the traveler read small against the world. The current default is **8.5 units** (about **4.7 avatar-heights**) at a **48° FOV**, with a **0.67-radian downward pitch**. This keeps the view elevated while making the traveler and nearby ground detail easier to read. The overall world scale did not need to be increased to solve that framing issue.

Current browser guidance emphasizes instancing repeated objects, avoiding needless React-driven scene updates, and controlling pixel ratio and shadow cost. This pass batches the broad forest, decorative city homes and city trees, and mountain peaks; caps DPR at 1.2; reduces the shadow map from 2048 to 1024; and leaves grass and forest canopy out of the shadow map. The 256 × 208 terrain grid is about **106,500 triangles**. The grass is rendered as **7,600 instanced three-blade tufts** near the starting region rather than as thousands of React meshes.

Camera and performance references:

- [Unity Cinemachine Third Person Follow](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/CinemachineThirdPersonFollow.html) — follow camera distance and shoulder/arm composition.
- [Unity Third Person Cameras](https://docs.unity3d.com/Packages/com.unity.cinemachine@3.1/manual/ThirdPersonCameras.html) — follow-camera setup examples.
- [Unreal gameplay camera quick start](https://dev.epicgames.com/documentation/unreal-engine/gameplay-camera-system-quick-start) — third-person boom setup.
- [React Three Fiber performance scaling](https://r3f.docs.pmnd.rs/advanced/scaling-performance) and [pitfalls](https://r3f.docs.pmnd.rs/advanced/pitfalls) — instancing and avoiding unnecessary render work.
- [Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html) — repeated geometry batching.
- [GPU Gems: Rendering Countless Blades of Waving Grass](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-7-rendering-countless-blades-waving-grass) — grass geometry and shader cost tradeoffs.

The current browser environment cannot provide a reliable WebGL frame-time measurement, so the changes are based on renderer cost reduction and build checks rather than a claimed FPS benchmark.

## Regional reading applied to the 3D scene

### Great Jura Forest and Tempest

The forest is treated as a broad interior biome rather than one uniform tree field. The Tempest city area opens into a wooded belt, with clearings and a river corridor. The current rendering uses instanced trunks and faceted canopies for this scale so it can show a large forest without one separate draw object per tree.

Rimuru City is the starting and most detailed area. The current model is an original compact, multi-race fantasy town centered on a civic plaza. It includes a hall, market, forge, inn, archive, gatehouse, homes, visible residents, paths, and nearby greenery. These are interpretive forms informed by the described city functions, not reconstructions of exact novel illustrations or a canonical street map.

### Sealed Cave

The map marker is immediately north of Rimuru City in the coordinate source. The scene keeps the marker near the city while reserving cave-mouth, rock, and approach details for local terrain work. Underground chambers are not modeled yet.

### Lake Siss and the river

The map marker places Lake Siss east of Rimuru City. The scene builds a visible lake, bank, and river connection so players can recognize the water landmark at the city scale. Marsh and limestone features are a planned detail pass. The river's broad north-to-southeast direction follows the setting descriptions, while the current meanders and lake shoreline are authored for readability.

### Mountains and other lands

Khusha Mountains sits south-west of Rimuru City in the source marker data. The current terrain raises a nearby faceted range. Further passes can distinguish the high Tengu peaks from low foothills and make different elevations walkable. Other source markers—from the Western Nations to El Dorado, Sarion, Nasca, and the Ice Continent—are reachable from the regional atlas, though their local scenery is currently only broad terrain.

## Source marker register

All values are the source map pixels `(x, y)` used by `src/worldData.ts`:

| Place | Kind | Source pixels |
|---|---|---:|
| Lune | Capital | 900, 930 |
| Rimuru City | Capital | 1670, 1120 |
| Imperial Capital Nasca | Capital | 2070, 730 |
| Dwargon Gate | Capital | 1840, 880 |
| Amrita | Capital | 2280, 1000 |
| City of the Forgotten Dragon | Capital | 2070, 1240 |
| Laura | Capital | 1960, 1325 |
| Jia | Capital | 1670, 1480 |
| Elmine Sarion | Capital | 1395, 1360 |
| Londo | Capital | 1500, 1050 |
| Marris | Capital | 1455, 870 |
| Frost Palace | Capital | 1200, 320 |
| Golden City of El Dorado | Capital | 800, 1565 |
| Tengu Village | Settlement | 1638, 1252 |
| Ogre Village | Settlement | 1780, 1190 |
| Treant Village | Settlement | 1957, 1100 |
| Gozu and Mezu Villages | Settlement | 1990, 1020 |
| Migam Earldom | Settlement | 1540, 930 |
| Muller March | Settlement | 1465, 980 |
| Guratol County | Settlement | 1224, 1010 |
| Sealed Cave | Landmark | 1660, 1060 |
| Lake Siss | Landmark | 1835, 1100 |
| Khusha Mountains | Landmark | 1600, 1180 |
| Scorching God Mountain | Landmark | 2088, 680 |
| Dragon's Den | Landmark | 1720, 650 |
| Charybdis Cave | Landmark | 1925, 990 |
| Divine Tree | Landmark | 1402, 1435 |
| Ulgr Nature Park | Landmark | 1460, 1500 |
| Heaven Tower | Landmark | 330, 1170 |
| Magic Tower | Landmark | 1138, 1355 |
| Barren Lands | Landmark | 509, 940 |

## Fidelity gaps and next research

- **Coastline:** the current atlas shell is a visual orientation aid and is not a traced coast. Replace it with a documented source outline before claiming exact continental shape.
- **City layout:** there is no street-level plan in the checked map source. Use text descriptions of gates, civic areas, roads, water, and farms; keep invented details labeled as reconstruction.
- **Elevation:** the source is two-dimensional. Current heights, mountain silhouettes, river profile, walkable grades, and cave entrance are authored.
- **Landmark details:** broad descriptions guide palette and prop choices; where text is vague, do not invent an official architectural style.
- **Source consistency:** the linked map can change. If the map source moves or renames a place, retain a dated coordinate snapshot and document the update in this file.
