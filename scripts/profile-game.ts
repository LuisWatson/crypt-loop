/// <reference lib="dom" />

import { chromium } from "playwright";

const url = Deno.args[0] ?? "http://localhost:8765/crypt-loop.html?dbg";
if (!new URL(url).searchParams.has("dbg")) {
  throw new Error("The profiling URL must include ?dbg.");
}
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
  });
  await page.goto(url);
  await page.waitForFunction(() => "__dbg" in globalThis);
  const results = await page.evaluate(async () => {
    const dbg = (globalThis as typeof globalThis & {
      __dbg: {
        startRun(): void;
        tick(n: number): void;
        addEnemy(type: string, x: number, z: number): void;
        enemies: unknown[];
        mode: string;
        fxOn: boolean;
        hasPost: boolean;
        S: { spawnCd: number; atkCd: number; inv: number };
      };
    }).__dbg;
    const percentile = (values: number[], p: number) =>
      values[Math.floor((values.length - 1) * p)];
    const summarize = (values: number[]) => {
      values.sort((a, b) => a - b);
      return {
        p50: percentile(values, 0.5),
        p95: percentile(values, 0.95),
        p99: percentile(values, 0.99),
      };
    };
    async function sample(count: number, effects: boolean) {
      const checkbox = document.getElementById("set-fx") as HTMLInputElement;
      checkbox.checked = effects;
      checkbox.dispatchEvent(new Event("input", { bubbles: true }));
      dbg.startRun();
      dbg.S.spawnCd = 1e9;
      dbg.S.atkCd = 1e9;
      dbg.S.inv = 1e9;
      for (let i = 0; i < count; i++) {
        dbg.addEnemy(
          "slime",
          -12 + (i % 15) * 1.6,
          -12 + Math.floor(i / 15) * 2.5,
        );
      }
      const simulation: number[] = [];
      dbg.tick(30);
      for (let i = 0; i < 300; i++) {
        const start = performance.now();
        dbg.tick(1);
        simulation.push(performance.now() - start);
      }
      const frames: number[] = [];
      let previous = await new Promise<number>(requestAnimationFrame);
      for (let i = 0; i < 120; i++) {
        const now = await new Promise<number>(requestAnimationFrame);
        frames.push(now - previous);
        previous = now;
      }
      if (dbg.mode !== "play") throw new Error(`Unexpected mode: ${dbg.mode}`);
      return {
        enemies: dbg.enemies.length,
        effects: dbg.fxOn,
        simulationTickMs: summarize(simulation),
        animationFrameIntervalMs: summarize(frames),
      };
    }
    return {
      webgl2PostProcessing: dbg.hasPost,
      empty: await sample(0, true),
      dense: await sample(150, true),
      denseWithoutEffects: await sample(150, false),
    };
  });
  console.log(JSON.stringify(results, null, 2));
} finally {
  await browser.close();
}
