import { assert, assertAlmostEquals, assertEquals, assertStringIncludes } from "@std/assert";
import { chromium } from "playwright";

const OLD_SAVE = {
  gold: 500, tal: { mage: {}, knight: {}, ranger: {} },
  unlocked: { mage: true, knight: true, ranger: false }, cls: "mage", runs: 3, best: { floor: 1, t: 90, won: false },
};

Deno.test("dual-blade class", async (t) => {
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
    page.setDefaultTimeout(5000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript("window.requestAnimationFrame = () => 1;");
    // a save made before the class existed
    await page.addInitScript(`localStorage.setItem("crypt-loop-save-v1", ${JSON.stringify(JSON.stringify(OLD_SAVE))})`);
    await page.goto(
      `http://127.0.0.1:${(server.addr as Deno.NetAddr).port}/?dbg`,
    );
    await page.waitForFunction(() => "__dbg" in globalThis, undefined, { polling: 50 })
      .catch((e) => { throw new Error(`${e.message} | page errors: ${errors}`); });
    const js = <T = unknown>(code: string) => page.evaluate(code) as Promise<T>;
    // a run with nothing happening on its own: no spawns, no auto attack, no damage.
    // mk() places a motionless 1000 HP slime at `ang` radians from +z, `dist` away.
    const quietRun = (cls = "dual") =>
      js(`(() => {
        const d = window.__dbg; d.setCls('${cls}'); d.startRun();
        Object.assign(d.S, { spawnCd: 999, atkCd: 999, inv: 999 });
        window.mk = (ang, dist) => {
          const e = d.addEnemy('slime', d.player.position.x + Math.sin(ang) * dist, d.player.position.z + Math.cos(ang) * dist);
          Object.assign(e, { spawnT: 0, speed: 0, kb: 0, hp: 1000, maxHp: 1000 });
          return e;
        };
        // one normal attack; returns the damage each given enemy took, in units of S.dmg
        window.attack = (...es) => {
          const before = es.map(e => e.hp);
          d.S.atkCd = 0; d.tick(1); d.S.atkCd = 999;
          return es.map((e, i) => Math.round((before[i] - e.hp) / d.S.dmg * 100) / 100);
        };
      })()`);

    await t.step("an old save can pick it at the guild", async () => {
      await page.click("#enterbtn");
      await js("window.__dbg.openShop('guild')");
      await page.click('#shopbody [data-v="dual"]');
      assertEquals(await js("window.__dbg.save.cls"), "dual");
      await page.click('#shopbody [data-act="talents"]');
      assertEquals(await page.locator("#shopbody .card").count(), 6);
      await page.keyboard.press("Escape");
    });

    await t.step("every class is free, even on a save that never bought it", async () => {
      await js("window.__dbg.openShop('guild')");
      assert(!(await page.innerText("#shopbody .cards")).includes("ปลดล็อก"), "a class still has a price");
      await page.click('#shopbody [data-v="ranger"]');
      assertEquals(await js("[window.__dbg.save.cls, window.__dbg.save.gold]"), ["ranger", 500]);
      await page.keyboard.press("Escape");
      await page.click("#guidebtn-town");
      await page.click('#guidetabs [data-tab="cls"]');
      assertStringIncludes(await page.innerText("#guidebody"), "ปลดล็อกแล้ว");
      await page.click("#guideclose");
    });

    await t.step("starts a run with its own stats", async () => {
      await quietRun();
      const s = await js<Record<string, unknown>>(
        "(({ weapon, maxHp, dmg, rate, arc, reach, speed }) => ({ weapon, maxHp, dmg, rate, arc, reach, speed }))(window.__dbg.S)",
      );
      assertEquals(s, { weapon: "dual", maxHp: 11, dmg: 1.5, rate: 2.4, arc: 1.6, reach: 1.8, speed: 5.4 });
    });

    await t.step("attacks in melee, alternating right and left", async () => {
      await quietRun();
      const [hits, bullets] = await js<[number[][], number]>(`(() => {
        const front = mk(0, 1.2), side = mk(1.1, 1.6);
        return [[attack(front, side), attack(front, side), attack(front, side)], window.__dbg.nb];
      })()`);
      assertEquals(hits, [[1, 1], [1, 0], [1, 1]]);
      assertEquals(bullets, 0);
    });

    await t.step("waits for a target the blades can reach instead of cutting air", async () => {
      await quietRun();
      const r = await js(`(() => {
        const d = window.__dbg, e = mk(0, 2.8);
        d.S.atkCd = 0; d.tick(1);
        const early = [d.S.swings, d.S.atkCd <= 0];
        e.z = d.player.position.z + 2; d.tick(1);
        return [...early, d.S.swings, (1000 - e.hp) / d.S.dmg];
      })()`);
      assertEquals(r, [0, true, 1, 1]);
      // a big body is in reach from further away
      const golem = await js(`(() => {
        const d = window.__dbg; d.enemies.forEach(e => e.dead = true);
        const g = d.addEnemy('golem', d.player.position.x, d.player.position.z + 2.4);
        Object.assign(g, { spawnT: 0, speed: 0, kb: 0, hp: 1000, maxHp: 1000 });
        return attack(g);
      })()`);
      assertEquals(golem, [1]);
    });

    await t.step("FLURRY turns every 4th, then every 3rd attack into a double cut", async () => {
      for (const [lv, expected] of [[0, [1, 1, 1, 1, 1, 1]], [1, [1, 1, 1, 2, 1, 1]], [2, [1, 1, 2, 1, 1, 2]]] as const) {
        await quietRun();
        const got = await js(`(() => { window.__dbg.S.flurry = ${lv}; const e = mk(0, 1.2); return [1,2,3,4,5,6].map(() => attack(e)[0]); })()`);
        assertEquals(got, expected, `flurry ${lv}`);
      }
    });

    await t.step("BLADE DANCE spins through five hits all around, safely", async () => {
      await quietRun();
      const r = await js<{ inv: number; cd: number; behind: number; far: number; during: number; moved: number }>(`(() => {
        const d = window.__dbg; d.S.inv = 0; d.S.atkCd = 0;
        const behind = mk(Math.PI, 1.8), far = mk(Math.PI / 2, 6);
        d.useSkill();
        const inv = d.S.inv, cd = d.S.skillCd, from = d.player.position.x;
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd' }));
        d.tick(3); const during = d.S.swings; // the normal attack waits for the dance to end
        d.tick(3);
        window.dispatchEvent(new KeyboardEvent('keyup', { key: 'd' }));
        const moved = d.player.position.x - from;
        d.S.atkCd = 999; d.tick(40);
        return { inv, cd, behind: (1000 - behind.hp) / d.S.dmg, far: 1000 - far.hp, during, moved };
      })()`);
      assertAlmostEquals(r.behind, 3, 1e-6); // 5 x 0.6
      assertEquals(r.far, 0);
      assertEquals(r.cd, 6);
      assert(r.inv >= 0.5);
      assertEquals(r.during, 0);
      assert(r.moved > 0.5, `moved ${r.moved}`);
    });

    // open a card screen holding only `card` and the owned cards still below max: every other power is maxed
    const offerOnly = async (card: string, owned: Record<string, number>) => {
      await js(`(() => {
        const d = window.__dbg, maxed = {};
        for (const id of ['dmg','rate','multi','pierce','blast','wide','whirl','flurry','orbit','speed','hp','magnet','regen']) maxed[id] = 99;
        delete maxed['${card}'];
        Object.assign(d.S, { picks: { ...maxed, ...${JSON.stringify(owned)} }, pending: 1, chestCd: 0 });
        d.tick(1); d.openChest();
      })()`);
      await page.keyboard.press("1"); // relic screen first, then the card screen
      await js("window.__dbg.S.relics = {}");
    };
    const cardNames = () => page.locator("#cards .card .nm").allInnerTexts();
    const pick = (name: string) => page.locator("#cards .card").filter({ has: page.locator(".nm", { hasText: name }) }).click();

    await t.step("gets WIDE and FLURRY but no projectile or WHIRL cards", async () => {
      await quietRun();
      const seen = new Set<string>();
      await js("Object.assign(window.__dbg.S, { picks: { dmg: 99, rate: 99, orbit: 99, speed: 99, hp: 99, magnet: 99, regen: 99 }, pending: 1, chestCd: 0 })");
      await js("window.__dbg.tick(1); window.__dbg.openChest()");
      await page.keyboard.press("1");
      for (const n of await cardNames()) seen.add(n);
      assertEquals([...seen].sort(), ["FLURRY", "WIDE"]);
      await page.keyboard.press("1");
    });

    await t.step("TEMPEST: FLURRY 2 + HASTE 2 makes the double cut hit all around", async () => {
      await quietRun();
      await offerOnly("flurry", { rate: 2, flurry: 1 });
      assertStringIncludes(await page.innerText("#cards"), "TEMPEST");
      await js("window.__dbg.S.flurry = 1");
      await pick("FLURRY");
      assertEquals(await js("window.__dbg.S.syn.tempest"), true);
      const hits = await js(`(() => {
        window.__dbg.S.atkCd = 999;
        const front = mk(0, 1.2), back = mk(Math.PI, 1.6);
        return [1, 2, 3].map(() => attack(front, back));
      })()`);
      assertEquals(hits, [[1, 0], [1, 0], [2, 2]]);
    });

    await t.step("the knight still swings once per attack", async () => {
      await quietRun("knight");
      assertEquals(await js("(() => { const e = mk(0, 1.2); return [attack(e)[0], window.__dbg.S.arc, window.__dbg.S.reach]; })()"), [1, 2.1, 2.1]);
    });

    await t.step("guide book describes the class", async () => {
      await js("window.__dbg.setCls('dual'); window.__dbg.startRun()");
      await page.keyboard.press("p");
      await page.click("#guidebtn-pause");
      await page.click('#guidetabs [data-tab="cls"]');
      const text = await page.innerText("#guidebody");
      for (const s of ["DUELIST", "BLADE DANCE", "FLURRY", "KEEN EDGE", "ดาบ"]) assertStringIncludes(text, s);
      assert(!/undefined|NaN|\[object|\bdual\b/.test(text), text);
    });

    assertEquals(errors, []);
  } finally {
    await browser.close();
    await server.shutdown();
  }
});
