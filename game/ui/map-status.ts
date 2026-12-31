import { t } from "../../shared/i18n";

/** Where a chapter stands in the current game. */
export interface ChapterState {
  complete: boolean;
  /** The room the player is in. */
  current: boolean;
  open: boolean;
}

/** The symbol and the note of a chapter on the map; the note is empty if there is nothing to add. */
export function mapStatus({ complete, current, open }: ChapterState): {
  symbol: string;
  note: string;
} {
  if (complete) return { symbol: "★", note: t("map.completed") };
  const note = open ? "" : t("map.closed");
  if (current) return { symbol: "●", note };
  return { symbol: open ? "›" : "🔒", note };
}
