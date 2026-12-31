/**
 * Checks for data that comes from outside: a save, the network, the address.
 * It enters as `unknown` and leaves with a precise type.
 */

/** An object with named fields: not `null`, not a list. */
export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** A real number: not `NaN`, not infinite, not a numeric string. */
export const isFiniteNumber = (value: unknown): value is number => Number.isFinite(value);

/** A count from a save, whole and never negative: anything else is zero. */
export const countFrom = (value: unknown): number =>
  isFiniteNumber(value) ? Math.max(0, Math.floor(value)) : 0;

/**
 * The guard of a union written as a list: `isOneOf(LEVELS)` accepts only the
 * values of the list, not the names every object has (`"constructor" in …`).
 */
export const isOneOf =
  <T extends string | number>(list: readonly T[]): ((value: unknown) => value is T) =>
  (value): value is T =>
    list.some((item) => item === value);
