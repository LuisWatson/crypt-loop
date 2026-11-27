# Crypt Loop — Worklog

บันทึกงานที่ทำในแต่ละ session เรียงใหม่สุดไว้บน

## 2026-11-27 — คลาสดาบคู่ (DUELIST)

- เพิ่มอาชีพที่ 4 `dual`: ฟันสลับสองดาบ (`twinSlash()`), ท่า BLADE DANCE (`danceStep()`), การ์ด FLURRY, ใช้ WIDE ร่วมกับ Knight, ทาเลนต์ 6 อัน, synergy TEMPEST. การฟันของ Knight กับดาบคู่ใช้ `strike()` ร่วมกัน. ตัวเลขอยู่ใน `GUIDE.md` หัวข้อ 2 และ 4
- ปลดล็อกฟรี (`cost: 0`)
- หน้ากิลด์เปลี่ยนเป็น 2 คอลัมน์
- test อยู่ที่ `test/dual_test.ts` (fail ก่อนทำ, ผ่านหลังทำ), test เกมทั้ง 7 ไฟล์ผ่าน (43 steps)
- หลักฐานว่าอาชีพเดิมไม่เปลี่ยน: test ทั้งหมดผ่าน และ `swing()` → `strike()` เป็นการย้ายโค้ด. ใช้บอทยืนยันไม่ได้ เพราะรันโค้ดเดิมซ้ำด้วย seed เดิมยังได้ผลต่างกัน
- republish artifact แล้ว (Version 19)

### บอท (ชั้น 1, เซฟเปล่า, การ์ดสุ่ม, จำกัด 600 วิ, แถวละ 100 รอบ)

สไตล์ "ตีแล้วถอย" อยู่ในสคริปต์ชั่วคราว ไม่ได้อยู่ใน repo

| แถว | ถึง 4:00 | ชนะ | ครบเวลา | ล้มได้ (ค่ากลาง) | ดาเมจ/วิ ตอน 4:00 |
|---|---|---|---|---|---|
| Knight | 96 | 27 | 61 | 417 | 8.7 |
| Duelist ก่อนแก้ระยะเริ่มฟัน | 99 | 3 | 69 | 118 | 3.6 (วัด 20 รอบ) |
| Duelist หลังแก้ | 96 | 4 | 80 | 157 | 4.4 |

- พบว่าดาบคู่เริ่มฟันตั้งแต่เป้าห่าง reach + 1.4 แต่คมถึงแค่ reach + ขนาดตัวศัตรู จึงฟันลม 68%. แก้ให้เริ่มฟันเมื่อถึงตัวจริง (`inReach()`) ฟันลมเหลือ 5%
- **ยังอ่อนกว่า Knight มากในบอท** บนกระดาษ: DMG × RATE ใกล้กัน (3.6 กับ 3.68) แต่พื้นที่ฟันราว 56% ของ Knight และ HP 11 กับ 16. บอทเล่นอาชีพประชิดได้ไม่ดี (แบบเดินเข้าตีอย่างเดียวทั้งสองอาชีพตายใน ~30 วิ) จึงแยกไม่ได้ว่าส่วนต่างมาจากอาชีพหรือจากบอทเท่าไร รอผลเล่นจริงก่อนปรับตัวเลข

### ผลเล่นจริง (เจ้าของเกม)

- รอบที่ส่งสถิติมา: Duelist ชั้น 4, SMITH 10 / TOWER 3, ชนะ, 258.9 วิ (บอสอยู่ ~19 วิ), เลเวล 36, ล้ม 1,162, เสียดาเมจ 57, ทอง 3,530, TEMPEST ทำงาน, การ์ดเต็มทุกใบยกเว้น HEART
- ความเห็น: ต้นเกมค่อนข้างอ่อน ท้ายเกมพอใช้ได้และสนุก
- เสนอบัฟค่าพื้นฐาน (HP 13, แนวฟัน 2.0, ระยะ 2.0) แล้วเจ้าของเกมเลือก **ไม่บัฟ** ตัวเลขคงเดิม
- ยังไม่มีรอบ Knight ที่อัพเกรดเท่ากันให้เทียบ
- เจ้าของเกมให้ **อาชีพฟรีทุกตัว**: Ranger จาก 150 ทองเป็น 0 รวมถึงเซฟเก่าที่ยังไม่ได้ซื้อ (คนที่จ่ายไปแล้วไม่ได้คืนทอง). กลไกราคายังอยู่ ตั้ง `cost` ใน `CLS` ได้

