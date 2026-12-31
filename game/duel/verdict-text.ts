/** What the verdict says, apart from how `verdict.ts` draws it: no page here. */
import { t } from "../../shared/i18n";
import type { Improved } from "./record";

interface AttemptNumbers {
  correct: number;
  maxCombo: number;
  attempts: number;
  improved: Improved;
}

interface WonVerdict extends AttemptNumbers {
  won: true;
  /** I secondi impiegati per vincere. */
  seconds: number;
}

interface LostVerdict extends AttemptNumbers {
  won: false;
  /** La durata del duello. */
  seconds: number;
  /** Il ladro aveva già vinto il sigillo: una sconfitta non glielo toglie. */
  sealKept: boolean;
  /** Le risposte giuste che mancavano per portare la borsa oltre la metà. */
  missing: number;
}

export type Verdict = WonVerdict | LostVerdict;

/** True if the thief has the seal: won just now, or in an earlier attempt. */
export const hasSeal = (verdict: Verdict): boolean => verdict.won || verdict.sealKept;

/** The second button: play again after a victory, try again or leave after a defeat. */
export function replayOrLeaveLabel(verdict: Verdict): string {
  if (verdict.won) return t("duel.playAgain");
  return t(verdict.sealKept ? "duel.retry" : "duel.leaveEmpty");
}

/** How long the victory took, or how many answers were missing. */
export function summaryLine(verdict: Verdict): string {
  if (verdict.won) return t("duel.wonLine", { n: verdict.seconds });
  const { missing } = verdict;
  return missing === 1 ? t("duel.lostLineOne") : t("duel.lostLineMany", { n: missing });
}

/** The line of the attempts, as HTML, with a new personal best or the seal already won. */
export function recordLine(verdict: Verdict): string {
  const attempt = t("duel.attempt", { n: verdict.attempts });
  if (!verdict.won) {
    return verdict.sealKept ? t("duel.sealKept") : `${attempt} · ${t("duel.emptyHanded")}`;
  }
  return Object.values(verdict.improved).some(Boolean)
    ? `${attempt} · <strong>${t("duel.personalBest")}</strong>`
    : attempt;
}
