import { countFrom, isObject } from "../../shared/guards";
import { readJson, writeJson } from "../../shared/storage";

const ROUNDS_KEY = "palazzo-derivate:giri";

/**
 * I giri terminati: quante volte la Camera del Tempo è stata completata, e
 * quando l'ultima. Sta in una chiave sua, che «Ricomincia dalla prima pagina»
 * non cancella. Si conta una volta per giro (riascoltare il finale non conta).
 */
export function markRoundCompleted(): void {
  const saved = readJson(ROUNDS_KEY);
  const done = isObject(saved) ? countFrom(saved.completati) : 0;
  writeJson(ROUNDS_KEY, { completati: done + 1, ultimo: new Date().toISOString() });
}