## 2026-11-27 — Build Synergy

- เพิ่ม 3 ชุดใน `SYNERGIES` อาชีพละชุด (การ์ดคู่ละระดับ 2): FIRESTORM, BLADE STORM, ARROW RAIN. ตัวเลขอยู่ใน `GUIDE.md` หัวข้อ 4
- การ์ดเลเวลอัพที่อยู่ในคู่แสดงความคืบหน้า, ตอนครบมี toast และชื่อขึ้นใต้หลอด HP, คู่มือในเกมแท็บ "พลัง" มีรายการ, สถิติมีช่อง `syn`
- ไม่ได้ทำตามเกณฑ์ในข้อเสนอ (เช่น BLAST 3 + POWER 4) เพราะรอบหนึ่งได้เลือกการ์ดไม่พอ
- test อยู่ที่ `test/synergy_test.ts` (fail ก่อนทำ, ผ่านหลังทำ), test เกมทั้ง 6 ไฟล์ผ่าน
- republish artifact แล้ว (Version 16)
- ยังไม่ได้เล่นจริงหรือวัดความแรงของโบนัส (บอทเลือกการ์ดสุ่ม ใช้วัดไม่ได้ดี)

## 2026-11-27 — Run Statistics

- จดสถิติทุกรอบที่จบลง `crypt-loop-stats-v1` (200 รอบล่าสุด) แยกจากเซฟ, คัดลอกเป็น JSON ได้ในหน้าตั้งค่า (ถ้า clipboard ใช้ไม่ได้จะแสดงช่องข้อความให้คัดลอกเอง). รายการช่องอยู่ใน `GUIDE.md` หัวข้อ 8
- test อยู่ที่ `test/run-stats_test.ts` (fail ก่อนทำ, ผ่านหลังทำ), test ทั้ง 5 ไฟล์ผ่าน
- republish artifact แล้ว (Version 14)
- ยังไม่ได้ลองคัดลอกบนหน้า artifact และบนมือถือจริง
- ต่อไป: เจ้าของเกมเล่นจริง (ไม่ใส่ `?dbg`) หลายรอบ แยกอาชีพ แล้วคัดลอกสถิติมาวิเคราะห์

## 2026-11-27 — วัด balance ด้วยบอท (ก่อน/หลังแก้การสุ่ม)

ชั้น 1, เซฟเปล่า, บอทเลือกการ์ดสุ่ม, แบบละ 100 รอบ, จำกัด 600 วิ. เทียบ `be6da09` (ก่อน) กับ `5f9d6b1` (หลัง). ใช้ browser context ใหม่ ไม่แตะเซฟจริง

| แบบ | ถึง 4:00 ก่อน → หลัง | ชนะ | หมดเวลา | LV กลางตอน 4:00 | ทองกลางต่อรอบชนะ |
|---|---|---|---|---|---|
| Mage | 40 → 57 | 15 → 17 | 20 → 32 | 5 → 6 | 768 → 654 |
| Ranger | 18 → 43 | 18 → 34 | 0 → 8 | 27 → 13 | 1424 → 832 |
| Knight (kite) | 84 → 94 | 8 → 4 | 20 → 57 | 4 → 4 | 1418 → 1374 |
| Knight (พุ่งเข้าหา) | 0 → 0 | 0 → 0 | 0 → 0 | - | - |

