/** L'esito del tentativo: chi ha vinto, i numeri, i record e che cosa fare adesso. */
import { query } from "../../shared/dom";
import { t } from "../../shared/i18n";
import { PORTRAITS } from "../story/dialogue";
import { SEAL_EMPTY_HTML, SEAL_HTML, THIEF_AVATAR } from "./ornaments";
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

export interface VerdictEvents {
  onLeave: () => void;
  onReplay: () => void;
}

export interface VerdictPanel {
  show: (verdict: Verdict) => void;
  hide: () => void;
}

export function mountVerdict(dialog: HTMLDialogElement, events: VerdictEvents): VerdictPanel {
  const panel = query(dialog, ".duel-result");
  const primary = query<HTMLButtonElement>(dialog, ".duel-primary");
  const secondary = query<HTMLButtonElement>(dialog, ".duel-secondary");
  /** Chi torna a mani vuote è invitato a riprovare; gli altri a proseguire. */
  let primaryLeaves = true;

  primary.addEventListener("click", () => {
    if (primaryLeaves) events.onLeave();
    else events.onReplay();
  });
  secondary.addEventListener("click", () => {
    if (primaryLeaves) events.onReplay();
    else events.onLeave();
  });

  return {
    show(verdict) {
      panel.hidden = false;
      panel.dataset.outcome = verdict.won ? "vinto" : "perso";
      describe(panel, verdict);
      primaryLeaves = hasSeal(verdict);
      primary.textContent = t(primaryLeaves ? "duel.continue" : "duel.retry");
      secondary.textContent = replayOrLeaveLabel(verdict);
      primary.focus();
    },
    hide() {
      panel.hidden = true;
    },
  };
}

/** Il sigillo è del ladro: vinto adesso, o in un tentativo di prima. */
const hasSeal = (verdict: Verdict): boolean => verdict.won || verdict.sealKept;

function replayOrLeaveLabel(verdict: Verdict): string {
  if (verdict.won) return t("duel.playAgain");
  return t(verdict.sealKept ? "duel.retry" : "duel.leaveEmpty");
}

function describe(panel: HTMLElement, verdict: Verdict): void {
  const { won, correct, maxCombo, seconds, improved } = verdict;
  query(panel, ".duel-result-banner span").textContent = t(
    won ? "duel.wonBanner" : "duel.lostBanner",
  );
  query<HTMLImageElement>(panel, ".duel-face").src = won ? THIEF_AVATAR : (PORTRAITS.visir ?? "");
  query(panel, ".duel-seal").innerHTML = hasSeal(verdict) ? SEAL_HTML : SEAL_EMPTY_HTML;
  query(panel, ".duel-result-title").textContent = t(won ? "duel.won" : "duel.lost");
  query(panel, ".duel-result-line").textContent = summaryLine(verdict);
  setStat(panel, "correct", String(correct), t("duel.statCorrect"), improved.correct);
  setStat(panel, "streak", `×${maxCombo}`, t("duel.statStreak"), improved.streak);
  setStat(
    panel,
    "time",
    t("duel.seconds", { n: seconds }),
    t(won ? "duel.statWin" : "duel.statTimeUp"),
    improved.time,
  );
  query(panel, ".duel-record").innerHTML = recordLine(verdict);
}

function setStat(
  panel: HTMLElement,
  name: keyof Improved,
  value: string,
  label: string,
  isNew: boolean,
): void {
  const stat = query(panel, `.duel-stat[data-stat="${name}"]`);
  stat.classList.toggle("is-new", isNew);
  query(stat, "b").textContent = value;
  query(stat, "small").innerHTML = isNew
    ? `${label} <span class="duel-new">${t("duel.new")}</span>`
    : label;
}

/** In quanto tempo si è vinto, o quanto mancava. */
function summaryLine(verdict: Verdict): string {
  if (verdict.won) return t("duel.wonLine", { n: verdict.seconds });
  const { missing } = verdict;
  return missing === 1 ? t("duel.lostLineOne") : t("duel.lostLineMany", { n: missing });
}

/** La riga dei tentativi, con l'eventuale record o il sigillo già vinto. */
function recordLine(verdict: Verdict): string {
  const { attempts, improved } = verdict;
  const attempt = t("duel.attempt", { n: attempts });
  if (!verdict.won) {
    return verdict.sealKept ? t("duel.sealKept") : `${attempt} · ${t("duel.emptyHanded")}`;
  }
  return improved.correct || improved.streak || improved.time
    ? `${attempt} · <strong>${t("duel.personalBest")}</strong>`
    : attempt;
}
