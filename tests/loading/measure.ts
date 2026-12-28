/** Google's Core Web Vitals and the weight of a page, taken with the browser alone. */
import type { Page } from "@playwright/test";

/** The phone that Lighthouse simulates: slow 4G and a processor four times slower. */
const NETWORK = {
  offline: false,
  latency: 150,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
};
const CPU_SLOWDOWN = Number(process.env.CPU_SLOWDOWN ?? 4);
/** A page with nothing to do for this long has finished loading. */
const QUIET_MS = 1000;

export interface Vitals {
  /** Largest Contentful Paint: the main content is on screen, ms. */
  lcp: number;
  /** Interaction to Next Paint: the slowest answer to a touch or a key, ms. */
  inp: number;
  /** Cumulative Layout Shift: how much the page moves by itself. */
  cls: number;
  /** Compressed code downloaded before the loading book closes, KB. */
  codeKB: number;
  /** Everything downloaded once the page is at rest, KB. */
  totalKB: number;
}

export async function slowDown(page: Page): Promise<void> {
  const devtools = await page.context().newCDPSession(page);
  await devtools.send("Network.enable");
  await devtools.send("Network.emulateNetworkConditions", NETWORK);
  await devtools.send("Emulation.setCPUThrottlingRate", { rate: CPU_SLOWDOWN });
}

interface Notes {
  lcp: number;
  /** The loading book closes. */
  ready: number;
  shifts: { at: number; value: number }[];
  /** How long each interaction waited for its frame. */
  interactions: number[];
}

type NotesWindow = Window & { vitals: Notes };

/** Takes note, from before the page exists, of what the browser reports only once. */
async function takeNotes(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const notes: Notes = { lcp: 0, ready: 0, shifts: [], interactions: [] };
    Object.assign(window, { vitals: notes });
    const observe = <T extends PerformanceEntry>(
      options: PerformanceObserverInit & { durationThreshold?: number },
      note: (entry: T) => void,
    ): void => {
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) note(entry as T);
      }).observe({ buffered: true, ...options });
    };
    observe({ type: "largest-contentful-paint" }, ({ startTime }) => {
      notes.lcp = startTime;
    });
    observe<PerformanceEntry & { value: number; hadRecentInput: boolean }>(
      { type: "layout-shift" },
      ({ startTime, value, hadRecentInput }) => {
        // What moves because of a touch is expected.
        if (!hadRecentInput) notes.shifts.push({ at: startTime, value });
      },
    );
    observe<PerformanceEntry & { interactionId: number }>(
      { type: "event", durationThreshold: 16 },
      ({ duration, interactionId }) => {
        // Zero is for events that are not an interaction, such as moving the pointer.
        if (interactionId) notes.interactions.push(duration);
      },
    );
    new MutationObserver((_, observer) => {
      if (!document.querySelector("#loader.is-done")) return;
      notes.ready = performance.now();
      observer.disconnect();
    }).observe(document, { subtree: true, childList: true, attributeFilter: ["class"] });
  });
}

/**
 * Opens `url` for the first time on the slow phone, waits until it has finished
 * loading, then plays: without touches there is no INP. `mathLive` is false for
 * the prologue, which does not download it.
 */
export async function measureVitals(
  page: Page,
  url: string,
  play: (page: Page) => Promise<void>,
  mathLive = true,
): Promise<Vitals> {
  await takeNotes(page);
  await slowDown(page);
  await page.goto(url);
  await waitForRest(page, mathLive);
  const weight = await weigh(page);
  await play(page);
  // The browser reports an interaction a little after its frame.
  await page.waitForTimeout(500);
  const { lcp, shifts, interactions } = await page.evaluate(
    () => (window as unknown as NotesWindow).vitals,
  );
  return { lcp, inp: Math.max(0, ...interactions), cls: worstShift(shifts), ...weight };
}

/**
 * Nothing has downloaded for a while and, in a room, MathLive (the largest part
 * of what loads in advance) has arrived.
 */
async function waitForRest(page: Page, mathLive: boolean): Promise<void> {
  await page.waitForFunction(
    ({ quiet, needsMathLive }) => {
      const files = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      const last = Math.max(...files.map(({ responseEnd }) => responseEnd));
      if (needsMathLive && !customElements.get("math-field")) return false;
      return performance.now() - last >= quiet;
    },
    { quiet: QUIET_MS, needsMathLive: mathLive },
    { polling: 100 },
  );
}

const weigh = (page: Page): Promise<Pick<Vitals, "codeKB" | "totalKB">> =>
  page.evaluate(() => {
    const { ready } = (window as unknown as NotesWindow).vitals;
    const files = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    const [html] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    const kilobytes = (list: PerformanceResourceTiming[]): number =>
      list.reduce((sum, { encodedBodySize }) => sum + encodedBodySize, 0) / 1024;
    return {
      codeKB: kilobytes(
        files.filter(({ name, responseEnd }) => /\.(js|css)$/.test(name) && responseEnd <= ready),
      ),
      totalKB: kilobytes(html ? [...files, html] : files),
    };
  });

/** By definition the CLS is the worst burst: shifts less than 1 s apart, for 5 s at most. */
function worstShift(shifts: Notes["shifts"]): number {
  let worst = 0;
  let burst = { from: -Infinity, last: -Infinity, total: 0 };
  for (const { at, value } of shifts) {
    const same = at - burst.last < 1000 && at - burst.from < 5000;
    burst = same
      ? { ...burst, last: at, total: burst.total + value }
      : { from: at, last: at, total: value };
    worst = Math.max(worst, burst.total);
  }
  return worst;
}