- หลังแก้ รอดถึง 4:00 มากขึ้นทุกแบบที่วัดได้ ส่วน Ranger เลเวลและทองลดลง
- ทองรอบชนะทุกรอบเกินขั้นต่ำของเป้า 400–600 (ต่ำสุด 502). รอบชนะที่จบใน 300 วิ (35 รอบ รวมทุกแบบ) ค่ากลาง 1398
- เชื่อไม่ได้: Knight (แบบพุ่งตาย <60 วิ 98/100, แบบ kite เป็นนโยบายของ Mage), ความยากบอส (รอบหมดเวลาบอสเหลือ HP ค่ากลาง 95–99%)
- บอทเก็บคริสตัลเฉพาะตอนไม่มีศัตรูใกล้ เลเวลจึงน่าจะต่ำกว่าคนเล่น
- `.balance-bot.js` มีบั๊ก: จำว่ากดปุ่มค้างอยู่หลังหน้าเลเวลอัพล้างปุ่ม. แก้เฉพาะตอนโหลดใน script ชั่วคราว (scratchpad) ไฟล์ในเครื่องยังไม่แก้

## 2026-11-27 — แก้การสุ่มการ์ดและ relic ไม่เท่ากัน

- บั๊ก: `openLevel()` ใช้ `sort(() => Math.random() - .5)` การ์ดต้นตารางโผล่บ่อยกว่ามาก (Mage บน V8: POWER/HASTE ≈77%, MEND ≈1%, ที่ถูกคือ 30%. Relic: PHOENIX ≈23%, RUSH ≈13%, ที่ถูกคือ 50%)
- แก้: เพิ่ม `sample(a, n)` (partial Fisher-Yates) ข้าง `pick1`, test อยู่ที่ `test/card-offer_test.ts` (fail ก่อนแก้, ผ่านหลังแก้ ทั้ง 3 อาชีพ), test เดิม 3 ไฟล์ยังผ่าน
- เลื่อนเลขบรรทัดใน `GUIDE.md` ตามโค้ดใหม่
- ผลต่อ balance ยังไม่ได้เล่นจริง: HEART, MEND, SWIFT, MAGNET, PHOENIX, RUSH โผล่บ่อยขึ้นมาก ส่วน POWER, HASTE, VOLATILE, BERSERK น้อยลง
- republish artifact แล้ว (Version 13)

## 2026-11-27 — Guide Book

- republish artifact แล้ว (Version 12)
- เพิ่มคู่มือในเกม: ปุ่ม "คู่มือ" ที่หน้าแรก ในเมือง และตอนพักเกม มี 6 แท็บ สร้างจากตารางข้อมูลในโค้ด, test อยู่ที่ `test/guide_test.ts`
- จอแคบกว่า 560px ซ่อนข้อความ "WASD เดิน · E ใช้" บน HUD เมือง ให้มีที่วางปุ่ม
- เจอระหว่างทาง ยังไม่ได้แก้: เปิดไฟล์ตรงๆ (ไม่มี doctype) `.panel` เป็น content-box กว้างเกินจอแคบได้ แก้เฉพาะหน้าคู่มือ
- เพิ่ม [GUIDE.md](GUIDE.md): สรุปของที่มีในเกมตอนนี้ และจุดในโค้ดที่ต้องแตะเมื่อพัฒนาอาชีพต่อ (อ่านจากโค้ด)

## 2026-11-27 — แก้บั๊ก SETTINGS ไม่เป็น modal

- บั๊ก: เปิด SETTINGS แล้วใช้ Shift+Tab + Enter กดปุ่มข้างหลังได้ (เช่น ยอมแพ้) เกมค้างอยู่ใน mode ผิด
- แก้: `setBehindSettings()` ทำให้ส่วนอื่นใน `#game` เป็น `inert` ระหว่างเปิด SETTINGS, test อยู่ที่ `test/settings-modal_test.ts`
- ติดตั้ง skill `game-ui-ux` และ `roguelike` ใน `.claude/skills/`
- ยังไม่ได้แก้: สุ่มการ์ด/relic ไม่เท่ากัน (`sort(() => Math.random() - .5)` ใน `openLevel()`), ปุ่มพักบนมือถือ 27×27 px, ปิด SETTINGS แล้ว focus ไม่กลับปุ่มเดิม, ไฟล์ไม่มี `<meta name="viewport">` (หน้า artifact ใส่ให้อยู่แล้ว)
- republish artifact แล้ว (Version 11) รวมงานค้างในไฟล์ด้วย: skill buffer และคูลดาวน์ CHARGE 5→4 ตามที่เจ้าของเกมสั่ง

