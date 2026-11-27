import { assertEquals } from "@std/assert";
import { chromium } from "playwright";

Deno.test("settings is modal: buttons behind it cannot be reached", async (t) => {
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
    const mode = () => page.evaluate<string>("window.__dbg.mode");
    const focusId = () => page.evaluate<string>("document.activeElement.id");
    // walk backwards through the whole tab order, collecting every focused control
    const tabbable = async () => {
      const seen = new Set<string>();
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press("Shift+Tab");
        seen.add(await focusId());
      }
      return [...seen];
    };
    const inSettings = ["set-fx", "set-fps", "set-master", "set-music", "set-sfx", "statsbtn", "statsout", "setclose"];
    const outside = async () =>
      (await tabbable()).filter((id) => id && !inSettings.includes(id));

    await t.step("from the title screen", async () => {
      await page.click("#settingsbtn-title");
      assertEquals(await outside(), []);
      await page.click("#setclose");
      assertEquals(await mode(), "title");
    });

    await t.step("from pause during a run", async () => {
      await page.evaluate("window.__dbg.startRun()");
      await page.keyboard.press("p");
      await page.click("#settingsbtn-pause");
      assertEquals(await outside(), []);
      assertEquals(await mode(), "settings");
    });

    await t.step("closing makes the screen behind usable again", async () => {
      await page.keyboard.press("Escape");
      assertEquals(await mode(), "pause");
      await page.click("#resumebtn");
      assertEquals(await mode(), "play");
    });
  } finally {
    await browser.close();
    await server.shutdown();
  }
});
