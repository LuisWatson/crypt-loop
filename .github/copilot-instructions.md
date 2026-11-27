# Copilot instructions

## Project architecture

- The game runs from `crypt-loop.html`: HTML, CSS, Three.js r128, and one inline IIFE. Its script is organized by banner sections; keep gameplay changes within the existing sections and patterns.
- The global `mode` selects the active screen and whether the frame loop advances the dungeon or town. The town and dungeon are separate scenes; `cur` and `curCol` point to the active scene. Scene transitions call `clearAll()` and reuse the shared player, so newly spawned runtime objects must be added to the active scene and tracked for cleanup.
- `S` is rebuilt per run from class data, upgrades, and talents. Persistent progression is `save` in localStorage. `loadSave()` merges saved values with `defSave()`; bump the save key only for incompatible schema changes.
- Balance and progression data live in tables in the game script (`CLS`, `META`, `TALENTS`, `DEF`, `UPG`, `RELICS`, and `BOSSES`). Prefer extending those tables and their existing application paths over duplicating values in UI or update logic.
- Deno TypeScript tools are separate from the game runtime. `scripts/` provides interactive Chromium scene/checkpoint utilities; `test/visual/` captures scenario-based screenshots and compares them with accepted baselines. `lib/renderer-info.ts` is shared by the tools and visual tests.

## Build, test, and lint

- There is no game build or lint task. Run the game directly in a browser; for local browser testing, start `python -m http.server 8765` and open `http://localhost:8765/crypt-loop.html`.
- Run the Deno test suite: `deno test --allow-all`
- Run one test file or a named test: `deno test --allow-all --filter "test name" path/to/file_test.ts`
- Browser-backed tests require Playwright Chromium. If it is not installed, run `deno run -A npm:playwright install chromium`.
- Visual regression scenarios use `http://localhost:3000` by default; override it with `VISUAL_TEST_BASE_URL`. Run all or selected scenarios with `deno task visual:run [scenario-name ...]`; accept a reviewed pending image with `deno task visual:accept <scenario> <keyframe>`.
- Other Deno tasks are `checkpoint`, `sweep`, `diff-checkpoints`, `export-report`, and `replay` (see `deno.json` for their arguments).
- With a local server running, `deno task profile` measures debug simulation ticks and animation-frame intervals for empty and 150-enemy scenes. Pass a `?dbg` URL to profile a different server; results depend on browser and hardware.

## Repository conventions

- Keep the Three.js CDN dependency pinned to r128; the renderer and post-processing use APIs specific to that version.
- The game UI is Thai; source code and comments are English. Update related `ROADMAP.md` checkboxes when a planned item ships.
- Put behavior that must advance during debug-driven simulation inside `update()` or `updateFx()`. With `?dbg`, `window.__dbg.tick(n)` runs those updates without rendering.
- Class-skill presses within the final 150 ms of cooldown are buffered in `S.skillBuffer`; pause and level-up discard pending input.
- Register spawned objects in the relevant entity collection and remove them through `clearAll()` when changing scenes; also dispose owned auxiliary meshes such as projectile trails.
- Use `GLOW(color, k)` or `glow(material, k)` for bloom materials. Do not scale a registered material's color directly; the effects toggle restores its base color.
