/** What the player has done on a mechanism: saved by `progress/`, shown by `ui/`. */
export interface MechanismProgress {
  solved: boolean;
  attempts: number;
  errors: number;
  hintsUsed: number;
  startedAt: number | null;
  completedAt: number | null;
  score: number;
}
