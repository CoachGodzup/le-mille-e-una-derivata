/**
 * Il motore delle scene, comune a tutte le sale (`rooms/`).
 *
 * Una scena è divisa in livelli SVG sovrapposti che condividono lo stesso
 * `viewBox`: lo sfondo e un livello per meccanismo. Ogni livello è un elemento
 * HTML, quindi i filtri CSS dello stato "spento" funzionano su tutti i browser.
 */

import type { SceneDefinition } from "../types/scene";
import { sceneStyles, splitPlanes } from "./planes";
import { startTicker } from "./ticker";

export function mountScene(container: HTMLElement, scene: SceneDefinition): void {
  const svg = (className: string, content: string, kind?: string): string =>
    `<svg class="layer ${className}"${kind ? ` data-kind="${kind}"` : ""} xmlns="http://www.w3.org/2000/svg" focusable="false">${content}</svg>`;
  container.innerHTML =
    svg("layer-background", scene.background()) +
    Object.entries(scene.artwork)
      .map(([kind, draw]) => svg("layer-mechanism", `<g class="place">${draw()}</g>`, kind))
      .join("");
  // Cielo dietro, sala ferma, animazioni davanti: si ridipinge solo ciò che si muove.
  splitPlanes(container, sceneStyles(Array.from(document.styleSheets)));
  // One clock and one pause for everything that moves in the room.
  startTicker();
}

/**
 * Adatta il `viewBox` perché l'area di gioco stia sempre tra l'HUD e i
 * pulsanti, qualunque sia la proporzione dello schermo.
 */
export function frameScene(
  container: HTMLElement,
  scene: SceneDefinition,
  insets: { top: number; bottom: number },
): void {
  const { clientWidth: width, clientHeight: height } = container;
  if (width === 0 || height === 0) return;
  const portrait = width / height < 1.1;
  const layout = portrait ? scene.layouts.portrait : scene.layouts.landscape;
  // Le sale possono mostrare parti dello sfondo diverse per inquadratura.
  container.dataset.layout = portrait ? "portrait" : "landscape";
  const { focus, places } = layout;
  const freeHeight = Math.max(height * 0.35, height - insets.top - insets.bottom);
  const scale = Math.min(width / focus.width, freeHeight / focus.height);
  const viewWidth = width / scale;
  const viewHeight = height / scale;
  const x = focus.x + focus.width / 2 - viewWidth / 2;
  // L'area di gioco è centrata nello spazio libero, non nell'intero schermo.
  const y = focus.y + focus.height / 2 - (insets.top + freeHeight / 2) / scale;
  for (const layer of container.querySelectorAll<SVGSVGElement>("svg.layer")) {
    layer.setAttribute("viewBox", `${x} ${y} ${viewWidth} ${viewHeight}`);
    const kind = layer.dataset.kind;
    if (!kind) continue;
    const place = places[kind];
    if (!place) continue;
    layer
      .querySelector(".place")
      ?.setAttribute("transform", `translate(${place.x} ${place.y}) scale(${place.scale})`);
  }
}
