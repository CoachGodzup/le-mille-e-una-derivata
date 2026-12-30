/**
 * Le impostazioni della sessione scelte dal docente (`docs/design/teacher-sessions.md`).
 *
 * Il pannello docente non esiste ancora: quando ci sarà, scriverà queste
 * impostazioni (oggi le legge il gioco da `localStorage`, chiave
 * `palazzo-derivate:sessione`). Senza sessione valgono i valori predefiniti,
 * cioè il gioco come lo si pubblica oggi. Ogni campo è controllato: un valore
 * sconosciuto torna al predefinito, mai un errore.
 */
import { THEMES } from "../../fighter/config";
import { DEFAULT_DUEL, DUEL_LEVEL_NAMES, DUEL_SECONDS } from "../../fighter/duel";
import { isObject, isOneOf } from "../../shared/guards";
import { readJson, removeKey, writeJson } from "../../shared/storage";
import type { SessionSettings } from "../types/session";

export const SESSION_KEY = "palazzo-derivate:sessione";

export const DEFAULT_SESSION: SessionSettings = {
  duel: { enabled: true, ...DEFAULT_DUEL },
  themes: null,
};

const isLevel = isOneOf(DUEL_LEVEL_NAMES);
const isSeconds = isOneOf(DUEL_SECONDS);
const isTheme = isOneOf(THEMES);

/**
 * Legge e controlla le impostazioni salvate; `raw` serve ai test. Of the themes
 * only the unknown ones are dropped: a list left empty stays empty, because
 * `null` would unlock them all.
 */
export function parseSession(raw: unknown): SessionSettings {
  const saved = isObject(raw) ? raw : {};
  const duel = isObject(saved.duello) ? saved.duello : {};
  return {
    duel: {
      enabled: typeof duel.attivo === "boolean" ? duel.attivo : DEFAULT_SESSION.duel.enabled,
      level: isLevel(duel.livello) ? duel.livello : DEFAULT_SESSION.duel.level,
      seconds: isSeconds(duel.secondi) ? duel.secondi : DEFAULT_SESSION.duel.seconds,
    },
    themes: Array.isArray(saved.temi) ? saved.temi.filter(isTheme) : null,
  };
}

/**
 * Le impostazioni della sessione. Per provarle senza pannello:
 * `?duello=facile` (o `normale`, `difficile`) cambia solo il bonus del duello.
 */
export function sessionSettings(): SessionSettings {
  const settings = parseSession(readJson(SESSION_KEY));
  const level = new URLSearchParams(window.location.search).get("duello");
  if (isLevel(level)) settings.duel.level = level;
  return settings;
}

/** Salva le impostazioni come le scriverà il pannello docente (lo usa l'anteprima). */
export function saveSession(settings: SessionSettings): void {
  writeJson(SESSION_KEY, {
    duello: {
      attivo: settings.duel.enabled,
      livello: settings.duel.level,
      secondi: settings.duel.seconds,
    },
    ...(settings.themes ? { temi: settings.themes } : {}),
  });
}

/** Torna alla sessione predefinita (gioco senza docente). */
export function clearSession(): void {
  removeKey(SESSION_KEY);
}
