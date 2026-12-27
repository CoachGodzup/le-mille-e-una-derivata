// The style comes before MathLive, which loads later: it declares the maths fonts
// (`--ML__static-fonts`), otherwise MathLive looks for them in a folder that Vite
// does not serve.
import "./styles/index.css";
import { applyStaticTranslations } from "../shared/i18n";
import { preloadWhenIdle } from "../shared/lazy";
import { startRoomAudio } from "./audio/room-audio";
import { LOGGIA, resumesInLoggia } from "./campaign/navigation";
import { duelDebugTool } from "./duel/duel-debug";
import { duelRequested, loadDuel, startDuel } from "./duel/start";
import { createPassage, type Passage } from "./flow/passage";
import { startRoom } from "./flow/room";
import { goToRoom, resetEverything } from "./flow/travel";
import { openGame, withScene, type Game, type Opening } from "./game";
import { palaceApi } from "./network/client";
import { initPreview, isPreview } from "./preview/preview";
import { loadScene } from "./rooms";
import { updateSocialCard } from "./social";
import { preloadCover, prologueRequested, showPrologue } from "./story/prologue";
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

async function start(): Promise<void> {
  applyStaticTranslations();
  const game = await withLoader(() => {
    const opening = openGame();
    if (opensWithPrologue(opening)) preloadCover();
    return withScene(opening);
  });
  if (!game) return;
  const verifier = createVerifier(palaceApi);
  const passage = createPassage(game);
  document.title = `${game.campaign.title} · ${game.room.name}`;
  if (!game.inLoggia) updateSocialCard(game.room);

  mountStage(game, passage.replay);
  // Behind the prologue the room is not visible: it is drawn after the pictures of the book.
  if (!opensWithPrologue(game)) drawStage(game);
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

  openFirstPage(game, passage);
  initPreview(
    previewRooms(game),
    game.inLoggia ? LOGGIA : game.room.slug,
    room.completeForPreview,
    isPreview ? [duelDebugTool()] : [],
  );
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
      () => showWelcome(game, true),
      () => drawStage(game),
    );
  } else if (duelRequested()) void startDuel({ onDone: () => showWelcome(game) });
  else showWelcome(game);
}

/** I capitoli della barra di anteprima, con la loggia dopo la sala del duello. */
function previewRooms({ campaign }: Game): { slug: string; number: number; name: string }[] {
  return campaign.rooms.flatMap((room) =>
    room === campaign.duelRoom
      ? [room, { slug: LOGGIA, number: room.number, name: "La loggia del Visir (duello)" }]
      : [room],
  );
}

void start();
