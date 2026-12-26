export type SeedId = "jura" | "dwargon" | "western" | "eastern" | "sarion";

export type PlaceKind = "region" | "settlement" | "landmark";

export interface WorldPlace {
  id: string;
  name: string;
  kind: PlaceKind;
  faction: string;
  summary: string;
  x: number;
  z: number;
  color: string;
  routeDays: number;
}

export interface SeedPreset {
  id: SeedId;
  number: string;
  name: string;
  description: string;
  seed: number;
  focus: string;
}

export interface Landmass {
  id: string;
  name: string;
  tint: string;
  points: Array<[number, number]>;
}

const mapX = (x: number) => (x - 0.5) * 26;
const mapZ = (y: number) => (0.5 - y) * 17;

export const SEEDS: SeedPreset[] = [
  { id: "jura", number: "01", name: "Old Growth", description: "Dense forest and timber-rich valleys.", seed: 1807, focus: "TIMBER" },
  { id: "dwargon", number: "02", name: "Mountain Crown", description: "Stone ridges and rich mineral seams.", seed: 2231, focus: "STONE" },
  { id: "western", number: "03", name: "River Haven", description: "Broad waterways and fertile lowlands.", seed: 4013, focus: "FOOD" },
  { id: "eastern", number: "04", name: "Far Reach", description: "Long roads and scattered magicule springs.", seed: 6719, focus: "MAGICULES" },
  { id: "sarion", number: "05", name: "Southern Crown", description: "Mild coasts and balanced resources.", seed: 9487, focus: "BALANCED" },
];

const placeData = [
  ["ice-continent", "Ice Continent", "region", "Frost Palace", "A remote northern realm of ice shelves and high white peaks.", 0.43, 0.15, "#b9d9df", 4],
  ["barren-lands", "Barren Lands", "region", "Dagruel's Domain", "A rugged western reach of dry valleys and broken stone.", 0.18, 0.45, "#cb9160", 3],
  ["dwargon", "Dwargon", "settlement", "Dwargon", "A mountain kingdom known for craft, trade, and stonework.", 0.51, 0.32, "#e1b46d", 2],
  ["farmus", "Farmus", "settlement", "Farmus", "A western kingdom connected to the merchant roads.", 0.34, 0.47, "#dc9970", 3],
  ["ingrassia", "Ingrassia", "settlement", "Ingrassia", "A western nation with busy cities and guild halls.", 0.34, 0.54, "#8aa8d1", 3],
  ["lubelius", "Lubelius", "settlement", "Holy Empire of Lubelius", "A theocratic power with a strong central seat.", 0.35, 0.60, "#dfd4b8", 3],
  ["western-nations", "Western Nations", "region", "Western Nations Council", "A network of neighboring states, guilds, and trade routes.", 0.44, 0.62, "#a8bd82", 3],
  ["jura", "Great Jura Forest", "region", "Jura Forest", "A vast forest region that shelters many monster communities.", 0.52, 0.51, "#77ad5f", 1],
  ["tempest", "Jura-Tempest", "settlement", "Tempest Federation", "A growing federation at the edge of the Great Jura Forest.", 0.54, 0.56, "#64b79f", 1],
  ["eastern-empire", "Eastern Empire", "settlement", "Nasca Empire", "A far-eastern empire with a wide reach and organized forces.", 0.84, 0.42, "#d5ad67", 5],
  ["milim-territory", "Milim's Territory", "region", "Milim's Territory", "A broad southern territory with open plains and old roads.", 0.70, 0.59, "#c98d78", 3],
  ["forgotten-city", "Forgotten Dragon City", "landmark", "Unknown", "A distant eastern landmark hidden behind difficult country.", 0.73, 0.64, "#7f92b7", 5],
  ["sarion", "Sarion", "settlement", "Sorcerous Dynasty of Sarion", "A southern dynasty with strong magical traditions.", 0.51, 0.71, "#8d9bd3", 3],
  ["fulbrosia", "Fulbrosia", "settlement", "Fulbrosia", "A southern harpy kingdom surrounded by coastal cliffs.", 0.66, 0.71, "#88bfba", 3],
  ["el-dorado", "El Dorado", "settlement", "El Dorado", "A wealthy southwestern domain with golden highlands.", 0.24, 0.85, "#dda950", 5],
] as const;

