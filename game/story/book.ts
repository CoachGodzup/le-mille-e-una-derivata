/**
 * Il libro di Sherazade (`docs/design/narrative.md`, sezioni 5 e 6).
 *
 * Tavole di Edmund Dulac (1907, pubblico dominio) a tutto schermo, con il
 * racconto di Sherazade sotto e, se c'è, la frase della Voce del Palazzo in
 * oro sopra. Lo usano il prologo (con la copertina), i passaggi fra i capitoli
 * (una tavola) e il finale (tre tavole). «Salta» ed Esc lo chiudono sempre.
 *
 * La musica è il brano «Suspended time» (il finale ne può dare un altro con
 * `music`): parte dopo un gesto del giocatore,
 * da un punto diverso per ogni racconto, e rispetta le scelte del taccuino.
 * Ambiente e musica della stanza tacciono finché il libro è aperto; con
 * `keepMusic` il brano accompagna anche la scena che segue (il prologo, l'arrivo).
 */
import { query } from "../../shared/dom";
import { catalogValue, t } from "../../shared/i18n";
import themeUrl from "../assets/audio/music/prologo.mp3";
import { gameAudio } from "../audio/engine";
import { backButton, turnWithKeys } from "./turning";

export interface TalePlate {
  image: string;
  /** Descrizione per chi usa un lettore di schermo. */
  alt: string;
  /** Il racconto di Sherazade. */
  text: string;
  /** La frase della Voce del Palazzo, se parla. */
  voice?: string;
}

export interface TaleCover {
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
  start: string;
}

export interface TaleOptions {
  /** Nome del dialogo per i lettori di schermo. */
  label: string;
  plates: TalePlate[];
  /** Copertina con il pulsante che avvia racconto e musica (solo il prologo). */
  cover?: TaleCover;
  /** Testo del pulsante sull'ultima tavola. */
  finalLabel: string;
  /** Testo di «Salta» sull'ultima tavola, se serve un altro nome (il finale: «Chiudi il libro»). */
  finalSkipLabel?: string;
  /** Secondi del brano da cui partire, perché ogni racconto suoni diverso. */
  musicFrom?: number;
  /** Un brano diverso da «Suspended time», con il titolo per i crediti. */
  music?: { url: string; title: string };
  /** Crediti delle immagini, se non sono solo di Dulac. */
  credit?: string;
  /** After the last plate comes the page of the credits, with this picture (the end of the tale). */
  credits?: Pick<TalePlate, "image" | "alt">;
  /** Variante di stile (`is-passage`, `is-finale`). */
  variant?: string;
  /**
   * Se vero, finito il libro la musica continua (non se lo si salta): chi
   * prosegue il racconto la sfuma con `release` quando ha finito.
   */
  keepMusic?: boolean;
  /**
   * With a cover: called once, when the cover and the first plate have arrived
   * (or the book closes before). What is behind the book can download from here on.
   */
  onPicturesReady?: () => void;
  /** Called when the last plate opens: what follows the book can download while it is read. */
  onLastPlate?: () => void;
  /**
   * `skipped` è vero se il giocatore ha chiuso con «Salta» o Esc; `release`
   * sfuma la musica rimasta accesa con `keepMusic` e restituisce la stanza.
   */
  onDone: (skipped: boolean, release: () => void) => void;
}

const MUSIC_VOLUME = 0.5;
const FADE_IN_MS = 2500;
const FADE_OUT_MS = 1800;

/**
 * Una dissolvenza alla volta per brano: la nuova ferma quella in corso, che
 * risponde falso perché non è arrivata in fondo.
 */
const fades = new WeakMap<HTMLAudioElement, number>();

