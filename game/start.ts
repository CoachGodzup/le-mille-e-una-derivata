import { lazy, preloadWhenIdle } from "../shared/lazy";
import { startRoomAudio } from "./audio/room-audio";
import { resumesInLoggia } from "./campaign/navigation";
import { duelDebugTool } from "./duel/duel-debug";
import { duelRequested, loadDuel, startDuel } from "./duel/start";
import { createPassage, type Passage } from "./flow/passage";
import { startRoom } from "./flow/room";
import { goToRoom, resetEverything } from "./flow/travel";
import { openGame, withScene, type Game, type Opening } from "./game";
import { palaceApi } from "./network/client";
import { initPreview, isPreview, type PreviewRoom } from "./preview/preview";
import { loadScene } from "./rooms";
import { updateSocialCard } from "./social";
import { preloadCover, prologueRequested, showPrologue } from "./story/prologue";
import { LOGGIA } from "./types/campaign";
import { mountAudioControls } from "./ui/audio-controls";
import { mountCompletion } from "./ui/completion";
import { mountConfirmation } from "./ui/confirm";
import { mountCarousel } from "./ui/devices";
import { mountHud } from "./ui/hud";
import { withLoader } from "./ui/loader";
import { mountMap } from "./ui/map";
import { mountNotebook } from "./ui/notebook";
import { admireRoom, drawStage, mountStage } from "./ui/stage";
import { mountWelcome, showWelcome } from "./ui/welcome";
import { createVerifier } from "./verification/verifier";

/**
 * The game, loaded by `main.ts` as a part of its own. Without the prologue first
 * the entry calls `startGame`; with it, `behindPrologue` once the pictures of the
 * book have arrived and `afterPrologue` when the player closes the book.
 */

interface Ready {
  game: Game;
  passage: Passage;
  /** The preview bar, started after the first page because it closes the welcome. */
  startPreview: () => void;
}

/** Opens the game and mounts the page, once. The room is drawn by the caller. */
const prepare = lazy(async (): Promise<Ready> => {
  const opening = openGame();
  if (opensWithPrologue(opening)) preloadCover();
  const game = await withScene(opening);
  return { game, ...mountGame(game) };
});

export async function startGame(): Promise<void> {
  const ready = await withLoader(prepare);
  if (!ready) return;
  const { game, passage } = ready;
  // Behind the prologue the room is not visible: it is drawn after the pictures of the book.
  if (!opensWithPrologue(game)) drawStage(game);
  openFirstPage(game, passage);
  ready.startPreview();
}

/**
 * With the prologue the room is drawn once, behind the book or, if that failed
 * (a part that did not arrive), when the book closes.
 */
const preparedAndDrawn = lazy(async (): Promise<Ready> => {
  const ready = await prepare();
  drawStage(ready.game);
  return ready;
});

/** The prologue is open: the room is drawn behind it. */
export async function behindPrologue(): Promise<void> {
  await preparedAndDrawn();
}

/** The prologue is over: the player lands in the first chapter. */
export async function afterPrologue(): Promise<void> {
  const ready = await withLoader(preparedAndDrawn);
  if (!ready) return;
  land(ready.game, true);
  ready.startPreview();
}

function mountGame(game: Game): Omit<Ready, "game"> {
  const verifier = createVerifier(palaceApi);
  const passage = createPassage(game);
  document.title = `${game.campaign.title} · ${game.room.name}`;
  if (!game.inLoggia) updateSocialCard(game.room);

  mountStage(game, passage.replay);
  const room = startRoom(game, verifier, passage);
  mountCarousel(game);
  mountHud(game, { resetRoom: room.reset, resetAll: resetEverything });
  mountConfirmation();
  mountWelcome(game);
  mountNotebook(game, verifier);
  mountMap(game);
  mountCompletion(game, {
    onNextRoom: () => {
      if (game.nextRoom) goToRoom(game.nextRoom.slug);
    },
    onClosed: () => admireRoom(game.progress.isComplete),
    onReplay: room.reset,
  });
  startRoomAudio(game);
  mountAudioControls();
  const startPreview = (): void => {
    initPreview(
      previewRooms(game),
      game.inLoggia ? LOGGIA : game.room.slug,
      room.completeForPreview,
      isPreview ? [duelDebugTool()] : [],
    );
  };
  return { passage, startPreview };
}

/**
 * The player is in the room: the welcome, then what will be needed soon. During
 * the prologue nothing else downloads, so its pages turn without waiting.
 */
function land(game: Game, fromPrologue = false): void {
  showWelcome(game, fromPrologue);
  preloadWhenIdle(upcomingParts(game));
}

/** What the player will need soon, in the order in which it is needed. */
function upcomingParts({ campaign, room, nextRoom }: Game): (() => Promise<unknown>)[] {
  return [
    () => import("mathlive"),
    ...(room === campaign.duelRoom ? [loadDuel] : []),
    ...(nextRoom ? [() => loadScene(nextRoom)] : []),
  ];
}

/** Without `?stanza=`, a game left before the duel starts again from the loggia. */
function returnsToLoggia({ campaign, journey, room }: Opening): boolean {
  const chosen = new URLSearchParams(window.location.search).has("stanza");
  return !chosen && resumesInLoggia(campaign, journey, room);
}

/** Il prologo e l'arrivo precedono il benvenuto alla prima entrata nella corte. */
function opensWithPrologue(opening: Opening): boolean {
  if (opening.inLoggia || returnsToLoggia(opening)) return false;
  return prologueRequested(opening.room === opening.campaign.sequence[0]);
}

function openFirstPage(game: Game, passage: Passage): void {
  if (game.inLoggia) passage.enterLoggia();
  else if (returnsToLoggia(game)) goToRoom(LOGGIA);
  else if (opensWithPrologue(game)) {
    showPrologue(
      () => land(game, true),
      () => drawStage(game),
    );
    return;
  } else if (duelRequested()) void startDuel({ onDone: () => showWelcome(game) });
  else showWelcome(game);
  preloadWhenIdle(upcomingParts(game));
}

/** I capitoli della barra di anteprima, con la loggia dopo la sala del duello. */
function previewRooms({ campaign }: Game): PreviewRoom[] {
  return campaign.rooms.flatMap((room) =>
    room === campaign.duelRoom
      ? [room, { slug: LOGGIA, number: room.number, name: "La loggia del Visir (duello)" }]
      : [room],
  );
}
