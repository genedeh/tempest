import { describe, expect, it } from "vitest";
import { addBuilding, advanceGameTime, createGame, GAME_DAY_MS, talkToNpc, travelTo } from "./game";
import { locationById, SEEDS, WORLD_PLACES, terrainProps } from "./world";

describe("seeded world", () => {
  it("keeps all major place anchors stable across the five presets", () => {
    expect(SEEDS).toHaveLength(5);
    expect(new Set(SEEDS.map((seed) => seed.id)).size).toBe(5);
    expect(WORLD_PLACES).toHaveLength(15);
    expect(locationById("tempest")?.x).toBeCloseTo(1.04);
    expect(locationById("tempest")?.z).toBeCloseTo(-1.02);
    expect(locationById("dwargon")?.x).toBeCloseTo(0.26);
  });

  it("creates repeatable local nature placements for the same seed", () => {
    expect(terrainProps("jura")).toEqual(terrainProps("jura"));
    expect(terrainProps("jura")).not.toEqual(terrainProps("dwargon"));
  });
});

describe("colony simulation", () => {
  it("advances a game day and settlement production after fifteen minutes", () => {
    const initial = createGame("jura");
    const next = advanceGameTime(initial, GAME_DAY_MS);

    expect(next.day).toBe(2);
    expect(next.resources.food).toBeGreaterThan(initial.resources.food);
    expect(next.resources.timber).toBeGreaterThan(initial.resources.timber);
  });

  it("does not advance a paused world", () => {
    const paused = { ...createGame("jura"), paused: true };
    expect(advanceGameTime(paused, GAME_DAY_MS * 3)).toBe(paused);
  });

  it("records offline elapsed days without revealing places or running war", () => {
    const initial = createGame("jura");
    const next = advanceGameTime(initial, GAME_DAY_MS * 2, true);

    expect(next.day).toBe(3);
    expect(next.discoveredPlaceIds).toEqual(initial.discoveredPlaceIds);
    expect(next.currentLocationId).toBe(initial.currentLocationId);
    expect(next.lastEvent).toContain("Offline report: 2 days passed");
  });

  it("builds only when the local store can pay the material cost", () => {
    const initial = createGame("jura");
    const next = addBuilding(initial, "wayhouse");

    expect(next.buildings).toHaveLength(initial.buildings.length + 1);
    expect(next.resources.timber).toBe(initial.resources.timber - 28);
    expect(next.resources.stone).toBe(initial.resources.stone - 8);
    const poor = { ...initial, resources: { ...initial.resources, timber: 0 } };
    expect(addBuilding(poor, "wayhouse")).toBe(poor);
  });

  it("reveals a newly scouted place after travel", () => {
    const initial = createGame("jura");
    const next = travelTo(initial, "sarion");

    expect(next.currentLocationId).toBe("sarion");
    expect(next.discoveredPlaceIds).toContain("sarion");
    expect(next.lastEvent).toContain("Scout route complete");
  });

  it("raises trust and reveals an NPC's personal detail after talking", () => {
    const initial = createGame("jura");
    const next = talkToNpc(initial, "mira");
    const mira = next.npcs.find((npc) => npc.id === "mira");

    expect(mira?.trust).toBe(43);
    expect(next.trustTalkedTo).toContain("mira");
    expect(mira?.privateDetail).toContain("remembers a city");
  });
});
