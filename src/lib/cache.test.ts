import { describe, expect, it, vi } from "vitest";
import { createCache } from "./cache";

function fakeClock(start = 1_000_000) {
  let time = start;
  return {
    now: () => time,
    advance: (ms: number) => {
      time += ms;
    },
  };
}

describe("createCache", () => {
  it("loads once and serves the cached value until the TTL runs out", async () => {
    const clock = fakeClock();
    const cache = createCache<string>({ ttlMs: 1000, now: clock.now });
    const load = vi.fn().mockResolvedValue("A");

    const first = await cache.getOrLoad("FI615", load);
    expect(first).toMatchObject({ value: "A", hit: false });

    clock.advance(999);
    const second = await cache.getOrLoad("FI615", load);
    expect(second).toMatchObject({ value: "A", hit: true });
    expect(load).toHaveBeenCalledTimes(1);

    clock.advance(1);
    load.mockResolvedValue("B");
    const third = await cache.getOrLoad("FI615", load);
    expect(third).toMatchObject({ value: "B", hit: false });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("runs only one load when the same key is requested at the same time", async () => {
    const cache = createCache<string>({ ttlMs: 1000 });
    let resolve!: (value: string) => void;
    const load = vi.fn(
      () =>
        new Promise<string>((r) => {
          resolve = r;
        }),
    );

    const a = cache.getOrLoad("FI615", load);
    const b = cache.getOrLoad("FI615", load);
    resolve("A");

    expect(await a).toMatchObject({ value: "A", hit: false });
    expect(await b).toMatchObject({ value: "A", hit: true });
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("does not cache a failed load", async () => {
    const cache = createCache<string>({ ttlMs: 1000 });
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValueOnce("A");

    await expect(cache.getOrLoad("FI615", load)).rejects.toThrow("down");
    expect(await cache.getOrLoad("FI615", load)).toMatchObject({ value: "A" });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("drops the oldest entry when it is full", async () => {
    const cache = createCache<string>({ ttlMs: 1000, maxEntries: 2 });
    await cache.getOrLoad("a", async () => "a");
    await cache.getOrLoad("b", async () => "b");
    await cache.getOrLoad("c", async () => "c");

    const reload = vi.fn().mockResolvedValue("a2");
    expect(await cache.getOrLoad("a", reload)).toMatchObject({ hit: false });
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
