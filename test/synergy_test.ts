import { assert, assertAlmostEquals, assertEquals, assertStringIncludes } from "@std/assert";
import { chromium } from "playwright";

const PAIRS = {
  mage: { id: "firestorm", name: "FIRESTORM", a: "blast", b: "dmg" },
  knight: { id: "bladestorm", name: "BLADE STORM", a: "whirl", b: "orbit" },
  ranger: { id: "arrowrain", name: "ARROW RAIN", a: "multi", b: "pierce" },
};

Deno.test("build synergies: two cards at level 2 switch on a bonus", async (t) => {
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
    await page.goto(
      `http://127.0.0.1:${(server.addr as Deno.NetAddr).port}/?dbg`,
    );
    await page.waitForFunction(() => "__dbg" in globalThis);
    const js = <T = unknown>(code: string) => page.evaluate(code) as Promise<T>;
    // a run with nothing happening on its own: no spawns, no auto attack, no damage
    const quietRun = (cls: string) =>
      js(`(() => {
        const d = window.__dbg; d.save.unlocked.${cls} = true; d.setCls('${cls}'); d.startRun();
        Object.assign(d.S, { spawnCd: 999, atkCd: 999, inv: 999 });
      })()`);
    // open a card screen holding only `card` and the owned cards still below max: every other power is maxed
    const offerOnly = async (card: string, owned: Record<string, number>) => {
      await js(`(() => {
        const d = window.__dbg, maxed = {};
        for (const id of ['dmg','rate','multi','pierce','blast','wide','whirl','orbit','speed','hp','magnet','regen']) maxed[id] = 99;
        delete maxed['${card}'];
        Object.assign(d.S, { picks: { ...maxed, ...${JSON.stringify(owned)} }, pending: 1, chestCd: 0 });
        d.tick(1); d.openChest();
      })()`);
      await page.keyboard.press("1"); // relic screen first, then the card screen
      await js("window.__dbg.S.relics = {}");
    };
    const NAMES: Record<string, string> = { dmg: "POWER", orbit: "BLADES", whirl: "WHIRL", multi: "SPLIT", pierce: "LANCE", blast: "BLAST" };
    const card = (id: string) =>
      page.locator("#cards .card").filter({ has: page.locator(".nm", { hasText: NAMES[id] }) });
    const cardText = (id: string) => card(id).innerText();
    const pick = (id: string) => card(id).click();
    const state = (id: string) => js<boolean>(`!!window.__dbg.S.syn.${id}`);

    for (const [cls, p] of Object.entries(PAIRS)) {
      await t.step(`${cls}: the pick that completes the pair activates ${p.name}`, async () => {
        await quietRun(cls);
        assertEquals(await js("Object.keys(window.__dbg.S.syn).length"), 0);
        await offerOnly(p.a, { [p.b]: 2 });
        assertStringIncludes(await cardText(p.a), p.name);
        assert(!(await cardText(p.b)).includes(p.name), "no hint on a card that already has enough levels");
        await pick(p.a); // first level of the second card: not enough yet
        assertEquals(await state(p.id), false);
        await offerOnly(p.a, { [p.a]: 1, [p.b]: 2 });
        await pick(p.a);
        assertEquals(await state(p.id), true);
        assertStringIncludes(await page.innerText("#relics"), p.name);
        assertStringIncludes(await page.innerText("#toast"), p.name);
        await offerOnly(p.a, { [p.a]: 2, [p.b]: 2 });
        assert(!(await cardText(p.a)).includes(p.name), "an active synergy is not advertised again");
        await pick(p.a);
      });
    }

    await t.step("a pair only counts for its own class", async () => {
      await quietRun("mage");
      await offerOnly("pierce", { multi: 2, pierce: 1 });
      assert(!(await cardText("pierce")).includes("ARROW RAIN"));
      await pick("pierce");
      // the maxed filler picks complete the mage's own pair, so check only the ranger's
      assertEquals(await state("arrowrain"), false);
    });

    await t.step("FIRESTORM widens the blast", async () => {
      const splash = async (on: boolean) => {
        await quietRun("mage");
        return await js<boolean>(`(() => {
          const d = window.__dbg; d.S.blast = 2; if (${on}) d.S.syn.firestorm = true;
          const mk = (x, z) => { const e = d.addEnemy('slime', x, z); Object.assign(e, { spawnT: 0, speed: 0, hp: 1000, maxHp: 1000 }); return e; };
          mk(4, 0); const side = mk(4, 2.6);
          d.S.atkCd = 0; d.tick(1); d.S.atkCd = 999; d.tick(15);
          return side.hp < side.maxHp;
        })()`);
      };
      assertEquals([await splash(false), await splash(true)], [false, true]);
    });

    await t.step("BLADE STORM spins faster and hits the same enemy sooner", async () => {
      const spin = async (on: boolean) => {
        await quietRun("knight");
        await offerOnly("orbit", {});
        await pick("orbit");
        return await js<[number, number]>(`(() => {
          const d = window.__dbg; if (${on}) d.S.syn.bladestorm = true;
          d.S.orbitAng = 0;
          const a = 3.4 * (${on} ? 1.8 : 1) / 30;
          const e = d.addEnemy('slime', d.player.position.x + Math.sin(a) * 1.7, d.player.position.z + Math.cos(a) * 1.7);
          Object.assign(e, { spawnT: 0, speed: 0, hp: 1000, maxHp: 1000, kb: 0 });
          d.tick(1);
          return [d.S.orbitAng, e.oCd + 1 / 30];
        })()`);
      };
      const [slow, slowCd] = await spin(false), [fast, fastCd] = await spin(true);
      assertAlmostEquals(fast / slow, 1.8, 1e-6);
      assertAlmostEquals(slowCd, 0.35, 1e-6);
      assertAlmostEquals(fastCd, 0.2, 1e-6);
    });

    await t.step("ARROW RAIN adds a ring of 12 arrows to every 4th attack", async () => {
      const volleys = async (on: boolean) => {
        await quietRun("ranger");
        return await js<number[]>(`(() => {
          const d = window.__dbg; if (${on}) d.S.syn.arrowrain = true;
          const e = d.addEnemy('slime', 12, 0); Object.assign(e, { spawnT: 0, speed: 0, hp: 1000, maxHp: 1000 });
          return Array.from({ length: 4 }, () => { const n = d.nb; d.S.atkCd = 0; d.tick(1); return d.nb - n; });
        })()`);
      };
      assertEquals(await volleys(false), [1, 1, 1, 1]);
      assertEquals(await volleys(true), [1, 1, 1, 13]);
    });

    await t.step("run statistics and the guide book list synergies", async () => {
      await quietRun("mage");
      await js("window.__dbg.S.syn.firestorm = true");
      await page.keyboard.press("p");
      await page.click("#giveupbtn");
      const last = await js<{ syn: string[] }>("JSON.parse(localStorage.getItem('crypt-loop-stats-v1')).at(-1)");
      assertEquals(last.syn, ["firestorm"]);
      await page.click("#homebtn");
      await page.click("#guidebtn-town");
      await page.click('#guidetabs [data-tab="power"]');
      const text = await page.innerText("#guidebody");
      for (const p of Object.values(PAIRS)) assertStringIncludes(text, p.name);
      assert(!/undefined|NaN|\[object/.test(text));
    });

    assertEquals(errors, []);
  } finally {
    await browser.close();
    await server.shutdown();
  }
});
