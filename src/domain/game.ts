import { seededRandom, seedFor, WORLD_PLACES, type SeedId } from "./world";
import { rollReincarnation, type RebirthIntentId } from "./rebirth";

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

export interface PlayerCharacter {
  race: string;
  passive: string;
  role: string;
  level: number;
  experience: number;
  health: number;
  maxHealth: number;
  passiveRank: number;
  stats: { strength: number; focus: number; empathy: number; resolve: number };
  uniqueSkills: string[];
  ultimateSkills: string[];
  maxUltimateSkills: 3;
  deaths: number;
  memoryFragments: number;
}

export interface EncounterState {
  enemyName: string;
  enemyKind: string;
  health: number;
  maxHealth: number;
  attack: number;
  rounds: number;
  log: string[];
  result: "active" | "victory" | "defeat";
}

export interface DecisionCard {
  id: string;
  kind: "merchant";
  title: string;
  speaker: string;
  body: string;
  createdDay: number;
}

export interface OfflineReport {
  startDay: number;
  days: number;
  foodGained: number;
  timberGained: number;
  moneyGained: number;
  stoppedForDecision: boolean;
}

export type BattleDoctrine = "Hold ground" | "Screen the road" | "Protect supplies";
export type BattleOrderId = "hold" | "flank" | "escort";

export interface CampaignBattle {
  id: string;
  status: "active" | "victory" | "retreat";
  doctrine: BattleDoctrine;
  timerSeconds: BattleTimerSeconds;
  round: number;
  progress: number;
  alliedStrength: number;
  enemyStrength: number;
  supplies: number;
  casualties: number;
  currentObjective: { title: string; body: string; remainingSeconds: number | null } | null;
  log: string[];
}

export type BattleTimerSeconds = 10 | 30 | null;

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
  player: PlayerCharacter;
  skillMastery: Record<string, number>;
  encounter: EncounterState | null;
  pendingDecision: DecisionCard | null;
  pendingOfflineMs: number;
  offlineReport: OfflineReport | null;
  battle: CampaignBattle | null;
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

export const MAX_BUILDING_LEVEL = 3;

export function buildingOutput(building: ColonyBuilding): string {
  const workingPeople = building.condition > 0 ? building.workers : 0;
  if (building.type === "Gathering") return `+${3 * workingPeople * building.level} food / day`;
  if (building.type === "Production") return `+${3 * workingPeople * building.level} timber / day`;
  if (building.type === "Housing") return `${building.capacity} resident capacity`;
  return building.output;
}

export function colonyProductionPerDay(buildings: ColonyBuilding[]): { food: number; timber: number } {
  return buildings.reduce((result, building) => {
    if (building.condition <= 0) return result;
    if (building.type === "Gathering") result.food += 3 * building.workers * building.level;
    if (building.type === "Production") result.timber += 3 * building.workers * building.level;
    return result;
  }, { food: 0, timber: 0 });
}

const startingBuildings: ColonyBuilding[] = [
  { id: "hall", name: "Founder's Hall", type: "Administration", level: 1, condition: 100, workers: 1, capacity: 6, output: "Settlement decisions and safe shelter", x: 0, z: -2 },
  { id: "lodge", name: "Forager's Lodge", type: "Gathering", level: 1, condition: 92, workers: 2, capacity: 4, output: "+6 food / day", x: -2.4, z: 1.7 },
  { id: "workshop", name: "Timber Workshop", type: "Production", level: 1, condition: 85, workers: 1, capacity: 3, output: "+3 timber / day", x: 2.5, z: -1.6 },
];

