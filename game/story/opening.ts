/**
 * Whether the page certainly opens with the prologue. The first script of
 * `index.html` decides it before any other code, so that it can request the
 * cover at once (`docs/design/loading.md`): only a first visit qualifies, with
 * no `?stanza=`, the prologue not seen and nothing saved under
 * `palazzo-derivate:gioco` (rooms and duel). The game then opens on the first
 * chapter. Every other case is decided by the game, as before.
 */
export const prologueOpensFirst = (): boolean =>
  document.documentElement.dataset.opening === "prologue";
