import { describe, expect, it, vi } from "vitest";
import { lazy } from "../shared/lazy";

describe("lazy", () => {
  it("loads once, even when asked twice at the same time", async () => {
    const load = vi.fn(() => Promise.resolve({}));
    const get = lazy(load);
    const [first, second] = await Promise.all([get(), get()]);
    expect(first).toBe(second);
    expect(await get()).toBe(first);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("tries again after a failure", async () => {
    const load = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce("loaded");
    const get = lazy(load);
    await expect(get()).rejects.toThrow("offline");
    await expect(get()).resolves.toBe("loaded");
  });
});
