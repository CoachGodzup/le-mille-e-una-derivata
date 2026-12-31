import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DUEL_AFTER } from "../fighter/themes";
import { DEFAULT_SESSION, saveSession } from "../game/config/session";
import {
  DUEL_KEY,
  duelDue,
  duelRecord,
  forceDuelOutcome,
  parseDuelRecord,
  resetDuel,
  saveOutcome,
  sealWon,
} from "../game/duel/record";
import { clearGame } from "../game/progress/reset";
import { useMemoryStorage } from "./memory-storage";

beforeEach(() => {
  useMemoryStorage();
  // Le impostazioni di sessione guardano anche `?duello=` nell'indirizzo.
  vi.stubGlobal("window", { location: { search: "" } });
});
afterEach(() => vi.unstubAllGlobals());

describe("l'esito salvato del duello", () => {
  it("parte dopo la sua sala, e solo la prima volta", () => {
    expect(duelDue("c1")).toBe(false);
    expect(duelDue(DUEL_AFTER)).toBe(true);
    saveOutcome("saltato");
    expect(duelDue(DUEL_AFTER)).toBe(false);
  });

  it("tiene l'esito migliore: una sconfitta non toglie il sigillo", () => {
    saveOutcome("perso", { correct: 1, maxCombo: 1 });
    expect(sealWon()).toBe(false);
    saveOutcome("vinto", { correct: 4, maxCombo: 4, winMs: 20_000 });
    const { record } = saveOutcome("perso", { correct: 2, maxCombo: 1 });
    expect(record).toMatchObject({ migliore: "vinto", tentativi: 3 });
    expect(sealWon()).toBe(true);
  });

  it("saltare non conta come tentativo e non tocca i record", () => {
    saveOutcome("vinto", { correct: 4, maxCombo: 4, winMs: 20_000 });
    const { record, improved } = saveOutcome("saltato");
    expect(record).toMatchObject({
      migliore: "vinto",
      tentativi: 1,
      meglio: { giuste: 4, serie: 4, vintoInMs: 20_000 },
    });
    expect(improved).toEqual({ correct: false, streak: false, time: false });
  });

  it("segnala i record battuti, mai al primo tentativo", () => {
    const first = saveOutcome("perso", { correct: 2, maxCombo: 2 });
    expect(first.improved).toEqual({ correct: false, streak: false, time: false });
    const second = saveOutcome("vinto", { correct: 5, maxCombo: 2, winMs: 30_000 });
    expect(second.improved).toEqual({ correct: true, streak: false, time: true });
    const slower = saveOutcome("vinto", { correct: 5, maxCombo: 3, winMs: 40_000 });
    expect(slower.improved).toEqual({ correct: false, streak: true, time: false });
    expect(slower.record.meglio).toEqual({ giuste: 5, serie: 3, vintoInMs: 30_000 });
  });

  it("a duello spento il Visir non sfida e il sigillo non conta", () => {
    saveOutcome("vinto", { correct: 4, maxCombo: 4, winMs: 20_000 });
    saveSession({ ...DEFAULT_SESSION, duel: { ...DEFAULT_SESSION.duel, enabled: false } });
    expect(sealWon()).toBe(false);
    resetDuel();
    expect(duelDue(DUEL_AFTER)).toBe(false);
  });

  it("l'anteprima forza un esito da zero; «Ricomincia» lo cancella", () => {
    saveOutcome("vinto", { correct: 4, maxCombo: 4, winMs: 20_000 });
    forceDuelOutcome("perso");
    expect(duelRecord()).toMatchObject({ migliore: "perso", tentativi: 1 });
    clearGame();
    expect(duelRecord()).toBeNull();
  });

  it("un salvataggio illeggibile vale come nessun esito", () => {
    localStorage.setItem(DUEL_KEY, "{rotto");
    expect(duelRecord()).toBeNull();
    localStorage.setItem(DUEL_KEY, '{"tentativi":2}');
    expect(duelRecord()).toBeNull();
  });

  it("loads a valid save exactly as it was written", () => {
    const won = {
      migliore: "vinto",
      tentativi: 3,
      ultimo: "2026-12-20T18:30:00.000Z",
      meglio: { giuste: 5, serie: 4, vintoInMs: 20_123.4 },
    };
    const lost = { ...won, migliore: "perso", meglio: { giuste: 2, serie: 1 } };
    const skipped = { migliore: "saltato", tentativi: 0, ultimo: won.ultimo };
    for (const save of [won, lost, skipped]) {
      localStorage.setItem(DUEL_KEY, JSON.stringify(save));
      expect(duelRecord()).toStrictEqual(save);
    }
  });

  it("an unknown outcome is no record, so the duel is offered again", () => {
    for (const migliore of ["pareggio", "", "toString", 2, null, ["vinto"]]) {
      localStorage.setItem(DUEL_KEY, JSON.stringify({ migliore, tentativi: 1 }));
      expect(duelRecord()).toBeNull();
      expect(duelDue(DUEL_AFTER)).toBe(true);
    }
    for (const raw of [null, undefined, "vinto", 1, [], {}]) {
      expect(parseDuelRecord(raw)).toBeNull();
    }
  });

  it("a known outcome survives damage to the other fields", () => {
    const repaired = { migliore: "vinto", tentativi: 0, ultimo: null };
    expect(parseDuelRecord({ migliore: "vinto" })).toStrictEqual(repaired);
    for (const broken of [null, "three", -1, {}, Number.NaN]) {
      const save = { migliore: "vinto", tentativi: broken, ultimo: broken, meglio: broken };
      expect(parseDuelRecord(save)).toMatchObject(repaired);
    }
    localStorage.setItem(DUEL_KEY, '{"migliore":"vinto","tentativi":"3","meglio":[]}');
    expect(sealWon()).toBe(true);
    expect(duelDue(DUEL_AFTER)).toBe(false);
  });

  it("repairs the personal bests one by one", () => {
    const best = (meglio: unknown) => parseDuelRecord({ migliore: "vinto", meglio })?.meglio;
    expect(best({ giuste: "5", serie: 3, vintoInMs: 9_000 })).toStrictEqual({
      giuste: 0,
      serie: 3,
      vintoInMs: 9_000,
    });
    for (const vintoInMs of [null, "9000", 0, -1, Number.POSITIVE_INFINITY]) {
      expect(best({ giuste: 5, serie: 3, vintoInMs })).toStrictEqual({ giuste: 5, serie: 3 });
    }
    for (const meglio of [null, [], "5", 5]) expect(best(meglio)).toBeUndefined();
  });

  it("an attempt after a damaged save writes a sound record", () => {
    localStorage.setItem(
      DUEL_KEY,
      '{"migliore":"vinto","tentativi":"3","meglio":{"giuste":"x","vintoInMs":null}}',
    );
    saveOutcome("vinto", { correct: 4, maxCombo: 2, winMs: 20_000 });
    expect(duelRecord()).toMatchObject({
      migliore: "vinto",
      tentativi: 1,
      meglio: { giuste: 4, serie: 2, vintoInMs: 20_000 },
    });
  });

  it("senza localStorage si gioca lo stesso", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(saveOutcome("vinto").record.migliore).toBe("vinto");
    expect(() => resetDuel()).not.toThrow();
    expect(duelRecord()).toBeNull();
  });
});
