# Loading: what arrives when

Decision of 27 December 2026. On a slow connection the first visit used to
download 5.3 MB, and for a couple of seconds it showed an empty room with
buttons that did not work and the name of the wrong room. Now a page downloads
what it needs, and a book covers the wait.

## Order

| When                       | What                                                 | Where                                |
| -------------------------- | ---------------------------------------------------- | ------------------------------------ |
| at once                    | page, style, common code, both languages             | `game/main.ts`                       |
| before the room appears    | the code of that room only                           | `loadScene` in `game/rooms/index.ts` |
| when the page is idle      | MathLive, the duel (only in its room), the next room | `upcomingParts` in `game/main.ts`    |
| when the reader gets close | the next plate of the book, one at a time            | `game/story/book.ts`                 |
| when it plays              | the music of the tale (3 MB)                         | `storyMusic` in `game/story/book.ts` |

- **The prologue** is the first thing a new player sees, so its pictures go
  first. The cover is requested as soon as the game knows that the prologue will
  open, without waiting for the code of the room (`preloadCover`); then comes the
  first plate, and only then the court behind the book (`drawStage`, called by
  `onPicturesReady`). If the player skips, the court is drawn at once. The code
  of the prologue is not a separate part: it is small, and the cover would have
  to wait for it.
- **A part needed before it arrives** (a mechanism opened at once, the duel) is
  requested immediately with `withLoader`, which opens the book over the room.
- **Data saver**: if the browser asks to save data nothing is loaded in advance.
- `lazy` in `shared/lazy.ts` remembers a success but not a failure, so an
  attempt made while offline does not block the next one.

## The book

An SVG whose page turns, drawn in the palette of the game. Markup and style are
inside `game/index.html` because they come before any other code; showing and
hiding it is in `game/ui/loader.ts`.

- It appears after 0.3 s: on a fast connection it is never seen.
- After 12 seconds, or at once if a part fails, it offers to reload the page. A
  part can also be missing because a new release has replaced the files.
- Until the code arrives the language is not known, so the texts are in both.
- With reduced motion the book stays still. `document.css` removes every
  animation delay, so the loader restores its own: they are waits, not movements.
- One page moves at a time: with two, one passed behind the book.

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
