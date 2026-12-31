import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SESSION, saveSession } from "../game/config/session";
import { forceDuelOutcome } from "../game/duel/record";
import { duelOutcome, linesFor, rememberedOutcome } from "../game/story/lines";
import type { RoomLine } from "../game/types/campaign";
import { useMemoryStorage } from "./memory-storage";

const line = (text: string, rest: Partial<RoomLine> = {}): RoomLine => ({
  who: "custode",
  when: "welcome",
  text,
  ...rest,
});
const texts = (lines: RoomLine[]): string[] => lines.map(({ text }) => text);

describe("how the characters remember the duel", () => {
  it("a victory is a victory", () => {
    expect(rememberedOutcome(true, "vinto")).toBe("vinto");
  });

  it("skipping it counts as losing it", () => {
    expect(rememberedOutcome(true, "perso")).toBe("perso");
    expect(rememberedOutcome(true, "saltato")).toBe("perso");
  });

  it("nobody speaks of a duel never played, or switched off by the teacher", () => {
    expect(rememberedOutcome(true, undefined)).toBeUndefined();
    expect(rememberedOutcome(false, "vinto")).toBeUndefined();
  });
});

describe("the outcome of the saved duel", () => {
  beforeEach(() => {
    useMemoryStorage();
    vi.stubGlobal("window", { location: { search: "" } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("comes from the save and from the choice of the teacher", () => {
    expect(duelOutcome()).toBeUndefined();
    forceDuelOutcome("vinto");
    expect(duelOutcome()).toBe("vinto");
    saveSession({ ...DEFAULT_SESSION, duel: { ...DEFAULT_SESSION.duel, enabled: false } });
    expect(duelOutcome()).toBeUndefined();
  });
});

describe("the lines of a room", () => {
  const room = {
    lines: [
      line("hello"),
      line("you won", { duel: "vinto" }),
      line("you lost", { duel: "perso" }),
      line("one done", { when: "progress:1" }),
      line("all done", { when: "complete" }),
    ],
  };

  it("are those of the moment, in the order they are written", () => {
    expect(texts(linesFor(room, "progress:1", undefined))).toEqual(["one done"]);
    expect(texts(linesFor(room, "complete", undefined))).toEqual(["all done"]);
    expect(linesFor(room, "progress:2", undefined)).toEqual([]);
  });

  it("mention only the outcome that happened", () => {
    expect(texts(linesFor(room, "welcome", "vinto"))).toEqual(["hello", "you won"]);
    expect(texts(linesFor(room, "welcome", "perso"))).toEqual(["hello", "you lost"]);
    expect(texts(linesFor(room, "welcome", undefined))).toEqual(["hello"]);
  });

  it("may be missing", () => {
    expect(linesFor({}, "welcome", "vinto")).toEqual([]);
  });
});
