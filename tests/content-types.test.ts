/**
 * The types of the contents are promises: the compiler reads the strings of a
 * `.json` as `string`, so `game/game.ts` and `fighter/exercises.ts` cast them.
 * Here the real files are checked against the lists those types come from.
 */
import { describe, expect, it } from "vitest";
import campaign from "../content/campaign.json";
import fighter from "../content/fighter.json";
import enCatalog from "../content/locales/en.json";
import itCatalog from "../content/locales/it.json";
import { DIFFICULTIES, THEMES } from "../fighter/config";
import { PLAYED_OUTCOMES } from "../fighter/duel";
import { BOSS_FAMILY, FAMILIES, STEP_KEYS, type Exercise, type Step } from "../fighter/exercises";
import {
  LESSONS,
  PAGE_MOMENTS,
  ROOM_IDS,
  ROOM_SLUGS,
  ROOM_THEMES,
  SHARED_AMBIENTS,
  type Mechanism,
  type Room,
  type RoomCopy,
  type RoomLine,
} from "../game/types/campaign";
import { SPEAKERS } from "../game/types/dialogue";
import { PLAIN_KINDS, SCENE_KINDS } from "../game/types/scene";
import { isObject, isOneOf } from "../shared/guards";
import { LANGS, localizeCampaign } from "../shared/i18n";

const kindsOf = new Map<string, readonly string[]>([
  ...Object.entries(SCENE_KINDS),
  ["plain", PLAIN_KINDS],
]);

/** A value of the file before the check: the fields of `T`, with any content. */
type Unchecked<T> = Partial<Record<keyof T, unknown>>;

/** The fields of `fields` that `value` does not hold with that type. */
const wrong = (value: object, fields: readonly string[], type: "string" | "number"): string[] =>
  fields.filter((field) => typeof (value as Record<string, unknown>)[field] !== type);

const ROOM_TEXT = ["name", "hour", "intro", "outro"] satisfies (keyof Room)[];
const COPY_TEXT = [
  "eyebrow",
  "welcomeTitle",
  "enter",
  "completeState",
  "completionEyebrow",
  "completionTitle",
  "admire",
  "resetToast",
  "exitUnlocked",
] satisfies (keyof RoomCopy)[];
const MECHANISM_TEXT = [
  "id",
  "name",
  "icon",
  "functionDisplay",
  "functionSympy",
  "functionLatex",
  "derivativeSympy",
  "prompt",
  "rule",
] satisfies (keyof Mechanism)[];
const MECHANISM_NUMBERS = ["difficulty", "targetSeconds"] satisfies (keyof Mechanism)[];

