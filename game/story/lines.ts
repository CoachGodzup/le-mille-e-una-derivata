import type { DuelOutcome, PlayedOutcome } from "../../fighter/duel";
import { sessionSettings } from "../config/session";
import { duelRecord } from "../duel/record";
import type { LineMoment, Room, RoomLine } from "../types/campaign";

/**
 * How the characters remember the duel: skipping it counts as losing it. With the
 * duel switched off by the teacher nobody speaks of it, not even of an old result.
 */
export function rememberedOutcome(
  duelEnabled: boolean,
  best: DuelOutcome | undefined,
): PlayedOutcome | undefined {
  if (!duelEnabled || !best) return undefined;
  return best === "vinto" ? "vinto" : "perso";
}

/** The outcome of the saved duel, to pass to {@link linesFor}. */
export const duelOutcome = (): PlayedOutcome | undefined =>
  rememberedOutcome(sessionSettings().duel.enabled, duelRecord()?.migliore);

/** The lines of a room for one moment, without those about another outcome of the duel. */
export const linesFor = (
  room: Pick<Room, "lines">,
  when: LineMoment,
  outcome: PlayedOutcome | undefined,
): RoomLine[] =>
  (room.lines ?? []).filter((line) => line.when === when && (!line.duel || line.duel === outcome));
