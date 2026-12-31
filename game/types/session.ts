/**
 * The settings of a play session, chosen by the teacher (`docs/design/teacher-sessions.md`).
 * `config/session.ts` reads and checks them; the teacher panel will write them.
 */
import type { Theme } from "../../fighter/config";
import type { DuelSettings } from "../../fighter/duel";

export interface DuelSessionSettings extends DuelSettings {
  /** Il duello del bazar c'è; spento, il finale è quello standard, a mani vuote. */
  enabled: boolean;
}

export interface SessionSettings {
  duel: DuelSessionSettings;
  /**
   * Themes the teacher has unlocked; `null` means all of them (no teacher). An
   * empty list means none: the duel then falls back to monomials.
   */
  themes: readonly Theme[] | null;
}
