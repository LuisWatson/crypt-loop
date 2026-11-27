import { assertEquals } from "@std/assert";
import { chromium } from "playwright";

Deno.test("skill input buffers near cooldown and is cleared on screen transitions", async (t) => {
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
    await page.addInitScript("window.requestAnimationFrame = () => 1;");
    await page.goto(
      `http://127.0.0.1:${(server.addr as Deno.NetAddr).port}/?dbg`,
    );
    await page.waitForFunction(() => "__dbg" in globalThis);
    const setup = async (cooldown: number) => {
      await page.evaluate(
        `window.__dbg.setCls('mage'); window.__dbg.startRun(); window.__dbg.S.skillCd = ${cooldown}`,
      );
    };
    const state = () =>
      page.evaluate<{ cooldown: number; buffer: number }>(
        "({cooldown: window.__dbg.S.skillCd, buffer: window.__dbg.S.skillBuffer})",
      );
    const tick = (n: number) => page.evaluate(`window.__dbg.tick(${n})`);

    await t.step(
      "Space buffers a near-ready skill and fires it once",
      async () => {
        await setup(0.1);
        await page.keyboard.press("Space");
        assertEquals((await state()).buffer, 0.15);
        await tick(2);
        assertEquals(
          (await state()).cooldown > 0 && (await state()).cooldown < 0.1,
          true,
        );
        await tick(2);
        assertEquals((await state()).cooldown > 5.9, true);
        assertEquals((await state()).buffer, 0);
      },
    );

    await t.step("touch input uses the same buffer", async () => {
      await setup(0.1);
      await page.dispatchEvent("#skillbtn", "pointerdown");
      await tick(4);
      assertEquals((await state()).cooldown > 5.9, true);
    });

    await t.step("a press exactly 150 ms early is retained", async () => {
      await setup(0.15);
      await page.keyboard.press("Space");
      await tick(5);
      assertEquals((await state()).cooldown > 5.9, true);
    });

    await t.step(
      "presses earlier than the buffer window are ignored",
      async () => {
        await setup(0.151);
        await page.keyboard.press("Space");
        await tick(6);
        assertEquals(await state(), { cooldown: 0, buffer: 0 });
        await page.keyboard.press("Space");
        assertEquals((await state()).cooldown, 6);
      },
    );

    await t.step("pausing discards a pending press", async () => {
      await setup(0.1);
      await page.keyboard.press("Space");
      await page.keyboard.press("p");
      await page.keyboard.press("p");
      await tick(6);
      assertEquals(await state(), { cooldown: 0, buffer: 0 });
    });

    await t.step(
      "opening a relic selection discards a pending press",
      async () => {
        await setup(0.1);
        await page.evaluate("window.__dbg.S.chestCd = 0; window.__dbg.tick(1)");
        await page.keyboard.press("Space");
        await page.evaluate("window.__dbg.openChest()");
        await page.keyboard.press("1");
        await tick(6);
        assertEquals(await state(), { cooldown: 0, buffer: 0 });
      },
    );
  } finally {
    await browser.close();
    await server.shutdown();
  }
});
