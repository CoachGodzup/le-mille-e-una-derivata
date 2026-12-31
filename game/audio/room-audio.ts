/** Cosa suona in una sala: brano, fondo d'ambiente e clic dei pulsanti. */
import { sessionSettings } from "../config/session";
import type { Game } from "../game";
import { gameAudio } from "./engine";
import { ambientTracks, musicFor, upcomingAudio, type NextMoments } from "./tracks";

/** I pulsanti grandi (entra, verifica, prosegui, conferme) e la scelta della tastiera. */
const CLICKING_BUTTONS =
  ".ds-button-primary, .ds-button-secondary:not(.hint-button), .keyboard-switch button";

/**
 * L'ambiente segue la stanza: un fondo (più l'eventuale strato tematico) finché
 * è spenta, un altro quando è riaccesa. L'audio si sblocca al primo gesto.
 */
export function startRoomAudio(game: Game): void {
  const { room, scene, progress } = game;
  const victory = progress.isComplete ? scene.finale?.music : undefined;
  gameAudio.setTrack(victory ?? musicFor(room.slug, room.theme));
  gameAudio.setAmbientTracks({
    spento: ambientTracks(room, "spento"),
    acceso: ambientTracks(room, "acceso"),
  });
  gameAudio.setAmbient(progress.isComplete ? "acceso" : "spento");
  const unlock = (): void => {
    void gameAudio
      .unlock()
      .then(() => gameAudio.preload())
      .then(() => gameAudio.prefetch(upcomingAudio(nextMoments(game))));
  };
  document.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  document.addEventListener("keydown", unlock, { capture: true });
  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    const button = target?.closest<HTMLButtonElement>(CLICKING_BUTTONS);
    if (button && !button.disabled) gameAudio.play("click");
  });
  document.addEventListener("visibilitychange", () => {
    gameAudio.setHidden(document.visibilityState === "hidden");
  });
}

/** La sala ricomincia: tornano il brano e il fondo della sala spenta. */
export function restartRoomAudio({ room }: Game): void {
  gameAudio.setAmbient("spento");
  gameAudio.changeTrack(musicFor(room.slug, room.theme));
}

/** What the game knows of the next moments, for {@link upcomingAudio}. */
const nextMoments = ({ campaign, room, scene, nextRoom }: Game): NextMoments => ({
  duel: room === campaign.duelRoom && sessionSettings().duel.enabled,
  finaleMusic: scene.finale?.music,
  nextRoom,
});
