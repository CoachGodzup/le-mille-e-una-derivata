# Maiolica UI, the design system

Reusable interface components live in `maiolica-ui/`, with Storybook as their catalog. Rules, components and how to add one: [`maiolica-ui/README.md`](../../maiolica-ui/README.md). This page records why it exists and how the game uses it. Started on 28 December 2026 with the **State button**, the buttons that open the derivatives.

## Decisions

- **The name is `maiolica-ui`** (28 December 2026): small tiles that make up a wall, easy to say in Italian and in English. The `ds-` prefix of classes and variables stays: it is short and does not depend on the name.
- **It is a future separate project, under the MIT licence** (28 December 2026). It may leave this repository, so it already behaves as a guest: its own `package.json` (npm workspace), licence, credits and README, no imports from `game/`, `fighter/` or `shared/` (ESLint enforces it), no names from the Palace. The game has no licence for now (28 December 2026): it is not officially released yet, and MIT may come back later. Versions up to v0.14.0 stay MIT. The design system is MIT instead of CC0, considered first, so that copies keep the name of the author.
- **Only CC0 assets, and CC0 or MIT code, enter it.** The game also accepts OFL, CC-BY, CC-BY-SA and GPL assets; those stay in `game/assets/`. Fonts too: the theme only names them.
- **No framework**, as in the game. Any page can use a component, including the teacher panel.
- **One source for the values.** The game's `--theme-*` variables point to `--ds-*` where a token exists. The others move when a component needs them.
- **Storybook is a development tool.** Nothing of it ends up in the game. Telemetry is off. It needs Node 22.12, so CI builds the catalog in its own job (`maiolica-ui`); the game still builds with Node 20.

## In the game

`game/styles/index.css` imports the `kenney` theme first, then the sheet of each component before the sheet of the part that uses it. `game/ui/devices.ts` turns the progress into a state and translated texts; the row and the carousel stay in `game/ui/devices.css`. Reasons for the look of the three states: [`style.md`](style.md), section 3.

The buttons of dialogs, book and duel use the `ds-button-*` classes in the markup. The old `danger-button` looked exactly like the primary one, so it became `ds-button-primary`.

The accessible name of a mechanism button is its visible text (name, rule or state). Open buttons add «Da riattivare» for screen readers only. Before v0.15.0 a separate label replaced the visible text and never said the rule.

## Moving it out

1. Check that the name is still free on npm and GitHub (it was on 28 December 2026).
2. Extract the folder with its history (`git subtree split --prefix=maiolica-ui`). The history before 28 December 2026 stays here.
3. Add what the root provides today: TypeScript and ESLint configuration, Prettier, CI.
4. Here, replace the folder with the dependency and update the imports in `game/`.
