/** The rooms as they are drawn: which mechanisms each scene shows, and what a scene is made of. */

/**
 * The mechanisms of each illustrated scene: the `scene` and `kind` fields of
 * `campaign.json`. A scene listed here needs its room in `rooms/`, and the room
 * needs a drawing, a place and an icon for every mechanism.
 */
export const SCENE_KINDS = {
  court: ["gnomon", "step", "sigil", "gate"],
  fountains: ["dry", "channels", "well", "grand"],
  kitchen: ["pot", "balance", "mortar", "oven"],
  bazaar: ["flask", "still", "essence", "compound"],
  tower: ["pair", "eccentric", "root", "great"],
  mirrors: ["facets", "shattered", "twin", "echoes"],
  hammam: ["dome", "pipes", "inscription", "hotdoor"],
  observatory: ["astrolabe", "armillary", "globe", "quadrant"],
  time: [
    "seal-gear",
    "seal-sand",
    "seal-orbit",
    "seal-flame",
    "seal-mirror",
    "seal-water",
    "hourglass",
  ],
  treasure: ["chest", "scale", "casket", "sesame"],
  madrasa: ["mosaic", "starwheel", "portals", "harmonic"],
} as const;

export type SceneName = keyof typeof SCENE_KINDS;
export type SceneKind<Name extends SceneName> = (typeof SCENE_KINDS)[Name][number];

/** The mechanisms of the plain screen, for a chapter without an illustration (`rooms/plain.ts`). */
export const PLAIN_KINDS = ["m1", "m2", "m3", "m4"] as const;

/** `secret` belongs to the secret mechanisms, which no scene draws yet. */
export type MechanismKind = SceneKind<SceneName> | (typeof PLAIN_KINDS)[number] | "secret";

/** Where a mechanism stands, in the coordinates of the scene. */
export interface Placement {
  x: number;
  y: number;
  scale: number;
}

export type LayoutName = "landscape" | "portrait";

export interface Layout<Kind extends string = string> {
  /** Rettangolo che deve restare sempre visibile tra HUD e pulsanti. */
  focus: { x: number; y: number; width: number; height: number };
  places: Record<Kind, Placement>;
}

/**
 * A room to draw. Its file writes `SceneDefinition<SceneKind<"court">>`, so none
 * of its mechanisms can be forgotten; who draws any room at all leaves the
 * parameter out.
 */
export interface SceneDefinition<Kind extends string = string> {
  layouts: Record<LayoutName, Layout<Kind>>;
  background: () => string;
  /**
   * The drawing of each mechanism, on a layer of its own. The order of the keys
   * is the order of the layers, from the back to the foreground.
   */
  artwork: Record<Kind, () => string>;
  /** Icone dei pulsanti, come markup. */
  icons: Record<Kind, string>;
  /**
   * Finale della sala, per una scena che ne ha uno lungo (la Camera del
   * Tempo): il brano che entra a sala completa, dopo quanti millisecondi dalla
   * reazione della scena, e quando arriva il passaggio. Senza, il passaggio
   * arriva come nelle altre sale.
   */
  finale?: { music?: string; musicAt: number; passageAt: number };
}
