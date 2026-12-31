import { describe, expect, it } from "vitest";
import type { DuelSettings } from "../fighter/duel";
import { DUEL_AFTER, duelThemes, themesSeen } from "../fighter/themes";
import { DEFAULT_SESSION, parseSession } from "../game/config/session";

describe("Impostazioni della sessione del docente", () => {
  it("senza sessione vale il gioco di oggi: duello acceso, normale, quarantacinque secondi", () => {
    expect(parseSession(null)).toEqual(DEFAULT_SESSION);
    expect(DEFAULT_SESSION.duel).toEqual({ enabled: true, level: "normale", seconds: 45 });
  });

  it("legge il duello scelto dal docente", () => {
    const settings = parseSession({
      duello: { attivo: false, livello: "facile", secondi: 30 },
      temi: ["monomi"],
    });
    expect(settings.duel).toEqual({ enabled: false, level: "facile", seconds: 30 });
    expect(settings.themes).toEqual(["monomi"]);
  });

  it("un valore sconosciuto torna al predefinito", () => {
    const settings = parseSession({ duello: { attivo: "sì", livello: "estremo", secondi: 7 } });
    expect(settings.duel).toEqual(DEFAULT_SESSION.duel);
  });

  it("a level that is only the name of an object's method is not a level", () => {
    for (const livello of ["constructor", "toString", "__proto__"]) {
      expect(parseSession({ duello: { livello } }).duel.level).toBe("normale");
    }
  });

  it("drops the unknown themes and keeps the known ones", () => {
    const themes = (temi: unknown) => parseSession({ temi }).themes;
    expect(themes(["monomi", "integrali", 3, null, "catena"])).toEqual(["monomi", "catena"]);
  });

  it("an empty list of themes unlocks none, a missing one unlocks them all", () => {
    const themes = (temi: unknown) => parseSession({ temi }).themes;
    expect(themes([])).toEqual([]);
    expect(themes(["integrali"])).toEqual([]);
    for (const temi of [undefined, null, "monomi", {}]) expect(themes(temi)).toBeNull();
    // With no theme unlocked the duel falls back to monomials.
    const seen = themesSeen(DUEL_AFTER);
    expect(duelThemes(seen, themes([]))).toEqual(["monomi"]);
    expect(duelThemes(seen, null).length).toBeGreaterThan(1);
  });

  it("reads anything that is not an object as no session", () => {
    for (const raw of [undefined, "x", 3, [], { duello: null }, { duello: "x" }]) {
      expect(parseSession(raw)).toEqual(DEFAULT_SESSION);
    }
  });

  it("a duration outside the list does not compile", () => {
    // @ts-expect-error The teacher chooses among 20, 30 and 45 seconds.
    const settings: DuelSettings = { level: "facile", seconds: 25 };
    expect(settings.seconds).toBe(25);
  });
});
