import { normalizeGameState, type GameState } from "../domain/game";
import { SEEDS } from "../domain/world";

const SAVE_FORMAT = "tempest-colony-save";
const SAVE_SCHEMA_VERSION = 1;

export function encodeSaveFile(state: GameState): string {
  return JSON.stringify({ format: SAVE_FORMAT, schemaVersion: SAVE_SCHEMA_VERSION, exportedAt: new Date().toISOString(), state }, null, 2);
}

export function decodeSaveFile(serialized: string): GameState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    throw new Error("This file is not valid JSON.");
  }
  if (!parsed || typeof parsed !== "object") throw new Error("This file does not contain a Tempest save.");
  const candidate = parsed as { format?: unknown; schemaVersion?: unknown; state?: unknown };
  if (candidate.format !== SAVE_FORMAT) throw new Error("This file is not a Tempest Colony save.");
  if (candidate.schemaVersion !== SAVE_SCHEMA_VERSION) throw new Error("This save uses a version this build cannot read.");
  if (!candidate.state || typeof candidate.state !== "object") throw new Error("The Tempest save is missing its world state.");
  const state = candidate.state as GameState;
  if (!SEEDS.some((seed) => seed.id === state.seedId)) throw new Error("The save has an unknown world seed.");
  if (!Array.isArray(state.buildings) || !Array.isArray(state.npcs) || typeof state.resources !== "object") throw new Error("The save is missing required colony data.");
  return normalizeGameState(state);
}