export function createGame(seedId: SeedId, thoughts: RebirthIntentId[] = ["endure", "understand", "protect"]): GameState {
  const random = seededRandom(seedFor(seedId));
  const rebirth = rollReincarnation(seedId, thoughts);
  const spawnCandidates = ["jura", "western-nations", "dwargon", "sarion", "farmus"];
  const spawnLocationId = spawnCandidates[Math.floor(random() * spawnCandidates.length)];
  const spawnOffsetX = (random() - 0.5) * 0.45;
  const spawnOffsetZ = (random() - 0.5) * 0.45;
  const discoveredPlaceIds = [...new Set(["jura", "tempest", "dwargon", "western-nations", spawnLocationId])];
  const spawnName = WORLD_PLACES.find((place) => place.id === spawnLocationId)?.name ?? "Great Jura Forest";

  return {
    seedId,
    day: 1,
    dayProgressMs: 0,
    paused: false,
    currentLocationId: spawnLocationId,
    discoveredPlaceIds,
    waypointId: null,
    viewMode: "world",
    selected: { kind: "place", id: spawnLocationId },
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
    player: {
      race: rebirth.race,
      passive: rebirth.passive,
      role: rebirth.role,
      level: 1,
      experience: 0,
      health: 100,
      maxHealth: 100,
      passiveRank: 1,
      stats: rebirth.stats,
      uniqueSkills: rebirth.uniqueSkills,
      ultimateSkills: [],
      maxUltimateSkills: 3,
      deaths: 0,
      memoryFragments: 0,
    },
    skillMastery: rebirth.startingMastery,
    encounter: null,
    pendingDecision: null,
    pendingOfflineMs: 0,
    offlineReport: null,
    battle: null,
    lastEvent: `You wake near ${spawnName}. The Voice waits at the edge of thought.`,
  };
}

export function normalizeGameState(state: GameState): GameState {
  const fallback = createGame(state.seedId);
  const storedPlayer = state.player;
  const storedBattle = state.battle ?? null;
  const battle = storedBattle ? {
    ...storedBattle,
    timerSeconds: storedBattle.timerSeconds === undefined ? 10 : storedBattle.timerSeconds,
    currentObjective: storedBattle.currentObjective ? {
      ...storedBattle.currentObjective,
      remainingSeconds: storedBattle.currentObjective.remainingSeconds === null
        ? null
        : storedBattle.currentObjective.remainingSeconds ?? (storedBattle.timerSeconds === undefined ? 10 : storedBattle.timerSeconds),
    } : null,
  } : null;
  return {
    ...fallback,
    ...state,
    player: {
      ...fallback.player,
      ...storedPlayer,
      stats: { ...fallback.player.stats, ...storedPlayer?.stats },
      uniqueSkills: storedPlayer?.uniqueSkills ?? fallback.player.uniqueSkills,
      ultimateSkills: storedPlayer?.ultimateSkills ?? fallback.player.ultimateSkills,
      maxUltimateSkills: 3,
    },
    skillMastery: state.skillMastery ?? fallback.skillMastery,
    encounter: state.encounter ?? null,
    pendingDecision: state.pendingDecision ?? null,
    pendingOfflineMs: state.pendingOfflineMs ?? 0,
    offlineReport: state.offlineReport ?? null,
    battle,
  };
}

export function advanceGameTime(state: GameState, elapsedMs: number, offline = false): GameState {
  if (state.paused || elapsedMs <= 0 || state.pendingDecision) return state;
  const safeElapsed = Math.min(elapsedMs, 365 * GAME_DAY_MS);
  const total = state.dayProgressMs + safeElapsed;
  const wholeDays = Math.floor(total / GAME_DAY_MS);
  const dayProgressMs = total % GAME_DAY_MS;
  if (wholeDays < 1) return { ...state, dayProgressMs };

  const shouldStopForMerchantCard = offline && wholeDays >= 3;
  const simulatedDays = shouldStopForMerchantCard ? 3 : wholeDays;
  const deferredMs = shouldStopForMerchantCard ? Math.max(0, total - simulatedDays * GAME_DAY_MS) : 0;
  const production = colonyProductionPerDay(state.buildings);
  const offlineReport = offline ? {
    startDay: state.offlineReport?.startDay ?? state.day,
    days: (state.offlineReport?.days ?? 0) + simulatedDays,
    foodGained: (state.offlineReport?.foodGained ?? 0) + Math.round(production.food * simulatedDays),
    timberGained: (state.offlineReport?.timberGained ?? 0) + Math.round(production.timber * simulatedDays),
    moneyGained: (state.offlineReport?.moneyGained ?? 0) + simulatedDays,
    stoppedForDecision: (state.offlineReport?.stoppedForDecision ?? false) || shouldStopForMerchantCard,
  } : state.offlineReport;

  return {
    ...state,
    resources: {
      ...state.resources,
      food: Math.min(9999, state.resources.food + Math.round(production.food * simulatedDays)),
      timber: Math.min(9999, state.resources.timber + Math.round(production.timber * simulatedDays)),
      money: Math.min(9999, state.resources.money + simulatedDays),
    },
    day: state.day + simulatedDays,
    dayProgressMs: shouldStopForMerchantCard ? 0 : dayProgressMs,
    pendingOfflineMs: deferredMs,
    offlineReport,
    pendingDecision: shouldStopForMerchantCard ? {
      id: `caravan-${state.day + simulatedDays}`,
      kind: "merchant",
      title: "A caravan is waiting for your answer",
      speaker: "Mira · Caravan agent",
      body: "Trade continued while you were away. The visiting caravan offers a modest supply exchange. Choose what the merchants should do before the next stretch of unattended time is simulated.",
      createdDay: state.day + simulatedDays,
    } : null,
    lastEvent: shouldStopForMerchantCard
      ? `Offline report: ${simulatedDays} days passed. A merchant decision is waiting; later days are paused.`
      : offline
        ? `Offline report: ${simulatedDays} day${simulatedDays === 1 ? "" : "s"} passed. Construction and production continued.`
        : state.lastEvent,
  };
}

