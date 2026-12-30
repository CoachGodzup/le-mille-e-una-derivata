import { mainMechanisms } from "../campaign/campaign";
import type { Room } from "../types/campaign";
import type { SceneDefinition, SceneKind, SceneName } from "../types/scene";
import { plainScene } from "./plain";

/**
 * The illustrated rooms, by the `scene` field of `campaign.json`. A page shows
 * one room, so each room is loaded on its own. Every scene is here, each with
 * its own room.
 */
const SCENES: { [Name in SceneName]: () => Promise<SceneDefinition<SceneKind<Name>>> } = {
  court: async () => (await import("./court")).COURT,
  kitchen: async () => (await import("./kitchen")).KITCHEN,
  fountains: async () => (await import("./fountains")).FOUNTAINS,
  tower: async () => (await import("./tower")).TOWER,
  treasure: async () => (await import("./treasure")).TREASURE,
  madrasa: async () => (await import("./madrasa")).MADRASA,
  bazaar: async () => (await import("./bazaar")).BAZAAR,
  hammam: async () => (await import("./hammam")).HAMMAM,
  observatory: async () => (await import("./observatory")).OBSERVATORY,
  mirrors: async () => (await import("./mirrors")).MIRRORS,
  time: async () => (await import("./time")).TIME,
};

/** The scene of a room; without an illustration, the plain screen. */
export const loadScene = async (room: Room): Promise<SceneDefinition> =>
  room.scene === "plain"
    ? plainScene(mainMechanisms(room).map((mechanism) => mechanism.icon))
    : SCENES[room.scene]();
