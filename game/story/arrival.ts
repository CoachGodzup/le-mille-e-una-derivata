/**
 * L'arrivo (documento di progetto, §7): la fuga sui tetti, la porta che si
 * chiude alle spalle del ladro e l'incontro con il Custode nella Corte delle
 * Meridiane. Viene dopo il prologo di Sherazade, a tutto schermo; «Salta» ed
 * Esc lo chiudono sempre. È il copione del documento accorciato: alcune
 * battute sono tolte, quelle rimaste sono alla lettera; le righe di racconto
 * riassumono le didascalie di scena. Le battute stanno nei cataloghi di
 * lingua (`content/locales/*.json`, `story.arrival`).
 */
import { catalogValue, t } from "../../shared/i18n";
import { lazy } from "../../shared/lazy";
import type { DialogueLine } from "../types/dialogue";
import { withLoader } from "../ui/loader";
import { loadPicture } from "./book";
import { figuresIn, showDialogue } from "./dialogue";

/** Le battute dell'arrivo nella lingua del gioco (`story.arrival.lines`). */
export const arrivalLines = (): DialogueLine[] =>
  catalogValue<DialogueLine[]>("story.arrival.lines");

let figuresReady = false;

/** The figures of the arrival (310 KB), asked for while the last plate of the prologue is read. */
export const loadArrivalFigures = lazy(async (): Promise<void> => {
  await Promise.all(figuresIn(arrivalLines()).map((url) => loadPicture(url)));
  figuresReady = true;
});

/**
 * Mostra l'arrivo e chiama `onDone` quando il giocatore lo finisce o lo salta.
 * If the figures are not here yet the loader's book covers the wait, so the
 * words never come before the character who says them.
 */
export async function showArrival(onDone: () => void): Promise<void> {
  if (!figuresReady) await withLoader(loadArrivalFigures, { hidePage: true });
  showDialogue({
    lines: arrivalLines(),
    label: t("story.arrival.label"),
    finalLabel: t("story.arrival.finalLabel"),
    variant: "book",
    onDone,
  });
}
