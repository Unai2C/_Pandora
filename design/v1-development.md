# V1 development — first playable slice

Date: 2026-11-21

Source: [current corrected V1 scope](https://docs.google.com/document/d/1wfrWuJ_ZuzW6r7L46wetxsk-bhuo1qJxm8mSxL4g0YY/edit).
This is implementation status, not a replacement for that scope. Older local proposals are not authoritative where they conflict with the corrected document.

## Implemented

- Each participant recorded on a defeated agent receives one personal part and one shard. A second defeat callback does not grant duplicate rewards.
- Personal parts, ownership of an Improved Sword and selected sword version persist with the existing player profile. Older profiles receive an empty inventory. Concurrent initial loads share one profile; saves serialize immutable snapshots.
- Completing the tutorial and defeating an agent unlocks the first recipe. At an existing village delivery altar, GEAR / PARTS lets the player craft a new Improved Sword for 3 parts, 10 wood and 10 stone. These are initial playtest values.
- Crafting consumes lower-rarity parts first. The original sword remains available; the player explicitly chooses one version. Improved sword base damage is 28; basic damage remains 20.
- The server validates tutorial progress, materials, location and ownership. Duplicate craft requests cannot charge twice. Failed saves produce an explicit persistence warning; changes stay active in memory, but persistence after reconnect is not guaranteed on a storage failure.

## Temporary presentation and remaining scope

The workbench is a menu at existing delivery altars, using the existing sword model and animations. No new static geometry or final weapon art has been added. Crafting is currently immediate; the online work slot and its timer are still pending.

This slice does not implement the full inventory, camera, photo library, companions, passive runes, other recipes, detector, horde scheduler or new Zeno/boss encounters. The corrected scope specifies a four-minute delay after horde defeat and progressive recipe discovery; those rules must guide subsequent slices. No horde schedule was changed here.

## Manual test route

1. Finish the tutorial (or use the existing development skip).
2. Participate in defeating at least three agents to obtain three parts.
3. Gather and keep 10 wood and 10 stone. Do not deliver those materials first: delivery still transfers carried resources to the village.
4. Approach a delivery altar, open GEAR / PARTS, craft the sword and equip the improved version.
5. Attack an agent; compare with the basic version. Reconnect and check that ownership, selection and remaining materials persist.

## Verification

- Local TypeScript check: passed (`tsc --noEmit`).
- Gameplay/equipment suite: 45 of 46 passed. The remaining release-mode test requires TEST_TOOLS=false, while the user's existing development setting is true and has been preserved.
- Targeted V1 and server damage checks rerun after changes: 5 of 5 passed. They cover rewards, duplicate requests, location/tutorial restrictions, migration, material spending, equip ownership, restored profiles and actual server damage.
- SDK build log reports a generated bundle and successful type check, but automatic approval review blocked the process because it attempted outbound Segment telemetry. The overall build is not claimed as successfully completed; it was not retried.
- No Explorer/mobile visual review or human multiplayer playtest was available in this session. No deployment was performed.

Next milestone: validate this interaction in Explorer with two players, then implement the online crafting slot and expand the same server-owned recipe flow to improved gathering tools.

## Update 2026-11-22 — inventory / workbench split

- HUD button INVENTORY (right side, after tutorial) opens a read-only inventory: parts by name, wood/stone/fruit, sword version. It no longer links to crafting.
- Crafting menu opens only by clicking the physical workbench at `WORKBENCH_POINT` (shared/workbench.ts, beside the east altar, flat ground). It closes when the player walks away. The server now validates proximity to this point instead of the altars.
- The bench now uses assets/scene/modelos/banco/Workbench.glb (Meshy model, 740 tris, ~2.1x1.6x1.0 m, 2.7 MB PNG texture). Orientation and scale still to confirm in Preview.
- Checked: `tsc`, `sdk-commands build` (bundle regenerated, contains new strings and no "GEAR / PARTS"), 176/177 tests (the one failure is the known TEST_TOOLS=true release test). Not yet seen in Explorer/Preview or on mobile.

## Update 2026-11-23 — Zeno rigged and animated (not yet in the game)

Source: `compartida/V1/*.blend` (static Meshy meshes, no rig). `scripts/rig-zeno.py` builds an 18-bone humanoid skeleton, computes skin weights and exports GLBs (1024 px JPEG texture, ~290 KB each) to `assets/scene/modelos/zeno/`:

| Role | GLB | Source | Height |
|---|---|---|---|
| Soldier (melee) | Zeno_Soldier_anim.glb | Nebula Sentinel | 1.7 m |
| Shooter | Zeno_Shooter_anim.glb | Violet Star Sentinel | 1.7 m |
| Brute | Zeno_Brute_anim.glb | Void Sentinel | 2.0 m |

Clips (30 fps): Idle 2.0 s, Walk 1.0 s (loops), Attack (soldier 0.8 s, shooter 1.0 s, brute 1.07 s; hit moment at frame 12 / 12 / 16), Hit 0.4 s, Die 1.2 s (ends lying down). Regenerate with `blender -b <model>.blend --python scripts/rig-zeno.py -- <soldier|shooter|brute> <out.glb>`.

Not done: no game code loads them (no Zeno enemy type, AI or horde scheduler yet); animation checked only in Blender renders, not in Explorer. Known visual flaw: shoulder pads stretch when the arm is raised. Warlord boss model not provided. The four piece .blend files (Obelisk, Halo, Shield, Circuit Core) are static and tiny (0.05–0.3 m, 94–102 tris); there is no Gear yet.

## Update 2026-11-23 — piece models converted (not yet in the game)

`scripts/export-piece.py` scales each static pickup to 0.35 m (longest side), puts the origin at the centre of its base and exports a 1024 px JPEG GLB (110–150 KB) to `assets/scene/modelos/piezas/`: Energy_Crystal (Arcane Amethyst Obelisk), Core (Aureon Halo), Alloy_Plate (Cracked Neon Shield), Circuit (Neon Circuit Core). **Gear is still missing.** Checked only in Blender renders. The ground-drop and pickup mechanic is not implemented; Core and Alloy_Plate are thin and should be shown floating and rotating rather than lying flat.

## Update 2026-11-23 (later) — Gear and Zeno weapons

- `assets/scene/modelos/piezas/Gear.glb` converted (147 KB): the five part models now exist. Still not loaded by game code.
- `scripts/rig-zeno.py` now appends weapons from `compartida/V1` and parents them to hand/forearm bones, so they animate with each clip: Soldier = Arcblade Aegis (right hand) + Hexlight Aegis shield (left forearm); Shooter = Arc Volt Rifle (right hand, barrel points along the arm so it aims forward in Attack); Brute = Arcane Thunderforge Hammer (right hand). GLBs are now 450–650 KB.
- Arcane Nexus Hammer was not used; kept for the Warlord. Weapons are separate meshes with no collision or damage meaning; checked in Blender renders only. The shooter's left hand is empty (single-hand grip) and the brute holds the hammer one-handed during the two-armed slam.

## Update 2026-11-23 (later) — parts drop to the ground and are picked up

- On defeat, each contributor's part is **reserved** by the server (`pendingParts` in `pandoraServer.ts`) and sent to its owner only as `partDropped`; it lands 1.5–2.5 m from the agent. The client (`src/partDrops.ts`) shows it floating and spinning with the new piece GLB. Walking within 3 m or tapping/clicking it sends `claimPartRequest`; the server checks owner and range (5 m), grants it once and replies `partClaimed`.
- Unclaimed parts are delivered to the owner's inventory after 60 s or as soon as the owner leaves. Parts still on the ground are in server memory only: a server restart loses those at most 60 s old.
- Verified: `tsc`, `sdk-commands build` (bundle contains the new messages and models), 177/178 tests (the known TEST_TOOLS release test fails). New test covers reservation, out-of-range, wrong owner, simultaneous duplicate claims and expiry. Not yet seen in Explorer or on mobile; the client module has no automated test and the drop height is the owner's ground level at defeat.

## Update 2026-11-23 (drop rules revised)

- **Unclaimed drops are lost.** After 60 s (or if the owner leaves) the drop disappears (`partExpired`); nothing goes to the inventory automatically.
- **The memory shard also drops to the ground** and must be picked up (it no longer adds to the shard count at defeat or flies to the player). It uses the existing Memory_Shard model with its Float clip.
- **One or two parts per agent per contributor:** `partDropCount(Math.random())` in `shared/workbench.ts`, 35 % chance (`PART_DOUBLE_CHANCE`) of two. At common rarity the two parts are one Gear and one Circuit; at higher rarities both are the same type.
- The tutorial still ends with the first delivery of wood, stone or fruit, so a lost shard never blocks it.
- Verified: `tsc`, build (bundle contains `partExpired`), 177/178 tests (known TEST_TOOLS failure), gameplay suite stable over three runs despite the random second part. Not seen in Explorer.

## Update 2026-11-23 (drop and pickup feedback)

`src/partDrops.ts` now animates the whole life of a drop: after 0.35 s (the agent's disappear burst) it shoots out of the agent in an arc (0.8 s, growing and spinning), lands with a small flash, then floats; the memory shard plays its Drop / Float / Collect clips. In the last 10 s it pulses faster to warn it will vanish; if lost it shrinks away. On pickup the server confirms, and the item flies into the player's chest with a flash and a new `pickup` sound (reuses `assets/sounds/success.mp3`, a placeholder choice; a dedicated sound can replace it in `shared/actionSounds.ts`). `partDropped` now carries the agent origin (`ox/oy/oz`). Build and tests as before (177/178); the animations and sound have not been seen or heard in Explorer.

## Update 2026-11-24 — first Zeno horde slice (server + client)

**Implemented (tests only, not seen in Explorer):**
- `src/shared/horde.ts` holds the rules: 3 min interval, 20 s warning, 4 min after a defeat, size 3 / 5 / 8 / 10 by players who finished the tutorial (1 / 2 / 3–4 / 5+), 3 roles (soldier, shooter, brute; the maximum horde has 5 / 3 / 2), at most 10 Zeno, stats growing with village level but capped at level 10.
- Server (`pandoraServer.ts`, `updateHorde`): the clock only runs while an eligible player is present and restarts in full when one returns; late arrivals add no enemies and no second group spawns; Zeno walk on the real ground (`terrainGrid`) to the tree, hit defenders in reach first and otherwise the tree. Tree integrity 200 (PROVISIONAL); at zero the village loses a level and its current order is cleared, integrity returns to half; a second loss (or reaching level 1) ends in defeat: remaining Zeno vanish, integrity restored, 4 min protection. All Zeno dead = victory: full integrity, 3 min interval, final reward (40 XP + a part) for players who landed a hit and are still connected. If nobody eligible remains the horde vanishes with no reward and lost levels stay lost. Inventories are never touched.
- Per-Zeno rewards reuse the existing flow (XP, shard drop, one or two part drops for each participant).
- Client: `src/zenoEnemy.ts` (pool of 10 models, Idle/Walk/Attack/Hit/Die, health bar, landing growth), HUD banner (countdown, enemies left, tree bar) and, with TEST_TOOLS on, the button TEST · START ZENO HORDE.

**Known gaps / provisional:** no Warlord (no model; boss every sixth horde is not implemented); no tree-damage visual or village-level-loss effect beyond the banner and message; shooter has no projectile effect, only a flash at the aim point; Zeno pathing is a straight line with side-stepping around rocks/water (no real navigation, can get stuck); no mobile/performance measurement with 10 Zeno; horde state is in memory (a server restart restarts the clock); balance numbers are untested.

## Update 2026-11-24 (later) — Zeno Cells

Decision: Zeno Cells are ingredients only for technology items (the detector), never for the basic tools or improved sword/axe/pickaxe. Implemented: `zenoCells` counter in the inventory (older profiles migrate to 0), shown in INVENTORY; every brute drops one cell, soldiers and shooters 40 % of the time (`ZENO_CELL_CHANCE`), the final defence reward drops 2 (`CELLS_FOR_DEFENCE`); they fall to the ground and are picked up like the other drops (60 s, then lost). `Zeno_Cell.glb` is a procedural placeholder from `scripts/make-zeno-cell.py`; replace it with the Meshy model keeping the file name. The detector itself (recipe, equipping, scan) is not implemented, so cells currently have no use. Checked: `tsc`, build, 183/184 tests (known TEST_TOOLS failure); not seen in Explorer.

`Zeno_Cell.glb` is now the Meshy model (Azure Power Core, converted with `scripts/export-piece.py`, 0.35 m, ~100 triangles); the procedural placeholder script `scripts/make-zeno-cell.py` is no longer used.

## Update 2026-11-24 (Zeno adjustments)

- Zeno defeats no longer drop memory shards or agent parts: only Zeno Cells (and the final defence reward). They still give XP.
- The Zeno Brute is 50 % larger (scale 1.5, about 3 m tall; reach 3.6 m). Soldier and shooter are unchanged.
- The three Zeno textures (and their weapons) are lifted for readability: `LIFT_GAMMA = 0.72`, `SATURATION = 1.18` in `scripts/rig-zeno.py`; re-run the script to tweak. Checked in Blender renders only.

## Update 2026-11-24 (Zeno scale, speed, colour)

Soldier and shooter are now scaled 1.3 (about 2.2 m; soldier reach 3.0 m) and the brute stays at 1.5 (about 3.0 m). Walking speeds dropped to 1.6 / 1.3 / 1.2 m/s (soldier / shooter / brute), so a horde needs roughly 20-25 s to reach the tree, and the Walk clip plays slower to match. Colours: stronger texture lift (`LIFT_GAMMA 0.58`, `SATURATION 1.3`) plus a texture-driven emission of 0.35 (settled at 0.70 / 1.18 / 0.10 after 0.66 / 1.2 / 0.2 still looked too light) in the GLB materials, so the armour does not fall to near-black in shade. Seen only in Blender renders; to tune, edit the constants in `scripts/rig-zeno.py` and re-run it.

## Update 2026-11-24 (later) — Tech Detector

- **Recipe:** at the workbench, 2 Zeno Cells + 2 parts of any type (PROVISIONAL cost, `DETECTOR_RECIPE`). It appears in the workbench menu once the player holds a Zeno Cell. One per player, stored in the profile (`workbench.detector`; older profiles migrate to false). The basic tools and the improved sword/axe/pickaxe never use cells.
- **Use:** crafting adds a SCAN button above INVENTORY. The server validates ownership and an 8 s cooldown per player, finds the closest living wild agent within 60 m (never Zeno or the guide) and returns it; the client floats a cyan marker with the agent's name and live distance over it for 6 s, following it if it moves. With none in range the player gets "No wild agents within 60 metres."
- **Simplifications:** the detector is not an equipped hotbar tool (SCAN is a HUD button, which also works with touch); it gives distance and a marker, not a compass. The workbench panel is taller (560 px reference) to fit the new section.
- Verified: `tsc`, build, 184/185 tests (known TEST_TOOLS failure), including crafting once under duplicate requests, bench distance, scan, cooldown and the "nothing nearby" case. Not seen in Explorer or on mobile.

## Update 2026-11-24 (later) — improved axe and pickaxe

- **Recipes (PROVISIONAL, `TOOL_RECIPES`):** Improved Axe = 3 parts + 12 wood + 6 stone; Improved Pickaxe = 3 parts + 6 wood + 12 stone; Improved Sword unchanged. They reuse the existing models. The basic tool is never consumed; per family the player picks basic or improved ("USE … VERSION" in the workbench). Stored in the profile (`improvedAxe/Pickaxe`, `axeVersion/pickaxeVersion`; older profiles migrate to basic).
- **Progressive discovery:** the sword appears after the first defeated agent, the axe once the player has gathered 25 resources, the pickaxe at 50 (`collected`). The workbench menu now has one tab per discovered recipe (sword, axe, pickaxe, detector) and the server rejects undiscovered recipes.
- **Effect:** with the improved version selected, each hit counts double towards a node and yields double (without overshooting), so a 3-hit tree falls in 2 hits and still gives 15 wood; the node's total yield is unchanged, it is just faster. Hits are shared on a node, so this also speeds up other players working the same node.
- Verified: `tsc`, build, 185/186 tests (known TEST_TOOLS failure), including discovery gating, simultaneous crafting charged once, equipping, double hits and yield. Not seen in Explorer or on mobile; the tabbed menu layout is untested visually.

## Update 2026-11-24 (later) — hacking and companions (first slice)

- **Three capturable species** (`src/shared/companions.ts`, PROVISIONAL): Ember Golem Orb (combat, +10 % damage), Void Sentinel (resilience, −10 % damage taken), Rose Quartz Arcana (gathering, 20 % chance of +3 resources per gather). Each also declares the resource it will produce at a work post (not implemented). One copy per species and player.
- **Hack (bracelet, no consumables):** a HACK button appears when a not-yet-owned capturable agent is within 8 m (touch friendly). The server times a 4 s hold: it fails if the player moves beyond 10 m, is hit or the agent goes offline (the agent is alerted and turns on the player); every attempt starts a 30 s cooldown; the agent must not be more than 2 levels above the player. On success the agent powers down like a defeated one (no rewards, it returns later) and the player gets the companion; the first becomes active.
- **Companions:** INVENTORY has ITEMS and COMPANIONS tabs; the active companion follows the player at about 1 m tall (the agent model, no corruption halo) and its passive applies server-side. Stored in the profile (`companions`, older profiles start empty).
- **Not implemented yet:** work posts for inactive companions (wood/stone with a storage cap), the three runes and their equip slots, companion levels, the brace­let as a menu, the camera and photo library. The tutorial has no hack step yet.
- Verified: `tsc`, build, 186/187 tests (known TEST_TOOLS failure), including range, level limit, duplicate request, interruption by damage, cooldown, ownership and passives. Not seen in Explorer or on mobile; the follower's position and the HACK button placement need a visual check.

## Update 2026-11-24 (later) — work posts and runes

- **Work posts (PROVISIONAL, `WORK` / `workPosts`):** a companion that is not active can be sent to work; it makes its species' resource (Ember Golem and Rose Quartz stone, Void Sentinel wood), one unit per 10 s, into a personal store capped at 30 per companion. It only produces while the owner is connected (the server accrues at most 2 s per tick, so nothing is retroactive) and stops when full. Production is collected with a button inside the village (12 m around the tree) and goes to the carried wood/stone. Posts: 1 at village level 1, 2 from level 4, 3 from level 8; if the village loses levels the extra workers stop. Activating a companion takes it off its post.
- **Runes (rewards, never crafted):** Rune of Might (+5 % damage) for hacking the first companion; Rune of Ward (−5 % damage taken) for defeating 10 enemies; Rune of Harvest (+10 % chance of +3 resources) for delivering 50 resources in total (new `delivered` counter in the profile). A rune is a single item: equipping it on a companion moves it from another one; a companion carries up to three; the effect applies while that companion is the active one. A new rune is equipped automatically on the active companion when there is room.
- **UI:** INVENTORY > COMPANIONS now picks a companion and shows SET ACTIVE, SEND TO WORK / REST, COLLECT PRODUCTION and the three rune toggles with how each is earned.
- **Not done:** work-post visuals in the village, companion levels, the bracelet as a menu, the hack step in the tutorial. Verified: `tsc`, build, 187/188 tests (known TEST_TOOLS failure), including offline accrual, cap, collection, rune milestones and equip rules; not seen in Explorer or on mobile (the COMPANIONS tab layout is the main visual risk).

## Update 2026-11-24 (later) — camera, Library and achievements

- **Camera:** a CAMERA toggle in the HUD (above INVENTORY; with the detector, SCAN moves up one slot). While it is on, a click, tap on an agent/Zeno or E photographs instead of attacking, and gathering is blocked ("Put the camera away to gather"); the viewfinder (corner brackets), a shutter flash and a sound play at once. Equipping a tool with 1/2/3 turns it off. Simplification: it is a toggle, not a 4th hotbar tool with a 3D camera in hand, and it works the same with touch. No image is created, stored or uploaded.
- **Library (shared) and achievements (personal):** seven entries (`src/shared/library.ts`): Ember Golem, Void Sentinel, Rose Quartz Arcana, Zeno Soldier, Shooter, Brute and the Zeno Warlord, which shows as `???` and cannot be photographed until its model exists. The first photo completes the entry for the whole village (stored in the village record, with the discoverer's name, announced in the community feed); every player earns their own achievement the first time they photograph each entry, even if it was already complete, and a repeat photo only says it is already in their album. Dead or too-distant (more than 20 m) subjects are rejected, there is a 1.2 s cooldown, and photos never block recipes or captures. Not available before the tutorial ends.
- **UI:** INVENTORY has a third tab, LIBRARY, listing each entry, who discovered it and your album ([x]).
- **Not done:** photo rewards (the draft proposed revealing level/weakness, not in the V1 scope), a camera model in hand, achievements outside the Library. Verified: `tsc`, build, 188/189 tests (known TEST_TOOLS failure; the equipment test mocks now stub `cameraState`), including range, cooldown, shared vs personal entries, Zeno subjects and the tutorial gate; not seen in Explorer or on mobile.

## Decision 2026-11-25 — no bracelet menu or tutorial step

The bracelet as a menu and a dedicated hack/camera step in the tutorial are dropped from V1: hacking stays a HACK button that appears near a capturable agent, and the camera, Library and companions live in the HUD and INVENTORY. Earlier "not done" notes about the bracelet menu and the tutorial step no longer apply.

## Update 2026-11-25 — UI v2 integration (phase 1) and load-time audit

**UI v2 integrated** (`src/uiAssets.ts` generated from the manifest by `scripts/build-ui-assets.cjs`, `src/uiSkin.ts` helper, `tests/ui-assets.test.cjs`): INVENTORY and WORKBENCH panels (modal frame, tabs, rows, icons for parts, tools, runes, companion portraits, Library thumbnails and achievement medals, close button), the HUD buttons INVENTORY / CAMERA / SCAN, the HACK prompt and progress frame, the camera viewfinder and flash, and the horde banners (warning, active with the integrity fill, victory and defeat; the server now sends `hordeResult`). Not yet integrated: main HUD panels (village bar, hero card, message bar, hotbar), start button, game over / level up / memory screens, detector marker. Everything was checked by type, tests and the texture-reference test; **not seen in Explorer**: nine-slice corner sizes, label fit and the new panel padding need a visual pass.

**Why the game is slow to load (measured):**
- The preview bundle `bin/index.js` is 10 MB because it carries a 7 MB inline source map; the real code is 3.3 MB. `sdk-commands build -p` (what `deploy` uses) produces 1.2 MB without map, so the published World does not pay that; only `npm start` does.
- Assets shipped: 120 MB in 922 files (233 MB more are already left out by `.dclignore`; `node scripts/unused-assets.cjs` verifies it).
- Eager loads at start were about 79 MB: terrain 17.6 MB, all 320 resource models 30.4 MB (95 pines at up to 10k triangles each), all 17 agent models 16.9 MB, about 10 MB of HUD / menu PNGs (wood, stone, fruit icons of 1.2-1.5 MB each), the workbench 2.6 MB and the ten Zeno instances.

**Changes made (estimated start payload about 40 MB, roughly half):**
- Resource models now load by distance (70 m, `STREAM_RADIUS` in `world.ts`, kept once loaded): about 14.7 MB of 30.4 MB from the arrival point.
- Agent models load by distance (60 m, `AGENT_STREAM_RADIUS`): 9.3 MB of 16.9 MB from the arrival point.
- Zeno pool is built only from the 20 s warning of a horde.
- `water.glb` and `Workbench.glb` textures were 2.7 MB PNGs; re-encoded as 1024 px JPEG (0.22 and 0.25 MB) with `scripts/shrink-glb-textures.cjs` (geometry and materials untouched).
- HUD icons, title and desktop menu background now use the optimised v2 files; `novaterra-256.png` (97 KB) and `start-menu-background-mobile.jpg` (250 KB) replace 1.8 and 2 MB PNGs. The replaced files and the v2 review sheets are in `.dclignore`.
- Tests updated for streaming (resources and agents) and for the new texture names.

**Still heavy, needs an art decision:** `base.glb` 8.1 MB and `grass.glb` 6.8 MB (42k triangles in one mesh), 16 pine models of about 0.9 MB (10k triangles each, 11.9 MB), central tree stages about 2 MB each, music tracks 1.4-1.6 MB each. Candidates: decimate the pines or give them a lighter far version, and shrink the grass. Real timings in Explorer/mobile were not measured here.

## Update 2026-11-25 (later) — second load-time pass

- **Load probe (`src/loadProbe.ts`, only with TEST_TOOLS on):** logs `[Load]` lines to the Preview console every 5 s: models loaded / pending, per-folder counts and total load time, the five slowest GLBs, and `ALL n models loaded X s after the scene started`. Use it to see the real bottleneck instead of guessing.
- **Fast preview:** `npm run start:fast` builds without the 7 MB inline source map (1.2 MB bundle) and serves it with `--skip-build --no-watch`; use `npm start` when developing code.
- **Streaming tightened:** resource models load within 55 m (nearest first, at most 8 requests per frame; 103 nodes / 9.7 MB from the arrival point instead of 320 / 30 MB), agent models within 50 m (6 of 17, 6.2 MB). The unused memory-shard pool (3 instances of an old effect) is no longer created at start.
- **Pines:** 15 of the 16 heavy pine models were decimated from 7.5k-10.4k to 4.8k triangles (about 4.7 MB less and about 66k fewer triangles), keeping UVs, material and the shared `texture_gradient.png` (`scripts/decimate-glb.py`, `scripts/externalize-glb-texture.cjs`). `world-wood-309` stays as it was: decimating it pushed its crown 0.1 m past the 10 m edge margin the layout test enforces. A stricter reduction (2.2k triangles) visibly shreds the foliage, so 4.8k is the floor for these models.
- **Estimated start payload:** about 36 MB (it was about 79 MB). The terrain is now 42 % of it: `base.glb` 8.1 MB and `grass.glb` 6.8 MB (127k vertices with wind morph targets). Next candidates: make the grass static or split it into streamed tiles, merge or decimate the base, 16 agents at 11k triangles each, four altar instances of 16k triangles. These change the look, so they need approval; real timings still have to be taken in Explorer with the probe.

## Update 2026-11-28 — inventory redesign, agents, gadgets, tutorial isolation

Team requests (override the earlier slices where they differ):
- **Agent names:** shown names are now Bastel, Vekra, Elyron, Ondrel, Cifrón, Aurex, Véspera, Iridia, Sónar, Brasek, Musgrel, Keplin, Pulso, Roshal, Chispa, Triskel, Umbrek and Pandora (`src/shared/agentNames.ts`); model ids and saved data are unchanged.
- **Any wild agent can be captured** (17 species with a passive and a work resource), **at most 3 kept**; release one (confirmation by a second tap) to capture another. Runes return to the inventory; uncollected production of a released agent is lost. The follower is smaller (about 55 cm). The Library keeps its seven V1 entries (three agents and the Zeno).
- **Camera and Tech Detector are crafted, equippable items.** Camera: 2 parts + 5 wood + 5 stone (PROVISIONAL), discovered after the first defeated agent. Equip either in INVENTORY > ITEMS; it takes the fourth hotbar slot (key 4). Camera in hand: click or E photographs. Detector in hand: E or tapping its slot scans. The CAMERA and SCAN HUD buttons are gone. Photos require the camera. Players who used the free camera before must now craft it.
- **Inventory:** three tabs (ITEMS, AGENTS, LIBRARY) with a grid and an individual window per element; ITEMS has an EQUIPMENT section (sword, axe, pickaxe with basic/improved choice, camera, detector) and MATERIALS; the AGENTS window chooses ACCOMPANY ME or WORK IN VILLAGE, runes and release. A GUIDE (`src/shared/guide.ts`, numbers read from the rules) opens from the inventory. The windows are smaller and keep a safe-area margin.
- **Tutorial isolation:** while in the tutorial other avatars and their tools are hidden (`src/tutorialIsolation.ts`, AvatarModifierArea), the server gives the explorer private resource state, hordes do not target or message them and no Zeno are shown, and the community feed is hidden. Pandora's final tutorial text mentions the workbench (camera and detector) and the guide.
- **Not done:** a private practice agent for the tutorial (agents are still shared, so another player can defeat the one the newcomer is heading to), and tutorial steps for the new actions. Verified: `tsc`, build, 193/194 tests (known TEST_TOOLS failure). Nothing was seen in Explorer or on mobile: the grid layout, safe area, hotbar slot and avatar hiding need a visual check.

## Update 2026-11-28 (later) — larger inventory, element window as a popup

The inventory window is drawn up to twice as large (limited by the safe area; the workbench keeps its size). Selecting an element now opens an additional window over the dimmed grid, closed with its own X (no BACK button); the grid behind stays visible and does not take clicks. Type check, build and tests pass (known TEST_TOOLS failure); not seen in Explorer: the actual size on desktop and phone, and whether clicks behind the popup are blocked, need a visual check.

## Update 2026-11-28 (later) — loading, scope gaps and ten runes

**Loading (`src/boot.ts`):** the scene did not finish loading for the owner. A headless run of the built bundle (client and server) shows no code errors; it was asking for 151 models at start. Now only the essentials are requested first (terrain without grass, water, central tree, altars, Pandora, workbench, tools: 16 requests, about 13 MB); grass, birds, motes, leaves, altar crystals, agents, their halos and beam effects, and the nearby resources are queued and requested after the essentials report loaded (or after 25 s), one job per frame (resources 6 per frame within 55 m). Console shows `[Load] essentials ready after N s`. Real timings still need Explorer.

**Scope decisions from the owner:** ten runes; all 17 agents capturable with at most 3 kept (hacking is refused when full until one is released); ground drops stay as they are.

**Implemented from the scope:**
- No village level cap. From level 14 the shared request keeps the maximum budget and rotates its mix (`shared/villageRequests.ts`); shard goal stays at 24.
- Cooperation: striking a target another explorer hit in the last 4 s deals +15 % ("Allied strike"); a horde defence pays +20 XP per extra defender (max +60).
- Return visit: after 30 minutes or more away, a WELCOME BACK window says how the village level and Library changed, what the village needs most and the next personal goal.
- Ten runes: the seven new ones wait at fixed open-ground spots (placeholder spinning gems until the Meshy models arrive), picked up within about 3 m, once per explorer, auto-equipped if the active agent has room. Effects: Swiftness = attacks recharge 10 % faster (changed from movement speed: the SDK version has no locomotion settings), Vitality +20 health, Renewal 1 HP/s out of combat, Insight +10 % XP, Fortune 15 % extra part, Reach +2 m pickup and +30 s drop lifetime, Bracelet hack and cooldown 25 % faster. All PROVISIONAL.

**Still missing from the scope:** Zeno Warlord (no model); tutorial steps for photograph / hack / craft / companion / defence with their confirmations, and a private practice agent; visible village work station; "different situation" on return beyond the request focus; mobile / 30 FPS and 30-minute stability tests; public repository with README and secret review; playtests (comprehension, enjoyment of upgrades, social benefit). UI redesign prompt: `design/prompt-ui-v3.md`.

Checked: `tsc`, build, 195/196 tests (known TEST_TOOLS failure), headless client and server runs. Not seen in Explorer.

## Update 2026-11-28 (night) — loading, Warlord, work station and training

**Loading.** Explorer's `Player.log`: the latest session took about 30 s from start to playable, of which the scene itself loaded in about 3 s; the rest were Explorer stages (avatar ≈12 s, landscape ≈5 s, waiting for the scene to start ≈8 s). An earlier session, before the two-phase loading, hit the 2-minute loading timeout. Fixed: the 20 `Physics.PhysX cleaning the mesh failed` errors came from a never-drawn FX primitive (every triangle repeats a vertex) in the 18 agent models, baked as a click collider; removed with `scripts/strip-degenerate.cjs`. `tools/` and `bin/*.map` are no longer shipped. `npm run start:fast` serves the 1.2 MB bundle instead of the 10 MB development one (the publish build is the small one).

**Zeno Warlord.** `Zeno_Warlord_anim.glb` rigged from the delivered "Violet Vanguard" blend with the Arcane Nexus Hammer (`rig-zeno.py` role `warlord`: 2.4 m, scaled ×1.8 in the scene, rigid plates, cockpit following the chest; Idle/Walk/Attack/Hit/Die/Slam/Cast). Joins every sixth horde with two or more eligible explorers, replacing a brute and a soldier; with one explorer the group is normal and the count restarts. Main hammer attack plus two ground-marked attacks: Slam (7 m around it, 1.6 s warning) and Blast (3.5 m at an explorer, 1.8 s). Only explorers still inside the mark are hurt. Drops 3 Zeno Cells. Its Library entry can be photographed (portrait rendered from the model). Test button `TEST · ZENO WARLORD` (TEST_TOOLS only) lands it for one player. Numbers PROVISIONAL (420 health at village level 1).

**Work station.** Agents working for online explorers (up to 6) appear around the workbench, strike every few seconds while their store has room, and show name, owner and production. The workbench stands in until the station model arrives.

**Training** (`shared/training.ts`, after the first delivery): 1 recover parts, 2 craft the Camera (Pandora tops up wood and stone), 3 photograph, 4 hack, 5 accompany and equip the rune, 6 defend against a training Zeno. Targets are private: other explorers never see or affect them, they give no village progress, and village hordes ignore the explorer until training ends. Each completed step shows a banner and plays a sound; a floating marker points at the target or the workbench. Profiles that had finished the tutorial are not sent back; the TEST skip button also skips training.

Checked: `tsc`, build, 200/201 tests (the known TEST_TOOLS release test), headless client and server runs. **Not seen in Explorer:** the Warlord's size, colours and animations in the scene, the ground marks, the work station layout around the bench, the practice spot (94, 96) and marker, and the training banners. Pending with the owner: mobile 30 FPS, 30-minute session, playtests, public repository and README.

## Update 2026-11-28 (late) — Zeno portal, Smartwatch, camera model and workbench briefing

- Models delivered in `compartida/28` are prepared by `scripts/export-prop.py` into `assets/scene/modelos/props/`.
- Zeno portal: chosen when the 20 s warning starts (about 30 m from the tree, clear march), Zeno step out one after another and it closes after the last one. The training Zeno gets its own private portal.
- Smartwatch: worn on the left wrist; Pandora hands it over at the first meeting and it renames the inventory button and window. It is usable during the tutorial; the workbench stays locked until the tutorial ends.
- First tutorial kill always drops two parts. Pandora waits up to 25 s for the pickup, then the camera shows the workbench and then the altar. Training skips "recover parts" if those two parts are still held.
- Camera: the model is held in the right hand while in use (visible to others) and is also the UI icon.
- Not yet verified in Explorer: wrist and hand fit, portal size and placement, new tutorial shots.
