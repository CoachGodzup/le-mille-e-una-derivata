/** The way into the duel: its code loads only for those who get there. */
import { withLoader } from "../ui/loader";
import type { DuelOptions, openDuel } from "./duel";

/** `?duello` apre il duello subito, per provarlo. */
export const duelRequested = (): boolean =>
  new URLSearchParams(window.location.search).has("duello");

export const loadDuel = (): Promise<{ openDuel: typeof openDuel }> => import("./duel");

export async function startDuel(options: DuelOptions): Promise<void> {
  const duel = await withLoader(loadDuel);
  duel?.openDuel(options);
}
