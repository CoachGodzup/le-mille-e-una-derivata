// The style comes before MathLive, which loads later: it declares the maths fonts
// (`--ML__static-fonts`), otherwise MathLive looks for them in a folder that Vite
// does not serve.
import "./styles/index.css";
import { applyStaticTranslations } from "../shared/i18n";
import { lazy } from "../shared/lazy";
import { gameAudio } from "./audio/engine";
import { prologueOpensFirst } from "./story/opening";
import { preloadCover, showPrologue } from "./story/prologue";
import { hideLoader, withLoader } from "./ui/loader";

/**
 * The entry holds only what a new player sees first: the prologue, with its
 * book, dialogues and music. The rest of the game is a separate part, downloaded
 * once the pictures of the prologue have arrived (`docs/design/loading.md`).
 */
const loadGame = lazy(() => import("./start"));

applyStaticTranslations();
gameAudio.createWhenIdle();
if (prologueOpensFirst()) {
  preloadCover();
  hideLoader();
  showPrologue(
    () => void withLoader(loadGame).then((game) => game?.afterPrologue()),
    // A failure here is retried when the book closes, under the loader.
    () =>
      void loadGame()
        .then((game) => game.behindPrologue())
        .catch(() => undefined),
  );
} else {
  void withLoader(loadGame).then((game) => game?.startGame());
}
