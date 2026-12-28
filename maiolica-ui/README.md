# Maiolica UI

_Maiolica_ is Italian painted and glazed pottery, often tiles: small pieces that make up a wall.

Interface components and themes for small games and the tools around them. No framework: a component is a function that returns a DOM element, plus a sheet.

```bash
npm install
npm run storybook   # the catalog, http://localhost:6006
```

Storybook needs Node 22.12 or later; the components run in any recent browser.

## Use

```ts
import { createStateButton } from "./components/state-button/state-button";

const button = createStateButton({
  state: "open",
  title: "Lighthouse",
  status: "Light the lamp",
  hiddenText: "Open",
  onPress: () => openPuzzle(),
});
```

Load one theme (`themes/<name>/theme.css`) and the sheet of each component. `kenney`, with parchment and wooden frames, is the default; `plain` has no bitmaps and needs `data-ds-theme="plain"` on `<html>`. A theme names its font but does not contain it: the page loads it, otherwise the system font is used.

## Rules

- **Nothing from outside.** No imports from the project that uses it, and no words from its story: names, examples and comments must make sense in any game.
- **Free material only.** Assets must be CC0 or made for this project; code must be CC0 or MIT, keeping the notices of its authors. CC-BY, OFL and GPL material stays in the project that uses it, fonts included. Every asset is listed in [`CREDITS.md`](CREDITS.md).
- **The page decides words and place.** Texts arrive already translated; position and layout belong to the page.
- **Themes are variables.** Components read colours, fonts and images only from `--ds-*`.

## Adding a component

1. Create `components/<name>/` with `<name>.ts`, `<name>.css` and `<name>.stories.ts`. Classes start with `ds-`.
2. Add a missing token to **every** theme.
3. Write a story for each state and one for long text. Check all themes and the Accessibility panel.

## Button

Only a sheet, for buttons written in HTML or in code: `<button class="ds-button-primary" type="button">`.

| Class                 | For                                     |
| --------------------- | --------------------------------------- |
| `ds-button-primary`   | the main action, one for each page part |
| `ds-button-secondary` | the other actions                       |
| `ds-button-text`      | the least important ones, such as Skip  |

## State button

Opens an activity and shows its state. Each state differs in frame, sign and words, because touch screens have no `:hover` and colour alone is not enough.

| State    | Frame               | Sign                  | Button     |
| -------- | ------------------- | --------------------- | ---------- |
| `open`   | `--ds-frame-open`   | arrow on the right    | enabled    |
| `done`   | `--ds-frame-done`   | round ✓ on the corner | enabled    |
| `locked` | `--ds-frame-locked` | faded icon            | `disabled` |

- `icon` is inserted as markup: never pass text written by a user.
- The accessible name is the visible text. `hiddenText` adds words for screen readers only, for example when the status does not say that the button is open.
- Sizes change with the width of the window, at 1100 and 820 px.
- Very long words break instead of running under the arrow.

## Licence

[MIT](LICENSE): use it, change it and sell what you make with it, keeping the copyright notice with the copies. Kenney's frames, recoloured ones included, are [CC0](CREDITS.md).

If you use it in a game, a line in the credits is appreciated, not required.