## 2026-11-04 (ช่วงหลัง) — Relic + ศัตรูใหม่/elite

**ผลสรุป:** ช่วง 2 ของ roadmap เสร็จครบ 4 ข้อ (Relic, ศัตรูใหม่ต่อชั้น + elite, บอสเฉพาะชั้น, Talent tree). ถัดไปคือเล่นจริงจับ balance แล้วค่อยดูช่วง 3.

### Talent tree
- `TALENTS` ต่ออาชีพ 6 ตัว (2 สาย × 3 ขั้น), เซฟใน `save.tal[cls]`, ซื้อที่กิลด์ → ปุ่ม "ทาเลนต์". ผลใช้ใน `startRun()` ผ่าน `applyTalents()`
- ทดสอบด้วย `__dbg`: ซื้อผ่าน UI ได้, ขั้นที่ล็อกซื้อไม่ได้ (แม้ยิง event ตรง), ราคาถูก (ขั้น 1 = 40, 60, 90), ค่าสถานะใน run ตรงสูตรทั้ง 3 อาชีพ, เซฟเก่าไม่มี `tal` โหลดได้ (ได้ทรีว่าง), ทรีเต็ม ≈ 1,760 ทอง
- แก้เล็กน้อย: `swing()` กัน whirl เกิน (upgrade 3 + talent 1) ไม่ให้เป็นฟัน 360° ทุกครั้ง

### บอสเฉพาะชั้น
- `BOSSES` table + `bossFor(floor)`; ทุกตัวยังเป็น `type: 'boss'` แยกด้วย `e.kind`. ชั้น 2 แมงมุม (พุ่ง/ใย/เรียกสไลม์), ชั้น 3 ขึ้นไปมังกรไฟ (พ่นไฟ/ลูกไฟ/เรียก imp)
- ทดสอบด้วย `__dbg` ทุกชั้น: เลือกบอสถูก, ชื่อบน boss bar/toast ถูก, แมงมุมกะพริบ 0.6 วิแล้วพุ่ง 0.5 วิ, มังกรกะพริบ 0.9 วิแล้วพ่นไฟ 1.3 วิ, ล้มแล้ว victory และปลดล็อกชั้นถัดไป
- ยังไม่ได้สู้จริงด้วยมือ: ความยากและ HP เดาจากสูตรเดิม (ชั้น 2 ≈ 770, ชั้น 3 ≈ 1,140)

### ทำแล้ว
- Relic: หีบโผล่ 0:40 แล้วทุก 55 วิหลังเปิด, เลือก 1 ใน 3 จาก 6 (VOLATILE, BERSERK, VAMPIRE, NOVA, PHOENIX, RUSH). commit `89865ba`
- ศัตรูใหม่: SPITTER (ชั้น 2+), IMP (ชั้น 3+), elite (ทุกชั้น). ทดสอบด้วย `__dbg`: gating ต่อชั้นถูก, spitter ถือระยะ ~7.4 และยิงทุก 2.4 วิ, imp กะพริบ 0.5 วิแล้วพุ่ง 0.45 วิ, elite HP ×4 + ดรอป/ฟื้น/ทองตามออกแบบ
- republish artifact เดิมทุกครั้งหลังแก้ (หน้าเว็บที่ share ได้ตรงกับไฟล์ล่าสุด)

### ยังไม่ได้ทำ / ควรเช็ค
- ยังไม่ได้เล่นจริงจับ balance (ทอง 400–600 ต่อรอบ, ความถี่ elite, ความแรง relic)
- สีพื้นชั้น 2+ ยังต่างจากชั้น 1 น้อย
- boss ยังเป็น BONE KING ตัวเดียวทุกชั้น (ข้อถัดไปของ roadmap)
- ไม่มี mid-run save: เซฟมีแค่ meta (ทอง, อัพเกรด, ชั้นที่ปลดล็อก)

