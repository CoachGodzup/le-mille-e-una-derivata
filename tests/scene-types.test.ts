/**
 * Values that must not compile: `tsc` fails here if one day one of them does.
 * At run time there is little to check, the compiler is the test.
 */
import { describe, expect, it } from "vitest";
import { musicFor } from "../game/audio/tracks";
import type { Destination } from "../game/campaign/navigation";
import type { LineMoment } from "../game/types/campaign";
import type { SceneDefinition, SceneKind, SceneName } from "../game/types/scene";

type Court = SceneDefinition<SceneKind<"court">>;

const draw = (): string => "<path/>";
const place = { x: 0, y: 0, scale: 1 };

describe("a room and its mechanisms", () => {
  it("needs a drawing, and so a layer, for each one", () => {
    const whole: Court["artwork"] = { gate: draw, sigil: draw, step: draw, gnomon: draw };
    // @ts-expect-error The gnomon has no drawing.
    const missing: Court["artwork"] = { gate: draw, sigil: draw, step: draw };
    // @ts-expect-error `gnomn` is misspelt.
    const misspelt: Court["artwork"] = { gate: draw, sigil: draw, step: draw, gnomn: draw };
    expect([whole, missing, misspelt].map((art) => Object.keys(art).length)).toEqual([4, 3, 4]);
  });

  it("needs a place and an icon for each one", () => {
    // @ts-expect-error The gnomon has no place.
    const places: Court["layouts"]["portrait"]["places"] = {
      gate: place,
      sigil: place,
      step: place,
    };
    // @ts-expect-error The gate has no icon.
    const icons: Court["icons"] = { sigil: "", step: "", gnomon: "" };
    expect([places, icons].map((record) => Object.keys(record).length)).toEqual([3, 3]);
  });

  it("belongs to one scene only", () => {
    const kitchen = {} as SceneDefinition<SceneKind<"kitchen">>;
    // @ts-expect-error The kitchen is not the court.
    const court: Court = kitchen;
    // @ts-expect-error There is no such scene.
    const scene: SceneName = "attic";
    expect([court, scene]).toEqual([kitchen, "attic"]);
  });
});

describe("the closed sets of the campaign", () => {
  it("a line speaks at a known moment", () => {
    const moments: LineMoment[] = ["welcome", "complete", "progress:2", "solved:c0-r1"];
    // @ts-expect-error `progress` wants a number.
    const progress: LineMoment = "progress:two";
    // @ts-expect-error The moment is called `welcome`.
    const start: LineMoment = "welcom";
    expect(moments).not.toContain(progress);
    expect(moments).not.toContain(start);
  });

  it("the slug of a room is neither its id nor its theme", () => {
    // @ts-expect-error `c4` is the id of the tower, whose slug is `torre`.
    const byId: Destination = { to: "room", slug: "c4" };
    expect(byId.to).toBe("room");
    const files = new Map([["officina", "officina.mp3"]]);
    expect(musicFor("torre", "officina", files)).toBe("officina.mp3");
    // @ts-expect-error Slug and theme are swapped.
    expect(musicFor("officina", "torre", files)).toBe("officina.mp3");
  });
});
