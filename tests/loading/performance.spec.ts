import { expect, test, type Page } from "@playwright/test";
import { prepareGame } from "../e2e/support";
import { measureVitals, slowDown, type Vitals } from "./measure";

// Core Web Vitals of the build, on a phone with a slow connection. The limits are
// wide on purpose: they do not certify that the game is fast, they notice when it
// becomes clearly slower. The weights are the same on every machine, so they are
// tighter (`docs/design/testing.md`, «Prestazioni di caricamento»).

/** What the pages have in common; the largest content differs, so each has its own `lcp`. */
const LIMITS = { inp: 500, cls: 0.1, codeKB: 160, totalKB: 1000 };

interface MeasuredPage {
  name: string;
  url: string;
  prologue?: boolean;
  play: (page: Page) => Promise<void>;
  limits: Partial<Vitals> & Pick<Vitals, "lcp">;
}

/** Enters, opens the first mechanism, writes and checks a wrong answer. */
async function tryMechanism(page: Page): Promise<void> {
  await page.locator("#enter-button").tap();
  await page.locator("#device-track button").first().tap();
  await expect(page.locator("#answer-field")).toBeFocused();
  await page.locator("#math-pad .is-digit").first().tap();
  await page.locator("#submit-answer").tap();
  await expect(page.locator("#verification-feedback")).toContainText("non è ancora equivalente");
}

/** Opens the book and turns the first page. */
async function readTale(page: Page): Promise<void> {
  await page.locator(".book-start").tap();
  await expect(page.locator(".book-frame img")).toBeVisible();
  await page.locator("dialog.book .book-next").tap();
}

const PAGES: MeasuredPage[] = [
  {
    name: "prologue",
    url: "/",
    prologue: true,
    play: readTale,
    // Only the prologue is in the entry: more code means the split has broken.
    limits: { lcp: 5000, codeKB: 100, totalKB: 1100 },
  },
  { name: "kitchen", url: "/?stanza=cucina", play: tryMechanism, limits: { lcp: 3000 } },
  // The heaviest room to draw.
  { name: "fountains", url: "/?stanza=fontane", play: tryMechanism, limits: { lcp: 5000 } },
  // The room that also prepares the duel.
  { name: "mirrors", url: "/?stanza=specchi", play: tryMechanism, limits: { lcp: 5000 } },
];

test.beforeEach(async ({ page }) => {
  // As it is online: no server, the game checks the answers by itself.
  await page.route("**/api/**", (route) => route.abort());
});

for (const { name, url, prologue = false, play, limits } of PAGES) {
  test(`${name} stays within the limits`, async ({ page }) => {
    await prepareGame(page, { prologue });
    const vitals = await measureVitals(page, url, play, !prologue);
    const allowed: Vitals = { ...LIMITS, ...limits };
    for (const measure of ["lcp", "inp", "cls", "codeKB", "totalKB"] as const) {
      const value = Number(vitals[measure].toFixed(measure === "cls" ? 3 : 0));
      process.stdout.write(`    ${name} ${measure}: ${value} (limit ${allowed[measure]})\n`);
      // Zero would mean that nothing was measured; only a page can stay perfectly still.
      if (measure !== "cls") expect.soft(value, measure).toBeGreaterThan(0);
      expect.soft(value, measure).toBeLessThanOrEqual(allowed[measure]);
    }
  });
}

test("on a slow phone a mechanism can be opened before everything has loaded", async ({ page }) => {
  await prepareGame(page);
  await slowDown(page);
  await page.goto("/?stanza=cucina", { waitUntil: "commit" });
  await tryMechanism(page);
});