## 2026-11-04 — ลอง plugin parallax-threejs

**ผลสรุป:** bridge ของ `threejs-devtools-mcp` ใช้ได้ดี ไม่เจอ leak. `checkpoint` ผ่าน `deno task` ยังรันไม่ผ่านเพราะ Chromium ตัวเต็มเปิดไม่ขึ้นบนเครื่องนี้.

### ทำแล้ว
- ทดสอบ leak: วน `startRun()` 5 รอบแล้วอีก 5 รอบ (รวม 10) ค่าคงที่ที่ geometries 211, textures 10, programs 13 → `clearAll()` ไม่ leak. ค่า "orphaned" ที่ `dispose_check` รายงาน (geometry 135, texture 9) น่าจะเป็น `G` cache กับ render target ของ post-processing (ยังไม่ได้เทียบรายตัว)
- แก้ [crypt-loop.html](crypt-loop.html) ท้าย block `?dbg` (+5 บรรทัด): เพิ่ม `window.scene` (getter คืน `cur`) กับ `window.__renderer__`. ทดสอบแล้ว: town 170 children, หลัง `startRun()` 187 children, `__renderer__.render` เป็น function
- ลง Deno 2.9.8 (`winget install DenoLand.Deno`)
- รัน init: copy scaffold 25 ไฟล์ลง `lib/`, `scripts/`, `test/visual/` และสร้าง `deno.json` (7 tasks). `deno task` อ่านครบ 7 tasks
- ลง Playwright Chromium (`deno run -A npm:playwright install chromium`)

### แก้แล้ว (หลังเขียนส่วนบน)
- `deno task checkpoint` ใช้ได้แล้ว: แก้ `scripts/lib/live-scene.ts` บรรทัด 172 ให้อ่าน env `PARALLAX_CHROME_PATH` ก่อน (ถ้าไม่ตั้ง ใช้ `chromium.executablePath()` เหมือนเดิม). วิธีรัน (PowerShell):
  `$env:DEV_PORT='8771/crypt-loop.html?dbg'; $env:PARALLAX_CHROME_PATH='C:\Users\User\AppData\Local\ms-playwright\chromium_headless_shell-1248\chrome-headless-shell-win64\chrome-headless-shell.exe'; deno task checkpoint <label>`
- ผลรันแรก (label `baseline`): 228 objects, 83 geometries, 8 textures, screenshot เห็นหน้า title ปกติ (ไม่ดำ). ยังไม่ได้ทดสอบ checkpoint ตอนอยู่ใน run หรือ diff-checkpoints
- ไฟล์ `scripts/lib/live-scene.ts` ถูกแก้เอง plugin อัปเดต/init ใหม่อาจต้องแก้ซ้ำ

### ลองแล้วไม่ได้ผล: checkpoint ใน run + diff
- ใช้ headless shell แล้ว Chrome ไม่ค้างอยู่หลัง script จบ (port 9223 ไม่ listen หลังรัน) ทุกคำสั่งเลยเปิด page ใหม่ → state ของ run หาย. `S` เป็น null, `mode` เป็น `title`, uptime ของ page 1 วินาที
- ผลคือ checkpoint label `run` จริงๆ เป็นหน้า title (scene 228 objects เท่ากับ baseline) และ `diff-checkpoints run` เทียบหน้า title สองรอบ (pixelDiffRatio 0.0006 = noise) ไม่ได้บอกอะไรเกี่ยวกับ boss
- `spawnBoss()` ผ่าน driver ล้มด้วย `Cannot read properties of null (reading 'floor')` เพราะ `S` เป็น null (ไม่ใช่บั๊กของเกม)
- ยังไม่รู้สาเหตุที่ Chrome ตาย (สงสัย `browser.close()` หรือ process ตายตาม Deno บน Windows ยังไม่ได้ตรวจ)

