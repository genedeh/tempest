import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { MAP_HEIGHT, MAP_WIDTH, WORLD_PLACES, mapToWorld, type WorldPlace } from "../worldData";
import type { WorldSceneProps } from "./WorldScene";

const CITY = mapToWorld(1670, 1120);

export default function WorldFallback(props: Pick<WorldSceneProps, "onSelect">) {
  const onEnter = (event: ReactKeyboardEvent<SVGGElement>, action: () => void) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      action();
    }
  };
  const openPlace = (place: WorldPlace) => props.onSelect({
    kind: "place", id: place.id, name: place.name, region: place.region, blurb: place.blurb, x: place.x, z: place.z,
    facts: [place.kind === "capital" ? "Capital" : place.kind === "settlement" ? "Settlement" : "Landmark", place.region, "Reference-map marker"],
  });
  const localMarkers = ["rimuru-city", "sealed-cave", "lake-siss", "khusha-mountains"]
    .map((id) => WORLD_PLACES.find((place) => place.id === id))
    .filter((place): place is WorldPlace => Boolean(place));
  const project = (place: WorldPlace) => {
    const bounds = { minX: 1490, maxX: 1900, minY: 1010, maxY: 1220 };
    return {
      x: 250 + ((place.x / 0.045 + MAP_WIDTH / 2 - bounds.minX) / (bounds.maxX - bounds.minX)) * 800,
      y: 390 + ((-place.z / 0.045 + MAP_HEIGHT / 2 - bounds.minY) / (bounds.maxY - bounds.minY)) * 260,
    };
  };
  return <div className="world-fallback">
    <svg className="fallback-illustration" viewBox="0 0 1400 860">
      <defs>
        <linearGradient id="fallback-sky" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#9ed1d2" /><stop offset="1" stopColor="#e2deb6" /></linearGradient>
        <linearGradient id="fallback-ground" x1="0" y1="0" x2="0.8" y2="1"><stop stopColor="#8cb76e" /><stop offset="1" stopColor="#547f57" /></linearGradient>
        <linearGradient id="fallback-water" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#37a9b7" /><stop offset=".5" stopColor="#8ce1df" /><stop offset="1" stopColor="#247c91" /></linearGradient>
      </defs>
      <rect width="1400" height="860" fill="url(#fallback-sky)" />
      <path d="M 0 438 L 160 264 L 272 370 L 390 188 L 525 374 L 670 226 L 810 387 L 974 164 L 1140 382 L 1265 236 L 1400 414 L 1400 565 L 0 565 Z" fill="#647e6b" />
      <path d="M 0 484 L 125 388 L 255 466 L 406 325 L 548 473 L 710 354 L 855 478 L 1008 333 L 1154 466 L 1287 374 L 1400 471 L 1400 590 L 0 590 Z" fill="#758f67" />
      <path d="M 0 524 C 160 485 244 526 367 485 C 502 443 622 536 752 496 C 905 450 1019 486 1141 460 C 1268 433 1333 472 1400 456 L 1400 860 L 0 860 Z" fill="url(#fallback-ground)" />
      <path d="M 665 447 C 760 453 828 480 905 506 C 975 530 1009 571 1050 630 C 1101 704 1170 730 1230 860 L 1035 860 C 1008 772 966 736 919 672 C 870 606 834 570 761 548 C 700 530 641 511 593 493 Z" fill="url(#fallback-water)" opacity=".95" />
      <path d="M 0 548 C 138 510 213 531 327 512 C 430 495 489 519 574 500 L 593 493 C 650 512 700 530 761 548 C 834 570 870 606 919 672 C 966 736 1008 772 1035 860 L 0 860 Z" fill="none" stroke="#f3e7bb" strokeWidth="8" opacity=".5" />
      {/* Forest canopy clusters */}
      {Array.from({ length: 52 }, (_, i) => {
        const x = (i * 173 + (i % 5) * 37) % 1360 + 20;
        const y = 445 + ((i * 71) % 180);
        const r = 18 + (i % 4) * 5;
        return <g key={`canopy-${i}`} opacity={i % 3 === 0 ? ".9" : ".72"}><path d={`M ${x} ${y + r} l ${r * 1.2} -${r * 1.5} l ${r * 1.4} ${r * 1.5} z`} fill={i % 2 ? "#4c8153" : "#5b9656"} /><circle cx={x + r * 1.2} cy={y - r * .45} r={r * .7} fill="#73a65c" /></g>;
      })}
      {/* Tempest plaza and compact modular roofs */}
      <ellipse cx="675" cy="620" rx="258" ry="122" fill="#8cb366" stroke="#bcae79" strokeWidth="8" />
      <path d="M 470 616 L 885 616 M 676 520 L 676 735 M 520 556 L 814 684 M 520 682 L 814 556" stroke="#bfad81" strokeWidth="15" opacity=".9" />
      <g className="fallback-building" role="button" tabIndex={0} aria-label="Federation Hall building details" onKeyDown={(event) => onEnter(event, () => props.onSelect({ kind: "building", id: "meeting-hall", name: "Federation Hall", region: "Civic hall", blurb: "The timber-and-stone hall at the heart of the capital, used for public gatherings and administration.", x: CITY.x, z: CITY.z, facts: ["Civic hall", "Rimuru City", "Illustrative reconstruction"] }))} onClick={() => props.onSelect({ kind: "building", id: "meeting-hall", name: "Federation Hall", region: "Civic hall", blurb: "The timber-and-stone hall at the heart of the capital, used for public gatherings and administration.", x: CITY.x, z: CITY.z, facts: ["Civic hall", "Rimuru City", "Illustrative reconstruction"] })}>
        <path d="M 604 536 L 676 486 L 748 536 L 748 615 L 604 615 Z" fill="#d2c19d" stroke="#314d46" strokeWidth="7" /><path d="M 594 538 L 676 477 L 758 538 Z" fill="#536e65" stroke="#314d46" strokeWidth="7" /><rect x="660" y="566" width="32" height="49" fill="#6f5742" />
      </g>
      {Array.from({ length: 20 }, (_, i) => {
        const angle = i * 2.399;
        const x = 675 + Math.cos(angle) * (194 + (i % 3) * 19);
        const y = 618 + Math.sin(angle) * (82 + (i % 4) * 7);
        const w = 36 + (i % 3) * 8;
        const h = 27 + (i % 2) * 8;
        const openHome = () => props.onSelect({ kind: "building", id: `home-${i}`, name: `Riverside Home ${String(i + 1).padStart(2, "0")}`, region: "Residence", blurb: "A compact timber home in the growing capital of Tempest.", x: CITY.x + Math.cos(angle) * 4, z: CITY.z + Math.sin(angle) * 3, facts: ["Residence", "Rimuru City", "Illustrative reconstruction"] });
        return <g key={`house-${i}`} className="fallback-building" role="button" tabIndex={0} aria-label={`Riverside Home ${i + 1} building details`} onClick={openHome} onKeyDown={(event) => onEnter(event, openHome)}>
          <path d={`M ${x - w / 2} ${y} L ${x} ${y - h * .52} L ${x + w / 2} ${y} L ${x + w / 2} ${y + h * .63} L ${x - w / 2} ${y + h * .63} Z`} fill={i % 2 ? "#d7c29a" : "#bfaf8c"} stroke="#405847" strokeWidth="3" />
          <path d={`M ${x - w / 2 - 5} ${y} L ${x} ${y - h * .78} L ${x + w / 2 + 5} ${y} Z`} fill={i % 3 ? "#945c47" : "#667e68"} stroke="#405847" strokeWidth="3" />
        </g>;
      })}
      {localMarkers.map((place) => {
        const at = project(place);
        return <g key={place.id} className="fallback-place" role="button" tabIndex={0} aria-label={`Focus ${place.name}`} onClick={() => openPlace(place)} onKeyDown={(event) => onEnter(event, () => openPlace(place))}>
          <circle cx={at.x} cy={at.y} r="11" fill={place.id === "rimuru-city" ? "#f4d27b" : "#71dcca"} stroke="#17352f" strokeWidth="5" />
          <text x={at.x + 16} y={at.y - 11}>{place.name}</text>
        </g>;
      })}
      <g className="fallback-person" role="button" tabIndex={0} aria-label="Rigurd character details" onClick={() => props.onSelect({ kind: "npc", id: "rigurd", name: "Rigurd", region: "Goblin chief", blurb: "One of Tempest's early community leaders, helping organize the goblin settlement as it grows into a city.", x: CITY.x - 1.6, z: CITY.z + 2.7, facts: ["Hobgoblin", "Community leader", "Jura-Tempest"] })} onKeyDown={(event) => onEnter(event, () => props.onSelect({ kind: "npc", id: "rigurd", name: "Rigurd", region: "Goblin chief", blurb: "One of Tempest's early community leaders, helping organize the goblin settlement as it grows into a city.", x: CITY.x - 1.6, z: CITY.z + 2.7, facts: ["Hobgoblin", "Community leader", "Jura-Tempest"] }))}>
        <circle cx="632" cy="602" r="17" fill="#567d53" stroke="#eedfa7" strokeWidth="4" /><circle cx="632" cy="578" r="9" fill="#dcb59b" />
      </g>
      <g className="fallback-person" role="button" tabIndex={0} aria-label="Shuna character details" onClick={() => props.onSelect({ kind: "npc", id: "shuna", name: "Shuna", region: "Ogre princess", blurb: "A skilled craftswoman and member of Rimuru's early inner circle, often associated with the city's domestic arts and design.", x: CITY.x + 1.2, z: CITY.z + 3.2, facts: ["Ogre / kijin", "Craft and civic life", "Jura-Tempest"] })} onKeyDown={(event) => onEnter(event, () => props.onSelect({ kind: "npc", id: "shuna", name: "Shuna", region: "Ogre princess", blurb: "A skilled craftswoman and member of Rimuru's early inner circle, often associated with the city's domestic arts and design.", x: CITY.x + 1.2, z: CITY.z + 3.2, facts: ["Ogre / kijin", "Craft and civic life", "Jura-Tempest"] }))}>
        <circle cx="714" cy="631" r="16" fill="#bd7784" stroke="#eedfa7" strokeWidth="4" /><circle cx="714" cy="608" r="9" fill="#e7c3a3" />
      </g>
    </svg>
    <div className="webgl-fallback-notice"><strong>Low-poly region preview</strong><span>This browser has WebGL disabled. Use the atlas to select and spawn at any mapped location.</span></div>
  </div>;
}

