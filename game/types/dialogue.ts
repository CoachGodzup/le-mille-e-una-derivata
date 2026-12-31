/** Who speaks in the story, and what a line looks like: in the rooms, in the prologue, in the duel. */

/** Sherazade tells (`racconto`); the thief, the Custodian, the Vizier and the Voice speak. */
export const SPEAKERS = ["racconto", "ladro", "custode", "visir", "voce"] as const;
export type Speaker = (typeof SPEAKERS)[number];

export interface DialogueLine {
  who: Speaker;
  text: string;
  /**
   * Solo per la Voce: vero dopo la rivelazione del finale (è un alter ego del
   * Visir). Nel dialogo a tutto schermo ha allora un volto, il riflesso del Visir.
   */
  revealed?: boolean;
}