### ได้ผล: run + boss ใน process เดียว
- script ใน scratchpad (`boss-diff.ts`) attach ครั้งเดียวแล้วทำ startRun → tick(60) → สรุป scene → spawnBoss → tick(30) → สรุป scene. ใช้ `getSceneSummary` ของ plugin
- ผล: 209 → 237 objects (+28: Mesh 198→222, Group 4→8), enemies 2→4, `S.boss` false→true. PointLight 4 เท่าเดิม
- screenshot หลัง spawn เห็น BONE KING bar กับข้อความ boss ในจอ → `window.scene` getter ตาม `cur` ถูกต้อง และ boss ที่ bridge เคยมองไม่เห็นมาจากการจับ town scene ผิดตัว (สรุปจากหลักฐานนี้ ยังไม่ได้รัน bridge ซ้ำ)
- ข้อจำกัด: `checkpoint`/`diff-checkpoints` ของ plugin ยังใช้ข้ามคำสั่งไม่ได้ เพราะ Chrome ตายทุกครั้ง

### ปัญหาที่ยังค้าง
- `chrome.exe` ตัวเต็ม (`chromium-1248`) เปิดไม่ขึ้น, `os error 14001` (side-by-side configuration). สาเหตุจริงยังไม่รู้ (เลี่ยงด้วย headless shell ข้างบน)
- scene_diff ผ่าน bridge รอบแรกไม่เห็น boss ที่ spawn (216 objects ก่อนและหลัง). น่าจะเป็นเพราะ bridge จับ town scene. ยังไม่ได้รัน diff ซ้ำหลังเพิ่ม `window.scene`
- screenshot ผ่าน bridge ได้ภาพดำ (ยังไม่ยืนยันสาเหตุ สงสัย canvas ไม่มี `preserveDrawingBuffer` หรือหน้าไม่ได้ foreground)
- MCP `spector` เชื่อมต่อไม่ได้ (`CONNECTION_CLOSED`)

### ข้อควรรู้
- script ของ plugin เปิดแค่ `http://localhost:<DEV_PORT>` ไม่มี path. ใช้ `DEV_PORT='8771/crypt-loop.html?dbg'` ได้ (ยังไม่ได้ยืนยันเพราะ script ล้มก่อน)
- ไม่ได้สร้าง `.mcp.json`: plugin เปิด MCP servers ชุดเดียวกันให้แล้ว และ `${CLAUDE_PLUGIN_ROOT}` ของ spector ไม่ resolve นอก plugin
- bridge ของ `threejs-devtools-mcp`: `set_dev_port` ให้ตรง server แล้วเปิด `http://localhost:65345/crypt-loop.html?dbg` ใน Playwright

### สถานะ repo (ยังไม่ commit)
- แก้: `crypt-loop.html`
- ไฟล์ใหม่ยังไม่ track: `deno.json`, `deno.lock`, `lib/`, `scripts/`, `test/`, `worklog.md`
- ค้าง: `.playwright-mcp/` (log ของ Playwright, ควรลบ) และ `.parallax/` จะโผล่เมื่อรัน checkpoint สำเร็จ (ควรใส่ `.gitignore`)
- artifact ที่ publish ไว้ไม่ต้อง republish: โค้ดที่เพิ่มทำงานเฉพาะเมื่อมี `?dbg`

### ต่อไป
- [ ] ตัดสินใจ: แก้ `scripts/lib/live-scene.ts` ให้ใช้ headless shell, หรือซ่อม `chrome.exe` ที่เปิดไม่ขึ้น, หรือเลิกใช้ `checkpoint` แล้วใช้ bridge อย่างเดียว
- [ ] รัน scene_diff ซ้ำหลังเพิ่ม `window.scene` ว่าเห็น boss ไหม
- [ ] ลบ `.playwright-mcp/` และเพิ่ม `.gitignore` สำหรับ `.parallax/`
- [ ] commit (แยก commit: `window.scene` hook กับ tooling ของ parallax)
