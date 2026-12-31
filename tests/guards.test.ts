import { describe, expect, it } from "vitest";
import { countFrom, isFiniteNumber, isObject, isOneOf } from "../shared/guards";

describe("guards for data from outside", () => {
  it("isObject accepts objects with named fields only", () => {
    expect(isObject({})).toBe(true);
    expect(isObject({ version: 1 })).toBe(true);
    for (const value of [null, undefined, [], ["a"], "text", 3, true]) {
      expect(isObject(value), JSON.stringify(value)).toBe(false);
    }
  });

  it("isFiniteNumber refuses what is not a real number", () => {
    expect([0, -2, 1.5].every(isFiniteNumber)).toBe(true);
    expect([Number.NaN, Infinity, "3", null, undefined].some(isFiniteNumber)).toBe(false);
  });

  it("countFrom is whole and never negative, zero for anything else", () => {
    expect([3, 2.9, 0].map(countFrom)).toEqual([3, 2, 0]);
    expect([-1, Number.NaN, Infinity, "3", null, undefined, {}].map(countFrom)).toEqual(
      Array<number>(7).fill(0),
    );
  });

  it("isOneOf accepts the values of the list, with the same type", () => {
    const isLevel = isOneOf(["easy", "hard"] as const);
    expect(["easy", "hard"].every(isLevel)).toBe(true);
    // `constructor` is a name every object has: the old check with `in` took it.
    expect(["medium", "constructor", "", null, undefined, 0, {}].some(isLevel)).toBe(false);
    const isSeconds = isOneOf([20, 30]);
    expect(isSeconds(20)).toBe(true);
    expect(isSeconds("20")).toBe(false);
  });

  it("isOneOf narrows to the union of the list", () => {
    const isLevel = isOneOf(["easy", "hard"] as const);
    const chosen: unknown = "easy";
    if (!isLevel(chosen)) throw new Error("`easy` is in the list");
    const level: "easy" | "hard" = chosen;
    // @ts-expect-error "medium" is not in the list, so the guard cannot promise it.
    const other: "medium" = chosen;
    expect([level, other]).toEqual(["easy", "easy"]);
  });
});
