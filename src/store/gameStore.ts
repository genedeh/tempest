import { create } from "zustand";
import {
  addBuilding,
  upgradeBuilding,
  advanceGameTime,
  beginEncounter,
  createGame,
  clearEncounter,
  clearOfflineReport as clearOfflineReportAction,
  withdrawEncounter as withdrawEncounterAction,
  reduceCooldowns,
  normalizeGameState,
  talkToNpc,
  travelTo,
  castSkill as castSkillAction,
  applyEncounterSkill,
  type EntityRef,
  type GameState,
  type ViewMode,
  resolveMerchantCard,
  startCampaignBattle as beginBattleAction,
  resolveCampaignOrder as resolveBattleOrderAction,
  tickCampaignCard as tickBattleAction,
  clearCampaignBattle as clearBattleAction,
  type BattleDoctrine,
  type BattleOrderId,
  type BattleTimerSeconds,
} from "../domain/game";
import type { RebirthIntentId } from "../domain/rebirth";
import type { SeedId } from "../domain/world";
import { isSaveSlotId, listSaveSlots, readSave, writeSave, type SaveRecord, type SaveSlotId } from "../storage/database";

const ACTIVE_SLOT_KEY = "tempest-active-save-slot";
function storedSlotId(): SaveSlotId {
  if (typeof localStorage === "undefined") return "slot-1";
  const value = localStorage.getItem(ACTIVE_SLOT_KEY);
  return value && isSaveSlotId(value) ? value : "slot-1";
}
function rememberSlotId(slotId: SaveSlotId) {
  if (typeof localStorage !== "undefined") localStorage.setItem(ACTIVE_SLOT_KEY, slotId);
}