function fade(audio: HTMLAudioElement, to: number, ms: number): Promise<boolean> {
  const from = audio.volume;
  const startedAt = performance.now();
  const id = (fades.get(audio) ?? 0) + 1;
  fades.set(audio, id);
  return new Promise((resolve) => {
    const step = (now: number): void => {
      if (fades.get(audio) !== id) {
        resolve(false);
        return;
      }
      const progress = Math.min(1, (now - startedAt) / ms);
      audio.volume = Math.min(1, Math.max(0, from + (to - from) * progress));
      if (progress < 1) requestAnimationFrame(step);
      else resolve(true);
    };
    requestAnimationFrame(step);
  });
}

/** La musica del racconto segue le scelte del taccuino. */
const musicOn = (): boolean => gameAudio.isOn("master") && gameAudio.isOn("music");

export interface StoryMusic {
  /** Parte (o riprende) con una dissolvenza, se la musica è accesa. */
  start: () => void;
  stop: (fadeMs?: number) => Promise<void>;
}

/**
 * La musica di un racconto: il tema (_Suspended time_) o un altro brano, da
 * `from` secondi. Finito il brano ricomincia, perché chi legge piano non resti in
 * silenzio. `loop` di `<audio>` basta: i brani finiscono sfumando, quindi il
 * piccolo stacco non si sente, e il file suona mentre si scarica invece di stare
 * tutto decodificato in memoria (`docs/design/audio.md`, sezione «Musica»).
 */
export function storyMusic(from = 0, url = themeUrl): StoryMusic {
  const music = new Audio(url);
  // The file is large (3 MB for the theme): it is downloaded when it plays, not
  // on the cover, where it would slow down the plates.
  music.preload = "none";
  music.loop = true;
  music.volume = 0;
  music.currentTime = from;
  return {
    start: () => {
      if (!musicOn()) return;
      // Il browser può rifiutare se manca un gesto recente: il racconto prosegue in silenzio.
      void music.play().then(
        () => fade(music, MUSIC_VOLUME, FADE_IN_MS),
        () => undefined,
      );
    },
    stop: async (fadeMs = FADE_OUT_MS) => {
      // Riaccesa mentre sfumava: continua a suonare.
      if (music.paused || (await fade(music, 0, fadeMs))) music.pause();
    },
  };
}

const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"]/g, (char) => HTML_ENTITIES[char] ?? char);

/** Downloads a picture; if it does not arrive the book goes on without it. */
export function loadPicture(url: string, priority: "high" | "auto" = "auto"): Promise<void> {
  return new Promise((resolve) => {
    const picture = new Image();
    picture.fetchPriority = priority;
    picture.onload = picture.onerror = () => resolve();
    picture.src = url;
  });
}

interface Author {
  role: string;
  name: string;
}

interface Credit {
  label: string;
  /** One line each; `{link}` in the text is where the link to the source goes. */
  items: { text: string; link?: { text: string; url: string } }[];
}

function creditLine({ text, link }: Credit["items"][number]): string {
  const source = link
    ? `<a href="${escapeHtml(link.url)}" target="_blank" rel="noopener">${escapeHtml(link.text)}</a>`
    : "";
  return `<dd>${escapeHtml(text).replace("{link}", () => source)}</dd>`;
}

/**
 * The last page of the tale: who made the game, pictures, music and tools, from the
 * catalog. The picture has a place of its own: no text ever goes over it.
 */
function creditsPage(alt: string): string {
  const authors = catalogValue<Author[]>("book.authors").map(
    ({ role, name }) =>
      `<div class="is-author"><dt>${escapeHtml(role)}</dt><dd>${escapeHtml(name)}</dd></div>`,
  );
  const credits = catalogValue<Credit[]>("book.credits").map(
    ({ label, items }) =>
      `<div><dt>${escapeHtml(label)}</dt>${items.map(creditLine).join("")}</div>`,
  );
  return `
      <section class="book-colophon" aria-live="polite" hidden>
        <div class="book-colophon-picture"><img alt="${escapeHtml(alt)}" /></div>
        <div class="book-colophon-text">
          <h2>${escapeHtml(t("book.creditsTitle"))}</h2>
          <dl>${[...authors, ...credits].join("")}</dl>
        </div>
      </section>`;
}

