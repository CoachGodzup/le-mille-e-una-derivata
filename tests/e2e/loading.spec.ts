import { expect, test, type Page, type Route } from "@playwright/test";
import { prepareGame } from "./support";

// What loads when, and what the player sees meanwhile (`docs/design/loading.md`).
// The addresses are those of the development server and of the build.

const GAME = /\/(main\.ts|assets\/index-[^/]+\.js)/;
const MATHLIVE = /mathlive[^/]*\.js/;
const KITCHEN = /\/(rooms\/kitchen\.ts|assets\/kitchen-[^/]+\.js)/;
const DUEL = /\/(duel\/duel\.ts|assets\/duel-[^/]+\.js)/;
const START = /\/(start\.ts|assets\/start-[^/]+\.js)$/;
const COURT = /\/(rooms\/court\.ts|assets\/court-[^/]+\.js)$/;

/** Holds the matching requests until the returned function is called. */
async function hold(page: Page, url: RegExp): Promise<() => void> {
  let release = (): void => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(url, async (route: Route) => {
    await released;
    await route.continue();
  });
  return release;
}

/** Goes to the end of the 12 seconds after which the book offers to reload. */
const skipLongWait = (page: Page): Promise<void> =>
  page.locator(".loader-late").evaluate((note) => {
    for (const animation of note.getAnimations()) animation.currentTime = 12_500;
  });

const firstDevice = (page: Page) => page.locator("#device-track button").first();

test("the book turns its pages until the room is ready", async ({ page }) => {
  await prepareGame(page);
  const release = await hold(page, GAME);
  await page.goto("/?stanza=cucina", { waitUntil: "commit" });
  const loader = page.locator("#loader");
  await expect(loader.locator(".loader-book")).toHaveCSS("opacity", "1");
  await expect(loader.getByRole("button")).not.toBeVisible();

  release();
  await expect(page.locator("#welcome-dialog")).toBeVisible();
  await expect(loader).not.toBeVisible();
  await expect(page.locator("#room-title")).not.toHaveText("La Corte delle Meridiane");
});

test("the page of the book turns even before any code arrives", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await prepareGame(page);
  const release = await hold(page, GAME);
  await page.goto("/?stanza=cucina", { waitUntil: "commit" });
  const book = page.locator(".loader-book");
  await expect(book).toHaveCSS("opacity", "1");
  const first = await book.screenshot();
  await expect.poll(async () => first.equals(await book.screenshot())).toBe(false);
  release();
});

test("the prologue downloads the music and the plates only when they are needed", async ({
  page,
}) => {
  await prepareGame(page, { prologue: true });
  const requested: string[] = [];
  // `?import` is the development server giving the address of a file, not the file.
  page.on("request", (request) => {
    if (!request.url().includes("?import")) requested.push(request.url());
  });
  const asked = (name: RegExp): boolean => requested.some((url) => name.test(url));

  await page.goto("/");
  const start = page.locator(".book-start");
  await expect(start).toBeVisible();
  await expect.poll(() => asked(/tavola-1/)).toBe(true);
  // MathLive waits until the player is in the room, the next plates until the reader gets close.
  await page.waitForLoadState("networkidle");
  expect(asked(MATHLIVE)).toBe(false);
  expect(asked(/meccanismo|tavola-[23]/)).toBe(false);
  expect(asked(/prologo[^/]*\.mp3$/)).toBe(false);

  await start.click();
  await expect.poll(() => asked(/meccanismo/)).toBe(true);
  await expect.poll(() => asked(/prologo[^/]*\.mp3$/)).toBe(true);
  expect(asked(/tavola-[23]/)).toBe(false);
  await expect(page.locator(".book-frame img")).toBeVisible();
});

test("a mechanism opened before MathLive arrives waits for it", async ({ page }) => {
  await prepareGame(page);
  const release = await hold(page, MATHLIVE);
  await page.goto("/?stanza=cucina");
  await page.locator("#enter-button").click();
  await firstDevice(page).click();
  await expect(page.locator("#loader")).toBeVisible();
  await expect(page.locator("#puzzle-dialog")).not.toBeVisible();

  release();
  await expect(page.locator("#puzzle-dialog")).toBeVisible();
  await expect(page.locator("#loader")).not.toBeVisible();
  await expect(page.locator("#answer-field")).toBeFocused();
});

test("if a part does not arrive the book offers to reload the page", async ({ page }) => {
  await prepareGame(page);
  await page.route(MATHLIVE, (route) => route.abort());
  await page.goto("/?stanza=cucina");
  await page.locator("#enter-button").click();
  await firstDevice(page).click();
  const reload = page.locator("#loader").getByRole("button", { name: "Ricarica la pagina" });
  await expect(reload).toBeVisible();

  await page.unroute(MATHLIVE);
  await reload.click();
  // The welcome is shown only once: the page goes straight back to the room.
  await expect(reload).not.toBeVisible();
  await firstDevice(page).click();
  await expect(page.locator("#answer-field")).toBeFocused();
});

test("the book also waits for the code of the room, and after a while it says so", async ({
  page,
}) => {
  await prepareGame(page);
  const release = await hold(page, KITCHEN);
  await page.goto("/?stanza=cucina", { waitUntil: "commit" });
  const loader = page.locator("#loader");
  const reload = loader.getByRole("button");
  await expect(loader.locator(".loader-book")).toHaveCSS("opacity", "1");
  await expect(reload).not.toBeVisible();
  await skipLongWait(page);
  await expect(reload).toBeVisible();

  // Late, but it arrives: the game starts without reloading.
  release();
  await expect(page.locator("#welcome-dialog")).toBeVisible();
  await expect(loader).not.toBeVisible();
});

