import Dexie, { type EntityTable } from "dexie";
import type { GameState } from "../domain/game";

export interface SaveRecord {
  id: string;
  updatedAt: number;
  state: GameState;
}

class TempestDatabase extends Dexie {
  saves!: EntityTable<SaveRecord, "id">;

  constructor() {
    super("tempest-colony");
    this.version(1).stores({ saves: "id, updatedAt" });
  }
}

export const database = new TempestDatabase();

export async function readSave(): Promise<SaveRecord | undefined> {
  return database.saves.get("main");
}

export async function writeSave(state: GameState): Promise<void> {
  await database.saves.put({ id: "main", updatedAt: Date.now(), state });
}

export async function deleteSave(): Promise<void> {
  await database.saves.delete("main");
}
