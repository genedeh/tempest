import { describe, expect, it } from "vitest";
import { addBuilding, advanceGameTime, applyEncounterSkill, beginEncounter, buildingOutput, castSkill, createGame, GAME_DAY_MS, normalizeGameState, resolveCampaignOrder, resolveMerchantCard, startCampaignBattle, talkToNpc, tickCampaignCard, travelTo, upgradeBuilding, withdrawEncounter } from "./game";
import { locationById, SEEDS, WORLD_PLACES, terrainProps } from "./world";
import { rollReincarnation } from "./rebirth";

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

  it("spawns repeatably at a seed-selected valid place while keeping different seeds varied", () => {
    const starts = SEEDS.map((seed) => createGame(seed.id));
    const repeated = createGame("jura");

    expect(createGame("jura").currentLocationId).toBe(repeated.currentLocationId);
    expect(new Set(starts.map((game) => game.currentLocationId)).size).toBeGreaterThan(1);
    expect(starts.every((game) => game.discoveredPlaceIds.includes(game.currentLocationId))).toBe(true);
  });

  it("uses last-thought choices to tilt a deterministic race and profile roll", () => {
    const first = rollReincarnation("jura", ["protect", "belong", "build"]);
    const repeated = rollReincarnation("jura", ["protect", "belong", "build"]);

    expect(first).toEqual(repeated);
    expect(first.race).toBeTruthy();
    expect(first.role).toBe("Pathfinder");
    expect(first.uniqueSkills.length).toBeLessThanOrEqual(2);
    expect(createGame("jura", ["protect", "belong", "build"]).player.ultimateSkills).toEqual([]);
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
    expect(next.offlineReport).toMatchObject({ days: 2, foodGained: 12, timberGained: 6, moneyGained: 2, stoppedForDecision: false });
  });

  it("pauses offline catch-up at a merchant card and resumes the saved remainder once", () => {
    const initial = createGame("jura");
    const returned = advanceGameTime(initial, GAME_DAY_MS * 5, true);
    const blocked = advanceGameTime(returned, GAME_DAY_MS, true);
    const resolved = resolveMerchantCard(returned, "buy-supplies");

    expect(returned.day).toBe(4);
    expect(returned.pendingDecision?.kind).toBe("merchant");
    expect(returned.pendingOfflineMs).toBe(GAME_DAY_MS * 2);
    expect(returned.offlineReport).toMatchObject({ days: 3, stoppedForDecision: true });
    expect(blocked).toBe(returned);
    expect(resolved.day).toBe(6);
    expect(resolved.pendingDecision).toBeNull();
    expect(resolved.resources.money).toBe(initial.resources.money - 12 + 5);
    expect(resolved.resources.stone).toBe(initial.resources.stone + 4);
    expect(resolved.offlineReport).toMatchObject({ days: 5, foodGained: 30, timberGained: 15, moneyGained: 5, stoppedForDecision: true });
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

  it("keeps building card output aligned with workers and upgrades", () => {
    const initial = createGame("jura");
    const lodge = initial.buildings.find((building) => building.id === "lodge");
    const upgraded = upgradeBuilding(initial, "lodge");
    const upgradedLodge = upgraded.buildings.find((building) => building.id === "lodge");
    const unstaffed = { ...initial.buildings[1], workers: 0 };

    expect(lodge && buildingOutput(lodge)).toBe("+6 food / day");
    expect(unstaffed && buildingOutput(unstaffed)).toBe("+0 food / day");
    expect(upgradedLodge?.level).toBe(2);
    expect(upgradedLodge && buildingOutput(upgradedLodge)).toBe("+12 food / day");
    expect(upgraded.resources.timber).toBe(initial.resources.timber - 18);
    expect(upgraded.resources.stone).toBe(initial.resources.stone - 8);
  });

  it("does not produce from an unstaffed building", () => {
    const initial = createGame("jura");
    const withoutWorkshopStaff = { ...initial, buildings: initial.buildings.map((building) => building.id === "workshop" ? { ...building, workers: 0 } : building) };
    const advanced = advanceGameTime(withoutWorkshopStaff, GAME_DAY_MS);

    expect(advanced.resources.timber).toBe(initial.resources.timber);
  });

  it("reveals a newly scouted place after travel", () => {
    const initial = createGame("jura");
    const unknownPlace = WORLD_PLACES.find((place) => !initial.discoveredPlaceIds.includes(place.id));
    expect(unknownPlace).toBeTruthy();
    const next = travelTo(initial, unknownPlace!.id);

    expect(next.currentLocationId).toBe(unknownPlace!.id);
    expect(next.waypointId).toBeNull();
    expect(next.discoveredPlaceIds).toContain(unknownPlace!.id);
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

  it("starts a personal encounter where skills deal damage and the beast counters", () => {
    const started = beginEncounter(createGame("jura"));
    const initialEnemyHealth = started.encounter?.health ?? 0;
    const fought = applyEncounterSkill(started, "spark-bolt");

    expect(fought.encounter?.health).toBeLessThan(initialEnemyHealth);
    expect(fought.player.health).toBeLessThan(started.player.health);
    expect(fought.encounter?.result).toBe("active");
    expect(fought.skillCooldowns["spark-bolt"]).toBeGreaterThan(0);
    expect(applyEncounterSkill(fought, "spark-bolt")).toBe(fought);
  });

  it("keeps unique skills rare, usable, and unavailable to characters who did not roll one", () => {
    const initial = createGame("jura");
    const adapted = { ...initial, player: { ...initial.player, uniqueSkills: ["Unusual Adaptation"] }, skillMastery: { ...initial.skillMastery, "unusual-adaptation": 1 } };
    const encounter = beginEncounter(adapted);
    const used = applyEncounterSkill(encounter, "unusual-adaptation");
    const withoutUnique = beginEncounter(initial);

    expect(used.encounter?.health).toBeLessThan(encounter.encounter?.health ?? 0);
    expect(applyEncounterSkill(withoutUnique, "unusual-adaptation")).toBe(withoutUnique);
    expect(castSkill(initial, "unusual-adaptation")).toBe(initial);
  });

  it("returns a defeated player with a memory fragment while retaining the colony", () => {
    const initial = createGame("jura");
    const nearDeath = { ...initial, player: { ...initial.player, health: 4 } };
    const started = beginEncounter(nearDeath);
    const defeated = applyEncounterSkill(started, "forest-sense");

    expect(defeated.encounter?.result).toBe("defeat");
    expect(defeated.player.memoryFragments).toBe(1);
    expect(defeated.player.deaths).toBe(1);
    expect(defeated.player.health).toBeGreaterThan(0);
    expect(defeated.buildings).toEqual(initial.buildings);
    expect(defeated.currentLocationId).toBe("tempest");
    expect(defeated.selected).toEqual({ kind: "place", id: "tempest" });
    expect(defeated.resources.money).toBeLessThan(initial.resources.money);
  });

  it("withdraws from an active encounter without leaving hidden combat running", () => {
    const active = beginEncounter(createGame("jura"));
    const regrouped = withdrawEncounter(active);

    expect(regrouped.encounter).toBeNull();
    expect(regrouped.lastEvent).toContain("withdrew");
  });

  it("pauses a campaign objective card and resolves timeout using doctrine and profile", () => {
    const started = startCampaignBattle(createGame("jura"), "Screen the road");
    let timedOut = started;
    for (let second = 0; second < 10; second += 1) timedOut = tickCampaignCard(timedOut);

    expect(started.battle?.status).toBe("active");
    expect(started.battle?.currentObjective?.remainingSeconds).toBe(10);
    expect(timedOut.battle?.round).toBe(2);
    expect(timedOut.battle?.log.some((line) => line.includes("No order arrived in time"))).toBe(true);
    expect(timedOut.battle?.currentObjective?.remainingSeconds).toBe(10);
  });

  it("supports adjustable and disabled objective timers", () => {
    const longer = startCampaignBattle(createGame("jura"), "Hold ground", 30);
    let nearlyTimed = longer;
    for (let second = 0; second < 29; second += 1) nearlyTimed = tickCampaignCard(nearlyTimed);
    const timedOut = tickCampaignCard(nearlyTimed);
    const untimed = startCampaignBattle(createGame("jura"), "Hold ground", null);

    expect(nearlyTimed.battle?.currentObjective?.remainingSeconds).toBe(1);
    expect(timedOut.battle?.round).toBe(2);
    expect(timedOut.battle?.currentObjective?.remainingSeconds).toBe(30);
    expect(untimed.battle?.currentObjective?.remainingSeconds).toBeNull();
    expect(tickCampaignCard(untimed)).toBe(untimed);
  });

  it("preserves no-timer battle settings across save normalization and later rounds", () => {
    const started = normalizeGameState(startCampaignBattle(createGame("jura"), "Hold ground", null));
    const nextRound = resolveCampaignOrder(started, "hold");

    expect(started.battle?.timerSeconds).toBeNull();
    expect(nextRound.battle?.timerSeconds).toBeNull();
    expect(nextRound.battle?.currentObjective?.remainingSeconds).toBeNull();
  });

  it("finishes the small skirmish after three objective cards", () => {
    let battle = startCampaignBattle(createGame("jura"), "Hold ground");
    for (let round = 0; round < 3; round += 1) battle = resolveCampaignOrder(battle, "hold");

    expect(battle.battle?.status).not.toBe("active");
    expect(battle.battle?.currentObjective).toBeNull();
    expect(battle.paused).toBe(true);
  });
});
