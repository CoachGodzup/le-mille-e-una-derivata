import { describe, expect, it } from "vitest";
import { isAppleTouch } from "../game/scene/device";

const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15";

describe("isAppleTouch", () => {
  it.each([
    ["iPhone", "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", 5, true],
    ["iPad that says it is a Mac", MAC, 5, true],
    ["Mac", MAC, 0, false],
    ["Firefox on Android", "Mozilla/5.0 (Android 15; Mobile; rv:140.0) Firefox/140.0", 5, false],
  ])("%s", (_name, userAgent, maxTouchPoints, expected) => {
    expect(isAppleTouch({ userAgent, maxTouchPoints })).toBe(expected);
  });
});
