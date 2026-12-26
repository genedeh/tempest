import { seededRandom, seedFor, WORLD_PLACES, type SeedId } from "./world";

export const GAME_DAY_MS = 15 * 60 * 1000;

export type ViewMode = "world" | "settlement";
export type EntityRef = { kind: "place" | "npc" | "building"; id: string };

export interface Resources {
  food: number;
  timber: number;
  stone: number;
  money: number;
  magicules: number;
}

export interface ColonyNpc {
  id: string;
  name: string;
  race: string;
  role: string;
  faction: string;
  origin: "Native" | "Reincarnated";
  trust: number;
  summary: string;
  privateDetail: string;
  portraitTone: string;
  portraitPath: string;
  x: number;
  z: number;
}

export interface ColonyBuilding {
  id: string;
  name: string;
  type: string;
  level: number;
  condition: number;
  workers: number;
  capacity: number;
  output: string;
  x: number;
  z: number;
}

export interface GameState {
  seedId: SeedId;
  day: number;
  dayProgressMs: number;
  paused: boolean;
  currentLocationId: string;
  discoveredPlaceIds: string[];
  waypointId: string | null;
  viewMode: ViewMode;
  selected: EntityRef | null;
  resources: Resources;
  buildings: ColonyBuilding[];
  npcs: ColonyNpc[];
  trustTalkedTo: string[];
  skillCooldowns: Record<string, number>;
  stamina: number;
  lastEvent: string;
}

export const NPCS: ColonyNpc[] = [
  {
    id: "rauka",
    name: "Rauka",
    race: "Goblin",
    role: "Forest scout",
    faction: "Jura-Tempest",
    origin: "Native",
    trust: 58,
    summary: "A sure-footed pathfinder who knows the streams and monster trails around Tempest.",
    privateDetail: "Rauka wants to map a safe northern trail before the next caravan arrives.",
    portraitTone: "#7a9d71",
    portraitPath: "/portraits/rauka.svg",
    x: -4.1,
    z: -0.9,
  },
  {
    id: "dorin",
    name: "Dorin",
    race: "Dwarf",
    role: "Stone mason",
    faction: "Jura-Tempest",
    origin: "Native",
    trust: 46,
    summary: "A patient builder from the mountain roads, hired to help make the new settlement last.",
    privateDetail: "Dorin is saving for better tools and would accept a steady workshop contract.",
    portraitTone: "#c5945f",
    portraitPath: "/portraits/dorin.svg",
    x: 4.1,
    z: 0.7,
  },
  {
    id: "mira",
    name: "Mira",
    race: "Human",
    role: "Caravan agent",
    faction: "Free Guild",
    origin: "Reincarnated",
    trust: 39,
    summary: "A practical merchant who remembers a previous life and now works the forest border.",
    privateDetail: "Mira remembers a city of trains and glass, but has not decided whom to tell.",
    portraitTone: "#9d8cbb",
    portraitPath: "/portraits/mira.svg",
    x: 0.1,
    z: 3.4,
  },
];

export const BUILDING_TEMPLATES = [
  { id: "foragers-lodge", name: "Forager's Lodge", type: "Gathering", cost: { timber: 20, stone: 4 }, output: "+6 food / day", color: "#82a968" },
  { id: "workshop", name: "Timber Workshop", type: "Production", cost: { timber: 24, stone: 12 }, output: "+3 timber / day", color: "#bc8a58" },
  { id: "wayhouse", name: "Wayhouse", type: "Housing", cost: { timber: 28, stone: 8 }, output: "4 resident capacity", color: "#d1a465" },
] as const;

const startingBuildings: ColonyBuilding[] = [
  { id: "hall", name: "Founder's Hall", type: "Administration", level: 1, condition: 100, workers: 1, capacity: 6, output: "Settlement decisions and safe shelter", x: 0, z: -2 },
  { id: "lodge", name: "Forager's Lodge", type: "Gathering", level: 1, condition: 92, workers: 2, capacity: 4, output: "+6 food / day", x: -2.4, z: 1.7 },
  { id: "workshop", name: "Timber Workshop", type: "Production", level: 1, condition: 85, workers: 1, capacity: 3, output: "+3 timber / day", x: 2.5, z: -1.6 },
];

export function createGame(seedId: SeedId): GameState {
  const random = seededRandom(seedFor(seedId));
  const spawnOffsetX = (random() - 0.5) * 0.45;
  const spawnOffsetZ = (random() - 0.5) * 0.45;
  const discoveredPlaceIds = ["jura", "tempest", "dwargon", "western-nations"];

  return {
    seedId,
    day: 1,
    dayProgressMs: 0,
    paused: false,
    currentLocationId: "jura",
    discoveredPlaceIds,
    waypointId: null,
    viewMode: "world",
    selected: { kind: "place", id: "jura" },
    resources: { food: 118, timber: 64, stone: 36, money: 142, magicules: 24 },
    buildings: startingBuildings.map((building, index) => ({
      ...building,
      x: building.x + (index === 0 ? spawnOffsetX : 0),
      z: building.z + (index === 0 ? spawnOffsetZ : 0),
    })),
    npcs: NPCS.map((npc) => ({ ...npc })),
    trustTalkedTo: [],
    skillCooldowns: { "forest-sense": 0, "spark-bolt": 0 },
    stamina: 100,
    lastEvent: "You wake beneath the Great Jura canopy. The Voice waits at the edge of thought.",
  };
}

