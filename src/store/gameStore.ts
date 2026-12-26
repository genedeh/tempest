import { create } from "zustand";
import {
  addBuilding,
  advanceGameTime,
  createGame,
  reduceCooldowns,
  talkToNpc,
  travelTo,
  castSkill as castSkillAction,
  type EntityRef,
  type GameState,
  type ViewMode,
} from "../domain/game";
import type { SeedId } from "../domain/world";
import { readSave, writeSave } from "../storage/database";

interface GameStore {
  state: GameState | null;
  loading: boolean;
  saveError: string | null;
  load: () => Promise<void>;
  start: (seedId: SeedId) => void;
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
  assignWorker: (buildingId: string) => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  state: null,
  loading: true,
  saveError: null,
  load: async () => {
    try {
      const record = await readSave();
      if (record) {
        const elapsed = Math.max(0, Date.now() - record.updatedAt);
        const offlineState = record.state.paused ? record.state : advanceGameTime(record.state, elapsed, true);
        set({ state: offlineState, loading: false });
        if (offlineState !== record.state) await writeSave(offlineState);
      } else {
        set({ loading: false });
      }
    } catch {
      set({ loading: false, saveError: "Local save data could not be opened. Start a new world or reload the page." });
    }
  },
  start: (seedId) => {
    const state = createGame(seedId);
    set({ state, saveError: null });
    void writeSave(state).catch(() => set({ saveError: "The world started, but the local save could not be written." }));
  },
  save: async () => {
    const state = get().state;
    if (!state) return;
    try {
      await writeSave(state);
      set({ saveError: null });
    } catch {
      set({ saveError: "Save failed. Your current session is still running; try again before leaving." });
    }
  },
  advance: (elapsedMs, deterministic = false) => {
    const state = get().state;
    if (!state || state.paused) return;
    set({ state: reduceCooldowns(advanceGameTime(state, elapsedMs, false), elapsedMs / 1000) });
    if (deterministic) void get().save();
  },
  togglePause: () => {
    const state = get().state;
    if (!state) return;
    const next = { ...state, paused: !state.paused };
    set({ state: next });
    void writeSave(next);
  },
  setView: (viewMode) => set((store) => ({ state: store.state ? { ...store.state, viewMode } : null })),
  select: (selected) => set((store) => ({ state: store.state ? { ...store.state, selected } : null })),
  setWaypoint: (waypointId) => set((store) => ({ state: store.state ? { ...store.state, waypointId } : null })),
  travel: (placeId) => {
    const state = get().state;
    if (!state) return;
    const next = travelTo(state, placeId);
    set({ state: next });
    void writeSave(next);
  },
  build: (templateId) => {
    const state = get().state;
    if (!state) return;
    const next = addBuilding(state, templateId);
    set({ state: next });
    if (next !== state) void writeSave(next);
  },
  talk: (npcId) => {
    const state = get().state;
    if (!state) return;
    const next = talkToNpc(state, npcId);
    set({ state: next });
    void writeSave(next);
  },
  castSkill: (skillId) => {
    const state = get().state;
    if (!state) return;
    const next = castSkillAction(state, skillId);
    set({ state: next });
    if (next !== state) void writeSave(next);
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
    void writeSave(next);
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
    void writeSave(next);
  },
}));