export function resolveMerchantCard(state: GameState, choice: "buy-supplies" | "sell-timber" | "decline"): GameState {
  const card = state.pendingDecision;
  if (!card || card.kind !== "merchant") return state;
  if (choice === "buy-supplies" && state.resources.money < 12) return state;
  if (choice === "sell-timber" && state.resources.timber < 18) return state;

  let resources = state.resources;
  let message = "You declined the caravan offer. No resources changed.";
  if (choice === "buy-supplies") {
    resources = { ...resources, money: resources.money - 12, food: Math.min(9999, resources.food + 8), stone: Math.min(9999, resources.stone + 4) };
    message = "You bought 8 food and 4 stone for 12 coin.";
  } else if (choice === "sell-timber") {
    resources = { ...resources, timber: resources.timber - 18, money: Math.min(9999, resources.money + 20) };
    message = "You sold 18 timber to the caravan for 20 coin.";
  }

  const pendingOfflineMs = state.pendingOfflineMs;
  const prepared: GameState = { ...state, resources, pendingDecision: null, pendingOfflineMs: 0 };
  const caughtUp = pendingOfflineMs > 0 ? advanceGameTime(prepared, pendingOfflineMs, true) : prepared;
  return { ...caughtUp, lastEvent: caughtUp.pendingDecision ? `${message} Another caravan is waiting after the next offline stretch.` : message };
}

export function clearOfflineReport(state: GameState): GameState {
  return state.offlineReport ? { ...state, offlineReport: null } : state;
}