test("if the game itself does not arrive the page can still be reloaded", async ({ page }) => {
  await prepareGame(page);
  await page.route(GAME, (route) => route.abort());
  await page.goto("/?stanza=cucina");
  await skipLongWait(page);
  // The language is not known yet: the button speaks both.
  const reload = page.getByRole("button", { name: "Ricarica · Reload" });
  await expect(reload).toBeVisible();

  await page.unroute(GAME);
  await reload.click();
  await expect(page.locator("#welcome-dialog")).toBeVisible();
});

test("a slow duel keeps the book open, then the Vizier speaks", async ({ page }) => {
  await prepareGame(page);
  const release = await hold(page, DUEL);
  await page.goto("/?stanza=specchi&duello", { waitUntil: "commit" });
  const challenge = page.locator("dialog.arrival");
  await expect(page.locator("#room-title")).not.toHaveText("La Corte delle Meridiane");
  await expect(page.locator("#loader")).toBeVisible();
  await expect(challenge).toHaveCount(0);

  release();
  await expect(challenge).toBeVisible();
  await expect(page.locator("#loader")).not.toBeVisible();
});

test("a slow plate never shows the previous picture under the new text", async ({ page }) => {
  await prepareGame(page, { prologue: true });
  const release = await hold(page, /meccanismo[^/]*\.webp$/);
  await page.goto("/", { waitUntil: "commit" });
  await page.locator(".book-start").click();
  const picture = page.locator(".book-frame img");
  await expect(picture).toBeVisible();
  const firstText = await page.locator(".book-text").innerText();

  await page.locator("dialog.book .book-next").click();
  await expect(page.locator(".book-text")).not.toHaveText(firstText);
  await expect(picture).not.toBeVisible();

  release();
  await expect(picture).toBeVisible();
});

test("the arrival after the prologue waits for its figures behind the book", async ({ page }) => {
  await prepareGame(page, { prologue: true });
  const release = await hold(page, /\/sherazade[^/]*\.webp$/);
  await page.goto("/");
  await page.locator(".book-start").click();
  const next = page.locator("dialog.book:not(.arrival) .book-next");
  const plates = await page.locator(".book-dots li").count();
  for (let i = 0; i < plates; i++) await next.click();

  const loader = page.locator("#loader");
  const arrival = page.locator("dialog.arrival");
  await expect(loader).toBeVisible();
  // The page is hidden from the start: the room never shows between the two books.
  await expect(loader).not.toHaveClass(/is-waiting/);
  await expect(arrival).toHaveCount(0);

  release();
  await expect(arrival).toBeVisible();
  await expect(loader).not.toBeVisible();
  const figure = arrival.locator(".dialogue-figure");
  expect(await figure.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test("with the data saver on nothing is downloaded in advance", async ({ page }) => {
  await prepareGame(page);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true } });
  });
  let requested = false;
  page.on("request", (request) => {
    requested ||= MATHLIVE.test(request.url());
  });
  await page.goto("/?stanza=cucina");
  await page.locator("#enter-button").click();
  await page.waitForLoadState("networkidle");
  expect(requested).toBe(false);

  await firstDevice(page).click();
  await expect(page.locator("#answer-field")).toBeFocused();
  expect(requested).toBe(true);
});

test("the room behind the prologue waits for the pictures of the book", async ({ page }) => {
  await prepareGame(page, { prologue: true });
  const release = await hold(page, /copertina[^/]*\.webp$/);
  await page.goto("/", { waitUntil: "commit" });
  await expect(page.locator(".book-start")).toBeVisible();
  await expect(page.locator("#scene .layer")).toHaveCount(0);

  release();
  await expect(page.locator("#scene .layer-mechanism")).toHaveCount(4);
});

test("skipping the prologue before its pictures arrive still shows the room", async ({ page }) => {
  await prepareGame(page, { prologue: true });
  await hold(page, /(copertina|tavola-1)[^/]*\.webp$/);
  await page.goto("/", { waitUntil: "commit" });
  await page.locator("dialog.book .book-skip").click();
  await expect(page.locator("#welcome-dialog")).toBeVisible();
  await expect(page.locator("#scene .layer-mechanism")).toHaveCount(4);
});

/** Makes the first matching request fail; the next ones arrive. */
async function failOnce(page: Page, url: RegExp): Promise<() => boolean> {
  let failed = false;
  await page.route(url, async (route: Route) => {
    if (failed) return route.continue();
    failed = true;
    return route.abort();
  });
  return () => failed;
}

for (const [part, url] of [
  ["the game", START],
  ["the court", COURT],
] as const) {
  test(`if ${part} fails once behind the prologue, the room is drawn when the book closes`, async ({
    page,
  }) => {
    await prepareGame(page, { prologue: true });
    const failed = await failOnce(page, url);
    await page.goto("/");
    await expect.poll(failed).toBe(true);
    await page.locator("dialog.book .book-skip").click();
    await expect(page.locator("#welcome-dialog")).toBeVisible();
    await expect(page.locator("#scene .layer-mechanism")).toHaveCount(4);
  });
}
