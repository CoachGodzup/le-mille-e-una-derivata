import { expect, test, type Locator, type Page } from "@playwright/test";

/** Opens the duel in preview, where the debug strip simulates answers and time. */
async function openDuel(page: Page): Promise<Locator> {
  await page.goto("/?stanza=specchi&anteprima&duello");
  const next = page.locator("dialog.arrival .book-next");
  // The first test of the suite: the server may still be preparing the modules.
  await expect(next).toBeVisible({ timeout: 30_000 });
  while (await next.isVisible()) await next.click();
  const duel = page.locator("dialog.duel");
  await expect(duel.locator(".duel-play")).toHaveClass(/is-live/, { timeout: 10_000 });
  await duel.locator(".duel-debug-strip summary").click();
  return duel;
}

test("the verdict tells a defeat, a victory and a defeat with the seal already won", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const duel = await openDuel(page);
  const result = duel.locator(".duel-result");
  const line = result.locator(".duel-result-line");
  const record = result.locator(".duel-record");
  const primary = result.locator(".duel-primary");
  const live = duel.locator(".duel-play");
  const timeUp = duel.getByRole("button", { name: "Fine tempo" });
  const right = duel.getByRole("button", { name: "Giusta" });

  await timeUp.click();
  await expect(result).toHaveAttribute("data-outcome", "perso");
  await expect(line).toHaveText(/^Ancora .+ e sarebbe stata tua\.$/);
  await expect(record).toHaveText(/^Tentativo 1 · .+ a mani vuote$/);
  await expect(primary).toHaveText("Riprova");

  await primary.click();
  await expect(live).toHaveClass(/is-live/, { timeout: 10_000 });
  await expect(async () => {
    if (await result.isHidden()) await right.click({ timeout: 500 });
    await expect(result).toBeVisible({ timeout: 100 });
  }).toPass({ timeout: 20_000 });
  await expect(result).toHaveAttribute("data-outcome", "vinto");
  await expect(line).toHaveText(/^Hai tirato a te la borsa in \d+ second/);
  await expect(record).toHaveText("Tentativo 2 · nuovo record personale");
  await expect(primary).toHaveText("Continua");

  await result.getByRole("button", { name: "Gioca ancora" }).click();
  await expect(live).toHaveClass(/is-live/, { timeout: 10_000 });
  await timeUp.click();
  await expect(result).toHaveAttribute("data-outcome", "perso");
  await expect(record).toHaveText("Hai già vinto un tentativo: il sigillo resta tuo.");
  await expect(primary).toHaveText("Continua");
  await expect(result.locator(".duel-secondary")).toHaveText("Riprova");
  expect(errors).toEqual([]);
});
