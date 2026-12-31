/** Come sono fatti i contenuti di `content/campaign.json`, visti dal gioco. */
import type { PlayedOutcome } from "../../fighter/duel";
import { CHAPTER_IDS } from "../../fighter/themes";
import type { DialogueLine } from "./dialogue";
import type { MechanismKind, SceneName } from "./scene";

/** I nove capitoli e, fuori dalla sequenza, le stanze segrete. */
export const ROOM_IDS = [...CHAPTER_IDS, "s1", "s2"] as const;
export type RoomId = (typeof ROOM_IDS)[number];

export const ROOM_SLUGS = [
  "corte",
  "fontane",
  "cucina",
  "bazar",
  "torre",
  "specchi",
  "hammam",
  "osservatorio",
  "camera",
  "tesoro",
  "madrasa",
] as const;
export type RoomSlug = (typeof ROOM_SLUGS)[number];

/**
 * La loggia del Visir (`?stanza=loggia`): la stanza del duello, fra la Galleria
 * degli Specchi e il capitolo successivo. La sala si chiude col suo passaggio
 * come le altre e porta qui; la loggia apre il duello e, finito, prosegue. Usa
 * la scena della sala (già accesa) dietro l'arena.
 */
export const LOGGIA = "loggia";

/** The pages the game sends the player to. The address bar can hold anything else. */
export type PageSlug = RoomSlug | typeof LOGGIA;

export const ROOM_THEMES = ["fiaba-solare", "officina", "tramonto", "notte"] as const;
export type RoomTheme = (typeof ROOM_THEMES)[number];

/** I fondi d'ambiente condivisi da più sale: `chiusa` per le sale al chiuso. */
export const SHARED_AMBIENTS = ["chiusa"] as const;
export type SharedAmbient = (typeof SHARED_AMBIENTS)[number];

export const LESSONS = ["tangente"] as const;
export const PAGE_MOMENTS = ["welcome", "complete"] as const;

/**
 * When the characters speak: in the welcome, after `n` mechanisms are solved,
 * after the mechanism with that `id`, or once the room is complete.
 */
export type LineMoment = "welcome" | "complete" | `progress:${number}` | `solved:${string}`;

export interface Mechanism {
  id: string;
  name: string;
  /** Il livello della scena che si accende quando è risolto. */
  kind: MechanismKind;
  icon: string;
  functionDisplay: string;
  functionSympy: string;
  functionLatex: string;
  derivativeSympy: string;
  prompt: string;
  rule: string;
  difficulty: number;
  targetSeconds: number;
  /** Il meccanismo d'uscita si sblocca dopo tutti gli altri. */
  exit?: boolean;
  /** Meccanismo segreto: nei contenuti, ma il gioco non lo mostra ancora. */
  secret?: boolean;
  /** Lezione che precede il primo tentativo (`tangente`: lo gnomone della corte). */
  lesson?: (typeof LESSONS)[number];
  hints: string[];
}

export interface RoomCopy {
  eyebrow: string;
  welcomeTitle: string;
  enter: string;
  completeState: string;
  completionEyebrow: string;
  completionTitle: string;
  admire: string;
  resetToast: string;
  exitUnlocked: string;
  /** Pulsante verso il capitolo successivo; manca nell'ultimo. */
  next?: string;
}

export interface RoomLine extends DialogueLine {
  when: LineMoment;
  /**
   * Battuta legata all'esito del duello del bazar: `vinto` se il ladro ha il
   * sigillo, `perso` se il Visir tiene la borsa (anche se il duello è stato
   * saltato). Senza duello giocato non parla.
   */
  duel?: PlayedOutcome;
}

export interface Room {
  id: RoomId;
  number: number;
  /** Valore di `?stanza=` nell'indirizzo. */
  slug: RoomSlug;
  name: string;
  hour: string;
  /** L'ora del giorno: i colori della pagina (`styles/theme.css`) e i suoni di riserva. */
  theme: RoomTheme;
  /** Chiave di `rooms/index.ts` (`court`, `tower`, …) oppure `plain` per la schermata semplice. */
  scene: SceneName | "plain";
  /** Fondo d'ambiente condiviso, vedi `audio/tracks.ts`. */
  ambient?: SharedAmbient;
  /** Stanza segreta: fuori dalla sequenza dei capitoli e dalla mappa. */
  secret?: boolean;
  intro: string;
  outro: string;
  /** Iscrizione falsa del Visir (`docs/design/narrative.md`, sezione 4). */
  page?: string;
  /** La correzione, che compare quando la sala è completa. */
  pageFix?: string;
  /** Quando la pagina compare nella scena: da subito (predefinito) o a sala completata. */
  pageAt?: (typeof PAGE_MOMENTS)[number];
  /** Battute dei personaggi: nel benvenuto, a un meccanismo risolto o al completamento. */
  lines?: RoomLine[];
  copy: RoomCopy;
  mechanisms: Mechanism[];
}

/** Il file della campagna così com'è scritto. */
export interface CampaignData {
  version: string;
  title: string;
  rooms: Room[];
}
