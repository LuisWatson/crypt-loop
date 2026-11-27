import { assertEquals } from "@std/assert";
import { chromium } from "playwright";

const TRIALS = 4000;
const TOLERANCE = 0.03; // about 4 standard errors at 4000 trials

Deno.test("level-up and relic screens offer every eligible card equally often", async (t) => {
  const html = await Deno.readTextFile(
    new URL("../crypt-loop.html", import.meta.url),
  );
  const server = Deno.serve(
    { hostname: "127.0.0.1", port: 0, onListen: () => {} },
    () =>
      new Response(html, {
        headers: { "content-type": "text/html; charset=utf-8" },
      }),
  );
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    // seeded Math.random (mulberry32) so the sampled frequencies are the same on every run
    await page.addInitScript(`
      window.requestAnimationFrame = () => 1;
      let seed = 12345;
      Math.random = () => {
        seed = (seed + 0x6D2B79F5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    `);
    await page.goto(
      `http://127.0.0.1:${(server.addr as Deno.NetAddr).port}/?dbg`,
    );
    await page.waitForFunction(() => "__dbg" in globalThis);

    // each trial opens a chest (relic screen) with one level-up pending, so the card screen follows it
    const run = (cls: string) =>
      page.evaluate<
        {
          relics: Record<string, number>;
          cards: Record<string, number>;
          badScreens: number;
        }
      >(`(() => {
        const d = window.__dbg, relics = {}, cards = {};
        let badScreens = 0;
        d.save.unlocked.${cls} = true; d.setCls('${cls}'); d.startRun();
        const read = into => {
          const names = [...document.querySelectorAll('#cards .card .nm')].map(n => n.textContent);
          if (names.length !== 3 || new Set(names).size !== 3) badScreens++;
          for (const n of names) into[n] = (into[n] || 0) + 1;
          window.dispatchEvent(new KeyboardEvent('keydown', { key: '1' }));
        };
        for (let i = 0; i < ${TRIALS}; i++) {
          // empty floor: a kill or gem pickup during tick() would open an extra level screen
          d.enemies.length = 0; d.gems.length = 0;
          Object.assign(d.S, { t: 0, picks: {}, relics: {}, orbit: 0, pending: 1, chestCd: 0, spawnCd: 999, inv: 999, atkCd: 999 });
          d.tick(1);
          d.openChest();
          read(relics);
          read(cards);
        }
        return { relics, cards, badScreens };
      })()`);

    const assertEven = (counts: Record<string, number>, pool: number) => {
      const rates = Object.entries(counts).map(([name, n]) =>
        [name, n / TRIALS] as const
      );
      assertEquals(rates.length, pool, `every card of the pool shows up`);
      const fair = 3 / pool;
      assertEquals(
        rates.filter(([, r]) => Math.abs(r - fair) > TOLERANCE).map((
          [name, r],
        ) => `${name} ${(r * 100).toFixed(1)}%`),
        [],
        `offer rates should be near ${(fair * 100).toFixed(1)}%`,
      );
    };

    for (const [cls, pool] of [["mage", 10], ["knight", 9], ["ranger", 9]]) {
      await t.step(`${cls}: powers and relics`, async () => {
        const result = await run(cls as string);
        assertEquals(result.badScreens, 0, "3 distinct cards per screen");
        assertEven(result.cards, pool as number);
        assertEven(result.relics, 6);
      });
    }
  } finally {
    await browser.close();
    await server.shutdown();
  }
});
