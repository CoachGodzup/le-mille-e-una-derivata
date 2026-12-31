import { describe, expect, it } from "vitest";
import {
  hasSeal,
  recordLine,
  replayOrLeaveLabel,
  summaryLine,
  type Verdict,
} from "../game/duel/verdict-text";
import { t } from "../shared/i18n";

const numbers = {
  correct: 7,
  maxCombo: 3,
  attempts: 2,
  improved: { correct: false, streak: false, time: false },
};
const won: Verdict = { ...numbers, won: true, seconds: 41 };
const lost: Verdict = { ...numbers, won: false, seconds: 90, sealKept: false, missing: 3 };
const lostWithSeal: Verdict = { ...lost, sealKept: true };

describe("what the verdict says", () => {
  it("the seal is of whoever wins, now or before", () => {
    expect([won, lostWithSeal, lost].map(hasSeal)).toEqual([true, true, false]);
  });

  it("the second button follows the outcome", () => {
    expect([won, lostWithSeal, lost].map(replayOrLeaveLabel)).toEqual([
      t("duel.playAgain"),
      t("duel.retry"),
      t("duel.leaveEmpty"),
    ]);
  });

  it("a victory tells its time, a defeat what was missing", () => {
    expect(summaryLine(won)).toBe(t("duel.wonLine", { n: 41 }));
    expect(summaryLine(lost)).toBe(t("duel.lostLineMany", { n: 3 }));
    expect(summaryLine({ ...lost, missing: 1 })).toBe(t("duel.lostLineOne"));
  });

  it("a defeat takes nothing away from whoever had the seal", () => {
    expect(recordLine(lostWithSeal)).toBe(t("duel.sealKept"));
    expect(recordLine(lost)).toBe(`${t("duel.attempt", { n: 2 })} · ${t("duel.emptyHanded")}`);
  });

  it.each(["correct", "streak", "time"] as const)("a better %s is a personal best", (name) => {
    const better: Verdict = { ...won, improved: { ...numbers.improved, [name]: true } };
    expect(recordLine(better)).toContain(t("duel.personalBest"));
    expect(recordLine(won)).toBe(t("duel.attempt", { n: 2 }));
  });
});
