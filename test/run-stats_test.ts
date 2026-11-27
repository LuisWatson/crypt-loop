import { assert, assertEquals } from "@std/assert";
import { chromium } from "playwright";

const KEY = "crypt-loop-stats-v1";

Deno.test("each finished run is recorded and can be copied out of the game", async (t) => {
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
  const origin = `http://127.0.0.1:${(server.addr as Deno.NetAddr).port}`;
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext();
    await context.grantPermissions(["clipboard-read", "clipboard-write"], {
      origin,
    });
    const page = await context.newPage();
    await page.addInitScript("window.requestAnimationFrame = () => 1;");
    await page.goto(`${origin}/?dbg`);
    await page.waitForFunction(() => "__dbg" in globalThis);
    const js = <T = unknown>(code: string) => page.evaluate(code) as Promise<T>;
    // deno-lint-ignore no-explicit-any
    const records = () => js<any[]>(`JSON.parse(localStorage.getItem('${KEY}') || '[]')`);
    // a run with nothing happening on its own: no spawns, no auto attack
    const quietRun = () =>
      js(`(() => {
        const d = window.__dbg; d.setCls('mage'); d.startRun();
        Object.assign(d.S, { spawnCd: 999, atkCd: 999 });
      })()`);
    // a slime touching the player, past its spawn animation
    const touch = () =>
      js(`(() => {
        const d = window.__dbg;
        const e = d.addEnemy('slime', d.player.position.x + .2, d.player.position.z);
        e.spawnT = 0; d.tick(1);
      })()`);

    await t.step("a death: damage without overkill, offered and chosen cards", async () => {
      await quietRun();
      await js(`(() => { const d = window.__dbg; d.S.pending = 1; d.S.chestCd = 0; d.tick(1); d.openChest(); })()`);
      await page.keyboard.press("1"); // relic
      await page.keyboard.press("2"); // power card
      const slimeHp = await js<number>(`(() => {
        const d = window.__dbg, e = d.addEnemy('slime', 8, 8), hp = e.maxHp;
        d.hurt(e, 1000, 0, 0); return hp;
      })()`);
      // drop the chosen relic's effect: NOVA would kill the slime before it lands a hit, PHOENIX would revive
      await js("window.__dbg.S.relics = {}; window.__dbg.S.inv = 0; window.__dbg.S.hp = 2");
      await touch();
      await js("window.__dbg.S.inv = 0");
      await touch();
      assertEquals(await js("window.__dbg.mode"), "summary");

      const all = await records();
      assertEquals(all.length, 1);
      const r = all[0];
      assertEquals([r.cls, r.floor, r.result, r.dbg], ["mage", 1, "dead", true]);
      assertEquals(r.dmgDealt, Math.round(slimeHp));
      assertEquals(r.dmgTaken, 2);
      assertEquals([r.lv240, r.bossHp], [null, null]);
      assertEquals(Object.values(r.offered), [1, 1, 1, 1, 1, 1]);
      assertEquals(Object.keys(r.chosen).length, 2);
      assert(Object.keys(r.chosen).every((id) => id in r.offered));
      assertEquals(r.up, { smith: 0, temple: 0, tower: 0 });
      assert(!Number.isNaN(Date.parse(r.at)));
    });

    await t.step("giving up is recorded as a quit", async () => {
      await quietRun();
      await page.keyboard.press("p");
      await page.click("#giveupbtn");
      const all = await records();
      assertEquals(all.length, 2);
      assertEquals(all[1].result, "quit");
    });

    await t.step("a win: level at 4:00 and boss HP", async () => {
      await quietRun();
      await js(`(() => {
        const d = window.__dbg;
        Object.assign(d.S, { t: 239.99, wave: 8, level: 7, inv: 999 }); d.tick(1);
        d.hurt(d.S.boss, 1e9, 0, 0); d.tick(90);
      })()`);
      const r = (await records())[2];
      assertEquals([r.result, r.lv240, r.bossHp], ["win", 7, 0]);
    });

    await t.step("settings copies every record to the clipboard", async () => {
      await page.click("#homebtn");
      await page.click("#settingsbtn-town");
      assert((await page.textContent("#statsbtn"))!.includes("3"));
      await page.click("#statsbtn");
      // timed polling: the default polls on requestAnimationFrame, which this page stubs out
      await page.waitForFunction("document.getElementById('statsbtn').textContent.includes('คัดลอกแล้ว')", undefined, { polling: 50 });
      const copied = JSON.parse(await js<string>("navigator.clipboard.readText()"));
      assertEquals(copied.length, 3);
      assertEquals(await page.isVisible("#statsout"), false);
      await page.click("#setclose");
    });

    await t.step("without clipboard access the text is shown, selected, for manual copy", async () => {
      await js("navigator.clipboard.writeText = () => Promise.reject(new Error('blocked'))");
      await page.click("#settingsbtn-town");
      await page.click("#statsbtn");
      await page.waitForSelector("#statsout", { state: "visible" });
      assertEquals(
        await js(`(() => { const a = document.getElementById('statsout');
          return [JSON.parse(a.value).length, a.selectionStart, a.selectionEnd === a.value.length, getComputedStyle(a).userSelect]; })()`),
        [3, 0, true, "text"],
      );
      await page.click("#setclose");
      await page.click("#settingsbtn-town");
      assertEquals(await page.isVisible("#statsout"), false, "reopening starts clean");
      await page.click("#setclose");
    });

    await t.step("only the newest 200 runs are kept, broken data does not stop a run from ending", async () => {
      await js(`localStorage.setItem('${KEY}', JSON.stringify(Array.from({ length: 200 }, (_, i) => ({ old: i }))))`);
      await quietRun();
      await page.keyboard.press("p");
      await page.click("#giveupbtn");
      let all = await records();
      assertEquals([all.length, all[0].old, all[199].result], [200, 1, "quit"]);
      for (const broken of ["not json", '{"a":1}']) {
        await js(`localStorage.setItem('${KEY}', ${JSON.stringify(broken)})`);
        await quietRun();
        await page.keyboard.press("p");
        await page.click("#giveupbtn");
        assertEquals(await js("window.__dbg.mode"), "summary");
        all = await records();
        assertEquals(all.length, 1);
      }
    });
  } finally {
    await browser.close();
    await server.shutdown();
  }
});
