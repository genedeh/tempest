import { describe, expect, it } from "vitest";
import { createGame } from "../domain/game";
import { decodeSaveFile, encodeSaveFile } from "./saveFile";

describe("local save files", () => {
  it("round trips the complete world state", () => {
    const state = createGame("sarion", ["protect", "understand", "build"]);
    expect(decodeSaveFile(encodeSaveFile(state))).toEqual(state);
  });

  it("rejects non-Tempest and malformed save files without changing a world", () => {
    expect(() => decodeSaveFile("not json")).toThrow("valid JSON");
    expect(() => decodeSaveFile(JSON.stringify({ format: "other", schemaVersion: 1, state: {} }))).toThrow("not a Tempest");
  });
});
