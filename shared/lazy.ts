/** Parts of the game that load on their own, when they are needed. */

/**
 * Runs `load` once and then answers with the same result. A failure is not
 * remembered: whoever asks next tries again.
 */
export function lazy<T>(load: () => Promise<T>): () => Promise<T> {
  let pending: Promise<T> | undefined;
  return () => {
    pending ??= load().catch((error: unknown) => {
      pending = undefined;
      throw error;
    });
    return pending;
  };
}

/**
 * Loads what will be needed soon, one part at a time, once the page has finished
 * loading and the browser has nothing better to do. A failure is not reported:
 * the part is requested again when it is really needed.
 */
export function preloadWhenIdle(parts: readonly (() => Promise<unknown>)[]): void {
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (connection?.saveData) return;
  const run = async (): Promise<void> => {
    for (const load of parts) await load().catch(() => undefined);
  };
  const whenIdle = (): void => {
    // Safari has no `requestIdleCallback`.
    if ("requestIdleCallback" in window) window.requestIdleCallback(() => void run());
    else setTimeout(() => void run(), 200);
  };
  if (document.readyState === "complete") whenIdle();
  else window.addEventListener("load", whenIdle, { once: true });
}
