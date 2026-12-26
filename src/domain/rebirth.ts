import { seededRandom, seedFor, type SeedId } from "./world";

export type RebirthIntentId = "protect" | "understand" | "endure" | "belong" | "build";

export interface RebirthIntent {
  id: RebirthIntentId;
  label: string;
  thought: string;
}

export const REBIRTH_INTENTS: RebirthIntent[] = [
  { id: "protect", label: "Protect", thought: "Let me protect someone this time." },
  { id: "understand", label: "Understand", thought: "I want to understand the world I wake into." },
  { id: "endure", label: "Endure", thought: "If I can keep going, I can begin again." },
  { id: "belong", label: "Belong", thought: "I hope there is a place where I belong." },
  { id: "build", label: "Build", thought: "I want to leave something behind." },
];

export interface RebirthProfile {
  race: string;
  passive: string;
  role: string;
  stats: { strength: number; focus: number; empathy: number; resolve: number };
  uniqueSkills: string[];
  startingMastery: Record<string, number>;
}

const racePool = [
  { race: "Slime", passive: "Elastic body", base: 0.5, stats: { strength: 5, focus: 8, empathy: 7, resolve: 9 } },
  { race: "Goblin", passive: "Pack instinct", base: 0.22, stats: { strength: 7, focus: 6, empathy: 8, resolve: 7 } },
  { race: "Human", passive: "Adaptable", base: 0.14, stats: { strength: 6, focus: 7, empathy: 8, resolve: 7 } },
  { race: "Lizardman", passive: "River-blooded", base: 0.08, stats: { strength: 8, focus: 6, empathy: 5, resolve: 8 } },
  { race: "Dwarf", passive: "Stone endurance", base: 0.06, stats: { strength: 8, focus: 7, empathy: 6, resolve: 8 } },
] as const;

const intentWeights: Record<RebirthIntentId, Partial<Record<(typeof racePool)[number]["race"], number>>> = {
  protect: { Goblin: 0.08, Human: 0.06, Lizardman: 0.03 },
  understand: { Slime: 0.08, Human: 0.06, Dwarf: 0.03 },
  endure: { Slime: 0.06, Lizardman: 0.08, Dwarf: 0.04 },
  belong: { Goblin: 0.08, Human: 0.09 },
  build: { Dwarf: 0.1, Slime: 0.04, Human: 0.03 },
};

function hashThoughts(thoughts: RebirthIntentId[]) {
  return thoughts.reduce((hash, thought) => {
    for (const character of thought) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
    return hash >>> 0;
  }, 2166136261);
}

export function rollReincarnation(seedId: SeedId, thoughts: RebirthIntentId[]): RebirthProfile {
  const seed = (seedFor(seedId) ^ hashThoughts(thoughts)) >>> 0;
  const random = seededRandom(seed);
  const weights = racePool.map((race) => ({
    ...race,
    weight: race.base + thoughts.reduce((total, thought) => total + (intentWeights[thought][race.race] ?? 0), 0),
  }));
  const totalWeight = weights.reduce((total, race) => total + race.weight, 0);
  let roll = random() * totalWeight;
  let selected = weights[0];
  for (const race of weights) {
    roll -= race.weight;
    if (roll <= 0) {
      selected = race;
      break;
    }
  }

  const counts = thoughts.reduce<Record<RebirthIntentId, number>>((result, thought) => {
    result[thought] += 1;
    return result;
  }, { protect: 0, understand: 0, endure: 0, belong: 0, build: 0 });
  const leading = (Object.keys(counts) as RebirthIntentId[]).sort((a, b) => counts[b] - counts[a])[0] ?? "endure";
  const role = leading === "protect" || leading === "belong" ? "Pathfinder" : leading === "understand" ? "Observer" : leading === "build" ? "Maker" : "Survivor";
  const uniqueSkills = random() < 0.025 ? ["Unusual Adaptation"] : [];
  const masteryBase = Math.min(3, 1 + Math.floor(thoughts.length / 3));

  return {
    race: selected.race,
    passive: selected.passive,
    role,
    stats: { ...selected.stats },
    uniqueSkills,
    startingMastery: {
      "forest-sense": Math.min(3, masteryBase + (counts.understand > 0 ? 1 : 0)),
      "spark-bolt": Math.min(3, masteryBase + (counts.protect > 0 ? 1 : 0)),
      ...(uniqueSkills.length ? { "unusual-adaptation": 1 } : {}),
    },
  };
}

