import Dexie, { type EntityTable } from "dexie";
import type { GameState } from "../domain/game";

export interface SaveRecord {
  id: string;
  updatedAt: number;
  state: GameState;
}

export const SAVE_SLOT_IDS = ["slot-1", "slot-2", "slot-3"] as const;
export type SaveSlotId = (typeof SAVE_SLOT_IDS)[number];

export const isSaveSlotId = (value: string): value is SaveSlotId => SAVE_SLOT_IDS.some((slotId) => slotId === value);

class TempestDatabase extends Dexie {
  saves!: EntityTable<SaveRecord, "id">;

  constructor() {
    super("tempest-colony");
    this.version(1).stores({ saves: "id, updatedAt" });
  }
}

export const database = new TempestDatabase();

export async function readSave(slotId: SaveSlotId = "slot-1"): Promise<SaveRecord | undefined> {
  const slotSave = await database.saves.get(slotId);
  if (slotSave || slotId !== "slot-1") return slotSave;
  return database.saves.get("main");
}

export async function writeSave(state: GameState, slotId: SaveSlotId = "slot-1"): Promise<void> {
  await database.saves.put({ id: slotId, updatedAt: Date.now(), state });
}

export async function deleteSave(slotId: SaveSlotId = "slot-1"): Promise<void> {
  await database.saves.delete(slotId);
}

export async function listSaveSlots(): Promise<Array<SaveRecord | undefined>> {
  return Promise.all(SAVE_SLOT_IDS.map((slotId) => database.saves.get(slotId)));
}
