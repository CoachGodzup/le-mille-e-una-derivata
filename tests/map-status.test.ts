import { describe, expect, it } from "vitest";
import { mapStatus } from "../game/ui/map-status";
import { t } from "../shared/i18n";

describe("a chapter on the map", () => {
  it("is completed before anything else", () => {
    const completed = { symbol: "★", note: t("map.completed") };
    expect(mapStatus({ complete: true, current: false, open: true })).toEqual(completed);
    expect(mapStatus({ complete: true, current: true, open: false })).toEqual(completed);
  });

  it("is the one the player is in, even if it is still closed", () => {
    expect(mapStatus({ complete: false, current: true, open: true })).toEqual({
      symbol: "●",
      note: "",
    });
    expect(mapStatus({ complete: false, current: true, open: false })).toEqual({
      symbol: "●",
      note: t("map.closed"),
    });
  });

  it("otherwise is open or closed", () => {
    expect(mapStatus({ complete: false, current: false, open: true })).toEqual({
      symbol: "›",
      note: "",
    });
    expect(mapStatus({ complete: false, current: false, open: false })).toEqual({
      symbol: "🔒",
      note: t("map.closed"),
    });
  });
});