export function travelTo(state: GameState, placeId: string): GameState {
  const place = WORLD_PLACES.find((candidate) => candidate.id === placeId);
  if (!place) return state;
  const isKnown = state.discoveredPlaceIds.includes(placeId);
  const travelDays = isKnown ? Math.max(0, Math.ceil(place.routeDays / 2)) : place.routeDays;
  return {
    ...advanceGameTime({ ...state, paused: false }, travelDays * GAME_DAY_MS),
    currentLocationId: placeId,
    waypointId: null,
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

export function upgradeBuilding(state: GameState, buildingId: string): GameState {
  const building = state.buildings.find((item) => item.id === buildingId);
  if (!building || building.level >= MAX_BUILDING_LEVEL) return state;
  const timberCost = 18 * building.level;
  const stoneCost = 8 * building.level;
  if (state.resources.timber < timberCost || state.resources.stone < stoneCost) return state;

  const nextLevel = building.level + 1;
  return {
    ...state,
    resources: { ...state.resources, timber: state.resources.timber - timberCost, stone: state.resources.stone - stoneCost },
    buildings: state.buildings.map((item) => item.id !== buildingId ? item : {
      ...item,
      level: nextLevel,
      condition: Math.min(100, item.condition + 10),
      capacity: item.type === "Housing" ? item.capacity + 2 : item.capacity,
    }),
    lastEvent: `${building.name} reached level ${nextLevel}. Its workers are more productive.`,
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
  const knownSkill = skillId === "forest-sense" || skillId === "spark-bolt" || (skillId === "unusual-adaptation" && state.player.uniqueSkills.includes("Unusual Adaptation"));
  if (!knownSkill) return state;
  if ((state.skillCooldowns[skillId] ?? 0) > 0 || state.stamina < 15) return state;
  return {
    ...state,
    stamina: state.stamina - 15,
    skillCooldowns: { ...state.skillCooldowns, [skillId]: skillId === "forest-sense" ? 12 : skillId === "spark-bolt" ? 6 : 15 },
    lastEvent: skillId === "forest-sense" ? "Forest Sense reveals paths, tracks, and nearby resources." : skillId === "spark-bolt" ? "Spark Bolt crackles across the clearing." : "Unusual Adaptation shifts your body to the threat.",
  };
}

export function beginEncounter(state: GameState): GameState {
  if (state.encounter?.result === "active") return state;
  const enemy: EncounterState = {
    enemyName: state.player.level > 2 ? "Jura Ravager" : "Border Grazer",
    enemyKind: state.player.level > 2 ? "Restless beast" : "Wild beast",
    health: 78 + state.player.level * 7,
    maxHealth: 78 + state.player.level * 7,
    attack: 9 + Math.floor(state.player.level / 2),
    rounds: 0,
    log: ["A wild beast blocks the trail. Your troops are not here; this encounter is yours to handle."],
    result: "active",
  };
  return { ...state, encounter: enemy, selected: null, lastEvent: `${enemy.enemyName} challenges your path.` };
}

const battleObjectives = [
  { title: "The causeway is under pressure", body: "The first enemy push is testing the line. The troops will follow your doctrine once you set the immediate order." },
  { title: "The enemy scouts the tree line", body: "A gap has opened near the supply wagons. Choose whether to hold, flank, or escort the cargo." },
  { title: "The last push is coming", body: "Your allies need one clear objective before the clash is decided." },
];

export function startCampaignBattle(state: GameState, doctrine: BattleDoctrine, timerSeconds: BattleTimerSeconds = 10): GameState {
  if (state.battle?.status === "active") return state;
  const battle: CampaignBattle = {
    id: `jura-skirmish-${state.day}-${state.player.deaths}`,
    status: "active",
    doctrine,
    timerSeconds,
    round: 1,
    progress: 0,
    alliedStrength: 72,
    enemyStrength: 65,
    supplies: 12,
    casualties: 0,
    currentObjective: { ...battleObjectives[0], remainingSeconds: timerSeconds },
    log: [`Army doctrine set to “${doctrine}”. The column moves along the border road.`],
  };
  return { ...state, battle, paused: false, lastEvent: "A border skirmish has begun. Decide the first troop objective." };
}

const orderScore = (state: GameState, doctrine: BattleDoctrine, order: BattleOrderId) => {
  const { strength, focus, empathy, resolve } = state.player.stats;
  const stat = order === "hold" ? resolve + Math.floor(strength / 2) : order === "flank" ? focus + Math.floor(strength / 2) : empathy + Math.floor(resolve / 2);
  const preferred: BattleOrderId = doctrine === "Hold ground" ? "hold" : doctrine === "Screen the road" ? "flank" : "escort";
  return stat + (order === preferred ? 2 : 0);
};

export function resolveCampaignOrder(state: GameState, order: BattleOrderId, timedOut = false): GameState {
  const battle = state.battle;
  if (!battle || battle.status !== "active" || !battle.currentObjective) return state;
  const score = orderScore(state, battle.doctrine, order);
  const success = score >= 9 + Math.floor(battle.round / 2);
  const orderLabel = order === "hold" ? "hold the causeway" : order === "flank" ? "send scouts through the trees" : "escort the supply wagons";
  const logLine = timedOut
    ? `No order arrived in time. Your doctrine and profile selected ${orderLabel}.`
    : `You order the troops to ${orderLabel}.`;
  const nextProgress = battle.progress + (success ? 1 : 0);
  const nextEnemyStrength = Math.max(0, battle.enemyStrength - (success ? 17 : 7));
  const nextAlliedStrength = Math.max(0, battle.alliedStrength - (success ? 3 : 11));
  const nextSupplies = Math.max(0, battle.supplies - (order === "escort" ? 0 : 1));
  const nextRound = battle.round + 1;
  const finished = battle.round >= 3 || nextEnemyStrength <= 0 || nextAlliedStrength <= 0;
  const status = finished ? (nextProgress >= 2 && nextAlliedStrength > 0 ? "victory" : "retreat") : "active";
  const nextBattle: CampaignBattle = {
    ...battle,
    status,
    round: finished ? battle.round : nextRound,
    progress: nextProgress,
    enemyStrength: nextEnemyStrength,
    alliedStrength: nextAlliedStrength,
    supplies: nextSupplies,
    casualties: battle.casualties + (success ? 1 : 4),
    currentObjective: finished ? null : { ...battleObjectives[nextRound - 1], remainingSeconds: battle.timerSeconds },
    log: [...battle.log, logLine, success ? "The troops complete the order with light losses." : "The order meets resistance. The column loses ground and supplies."].slice(-7),
  };
  const rewards = status === "victory" ? { ...state.resources, money: state.resources.money + 12, food: Math.max(0, state.resources.food - 3) } : state.resources;
  return {
    ...state,
    battle: nextBattle,
    paused: status !== "active",
    resources: rewards,
    lastEvent: status === "victory" ? "The border skirmish is won. Your army returns with the column intact." : status === "retreat" ? "The army retreats to regroup. No territory changes while you are away." : success ? "The objective is complete; another troop decision is needed." : "The troops fall back to the next defensive line.",
  };
}

export function tickCampaignCard(state: GameState): GameState {
  const battle = state.battle;
  if (!battle || battle.status !== "active" || !battle.currentObjective) return state;
  if (battle.currentObjective.remainingSeconds === null) return state;
  if (battle.currentObjective.remainingSeconds > 1) return { ...state, battle: { ...battle, currentObjective: { ...battle.currentObjective, remainingSeconds: battle.currentObjective.remainingSeconds - 1 } } };
  const orders: BattleOrderId[] = ["hold", "flank", "escort"];
  const random = seededRandom(seedFor(state.seedId) + state.day + battle.round * 31 + state.player.stats.focus * 13 + state.player.stats.resolve);
  const weighted = orders.map((order) => ({ order, weight: Math.max(1, orderScore(state, battle.doctrine, order)) }));
  const total = weighted.reduce((sum, item) => sum + item.weight, 0);
  let roll = random() * total;
  let selected = weighted[0].order;
  for (const entry of weighted) {
    roll -= entry.weight;
    if (roll <= 0) { selected = entry.order; break; }
  }
  return resolveCampaignOrder(state, selected, true);
}

export function clearCampaignBattle(state: GameState): GameState {
  return state.battle ? { ...state, battle: null, paused: false } : state;
}

export function applyEncounterSkill(state: GameState, skillId: string): GameState {
  const encounter = state.encounter;
  if (!encounter || encounter.result !== "active" || (state.skillCooldowns[skillId] ?? 0) > 0 || state.stamina < 15) return state;
  const skill = skillId === "forest-sense" ? { damage: 14, cooldown: 10, name: "Forest Sense" } : skillId === "spark-bolt" ? { damage: 24, cooldown: 8, name: "Spark Bolt" } : skillId === "unusual-adaptation" && state.player.uniqueSkills.includes("Unusual Adaptation") ? { damage: 20, cooldown: 15, name: "Unusual Adaptation" } : null;
  if (!skill) return state;

  const damage = Math.max(7, skill.damage + Math.floor((state.player.stats.focus - 5) / 2) + Math.floor((state.skillMastery[skillId] ?? 1) / 2));
  const remainingEnemyHealth = Math.max(0, encounter.health - damage);
  const baseLog = [`You use ${skill.name} for ${damage} damage.`];
  const nextCooldowns = { ...state.skillCooldowns, [skillId]: skill.cooldown };
  const nextStamina = state.stamina - 15;

  if (remainingEnemyHealth === 0) {
    const experience = state.player.experience + 28;
    const levelThreshold = state.player.level * 55;
    const levelsGained = Math.floor(experience / levelThreshold);
    const nextExperience = experience - levelsGained * levelThreshold;
    const nextLevel = state.player.level + levelsGained;
    const nextPlayer = {
      ...state.player,
      level: nextLevel,
      experience: nextExperience,
      passiveRank: 1 + Math.floor(nextLevel / 3),
      maxHealth: state.player.maxHealth + levelsGained * 8,
      health: Math.min(state.player.maxHealth + levelsGained * 8, state.player.health + levelsGained * 8),
    };
    const finished: EncounterState = { ...encounter, health: 0, rounds: encounter.rounds + 1, result: "victory", log: [...encounter.log, ...baseLog, "The beast retreats. You collect a modest bounty and learn from the fight."] };
    const battle = state.battle?.status === "active" ? { ...state.battle, progress: state.battle.progress + 1, enemyStrength: Math.max(0, state.battle.enemyStrength - 8), log: [...state.battle.log, "Your personal fight distracts the enemy flank."].slice(-7) } : state.battle;
    return {
      ...state,
      currentLocationId: "tempest",
      waypointId: null,
      selected: { kind: "place", id: "tempest" },
      viewMode: "world",
      player: nextPlayer,
      battle,
      encounter: finished,
      skillCooldowns: nextCooldowns,
      skillMastery: { ...state.skillMastery, [skillId]: Math.min(5, (state.skillMastery[skillId] ?? 1) + 1) },
      stamina: nextStamina,
      resources: { ...state.resources, money: state.resources.money + 8, magicules: Math.min(9999, state.resources.magicules + 3) },
      lastEvent: `${skill.name} helped drive off the ${encounter.enemyKind.toLowerCase()}.`,
    };
  }

  const remainingHealth = Math.max(0, state.player.health - encounter.attack);
  const nextEncounter: EncounterState = {
    ...encounter,
    health: remainingEnemyHealth,
    rounds: encounter.rounds + 1,
    log: [...encounter.log, ...baseLog, `${encounter.enemyName} counters for ${encounter.attack} damage.`].slice(-5),
    result: remainingHealth > 0 ? "active" : "defeat",
  };
  if (remainingHealth <= 0) {
    const moneyLost = Math.ceil(state.resources.money * 0.15);
    const foodLost = Math.min(state.resources.food, 6);
    const nextPlayer = { ...state.player, health: Math.max(55, Math.floor(state.player.maxHealth * 0.55)), deaths: state.player.deaths + 1, memoryFragments: state.player.memoryFragments + 1 };
    return {
      ...state,
      currentLocationId: "tempest",
      waypointId: null,
      selected: { kind: "place", id: "tempest" },
      viewMode: "world",
      player: nextPlayer,
      encounter: nextEncounter,
      skillCooldowns: nextCooldowns,
      stamina: 50,
      resources: { ...state.resources, money: Math.max(0, state.resources.money - moneyLost), food: state.resources.food - foodLost },
      lastEvent: `You wake at Tempest with one memory fragment. You lost ${moneyLost} coin and ${foodLost} food; your settlement and learned skills remain.`,
    };
  }
  return {
    ...state,
    player: { ...state.player, health: remainingHealth },
    encounter: nextEncounter,
    skillCooldowns: nextCooldowns,
    stamina: nextStamina,
    lastEvent: `${skill.name} hits. The beast counters; watch your health and cooldowns.`,
  };
}

export function clearEncounter(state: GameState): GameState {
  return state.encounter ? { ...state, encounter: null } : state;
}

export function withdrawEncounter(state: GameState): GameState {
  if (state.encounter?.result !== "active") return state;
  return { ...state, encounter: null, lastEvent: "You withdrew from the encounter and regrouped." };
}

export function reduceCooldowns(state: GameState, elapsedSeconds: number): GameState {
  const skillCooldowns = Object.fromEntries(
    Object.entries(state.skillCooldowns).map(([id, cooldown]) => [id, Math.max(0, cooldown - elapsedSeconds)]),
  );
  return { ...state, skillCooldowns, stamina: Math.min(100, state.stamina + elapsedSeconds * 0.6) };
}
