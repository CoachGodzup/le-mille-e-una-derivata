/** I pulsanti dei meccanismi sotto la scena; se sono molti, su mobile, un carosello. */
import {
  createStateButton,
  type StateButtonOptions,
} from "../../design-system/components/state-button/state-button";
import { byId, query } from "../../shared/dom";
import { numberWord, t } from "../../shared/i18n";
import { gameAudio } from "../audio/engine";
import type { Game } from "../game";
import type { Mechanism } from "../types/campaign";

/** Oltre questo numero, su mobile, i pulsanti diventano un carosello. */
const MAX_IN_ROW = 4;

type OpenPuzzle = (mechanism: Mechanism) => void;

export function renderDevices(game: Game, open: OpenPuzzle): void {
  const { mechanisms } = game.progress;
  byId("device-track").replaceChildren(
    ...mechanisms.map((mechanism) => deviceButton(game, mechanism, open)),
  );
  byId("device-row").classList.toggle("is-carousel", mechanisms.length > MAX_IN_ROW);
  updateArrows();
}

/** Riporta il fuoco sul pulsante di un meccanismo, dopo aver chiuso il suo enigma. */
export function focusDevice(mechanism: Mechanism): void {
  document.querySelector<HTMLButtonElement>(`[data-mechanism-id="${mechanism.id}"]`)?.focus();
}

export function mountCarousel({ progress }: Game): void {
  const row = byId("device-row");
  const track = byId("device-track");
  const step = (direction: number): void => {
    gameAudio.play("click");
    track.scrollBy({ left: direction * track.clientWidth, behavior: "smooth" });
  };
  query(row, ".is-prev").addEventListener("click", () => step(-1));
  query(row, ".is-next").addEventListener("click", () => step(1));
  track.addEventListener("scroll", updateArrows, { passive: true });
  window.addEventListener("resize", updateArrows);
  // All'ingresso il carosello mostra il primo meccanismo ancora da riattivare.
  const first = progress.mechanisms.findIndex(
    (mechanism) => !progress.of(mechanism).solved && !progress.isLocked(mechanism),
  );
  const card = track.children[Math.max(0, first)];
  if (card instanceof HTMLElement && first > 0)
    track.scrollLeft = card.offsetLeft - track.offsetLeft;
  updateArrows();
}

/** Frecce del carosello: visibili solo se c'è da scorrere, spente ai due capi. */
function updateArrows(): void {
  const row = byId("device-row");
  const track = byId("device-track");
  const scrollable = track.scrollWidth > track.clientWidth + 1;
  const previous = query<HTMLButtonElement>(row, ".is-prev");
  const next = query<HTMLButtonElement>(row, ".is-next");
  previous.hidden = !scrollable;
  next.hidden = !scrollable;
  previous.disabled = track.scrollLeft <= 1;
  next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
}

/** Lo stato di un meccanismo, anche in parole. */
function deviceState(
  { progress }: Game,
  mechanism: Mechanism,
): Pick<StateButtonOptions, "state" | "status" | "hiddenText"> {
  const { solved, score } = progress.of(mechanism);
  if (solved) return { state: "done", status: t("device.solved", { score }) };
  if (progress.isLocked(mechanism)) {
    const count = numberWord(progress.mechanisms.length - 1);
    return { state: "locked", status: t("device.locked", { count }) };
  }
  // Sul pulsante c'è solo la regola: che sia da riattivare lo dice la freccia.
  return {
    state: "open",
    status: t("device.off", { rule: mechanism.rule }),
    hiddenText: t("device.todoLabel"),
  };
}

function deviceButton(game: Game, mechanism: Mechanism, open: OpenPuzzle): HTMLButtonElement {
  const button = createStateButton({
    ...deviceState(game, mechanism),
    title: mechanism.name,
    icon: game.scene.icons[mechanism.kind],
    onPress: () => open(mechanism),
  });
  button.classList.add("device");
  button.dataset.kind = mechanism.kind;
  button.dataset.mechanismId = mechanism.id;
  return button;
}
