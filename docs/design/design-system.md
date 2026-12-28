# Design system

Reusable interface components live in `design-system/`, with Storybook as their catalog. Rules, components and how to add one: [`design-system/README.md`](../../design-system/README.md). This page records why it exists and how the game uses it. Started on 28 December 2026 with the **State button**, the buttons that open the derivatives.

## Decisions

- **It is a future separate project, under the MIT licence** (28 December 2026). It may leave this repository, so it already behaves as a guest: its own `package.json` (npm workspace), licence, credits and README, no imports from `game/`, `fighter/` or `shared/` (ESLint enforces it), no names from the Palace. The game has no licence for now (28 December 2026): it is not officially released yet, and MIT may come back later. Versions up to v0.14.0 stay MIT. The design system is MIT instead of CC0, considered first, so that copies keep the name of the author.
- **Only CC0 assets, and CC0 or MIT code, enter it.** The game also accepts OFL, CC-BY, CC-BY-SA and GPL assets; those stay in `game/assets/`. Fonts too: the theme only names them.
- **No framework**, as in the game. Any page can use a component, including the teacher panel.
- **One source for the values.** The game's `--theme-*` variables point to `--ds-*` where a token exists. The others move when a component needs them.
- **Storybook is a development tool.** Nothing of it ends up in the game. Telemetry is off.

## In the game

`game/styles/index.css` imports the `kenney` theme first, then the sheet of each component before the sheet of the part that uses it. `game/ui/devices.ts` turns the progress into a state and translated texts; the row and the carousel stay in `game/ui/devices.css`. Reasons for the look of the three states: [`style.md`](style.md), section 3.

**Known defect.** The accessible name written by the game does not contain the visible status, so a screen reader never says which rule an open button asks for. It was already so before the design system; the fix changes the texts in the catalogs, in both languages.

## Moving it out

1. Choose the name and check that it is free on npm and GitHub.
2. Extract the folder with its history (`git subtree split --prefix=design-system`). The history before 28 December 2026 stays here.
3. Add what the root provides today: TypeScript and ESLint configuration, Prettier, CI.
4. Here, replace the folder with the dependency and update the imports in `game/`.
