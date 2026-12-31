/**
 * Quali file suonano: brani, fondi d'ambiente ed effetti (`docs/design/audio.md`).
 *
 * I file stanno in `assets/audio/`: basta aggiungerne o toglierne uno, il
 * codice li trova da sé.
 */

import type { Room, RoomSlug, RoomTheme } from "../types/campaign";

/** Stato della stanza per il suono d'ambiente: meccanismi spenti o stanza riaccesa. */
const AMBIENT_STATES = ["spento", "acceso"] as const;
export type AmbientState = (typeof AMBIENT_STATES)[number];

/** Da `./assets/audio/sfx/click.mp3` a `click`; a parità di nome vince l'mp3. */
function byName(files: Record<string, string>): Map<string, string> {
  const map = new Map<string, string>();
  const entries = Object.entries(files).sort(
    ([a], [b]) => (a.endsWith(".mp3") ? 1 : 0) - (b.endsWith(".mp3") ? 1 : 0),
  );
  for (const [path, url] of entries) {
    const name = path
      .split("/")
      .pop()
      ?.replace(/\.(mp3|ogg)$/, "");
    if (name) map.set(name, url);
  }
  return map;
}

export const SFX_FILES = byName(
  import.meta.glob<string>("../assets/audio/sfx/*.{mp3,ogg}", {
    eager: true,
    query: "?url",
    import: "default",
  }),
);
const MUSIC_FILES = byName(
  import.meta.glob<string>("../assets/audio/music/*.{mp3,ogg}", {
    eager: true,
    query: "?url",
    import: "default",
  }),
);

const AMBIENT_FILES = byName(
  import.meta.glob<string>("../assets/audio/ambient/*.{mp3,ogg}", {
    eager: true,
    query: "?url",
    import: "default",
  }),
);

/** Quel che serve di una stanza per sceglierne i suoni d'ambiente. */
export type AmbientRoom = Pick<Room, "slug" | "theme" | "ambient">;

/**
 * Fondo d'ambiente di un capitolo in uno stato: `ambient/<slug>-<stato>.mp3`,
 * altrimenti il fondo condiviso `ambient/<fondo>-<stato>.mp3` (o, se manca
 * quello dello stato, `ambient/<fondo>-spento.mp3`: una sala chiusa riaccesa
 * resta una stanza vuota, non si riempie di uccelli), altrimenti
 * `ambient/<tema>-<stato>.mp3`, altrimenti `ambient/<stato>.mp3`.
 */
export function ambientFor(
  room: AmbientRoom,
  state: AmbientState,
  files = AMBIENT_FILES,
): string | undefined {
  return (
    files.get(`${room.slug}-${state}`) ??
    (room.ambient
      ? (files.get(`${room.ambient}-${state}`) ?? files.get(`${room.ambient}-spento`))
      : undefined) ??
    files.get(`${room.theme}-${state}`) ??
    files.get(state)
  );
}

/**
 * I loop d'ambiente di un capitolo in uno stato: il fondo e, se c'è, lo strato
 * tematico `ambient/<slug>-<stato>-strato.mp3` che suona sopra.
 */
export function ambientTracks(
  room: AmbientRoom,
  state: AmbientState,
  files = AMBIENT_FILES,
): string[] {
  const layer = files.get(`${room.slug}-${state}-strato`);
  return [ambientFor(room, state, files), layer].filter((url): url is string => !!url);
}

/**
 * Brano di un capitolo: `music/<slug>.mp3`, altrimenti quello del suo tema
 * (`music/<tema>.mp3`), altrimenti il brano comune `music/palazzo.mp3`.
 */
export function musicFor(
  slug: RoomSlug,
  theme: RoomTheme,
  files = MUSIC_FILES,
): string | undefined {
  return files.get(slug) ?? files.get(theme) ?? files.get("palazzo");
}

/** Il brano di un momento preciso (per esempio `vittoria`), senza ripieghi. */
export function musicFile(name: string, files = MUSIC_FILES): string | undefined {
  return files.get(name);
}

/** What comes after a room, as far as the sound is concerned. */
export interface NextMoments {
  /** The Vizier's duel comes before the next room. */
  duel: boolean;
  /** The music of the ending, only in the last room. */
  finaleMusic: string | undefined;
  nextRoom: AmbientRoom | undefined;
}

/**
 * The audio files needed after a room, in the order they will play: the story of
 * the passage, the duel or the ending, then the next room.
 */
export function upcomingAudio(
  { duel, finaleMusic, nextRoom }: NextMoments,
  music = MUSIC_FILES,
  ambient = AMBIENT_FILES,
): { music: string[]; ambient: string[] } {
  return {
    music: [
      musicFile("prologo", music),
      duel ? musicFile("duello", music) : undefined,
      finaleMusic,
      nextRoom && musicFor(nextRoom.slug, nextRoom.theme, music),
    ].filter((url): url is string => !!url),
    ambient: nextRoom
      ? AMBIENT_STATES.flatMap((state) => ambientTracks(nextRoom, state, ambient))
      : [],
  };
}