/** Apre il libro e chiama `onDone` quando il giocatore lo finisce o lo salta. */
export function showTale(options: TaleOptions): void {
  const { plates, cover } = options;
  const pageCount = plates.length + (options.credits ? 1 : 0);
  const dialog = document.createElement("dialog");
  dialog.className = ["book", options.variant].filter(Boolean).join(" ");
  dialog.setAttribute("aria-label", options.label);
  dialog.innerHTML = `
    <div class="book-stage">
      <figure class="book-plate" aria-live="polite">
        <div class="book-frame"><img alt="" /></div>
        <figcaption class="book-caption">
          <blockquote class="book-voice" hidden></blockquote>
          <p class="book-text"></p>
        </figcaption>
      </figure>
      ${options.credits ? creditsPage(options.credits.alt) : ""}
      ${
        cover
          ? `<div class="book-cover">
        <p class="book-eyebrow">${escapeHtml(cover.eyebrow)}</p>
        <h2>${escapeHtml(cover.title)}</h2>
        <p class="book-subtitle">${escapeHtml(cover.subtitle)}</p>
        <button class="ds-button-primary book-start" type="button">${escapeHtml(cover.start)} <span aria-hidden="true">▶</span></button>
      </div>`
          : ""
      }
    </div>
    <nav class="book-controls">
      <ol class="book-dots" aria-hidden="true">${"<li></li>".repeat(pageCount)}</ol>
      <div class="book-turn">
        ${pageCount > 1 ? backButton() : ""}
        <button class="book-next" type="button"></button>
      </div>
      <div class="book-side">
        <button class="book-music" type="button" aria-pressed="true"></button>
        <button class="book-skip" type="button">${escapeHtml(t("dialogue.skip"))}</button>
      </div>
    </nav>
    <p class="book-credit">${escapeHtml(options.credit ?? t("book.credit"))} · ${escapeHtml(t("book.music"))}: <i>${escapeHtml(options.music?.title ?? "Suspended time")}</i></p>`;
  document.body.append(dialog);
  gameAudio.hold(true);

  const q = <T extends Element>(selector: string): T => query<T>(dialog, selector);
  const figure = q<HTMLElement>(".book-plate");
  const image = q<HTMLImageElement>(".book-frame img");
  const text = q<HTMLElement>(".book-text");
  const voice = q<HTMLElement>(".book-voice");
  const next = q<HTMLButtonElement>(".book-next");
  // Una tavola sola non ha niente da sfogliare.
  const back = dialog.querySelector<HTMLButtonElement>(".book-back");
  const skip = q<HTMLButtonElement>(".book-skip");
  const colophon = dialog.querySelector<HTMLElement>(".book-colophon");
  const colophonPicture = colophon?.querySelector("img");
  const credit = q<HTMLElement>(".book-credit");
  const dots = [...dialog.querySelectorAll<HTMLLIElement>(".book-dots li")];
  if (cover) q<HTMLElement>(".book-cover").style.setProperty("--cover", `url("${cover.image}")`);
  /** One plate ahead of the reader: all together they weigh 1.2 MB. */
  const preload = async (i: number): Promise<void> => {
    const plate = plates[i];
    if (plate) await loadPicture(plate.image);
  };
  let picturesReady = options.onPicturesReady;
  const announcePictures = (): void => {
    picturesReady?.();
    picturesReady = undefined;
  };
  if (cover) {
    // One after the other: together they would slow each other down.
    void loadPicture(cover.image, "high")
      .then(() => preload(0))
      .then(announcePictures);
  }

  const music = storyMusic(options.musicFrom, options.music?.url);

  let index = -1;
  let finished = false;

  // Musica sì/no: è la stessa scelta del taccuino, quindi vale anche nelle stanze.
  const musicButton = q<HTMLButtonElement>(".book-music");
  const renderMusicButton = (): void => {
    const on = musicOn();
    musicButton.setAttribute("aria-pressed", String(on));
    musicButton.innerHTML = `<span aria-hidden="true">♪</span> ${escapeHtml(t(on ? "book.musicOn" : "book.musicOff"))}`;
    musicButton.title = t(on ? "book.turnMusicOff" : "book.turnMusicOn");
  };
  renderMusicButton();
  musicButton.addEventListener("click", () => {
    const on = !musicOn();
    if (on && !gameAudio.isOn("master")) gameAudio.set("master", true);
    gameAudio.set("music", on);
    renderMusicButton();
    if (index < 0) return;
    if (on) music.start();
    else void music.stop(400);
  });

  const showPlate = (plate: TalePlate, i: number): void => {
    // Riavvia le animazioni della tavola: dissolvenza e lento avvicinamento.
    figure.classList.remove("is-shown");
    void figure.offsetWidth;
    image.src = plate.image;
    // Until the new picture arrives the browser keeps the old one, with the wrong caption.
    image.style.visibility = "hidden";
    void image
      .decode()
      .catch(() => undefined)
      .then(() => {
        if (index === i) image.style.visibility = "";
      });
    void preload(i + 1);
    image.alt = plate.alt;
    text.textContent = plate.text;
    voice.hidden = !plate.voice;
    voice.textContent = plate.voice ?? "";
    figure.classList.add("is-shown");
  };

  const show = (i: number): void => {
    index = i;
    dialog.dataset.step = String(i);
    dialog.classList.remove("is-cover");
    const plate = plates[i];
    // Past the last plate there is only the page of the credits.
    figure.hidden = !plate;
    if (colophon) colophon.hidden = !!plate;
    // That page already says it all, in full.
    credit.hidden = !plate;
    if (colophonPicture && options.credits && i >= plates.length - 1) {
      colophonPicture.src = options.credits.image;
    }
    if (plate) showPlate(plate, i);
    if (i === plates.length - 1) options.onLastPlate?.();
    dots.forEach((dot, n) => dot.classList.toggle("is-current", n === i));
    const last = i === pageCount - 1;
    next.innerHTML = last
      ? `${escapeHtml(options.finalLabel)} <span aria-hidden="true">→</span>`
      : `${escapeHtml(t("dialogue.next"))} <span aria-hidden="true">›</span>`;
    if (options.finalSkipLabel) {
      skip.textContent = last ? options.finalSkipLabel : t("dialogue.skip");
    }
    back?.classList.toggle("is-first", i === 0);
    next.focus();
  };

  const finish = async (skipped = false): Promise<void> => {
    if (finished) return;
    finished = true;
    announcePictures();
    dialog.classList.add("is-leaving");
    if (options.keepMusic && !skipped) {
      // La musica accompagna anche la scena che segue; la stanza resta muta.
      await new Promise((resolve) => setTimeout(resolve, FADE_OUT_MS));
      dialog.close();
      dialog.remove();
      options.onDone(false, () => {
        gameAudio.hold(false);
        void music.stop();
      });
      return;
    }
    await music.stop();
    dialog.close();
    dialog.remove();
    gameAudio.hold(false);
    options.onDone(skipped, () => undefined);
  };

  next.addEventListener("click", () => {
    gameAudio.play("page");
    if (index < pageCount - 1) show(index + 1);
    else void finish();
  });
  back?.addEventListener("click", () => {
    if (index <= 0) return;
    gameAudio.play("page");
    show(index - 1);
    // Il fuoco resta qui finché si può tornare indietro ancora.
    if (index > 0) back.focus();
  });
  skip.addEventListener("click", () => void finish(true));
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    void finish(true);
  });
  turnWithKeys(dialog, next, back);

  if (cover) {
    const start = q<HTMLButtonElement>(".book-start");
    start.addEventListener("click", () => {
      gameAudio.play("page");
      music.start();
      show(0);
    });
    dialog.classList.add("is-cover");
    dialog.showModal();
    start.focus();
  } else {
    dialog.showModal();
    music.start();
    show(0);
  }
}