export const WORLD_PLACES: WorldPlace[] = placeData.map(([id, name, kind, faction, summary, x, y, color, routeDays]) => ({
  id,
  name,
  kind,
  faction,
  summary,
  x: mapX(x),
  z: mapZ(y),
  color,
  routeDays,
}));

export const LANDMASSES: Landmass[] = [
  {
    id: "central",
    name: "Central World",
    tint: "#6b9f55",
    points: [
      [0.11, 0.34], [0.16, 0.26], [0.25, 0.22], [0.35, 0.24], [0.42, 0.19], [0.5, 0.24], [0.57, 0.2],
      [0.67, 0.18], [0.77, 0.14], [0.89, 0.2], [0.96, 0.27], [0.94, 0.34], [0.98, 0.4], [0.95, 0.48],
      [0.9, 0.53], [0.95, 0.6], [0.9, 0.68], [0.84, 0.72], [0.78, 0.7], [0.72, 0.79], [0.65, 0.8],
      [0.59, 0.72], [0.52, 0.77], [0.46, 0.72], [0.41, 0.65], [0.34, 0.67], [0.29, 0.61], [0.23, 0.56],
      [0.17, 0.56], [0.13, 0.49], [0.16, 0.43],
    ],
  },
  {
    id: "ice",
    name: "Ice Continent",
    tint: "#c5dfe0",
    points: [[0.18, 0.18], [0.23, 0.11], [0.31, 0.06], [0.41, 0.07], [0.49, 0.1], [0.56, 0.15], [0.52, 0.2], [0.45, 0.18], [0.39, 0.23], [0.31, 0.21], [0.24, 0.23]],
  },
  {
    id: "barren-west",
    name: "Barren Lands",
    tint: "#bf895f",
    points: [[0.03, 0.35], [0.08, 0.28], [0.16, 0.3], [0.2, 0.36], [0.17, 0.44], [0.21, 0.51], [0.16, 0.58], [0.08, 0.56], [0.04, 0.5], [0.07, 0.43]],
  },
  {
    id: "el-dorado-isle",
    name: "El Dorado",
    tint: "#c69a51",
    points: [[0.07, 0.76], [0.13, 0.7], [0.23, 0.72], [0.31, 0.76], [0.38, 0.83], [0.36, 0.9], [0.28, 0.94], [0.2, 0.91], [0.13, 0.95], [0.08, 0.88]],
  },
];

export const locationById = (id: string) => WORLD_PLACES.find((place) => place.id === id);

export function seedFor(seedId: SeedId): number {
  return SEEDS.find((seed) => seed.id === seedId)?.seed ?? SEEDS[0].seed;
}

export function seededRandom(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let next = value;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

export function terrainProps(seedId: SeedId) {
  const random = seededRandom(seedFor(seedId));
  return Array.from({ length: 56 }, (_, index) => {
    const cluster = index < 36 ? { x: -1.3, z: -0.1, spreadX: 5.4, spreadZ: 3.8 } : { x: 7.5, z: -0.7, spreadX: 2.5, spreadZ: 2.4 };
    return {
      id: `tree-${index}`,
      x: cluster.x + (random() - 0.5) * cluster.spreadX,
      z: cluster.z + (random() - 0.5) * cluster.spreadZ,
      scale: 0.7 + random() * 0.55,
      tone: random() > 0.5 ? "#468457" : "#70a85d",
    };
  });
}

export function toWorldPoint(point: [number, number]): [number, number] {
  return [mapX(point[0]), mapZ(point[1])];
}