export function advanceGameTime(state: GameState, elapsedMs: number, offline = false): GameState {
  if (state.paused || elapsedMs <= 0) return state;
  const safeElapsed = Math.min(elapsedMs, 365 * GAME_DAY_MS);
  const total = state.dayProgressMs + safeElapsed;
  const wholeDays = Math.floor(total / GAME_DAY_MS);
  const dayProgressMs = total % GAME_DAY_MS;
  if (wholeDays < 1) return { ...state, dayProgressMs };

  const production = state.buildings.reduce(
    (result, building) => {
      if (building.condition <= 0) return result;
      const workers = Math.max(1, building.workers);
      if (building.type === "Gathering") result.food += 3 * workers * building.level;
      if (building.type === "Production") result.timber += 1.5 * workers * building.level;
      return result;
    },
    { food: 0, timber: 0 },
  );

  return {
    ...state,
    day: state.day + wholeDays,
    dayProgressMs,
    resources: {
      ...state.resources,
      food: Math.min(9999, state.resources.food + Math.round(production.food * wholeDays)),
      timber: Math.min(9999, state.resources.timber + Math.round(production.timber * wholeDays)),
      money: Math.min(9999, state.resources.money + wholeDays),
    },
    lastEvent: offline
      ? `Offline report: ${wholeDays} day${wholeDays === 1 ? "" : "s"} passed. Construction and production continued.`
      : state.lastEvent,
  };
}

export function travelTo(state: GameState, placeId: string): GameState {
  const place = WORLD_PLACES.find((candidate) => candidate.id === placeId);
  if (!place) return state;
  const isKnown = state.discoveredPlaceIds.includes(placeId);
  const travelDays = isKnown ? Math.max(0, Math.ceil(place.routeDays / 2)) : place.routeDays;
  return {
    ...advanceGameTime({ ...state, paused: false }, travelDays * GAME_DAY_MS),
    currentLocationId: placeId,
    waypointId: placeId,
    discoveredPlaceIds: isKnown ? state.discoveredPlaceIds : [...state.discoveredPlaceIds, placeId],
    selected: { kind: "place", id: placeId },
    viewMode: "world",
    lastEvent: isKnown ? `You arrive at ${place.name}.` : `Scout route complete. ${place.name} is now on your map.`,
  };
}

export function addBuilding(state: GameState, templateId: string): GameState {
  const template = BUILDING_TEMPLATES.find((candidate) => candidate.id === templateId);
  if (!template || state.resources.timber < template.cost.timber || state.resources.stone < template.cost.stone) return state;
  const index = state.buildings.length;
  const building: ColonyBuilding = {
    id: `${template.id}-${index}`,
    name: template.name,
    type: template.type,
    level: 1,
    condition: 100,
    workers: 0,
    capacity: template.type === "Housing" ? 4 : 3,
    output: template.output,
    x: -3.3 + (index % 3) * 2.4,
    z: 2.5 + Math.floor(index / 3) * 2.1,
  };

  return {
    ...state,
    resources: { ...state.resources, timber: state.resources.timber - template.cost.timber, stone: state.resources.stone - template.cost.stone },
    buildings: [...state.buildings, building],
    selected: { kind: "building", id: building.id },
    lastEvent: `${template.name} construction started.`,
  };
}

export function talkToNpc(state: GameState, npcId: string): GameState {
  const npc = state.npcs.find((candidate) => candidate.id === npcId);
  if (!npc) return state;
  const hasTalked = state.trustTalkedTo.includes(npcId);
  const trust = Math.min(100, npc.trust + (hasTalked ? 1 : 4));
  return {
    ...state,
    npcs: state.npcs.map((candidate) => candidate.id === npcId ? { ...candidate, trust } : candidate),
    trustTalkedTo: hasTalked ? state.trustTalkedTo : [...state.trustTalkedTo, npcId],
    lastEvent: `You spoke with ${npc.name}. Their trust is now ${trust}.`,
  };
}

export function castSkill(state: GameState, skillId: string): GameState {
  if ((state.skillCooldowns[skillId] ?? 0) > 0 || state.stamina < 15) return state;
  return {
    ...state,
    stamina: state.stamina - 15,
    skillCooldowns: { ...state.skillCooldowns, [skillId]: skillId === "forest-sense" ? 12 : 6 },
    lastEvent: skillId === "forest-sense" ? "Forest Sense reveals paths, tracks, and nearby resources." : "Spark Bolt crackles across the clearing.",
  };
}

export function reduceCooldowns(state: GameState, elapsedSeconds: number): GameState {
  const skillCooldowns = Object.fromEntries(
    Object.entries(state.skillCooldowns).map(([id, cooldown]) => [id, Math.max(0, cooldown - elapsedSeconds)]),
  );
  return { ...state, skillCooldowns, stamina: Math.min(100, state.stamina + elapsedSeconds * 0.6) };
}