interface GameStore {
  state: GameState | null;
  loading: boolean;
  saveError: string | null;
  activeSlotId: SaveSlotId;
  slotRecords: Array<SaveRecord | undefined>;
  load: () => Promise<void>;
  start: (seedId: SeedId, thoughts?: RebirthIntentId[]) => void;
  save: () => Promise<void>;
  advance: (elapsedMs: number, deterministic?: boolean) => void;
  togglePause: () => void;
  setView: (viewMode: ViewMode) => void;
  select: (selected: EntityRef | null) => void;
  setWaypoint: (placeId: string | null) => void;
  travel: (placeId: string) => void;
  build: (templateId: string) => void;
  talk: (npcId: string) => void;
  castSkill: (skillId: string) => void;
  repair: (buildingId: string) => void;
  upgrade: (buildingId: string) => void;
  assignWorker: (buildingId: string) => void;
  beginEncounter: () => void;
  fightSkill: (skillId: string) => void;
  clearEncounter: () => void;
  withdrawEncounter: () => void;
  resolveMerchantCard: (choice: "buy-supplies" | "sell-timber" | "decline") => void;
  clearOfflineReport: () => void;
  refreshSlots: () => Promise<void>;
  saveToSlot: (slotId: SaveSlotId) => Promise<void>;
  loadSlot: (slotId: SaveSlotId) => Promise<void>;
  importToSlot: (slotId: SaveSlotId, state: GameState) => Promise<void>;
  startBattle: (doctrine: BattleDoctrine, timerSeconds: BattleTimerSeconds) => void;
  orderBattle: (order: BattleOrderId) => void;
  tickBattle: () => void;
  clearBattle: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  state: null,
  loading: true,
  saveError: null,
  activeSlotId: storedSlotId(),
  slotRecords: [],
  load: async () => {
    try {
      const activeSlotId = get().activeSlotId;
      const record = await readSave(activeSlotId);
      if (record) {
        const loadedState = normalizeGameState(record.state);
        const elapsed = Math.max(0, Date.now() - record.updatedAt);
        const offlineState = loadedState.paused ? loadedState : advanceGameTime(loadedState, elapsed, true);
        set({ state: offlineState, loading: false });
        if (offlineState !== record.state || record.id !== activeSlotId) await writeSave(offlineState, activeSlotId);
      } else {
        set({ loading: false });
      }
      set({ slotRecords: await listSaveSlots() });
    } catch {
      set({ loading: false, saveError: "Local save data could not be opened. Start a new world or reload the page." });
    }
  },
  start: (seedId, thoughts) => {
    const state = createGame(seedId, thoughts);
    set({ state, saveError: null });
    void writeSave(state, get().activeSlotId).then(() => get().refreshSlots()).catch(() => set({ saveError: "The world started, but the local save could not be written." }));
  },
  save: async () => {
    const state = get().state;
    if (!state) return;
    try {
      await writeSave(state, get().activeSlotId);
      await get().refreshSlots();
      set({ saveError: null });
    } catch {
      set({ saveError: "Save failed. Your current session is still running; try again before leaving." });
    }
  },
  advance: (elapsedMs, deterministic = false) => {
    const state = get().state;
    if (!state || state.paused || state.pendingDecision) return;
    set({ state: reduceCooldowns(advanceGameTime(state, elapsedMs, false), elapsedMs / 1000) });
    if (deterministic) void get().save();
  },
  togglePause: () => {
    const state = get().state;
    if (!state) return;
    const next = { ...state, paused: !state.paused };
    set({ state: next });
    void writeSave(next, get().activeSlotId);
  },
  setView: (viewMode) => set((store) => ({ state: store.state ? { ...store.state, viewMode } : null })),
  select: (selected) => set((store) => ({ state: store.state ? { ...store.state, selected } : null })),
  setWaypoint: (waypointId) => set((store) => ({ state: store.state ? { ...store.state, waypointId } : null })),
  travel: (placeId) => {
    const state = get().state;
    if (!state) return;
    const next = travelTo(state, placeId);
    set({ state: next });
    void writeSave(next, get().activeSlotId);
  },
  build: (templateId) => {
    const state = get().state;
    if (!state) return;
    const next = addBuilding(state, templateId);
    set({ state: next });
    if (next !== state) void writeSave(next, get().activeSlotId);
  },
  talk: (npcId) => {
    const state = get().state;
    if (!state) return;
    const next = talkToNpc(state, npcId);
    set({ state: next });
    void writeSave(next, get().activeSlotId);
  },
  castSkill: (skillId) => {
    const state = get().state;
    if (!state) return;
    const next = castSkillAction(state, skillId);
    set({ state: next });
    if (next !== state) void writeSave(next, get().activeSlotId);
  },
  repair: (buildingId) => {
    const state = get().state;
    if (!state || state.resources.timber < 4) return;
    const next: GameState = {
      ...state,
      resources: { ...state.resources, timber: state.resources.timber - 4 },
      buildings: state.buildings.map((building) => building.id === buildingId ? { ...building, condition: Math.min(100, building.condition + 24) } : building),
      lastEvent: "Repairs complete. The building is in better condition.",
    };
    set({ state: next });
    void writeSave(next, get().activeSlotId);
  },
  upgrade: (buildingId) => {
    const state = get().state;
    if (!state) return;
    const next = upgradeBuilding(state, buildingId);
    set({ state: next });
    if (next !== state) void writeSave(next, get().activeSlotId);
  },
  assignWorker: (buildingId) => {
    const state = get().state;
    if (!state) return;
    const next: GameState = {
      ...state,
      buildings: state.buildings.map((building) => building.id === buildingId ? { ...building, workers: Math.min(building.capacity, building.workers + 1) } : building),
      lastEvent: "A worker has been assigned.",
    };
    set({ state: next });
    void writeSave(next, get().activeSlotId);
  },
  beginEncounter: () => {
    const state = get().state;
    if (!state) return;
    const next = beginEncounter(state);
    set({ state: next });
    if (next !== state) void writeSave(next, get().activeSlotId);
  },
  fightSkill: (skillId) => {
    const state = get().state;
    if (!state) return;
    const next = applyEncounterSkill(state, skillId);
    set({ state: next });
    if (next !== state) void writeSave(next, get().activeSlotId);
  },
  clearEncounter: () => {
    const state = get().state;
    if (!state) return;
    const next = clearEncounter(state);
    set({ state: next });
    if (next !== state) void writeSave(next, get().activeSlotId);
  },
  withdrawEncounter: () => {
    const state = get().state;
    if (!state) return;
    const next = withdrawEncounterAction(state);
    set({ state: next });
    if (next !== state) void writeSave(next, get().activeSlotId);
  },
  resolveMerchantCard: (choice) => {
    const state = get().state;
    if (!state) return;
    const next = resolveMerchantCard(state, choice);
    set({ state: next });
    if (next !== state) void writeSave(next, get().activeSlotId);
  },
  clearOfflineReport: () => {
    const state = get().state;
    if (!state) return;
    const next = clearOfflineReportAction(state);
    set({ state: next });
    if (next !== state) void writeSave(next, get().activeSlotId);
  },
  refreshSlots: async () => set({ slotRecords: await listSaveSlots() }),
  saveToSlot: async (slotId) => {
    const state = get().state;
    if (!state) return;
    try {
      await writeSave(state, slotId);
      rememberSlotId(slotId);
      set({ activeSlotId: slotId, saveError: null, slotRecords: await listSaveSlots() });
    } catch {
      set({ saveError: "Could not save to that local slot." });
    }
  },
  loadSlot: async (slotId) => {
    try {
      const record = await readSave(slotId);
      if (!record) return;
      const loaded = normalizeGameState(record.state);
      const elapsed = Math.max(0, Date.now() - record.updatedAt);
      const next = loaded.paused ? loaded : advanceGameTime(loaded, elapsed, true);
      rememberSlotId(slotId);
      set({ state: next, activeSlotId: slotId, saveError: null });
      if (next !== record.state || record.id !== slotId) await writeSave(next, slotId);
      await get().refreshSlots();
    } catch {
      set({ saveError: "That local save could not be loaded." });
    }
  },
  importToSlot: async (slotId, state) => {
    try {
      const normalized = normalizeGameState(state);
      await writeSave(normalized, slotId);
      rememberSlotId(slotId);
      set({ state: normalized, activeSlotId: slotId, saveError: null, loading: false, slotRecords: await listSaveSlots() });
    } catch {
      set({ saveError: "Import failed. The selected save slot was not changed." });
    }
  },
  startBattle: (doctrine, timerSeconds) => {
    const state = get().state;
    if (!state) return;
    const next = beginBattleAction(state, doctrine, timerSeconds);
    set({ state: next });
    if (next !== state) void writeSave(next, get().activeSlotId);
  },
  orderBattle: (order) => {
    const state = get().state;
    if (!state) return;
    const next = resolveBattleOrderAction(state, order);
    set({ state: next });
    if (next !== state) void writeSave(next, get().activeSlotId);
  },
  tickBattle: () => {
    const state = get().state;
    if (!state || state.paused || state.encounter?.result === "active") return;
    const next = tickBattleAction(state);
    if (next === state) return;
    set({ state: next });
    void writeSave(next, get().activeSlotId);
  },
  clearBattle: () => {
    const state = get().state;
    if (!state) return;
    const next = clearBattleAction(state);
    set({ state: next });
    if (next !== state) void writeSave(next, get().activeSlotId);
  },
}));