describe.each(LANGS)("campaign.json, in %s", (lang) => {
  const { rooms } = localizeCampaign(campaign, lang);

  it("has the rooms of the lists, in the same order", () => {
    expect(rooms.map((room) => room.id)).toEqual(ROOM_IDS);
    expect(rooms.map((room) => room.slug)).toEqual(ROOM_SLUGS);
    // No scene and no theme of the lists is left without a room.
    expect(new Set(rooms.map((room) => room.scene))).toEqual(new Set(Object.keys(SCENE_KINDS)));
    expect(new Set(rooms.map((room) => room.theme))).toEqual(new Set(ROOM_THEMES));
  });

  it.each(rooms.map((room) => [room.slug, room] as const))("types the room %s", (_slug, room) => {
    if (room.ambient !== undefined) expect(SHARED_AMBIENTS).toContain(room.ambient);
    if (room.pageAt !== undefined) expect(PAGE_MOMENTS).toContain(room.pageAt);
    expect(wrong(room, ROOM_TEXT, "string")).toEqual([]);
    expect(wrong(room, ["number"], "number")).toEqual([]);
    expect(wrong(room.copy, COPY_TEXT, "string")).toEqual([]);
  });

  it("gives every scene the mechanisms it draws, each one once", () => {
    for (const room of rooms) {
      const secret = room.mechanisms.filter((mechanism) => mechanism.secret);
      const shown = room.mechanisms.filter((mechanism) => !mechanism.secret);
      expect(
        shown.map((mechanism) => mechanism.kind),
        room.slug,
      ).toEqual(kindsOf.get(room.scene));
      for (const mechanism of secret) expect(mechanism.kind, mechanism.id).toBe("secret");
    }
  });

  it("types every mechanism", () => {
    for (const mechanism of rooms.flatMap((room) => room.mechanisms)) {
      expect(wrong(mechanism, MECHANISM_TEXT, "string"), mechanism.id).toEqual([]);
      expect(wrong(mechanism, MECHANISM_NUMBERS, "number"), mechanism.id).toEqual([]);
      expect(mechanism.hints.every((hint) => typeof hint === "string")).toBe(true);
      const { lesson }: Unchecked<Mechanism> = mechanism;
      if (lesson !== undefined) expect(LESSONS).toContain(lesson);
    }
  });

  it("makes the characters speak at a moment that comes", () => {
    for (const room of rooms) {
      const shown = room.mechanisms.filter((mechanism) => !mechanism.secret);
      const moments = [
        "welcome",
        "complete",
        ...shown.map((mechanism) => `solved:${mechanism.id}`),
        // With the last mechanism the room is complete: another dialogue speaks.
        ...shown.slice(1).map((_, i) => `progress:${i + 1}`),
      ];
      const lines: Unchecked<RoomLine>[] = room.lines;
      for (const line of lines) {
        expect(SPEAKERS, room.slug).toContain(line.who);
        expect(moments, room.slug).toContain(line.when);
        expect(typeof line.text).toBe("string");
        if (line.duel !== undefined) expect(PLAYED_OUTCOMES).toContain(line.duel);
        if (line.revealed !== undefined) expect(line.who).toBe("voce");
      }
    }
  });
});

describe.each([
  ["it", itCatalog],
  ["en", enCatalog],
] as const)("dialogues of locales/%s.json", (_lang, catalog) => {
  it("have a known speaker for every line", () => {
    const lines = [...catalog.story.arrival.lines, ...Object.values(catalog.duel.lines).flat()];
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(SPEAKERS).toContain(line.who);
      expect(typeof line.text).toBe("string");
    }
  });
});

describe("fighter.json", () => {
  const EXERCISE_TEXT = [
    "id",
    "expression",
    "latex",
    "derivative",
    "derivativeLatex",
  ] satisfies (keyof Exercise)[];
  const STEP_TEXT = ["label", "ascii", "latex"] satisfies (keyof Step)[];
  const isStepKey = isOneOf(STEP_KEYS);

  it("types every exercise", () => {
    for (const exercise of fighter.exercises) {
      expect(wrong(exercise, EXERCISE_TEXT, "string"), exercise.id).toEqual([]);
      expect(wrong(exercise, ["basePoints"], "number"), exercise.id).toEqual([]);
      expect([...FAMILIES, BOSS_FAMILY], exercise.id).toContain(exercise.primaryFamily);
      expect(DIFFICULTIES, exercise.id).toContain(exercise.difficulty);
      expect(THEMES, exercise.id).toContain(exercise.theme);
      for (const flag of [exercise.monomial, exercise.demo, exercise.duel]) {
        expect(typeof flag, exercise.id).toBe("boolean");
      }
    }
  });

  it("types every step", () => {
    for (const { id, steps } of fighter.exercises) {
      for (const [key, step] of Object.entries<unknown>(steps)) {
        expect(isStepKey(key), `${id}.${key}`).toBe(true);
        if (!isObject(step)) throw new Error(`${id}.${key} is not a step`);
        expect(wrong(step, STEP_TEXT, "string"), `${id}.${key}`).toEqual([]);
        expect(step.prefill === null || typeof step.prefill === "string", id).toBe(true);
      }
    }
  });
});
