# Loading: what arrives when

Decision of 27 December 2026. On a slow connection the first visit used to
download 5.3 MB, and for a couple of seconds it showed an empty room with
buttons that did not work and the name of the wrong room. Now a page downloads
what it needs, and a book covers the wait.

## Order

| When                         | What                                                 | Where                                           |
| ---------------------------- | ---------------------------------------------------- | ----------------------------------------------- |
| before any code              | the cover of the prologue, or the game part          | first `<script>` of `game/index.html`           |
| at once                      | page, style, both languages, the prologue            | `game/main.ts`                                  |
| with a room, at once         | the rest of the game                                 | `game/start.ts`                                 |
| with the prologue            | the rest of the game, once its pictures have arrived | `behindPrologue` in `game/start.ts`             |
| before the room appears      | the code of that room only                           | `loadScene` in `game/rooms/index.ts`            |
| idle, once in the room       | MathLive, the duel (only in its room), the next room | `upcomingParts` in `game/start.ts`              |
| when the reader gets close   | the next plate of the book, one at a time            | `game/story/book.ts`                            |
| on the prologue's last plate | the figures of the arrival (310 KB)                  | `loadArrivalFigures` in `game/story/arrival.ts` |
| when it plays                | the music of the tale (3 MB)                         | `storyMusic` in `game/story/book.ts`            |

- **The prologue** is the first thing a new player sees, so its pictures go
  first. Since 27 December 2026 the entry (`main.ts`, 37 KB compressed instead
  of 79) holds only the prologue; the rest of the game (`start.ts`) is a part of
  its own. A small script at the top of `index.html` decides, before any other
  code, whether the page certainly opens with the prologue: a first visit, with
  no `?stanza=`, the prologue not seen and nothing saved under
  `palazzo-derivate:gioco`. Then it requests the cover at once, and the game
  downloads only after the cover and the first plate (`onPicturesReady`), which
  also draws the court behind the book. Otherwise it requests the game part
  together with the entry (`modulepreload`), and in the rare other cases (a
  `?stanza=` of the first chapter, `?prologo` with a saved game) the game opens
  the prologue itself, as before. The decision lives only in that script;
  `game/story/opening.ts` reads it. The addresses of the files have hashes, so
  `openingHints` in `vite.config.ts` writes them into the script at build time;
  the development server has no files to hint and the script asks for nothing.
- **MathLive** (215 KB compressed, the largest part) downloads only once the
  player is in the room, when the page is idle: during the prologue nothing
  competes with the plates, and the first answer comes later anyway.
- **The price** is one more file in a row before a room: on a first visit with
  an empty cache a room appears about 0.2 s later (kitchen LCP 1.7 → 1.9 s on the
  simulated phone). A new player always starts from the prologue, and later
  rooms find the code in the cache.
- **Together with the WebP plates** the prologue LCP went from 3.6 s to about
  1.6 s: the cover (112 KB) is requested before any code.
- **A part needed before it arrives** (a mechanism opened at once, the duel) is
  requested immediately with `withLoader`, which opens the book over the room.
- **The arrival**, the page between the prologue and the first room, shows the
  full figures of Sherazade, the thief and the Keeper. They download while the
  last plate is read; if they are not here when the book closes, the loader's
  book covers the wait and hides the room at once (`hidePage`), so the words
  never appear before their character (28 December 2026).
- **Data saver**: if the browser asks to save data nothing is loaded in advance.
- `lazy` in `shared/lazy.ts` remembers a success but not a failure, so an
  attempt made while offline does not block the next one.

## The book

An SVG whose page turns, drawn in the palette of the game
(`game/assets/ui/loading-book.svg`). Markup and style are inside
`game/index.html` because they come before any other code; showing and hiding it
is in `game/ui/loader.ts`.

- The drawing is an `<img>`, and `?inline` makes the build write it into the page,
  with no request of its own. As an `<svg>` in the page it stayed still during the
  first wait: the browser starts the animations of a page only when its modules
  have run, while an image has a clock of its own (28 December 2026).
- It appears after 0.3 s: on a fast connection it is never seen.
- After 12 seconds, or at once if a part fails, it offers to reload the page. A
  part can also be missing because a new release has replaced the files.
- Until the code arrives the language is not known, so the texts are in both.
- With reduced motion the book stays still. `document.css` removes every
  animation delay, so the loader restores its own: they are waits, not movements.
- One page moves at a time: with two, one passed behind the book.
- The turning page is two shapes, split where the sheet folds: the side that
  lifts and, in front of it, its back, darker until it lands. As a single outline
  it crossed itself halfway and part of the page vanished (28 December 2026).

## What stays together

- **CSS** (37 KB compressed): the order of the sheets matters and is kept in
  `game/styles/index.css`; splitting it by room would break that rule.
- **The other language** (19 KB compressed): texts are read synchronously
  everywhere, even while modules load.

The plates of the book and of the passages are **WebP** (`cwebp -q 75 -m 6
-sharp_yuv`, 27 December 2026): 3.0 MB instead of 4.9 as JPEG, the cover 112 KB
instead of 289, with no visible difference. The prologue now downloads 900 KB
instead of 1212 and its LCP went from 3.6 s to 3.0. A new plate goes in as WebP
with the same settings.

Vite minifies JS and CSS during the build and GitHub Pages compresses them with
gzip: there is nothing to add.

Tests: `tests/e2e/loading.spec.ts` for the waits, `tests/loading/` for the
performance (`testing.md`) and `tests/lazy.test.ts`.
