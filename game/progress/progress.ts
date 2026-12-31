/** I progressi di una sala: forma, controllo dei dati salvati e punteggio. */
import { countFrom, isFiniteNumber, isObject } from "../../shared/guards";
import { mainMechanisms } from "../campaign/campaign";
import type { Mechanism, Room } from "../types/campaign";
import type { MechanismProgress } from "../types/progress";

/** I progressi dei meccanismi di una sala, per `id`. */
export type RoomRecord = Record<string, MechanismProgress>;

/** Quello che si salva: con un'altra versione dei contenuti si riparte da zero. */
export interface SavedRoom {
  version: string;
  mechanisms: RoomRecord;
}

export const MECHANISM_MAX_SCORE = 100;

export function emptyProgress(): MechanismProgress {
  return {
    solved: false,
    attempts: 0,
    errors: 0,
    hintsUsed: 0,
    startedAt: null,
    completedAt: null,
    score: 0,
  };
}

export function emptyRecord(room: Room): RoomRecord {
  return Object.fromEntries(
    mainMechanisms(room).map((mechanism) => [mechanism.id, emptyProgress()]),
  );
}

const timestamp = (value: unknown): number | null =>
  isFiniteNumber(value) && value > 0 ? value : null;

/** Checks the saved progress of a mechanism field by field: what makes no sense starts from zero. */
function parseProgress(raw: unknown, { hints }: Mechanism): MechanismProgress {
  if (!isObject(raw)) return emptyProgress();
  return {
    solved: raw.solved === true,
    attempts: countFrom(raw.attempts),
    errors: countFrom(raw.errors),
    hintsUsed: Math.min(countFrom(raw.hintsUsed), hints.length),
    startedAt: timestamp(raw.startedAt),
    completedAt: timestamp(raw.completedAt),
    score: Math.min(MECHANISM_MAX_SCORE, countFrom(raw.score)),
  };
}

/** The progress of a room from a save; everything starts from zero if the contents have changed. */
export function parseRecord(raw: unknown, room: Room, version: string): RoomRecord {
  if (!isObject(raw) || raw.version !== version || !isObject(raw.mechanisms)) {
    return emptyRecord(room);
  }
  const saved = raw.mechanisms;
  return Object.fromEntries(
    mainMechanisms(room).map((mechanism) => [
      mechanism.id,
      parseProgress(saved[mechanism.id], mechanism),
    ]),
  );
}

/**
 * I punti di una risposta giusta: 50 al primo tentativo, 25 senza indizi, 15
 * senza errori, 10 entro il tempo previsto.
 */
export function scoreFor(
  progress: Pick<MechanismProgress, "attempts" | "errors" | "hintsUsed">,
  elapsedSeconds: number,
  targetSeconds: number,
): number {
  return (
    (progress.attempts === 1 ? 50 : 0) +
    (progress.hintsUsed === 0 ? 25 : 0) +
    (progress.errors === 0 ? 15 : 0) +
    (elapsedSeconds <= targetSeconds ? 10 : 0)
  );
}

/** Da millisecondi a `minuti:secondi`. */
export function formatTime(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.round(milliseconds / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
