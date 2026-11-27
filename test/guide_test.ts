import { assert, assertEquals, assertStringIncludes } from "@std/assert";
import { chromium } from "playwright";

Deno.test("in-game guide book", async (t) => {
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
    const mode = () => page.evaluate<string>("window.__dbg.mode");
    const body = () => page.innerText("#guidebody");
    const tab = (id: string) => page.click(`#guidetabs [data-tab="${id}"]`);
    const focusInGuide = () =>
      page.evaluate<boolean>("!!document.activeElement.closest('#guide')");
    const escapes = async () => {
      let n = 0;
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press("Shift+Tab");
        const outside = await page.evaluate<boolean>(
          "document.activeElement !== document.body && !document.activeElement.closest('#guide')",
        );
        if (outside) n++;
      }
      return n;
    };

    await t.step("opens from the title screen, modal, Esc returns", async () => {
      await page.click("#guidebtn-title");
      assertEquals(await mode(), "guide");
      assert(await focusInGuide());
      assertEquals(await escapes(), 0);
      await page.keyboard.press("Escape");
      assertEquals(await mode(), "title");
      assert(await page.isHidden("#guide"));
    });

    await t.step("class tab is generated from the data tables", async () => {
      await page.click("#guidebtn-title");
      await tab("cls");
      await page.click('#guidebody [data-cls="knight"]');
      const text = await body();
      for (const s of ["KNIGHT", "HP 16", "CHARGE", "IRON ARM", "40 / 60 / 90", "WIDE", "WHIRL"]) {
        assertStringIncludes(text, s);
      }
      assert(!text.includes("OVERCHANNEL"), "shows another class's talent");
    });

    await t.step("every tab lists its entries", async () => {
      const expected: Record<string, string[]> = {
        town: ["SMITH", "TEMPLE", "TOWER", "400"],
        power: ["POWER", "MEND", "SPLIT", "WHIRL"],
        relic: ["VOLATILE", "RUSH", "PHOENIX"],
        foe: ["SLIME", "IMP", "BONE KING", "FIRE DRAGON", "768"],
        play: ["SPACE", "04:00"],
      };
      for (const [id, words] of Object.entries(expected)) {
        await tab(id);
        const text = await body();
        for (const s of words) assertStringIncludes(text, s);
        assert(!/undefined|NaN|\[object/.test(text), `bad value in tab ${id}`);
      }
      await page.click("#guideclose");
      assertEquals(await mode(), "title");
    });

    await t.step("opens from town", async () => {
      await page.click("#enterbtn");
      await page.click("#guidebtn-town");
      assertEquals(await mode(), "guide");
      assertEquals(await escapes(), 0);
      await page.click("#guideclose");
      assertEquals(await mode(), "town");
    });

    await t.step("opens from pause and never resumes the run by itself", async () => {
      await page.evaluate("window.__dbg.startRun()");
      await page.keyboard.press("p");
      await page.click("#guidebtn-pause");
      assertEquals(await escapes(), 0);
      await page.keyboard.press("p");
      await page.keyboard.press(" ");
      assertEquals(await mode(), "guide");
      await page.keyboard.press("Escape");
      assertEquals(await mode(), "pause");
      assertEquals(await page.evaluate("window.__dbg.S.skillBuffer"), 0);
      await page.click("#resumebtn");
      assertEquals(await mode(), "play");
    });

    await t.step("arrow keys scroll the page, close stays on screen on a phone", async () => {
      await page.setViewportSize({ width: 375, height: 640 });
      await page.keyboard.press("p");
      await page.click("#guidebtn-pause");
      await tab("cls");
      const top = () => page.evaluate<number>("document.getElementById('guidebody').scrollTop");
      assertEquals(await top(), 0);
      await page.keyboard.press("ArrowDown");
      assert(await top() > 0);
      const close = await page.locator("#guideclose").boundingBox();
      assert(close && close.y >= 0 && close.y + close.height <= 640, "close button off screen");
      const panel = await page.locator("#guide .panel").boundingBox();
      assert(
        panel && panel.x >= 0 && panel.x + panel.width <= 375,
        `panel off screen: ${JSON.stringify(panel)}`,
      );
      const overflow = await page.evaluate<number>(
        "(b => b.scrollWidth - b.clientWidth)(document.getElementById('guidebody'))",
      );
      assert(overflow <= 0, `horizontal overflow ${overflow}px`);
    });

    assertEquals(errors, []);
  } finally {
    await browser.close();
    await server.shutdown();
  }
});
