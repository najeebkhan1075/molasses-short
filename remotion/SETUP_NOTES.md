# Vasa short — Remotion setup notes

Project: `~/workspace/vasa-short/remotion/` — compositions `BridgeShort` (reference copy,
unchanged apart from a type fix) and `VasaShort` (1080x1920, 30 fps, TOTAL 1950 f = 65 s).
Voice timings: NO `voice/words.json` yet (parallel worker). Shot boundaries were timed from
`~/workspace/vasa-short/SCRIPT.md` at ~3.7 words/s and MUST be re-checked against words.json
when it lands. Do NOT lock sound timings to the current shot boundaries.

## Package versions (why)
- remotion / @remotion/cli / @remotion/renderer / @remotion/three: **4.0.340** (one pinned
  set; the templates were built against Remotion 4).
- react / react-dom **18.3.1** (fiber 8 + Remotion 4 peer range).
- three **0.167.1** (not 0.169: postprocessing 6.36 requires three `>=0.157 <0.168`;
  `three/examples/jsm/loaders/GLTFLoader.js` and `.../utils/BufferGeometryUtils.js` both exist).
- @react-three/fiber **8.17.10**, @react-three/postprocessing **2.16.3** (fiber 8 line;
  its dep is postprocessing ^6.32).
- postprocessing **6.36.0** (first attempt 2.19.1 does not exist; 6.x is the current line
  that @react-three/postprocessing 2.16 expects).
- @types/three 0.167.1, @types/react 18.3.12, @types/react-dom 18.3.1, typescript 5.6.3.
- `npx tsc --noEmit`: CLEAN (after the two fixes below).

## Type fixes (both bridge/ and vasa/ copies)
- `Bridge.tsx` EffectComposer children: `{cond ? <primitive/> : null}` fails the
  composer's `Element` children type under React 18 types → changed the `null` arms to
  `<></>`. No look change.

## Chrome / rendering on Linux
- `npx remotion browser install chrome` is not a Remotion 4 command; `remotion browser
  ensure` downloads Chrome Headless Shell 134 from Google storage but its downloader
  aborts after 20 s with no data on this VM.
- Solution that works: direct curl download of
  `https://storage.googleapis.com/chrome-for-testing-public/134.0.6998.35/linux64/chrome-headless-shell-linux64.zip`
  to `~/workspace/vasa-short/tmp/chrome/` → binary
  `tmp/chrome/chrome-headless-shell-linux64/chrome-headless-shell` (verified `--version`:
  Google Chrome for Testing 134.0.6998.35; headless `--dump-dom about:blank` runs).
  The Meta Chromium at `/opt/meta-chromium/chrome` does NOT work here (exits with
  "Hatch WebGL domain policy is required for browser startup", renders nothing).
- Second blocker: Remotion's port probe (3000-3100) tests the cell's external interface
  198.19.0.2, and the egress gateway accepts TCP on EVERY port, so every port reads as
  taken ("No available ports found"). Workaround (no node_modules patching): render
  inside `unshare -U -n --map-root-user` (private user+net namespace, loopback brought
  up), serving the pre-built bundle on 127.0.0.1:8931 with `python3 -m http.server`.
  See `scripts/bundle-only.mjs`, `scripts/render-stills-http.mjs`,
  `scripts/stills-netns.sh`, `scripts/render-video-http.mjs`, `scripts/video-netns.sh`.
  `scripts/vasa-stills.mjs` is the Linux-fixed template script (Chrome path + VasaShort)
  but still hits the port probe when run directly — use the netns wrappers.
- WebGL is SwiftShader (software): stills take ~45-65 s each at scale 0.5.
- TEMP/TMP/REMOTION_TMP = `~/workspace/vasa-short/tmp/remotion-tmp` (set in all scripts).

## Kenney kit — COMPLETE (26/26)
- `loadKit()` catches per-file load errors, so a missing kit degrades gracefully, but all
  files were recovered legitimately: Kenney CC0 models, via the HuggingFace mirror
  `codepawl/kenney-glb` (which retains the original Kenney GLBs unchanged) under
  `engine/<kit>__<model>/<kit>__<model>.glb`, renamed to `<model>.glb` in
  `remotion/public/bridge/kenney/`.
- 15 from Nature Kit (`tree_oak`, `tree_default`, `tree_detailed`, `tree_fat`,
  `tree_cone`, `plant_bushLarge`, `plant_bushDetailed`, `plant_bush`, `flower_redA`,
  `flower_yellowA`, `flower_purpleA`, `grass_large`, `grass`, `lily_large`, `canoe`).
- 11 from Fantasy Town Kit (`tree-high-round`, `tree`, `hedge`, `lantern`, `cart`,
  `stall-red`, `stall-green`, `stall-bench`, `banner-red`, `banner-green`, `windmill`).
  The original bridge project evidently mixed the two kits under the same names.
- Total 476 KB. No GLB was invented. Trees/bushes/hedges are drawn as cartoon
  vegetation by `build.ts` anyway (VEG map); the GLBs matter for lantern/cart/stall/
  banner/windmill/canoe/flowers/grass/lily props.

## What changed, file by file (vasa/ only; bridge/ is the reference copy)
- `story.ts` — rewritten. 10 shots, TOTAL 1950. Ship physics: sails +x from -52 to -8,
  gust 1 to 8° and back, gust 2 to 13° then flooding to 38° heel, sink 0→12.5 m from
  tau 21 (masts ~8.7 m above water after). Shot 1 is a flash-forward (tau 21+t·0.7,
  slowed in round 4 so the hull stays visible in the hook). Cameras use the bridge
  grammar (smootherstep glides 18-40 f, push-ins, rolls ≤4.6°, kicks decaying over 7 f
  at 14.5/18.5/SNAP/DROP1). DOF per shot, FOREGROUND cart (shot 9).
  Fix rounds: ship cameras pulled back (9:16 frame width at distance d is ~0.41·d, so a
  24 m ship needs ~40-55 m for a wide); S1b pulled to [-62,14,-52] with a gentle push
  (the punch push-in had pulled the hook camera to ~50 m, where the ship just fills the
  frame); S7 reframed twice — along-axis (round 3) then back to broadside (round 4,
  the heel throws mast tops 13-16 m sideways, out of the narrow frame end-on);
  S10b reframed from the quay across the water, then pulled back/up to [-2,D0+4,-42]
  (round 5) so the parapet tourists are ~12 m away and the ship reads behind them;
  books cameras at BOOKS_AT.
- `world.ts` — bridge removed, Vasa added. Deleted: twin towers + anchorages, deck/
  posts/hangers/chains/stays/bolt/flags dynamic bridge, `poseBridge`, `chainY`/`catY`.
  Kept exactly: sky shader, fog, river + water shader, quays/embankments, `buildTown`
  (Stockholm waterfront), park swing frame + sand pit, smoke, sign, clouds, foreground
  props, sight-line culling. Added: the Vasa as one `THREE.Group` (hull box + bow cone,
  deck, stern castle + gilded rail + gold lion ball, 16 open dark gun ports, 2 masts +
  bowsprit, 3 cream sails that breathe, Swedish blue/yellow-cross flag) built from
  `lam()` two-tone materials / `beamHD` / `planksHD`; `poseShip()` applies sail x,
  heel (roll about the long axis, sign FLIPPED in round 4: rotation.x = -heel, so the
  masts lean toward the -z cameras and the near gun ports dip under — before, the masts
  leaned away and read as debris lying on the water), bow-down pitch and sink. Bow cone
  is a 4-sided pyramid (round 2 — the cone read as a floating diamond rock); bowsprit
  shortened/raised (round 2); sails gained a painted texture with seams + sunlit top edge
  (round 3 — they read as blank paper before). `SUN_SHOT` per-shot sun
  overrides front-light the ship's camera side on shots 1,3-7 (az 150-170); town wide
  keeps az 120, books az -30/el 18, callback az -70/el 8. Sign visible only shot 9
  (board now uses `fxSignVasa`, see toon.ts). Ship hidden shots 8-9 (park/quay).
- `cast.ts` — marching column → deck crew (14 sailors with hair, `soldier(v,{hat:"hair",
  hair:"#4a3426", rifle:false})`, leaning with the heel — crew deck math flipped to match
  the -heel sign in round 4; expressions grin→nervous→shock across the gusts);
  river sitters re-aimed at the sinking ship (24 spots around the masts, flotsam =
  2 shakos + 1 plank); `tourists()` → 18 sightseers clustered at the parapet
  (x -16..+2, z -31.3, facing the ship — the first version strolled the whole quay and
  fell outside both callback cameras' narrow 9:16 cones, see "Shot-10 crowd bug" below);
  `stage()` now also runs `townsfolkAt` when `s.towns` is set, so shot 10 gets its quay
  crowd (that line was missing from the rewrite); swing `park()` → `books()` (kid at
  BOOKS_AT [74, D0, -68], open lawn clear of the swing frame/sand pit and park bushes;
  stack 1→7 books 34-43 s, topples ~43.5 s with burst, parent watching at +1.6/+0.5,
  at the frame edge); `HITS` moved to [48.2, 48.8, 49.4] ("test stability first");
  `splashFx` re-aimed at the hull. `stage()` dispatches on the new crowd modes
  (shore/crew/water/bank/tourists). Unused bridge helpers (`exprMarch`, swing timing)
  left in place, harmless.
- `build.ts` — town/houses/vegetation/props system reused as-is for the Stockholm
  waterfront; ONE change (round 4): the town cart moved from (17, D0, -34) to
  (-58, D0, -34) — it filled the S10a foreground as a giant cut-off wheel.
- `toon.ts` (vasa copy only) — added `fxSignVasa` (round 3): heeling ship with cannons
  piled high + red X, plus a small upright ship with weight low. The bridge "no marching
  in step" pictogram was wrong for Vasa.
- `Bridge.tsx` — renamed `BridgeShort`→`VasaShort`, `BRIDGE_FRAMES`→`VASA_FRAMES`,
  delayRender label "vasa kit". Post chain untouched: ink → lens pre → lens main →
  bloom → NEUTRAL → grade, MSAA 4, grain OFF.
  VIDEO-RENDER FIX (round 6, both copies): removed `dispose={null}` from all 8
  `<primitive>` elements and restored the plain `useEffect(() => () => fx.ink.dispose(), [fx])`
  cleanup. Root cause: R3F's `diffProps` does not treat `dispose` as reserved — it
  applies the prop onto the object (`fx.ink.dispose = null`), clobbering InkPass's
  `dispose()` method. The cleanup then threw "dispose is not a function" when a
  crossfaded layer unmounted mid-render (first seen f678, just after the 669-675
  crossfade), killing the whole video render. Stills never hit it (no layer unmounts
  mid-render; the page is torn down instead). R3F never auto-disposes `<primitive>`
  objects anyway ("Never dispose of primitives because their state may be kept outside
  of React!"), so the prop was redundant as well as harmful. Diagnosed via a
  temporary `console.error` guard (logged `INKDBG no-dispose object ink_InkPass`) and
  a node test proving the class itself is fine (dispose exists, double-dispose OK).
- `lights.ts`, `shade.ts`, `paint.ts`, `ink.ts`, `lensblur.ts`, `grade.ts`,
  `cardshade.ts` — UNCHANGED (Final look values exact: day az 75/el 48, golden az 6/el 7,
  ink #030303 5.1→3.3 px, bean heads h/w .94, plum ink #241726, no blush).
  `toon.ts` changed only as noted above (fxSignVasa, vasa copy).

## Shot-10 crowd bug (diagnosed + fixed, round 4)
- Symptom: no tourists/townsfolk in the callback (y_1700, z_1600, z_1700) although
  `stage()` dispatched `tourists()` for shot 10 and no JS errors were thrown.
- Diagnosis (throw-debug in `world.update`, since the still script only prints
  error/warning browser logs): `stage()` DID return 18 places + 18 blobs. The frustum
  test passed for only 3 tourists (x 5.3/7.9/9.0) and 0 blobs — and those 3 were just
  beyond the frame's right edge (their 3.5 m cull spheres grazed the frustum; the
  0.7 m cards were out of frame). Root cause is framing, not code: S10a looks
  diagonally across the harbour, so strollers along the quay are mostly outside its
  ~10° horizontal half-angle; S10b sits ON the quay looking out to sea, so anyone
  strolling the quay passes under its view cone (the cone passes over the heads of
  people standing at the camera's feet). Two further contributors: `stage()` never
  ran `townsfolkAt` for shot 10 (`s.towns` was not checked — the bridge called it for
  every shot with towns:true), and the S10a foreground was blocked by the town cart.
- Fix: tourists re-placed as a parapet sightseer cluster (x -16..+2, z -31.3, facing the
  ship); `stage()` runs `townsfolkAt` when `s.towns`; cart moved to x -58; S10b camera
  pulled back/up to [-2, D0+4, -42]. Verified in v_1600/v_1700 (crowd present).

## Stills (scale 0.5, 540x960)
First pass `out/vasa/stills/x_*.jpg` — see verdicts below; second pass `y_*.jpg` after fixes.

- x_60 (hook, f60): BROKEN framing — camera ~23 m from a 24 m ship in 9:16: sail + hull
  fill the frame, ship unreadable. Also sail/hull read grey-mauve (sun on the far side).
- x_380 (gun ports, f380): BROKEN — one giant gun port fills the frame; only 2 crew
  heads peek over the top edge, cut off.
- x_750 (sink, f750): PARTIAL — survivors + rings + plank read well and the sinking
  reads, but sail is a giant cut-off slab top-left and the frame is mostly empty water.
- x_900 (masts, f900): BROKEN — camera looks up at sky/town; survivors are tiny heads
  cut off at the bottom edge; sail intrudes at right.
- x_1150 (books, f1150): PARTIAL — kid + 3-book stack read, golden look right, but the
  swing A-frame dominates the frame as giant dark beams, the kid stands on the orange
  sand pit, the stack floats with a gap above the head, and a foreground bush is a
  green ball cut by the frame edge.
- x_1700 (callback, f1700): BROKEN — S10b was the bridge tourists framing: camera on
  the quay looks at the water, the ship's bow fills the bottom-right as a giant purple
  wedge, no tourists in frame.
- y_* (second pass, after round-1 camera/sun/books fixes; bundle lsOkWh):
  y_60 GOOD (whole hull, cream sails, town; stern/mast slightly cut mid-glide — S1b
  fixed round 4/5). y_200 GOOD (Stockholm aerial: town, quay, banner, townsfolk, ship
  with Swedish flag; bow cone read as a floating diamond rock — fixed round 2; bowsprit
  dipped into the water — fixed round 2). y_380 GOOD (crew on deck, gun ports, ochre
  hull; crew bald — hair added round 2). y_500 GOOD (crew with hair; sails dominate top
  as blank cream slabs — sail texture added round 3). y_900 GOOD composition (survivors'
  heads with expressions/stars/rings, fallen sail at right; masts read as debris floating
  ON the water — heel flipped round 4). y_1150 PARTIAL (kid + 3-book stack on head on
  green lawn, golden look right; kid small, hedge band dominant, parent not visible,
  bush blob at right edge — BOOKS_AT moved + cameras closed in rounds 3-5). y_1450
  EXCELLENT except the sign pictogram was the bridge "no marching" sign (wrong for Vasa
  — fxSignVasa added round 3). y_1700 BROKEN (no tourists at all — the shot-10 crowd
  bug, diagnosed + fixed round 4).
- z_* (third pass, bundle dtzkPr, after round-3 fixes: S1b gentle push, S7 along-axis
  reframe, BOOKS_AT [74,-68] + closer cameras, sail texture, fxSignVasa):
  z_100 GOOD framing (whole ship in frame, sails with seams, flag, town) but the hull
  was already underwater at the slowed flash-forward — tau slowed further round 4.
  z_900 BROKEN (along-axis S7: the heeled masts swing 13-16 m sideways, out of the
  narrow 9:16 frame — masts not visible at all; reverted to broadside round 4).
  z_1150 GOOD (kid + books big and readable; parent not visible — moved closer round 4).
  z_1450 EXCELLENT (officer + hammer burst + new Vasa sign reads perfectly).
  z_1600 GOOD except a giant town cart filled the bottom-left foreground (moved round 4);
  no crowd (shot-10 bug). z_1700 BROKEN (no tourists — shot-10 bug).
- w_* (fourth pass, bundle FCSJRQ, after round-4 fixes: heel flip, broadside S7, S1b
  pull-back, flash tau 21+t·0.7, tourists cluster + townsfolkAt in shot 10, cart moved):
  w_100 PARTIAL (hull visible above water, whole ship in frame, but the punch push-in
  still pulled the camera too close — stern castle fills the right half, masts cut at
  top; S1b fixed round 5). w_900 EXCELLENT (mast leans tall and diagonal out of the
  water toward the viewer, survivors' heads read — "masts stayed above water" lands).
  w_1150 PARTIAL (kid + books read, parent now visible but towers over the kid at the
  left — parent moved to the edge round 5). w_1600 GOOD (cart gone, 4-5 townsfolk at the
  lower-right quay, ship + banner + town read). w_1700 PARTIAL (tourists ARE there — two
  top-hatted gentlemen + blond kid — but at ~6 m they fill the frame and hide the ship;
  S10b pulled back + cluster shifted round 5).
- v_* (fifth pass, bundle XGEOxs, after round-5 fixes: S1b [-62,14,-52] gentle push,
  S10b [-2,D0+4,-42], tourists x -16..+2, parent +1.6/+0.5, S8 cameras back to 5.5/6.5 m):
  v_100 GOOD (whole ship fits: hull, deck, stern castle, both seamed sails, flag,
  bowsprit, town; bottom ~30% is soft foreground quay/lawn — heavy but frames the shot;
  sails read grey-lavender from this angle because the heeled sails face away from the
  sun — accepted, they still read as sails). v_1150 GOOD (kid + 3-book stack big and
  central, parent half-visible at the left edge watching — reads as a parent just out of
  frame). v_1600 GOOD (ship + banner + town, 3 townsfolk at the lower-right quay).
  v_1700 GOOD (ship's hull + gun ports + sails read in the upper 2/3, 5-6 tourists at a
  sensible size along the bottom — callback lands).
- Latest bundle: `tmp/remotion-tmp/remotion-webpack-bundle-3Hpcr5` (round-6 dispose fix).
  Old bundles accumulate in `tmp/remotion-tmp/` (~15 MB each) — clean up when finished.

## Test video — DONE
- `out/vasa/test_snap.mp4` (805 KB): frames 660-690 (1.03 s at 30 fps), scale 0.5,
  rendered with `scripts/video-netns.sh <bundle-3Hpcr5> out/vasa/test_snap.mp4 0.5
  VasaShort 660-690` — the snap + shot 5→6 crossfade + sinking start. ffprobe:
  h264 540x960, 30 fps, 31 frames, 1.088 s; silent AAC track (no audio muxed yet —
  another worker owns audio). `short_qa.py` (`out/vasa/qa_snap/`, report.md +
  sheet_0000.jpg): no black frames, no unplanned white, no frozen spans ≥12 f, no
  pops, motion mean diff 10.60 with 0 held frames, luma mean 0.599. Contact sheet
  visually confirms: deck heeling (f660-671), crossfade double-exposure (f672-675),
  ship sinking with survivors in the water (f677-690). Pipeline proven end-to-end.
- A 13-frame crossfade test `out/vasa/test_xfade.mp4` (f130-142, 323 KB) also rendered
  clean after the dispose guard, before the final fix.
- Two `render-video-http.mjs` bugs fixed along the way: (1) it shrank
  `durationInFrames` to the range length while passing absolute `frameRange`, which
  made frame 660 out of range — durationInFrames is now left alone; (2) the default
  33 s `timeoutInMilliseconds` is shorter than SwiftShader's ~30 s first frame on
  crossfade frames — raised to 180000.
- RENDER SPEED (important for the coordinator): video renders run ~30 s/frame at
  scale 0.5 under SwiftShader (31 frames took 634 s). A full 1950-frame render at
  scale 0.5 would take ~16 h; at 2K scale 1.3333 it would be far slower (7x pixels).
  The final 2K render needs a GPU machine or a very long window — do not attempt it
  on this VM without budgeting days.

## Compromises / blockers
- No final 2K render (per task — coordinator runs it after look checks).
- Shot timing is from the script at 3.7 w/s, NOT from words.json — re-check every shot
  boundary + reaction lead (0-3 f before the word) when words.json lands.
- The callback shot shows the raised Vasa upright in the harbour at golden hour with
  quay tourists; a museum interior was not attempted (no interior set in the template).
- The ship is a primitives-built cartoon (box hull, cone bow, plane sails), not a
  detailed model — appropriate to the style, but the stern carving is a gold ball, not
  a lion.
- Stills are slow (~1 min each, SwiftShader). A full 65 s render at scale 0.5 will take
  a long time; budget accordingly (bridge 2K ran ~4 fps with GPU).
- `remotion browser ensure` cannot download Chrome on this VM (20 s no-data abort);
  use the curl-downloaded Headless Shell 134 + netns wrappers documented above.

## Timing re-fix (2026-12-04, words.json) — shot boundaries re-timed
- Shot boundaries were timed from SCRIPT.md at ~3.7 w/s; the real voice drifts
  1-2 s late mid-video, so every illustrating visual started 1-2 s before its
  words. Re-timed `src/videos/vasa/story.ts` ONLY (no voice/, audio/, bridge/
  changes) to `voice/words.json` (233 words, 64.263 s). New boundaries (f):
  1/2 = 123 ("Stockholm," 4.11 s), 2/3 = 382 ("sail." 12.72 s),
  3/4 = 444 ("salute." 14.81 s), 4/5 = 591 ("back." 19.69 s),
  5/6 = 710 ("further." 23.68 s), 6/7 = 899 ("shore." 29.95 s),
  7/8 = 1072 ("made" 35.42 s + ~0.3 s — the task's listed 1063 f is
  round(35.42*30) WITHOUT the +0.3 s; 1072 lands 5 f before "The problem"
  35.89 s and keeps the deadpan punch "never made it" over the water),
  8/9 = 1435 ("back." 47.82 s), 9/10 = 1550 ("low." 51.68 s). TOTAL stays 1950.
- Shot deltas (f): s1 0, s2 -15, s3 +49, s4 +9, s5 +36, s6 +35, s7 +59, s8 +52,
  s9 +55, s10 +35. Each shot's CAMS keys, pushK f0 anchors, DOF entries and
  FOREGROUND window shifted by its own shot's delta (relative offsets kept).
  FLASH_AT 138 -> 123 (hook's last word "harbour." ends 4.11 s = 123 f).
  XFADE is keyed by shot id, not frames — no change needed.
  KICKS (seconds) shifted by their containing shot's delta:
  [14.5, 18.5, SNAP 22.0, DROP1 25.5] -> [14.8, 19.7, 23.2, 26.67];
  SNAP/DROP1 physics constants UNCHANGED. Ship-physics tau mapping intact
  (shots 2-10 tau:(t)=>t; shot 1 flash-forward tau unchanged).
- `npx tsc --noEmit`: CLEAN.
- Check stills (bundle MC8lsC, scale 0.5, `out/vasa/stills/t_*.jpg`):
  t_395 (shot 3, 13.17 s, "crew opened") GOOD — crew on deck, open gun ports
  on the ochre hull, town behind; matches the salute words exactly.
  t_720 (shot 6, 24.0 s, "further."/"Water poured") PARTIAL — boundary is
  right (shot 6 starts 710, at "further."), but the ship is ALREADY ~35 deg
  heeled with the deck ~1.3 m under: only sails/masts + survivors' heads show.
  The snap visual has played out before "Water poured" is spoken.
  t_1090 (shot 8, 36.33 s, "weight on top") GOOD — kid with a 2-book stack on
  his head, parent at the left edge, golden park; matches the analogy opening.
  t_1560 (shot 10, 52.0 s, "The Vasa slept") GOOD — raised ship upright at
  golden hour, Swedish flag, tourists on the quay; matches the callback.
- REMAINING SYNC RISK (not fixed here — out of scope: tau mapping kept intact):
  the ship-physics keyframes are still on script-estimate time, ~3 s ahead of
  words.json: heelDeg rises from tau 14.5 (words "leaned" 17.9), gust 2 from
  18.5 ("hit" 20.86), sinkY starts tau 21 / SNAP 22.0 ("Water poured" 24.20),
  38 deg by 24.5 ("on the bottom" 27.99). So within shots 4-6 the lean/flood
  still precedes the words by 1-3 s; only the shot cuts are now on time.
  Follow-up: re-key heelDeg/sinkY/pitchDeg (and SNAP/DROP0/DROP1) to words.json,
  e.g. heel [17.9:0, 18.8:8, 19.9:2, 20.9:2, 23.7:13, 28.3:38], sink from ~24.2
  over ~4 s, and re-check cast.ts HITS [48.2, 48.8, 49.4] ("test stability
  first" is 49.53-50.38 s, ~1 s early) and the books stack window (34-43 s).
  Sound timings must be re-checked against words.json too (see "Compromises").
- Latest bundle: `tmp/remotion-tmp/remotion-webpack-bundle-MC8lsC`.

## Physics re-key (2026-12-04, words.json) — ship physics re-timed
- Problem: shot cuts were re-timed but heel/sink/pitch were still on script-estimate
  time, ~3 s ahead of words.json (t_720: ship already ~35 deg heeled, deck under,
  at "Water poured" 24.2 s). Fixed in `src/videos/vasa/story.ts` + `cast.ts` only;
  TOTAL 1950 f, all shot boundaries, CAMS, DOF and look values unchanged.
- New keyframes (verified against words.json; node-checked):
  heelDeg [17.85:0, 18.85:8, 19.65:2, 20.8:2, 23.65:13, 28.3:38, 70:38] —
  gust 1 leans on "leaned" 17.91/18.49, recovers on "back." 19.69, holds 2 deg
  until "hit" 20.86, leans to 13 deg on "further." 23.68, reaches 38 deg just
  after "bottom," 27.99. sinkY = 12.5*smooth((tau-24.2)/5.7): water in at
  "Water" 24.20, full sink by "shore." 29.95. pitchDeg follows the same curve
  (4 deg max). At 24.5 s: heel 17.6 deg, sink 0.10 m (was ~35 deg / deck under).
- SNAP 22.0 -> 24.15 (burst just before "Water"), DROP0 23.5 -> 24.2
  (flooding starts), DROP1 25.5 -> 28.3 (going under; drives splashFx + sunk
  flag). KICKS [14.8, 19.7, 23.2, 26.67] -> [14.8, 17.85, 20.8, 24.15, 28.3]
  (salute / gust 1 "leaned" / gust 2 "hit" / SNAP / going under; a 5th kick
  added for gust 2, which the old set folded into SNAP).
- Shot 1 flash-forward tau 21+t*0.7 -> 24.2+t*0.7: the old mapping now lands
  on heel 3-14 deg and ZERO sink (a merely leaning ship — the hook would no
  longer show her sinking). New span tau 24.2-27.1: heel 16-31 deg, sink
  0-6.4 m, hull still visible through most of the hook.
- cast.ts: crew expressions re-keyed to the same words (nervous 17.85-19.65,
  grin on recovery, nervous 20.8-24.2, shock once water pours in). HITS
  [48.2, 48.8, 49.4] -> [49.5, 49.7, 50.1] (strikes 1 f before "test" 49.53,
  "stability" 49.75, "first," 50.14). Books stack topples 43.5 -> 45.55 s,
  gone 46.55 s — just AFTER "tip." 45.47 (was before it); stack still full
  at "head" 43.54. SWAPS/exprMarch in cast.ts are dead code (never called)
  and were left alone.
- `npx tsc --noEmit`: CLEAN.
- Check stills (bundle szTIwJ, scale 0.5, `out/vasa/stills/p_*.jpg`):
  p_555 (18.5 s, gust 1 "leaned") GOOD — crew upright on a dry deck, hull
  fully afloat, lean just starting (5.2 deg); framing tight (sails/mast cut
  at top — pre-existing S4b framing, not physics).
  p_735 (24.5 s, "Water poured") GOOD — ship heeled ~18 deg, deck and gun
  ports still above water, sails up; the snap no longer plays out before the
  words. No survivors visible in this high aerial frame (pre-existing S6a
  framing; sitters sit low around the hull).
  p_885 (29.5 s, near "shore.") GOOD — hull down, mast leaning diagonally
  out of the water, survivors' heads around it; "masts stayed above water"
  reads. The heeled sail lies as a flat grey slab on the water (pre-existing).
  p_60 (2.0 s, hook — extra still for the tau change) GOOD — ship leaning
  hard (~21 deg) with hull still readable above water; sails grey from this
  angle (pre-existing, accepted in v_100).
- REMAINING SYNC RISK: sound timings still need re-checking against
  words.json (out of scope here). Shot 4 camera roll flips at f504/f524
  (16.8/17.5 s) were timed to the old gust; they now read as ~0.4 s of
  anticipation before "leaned" — acceptable, but worth a look in the next
  still pass. Heel is linear between keyframes, so the 8->2 deg recovery
  plays over 0.8 s ("slowly came back" spans 19.07-19.69 s).

## Hook fix (2026-12-04) — shot 1 tau / S1 cameras / S1 DOF
- Problem (coordinator, from 2K probe f103 and v_100.jpg): hook showed the
  ship already ~30 deg heeled and mostly sunk — a yellow box (stern castle)
  + flat grey sails in the water, not a grand warship in trouble; bottom
  ~35% of frame was heavily blurred foreground quay/lawn (dead space).
- Changes in `src/videos/vasa/story.ts` ONLY (shot 1 tau + S1 cameras +
  S1 DOF; no other shots, voice/, audio/, bridge/ or look values touched):
  tau 24.2+t*0.7 -> 20+t*1.2 (node-verified: f0 heel 2.0 deg/sink 0,
  f30 3.5 deg/0, f100 14.9 deg/0, f120 19.2 deg/0.39 m, f123 19.8 deg/
  0.55 m — upright and majestic at f0, visibly heeling through the shot,
  still in trouble by the flash at f123; the task's "sink ~0.5 m at f138"
  estimate was off — f138 is already shot 2, and tau 25.52 would sink
  1.70 m, so the f123 end-of-shot value is the one that matters).
  S1a/S1b raised y 14 -> 17 m and look y 4/4.5 -> 5/5.5 m (slightly higher
  angle, more hull/deck above the waterline, less foreground in frame).
  S1 DOF cInf 15 -> 10 (both keys; foreground soft but not obliterated).
  First tau tried worked — no alternative tau needed.
- `npx tsc --noEmit`: CLEAN.
- Check stills (bundle oVIYJR, scale 0.5, `out/vasa/stills/h_*.jpg`):
  h_30 GOOD — ship upright/grand: whole ochre hull, deck, stern castle,
  gun ports, both seamed sails, Swedish flag, town behind; foreground
  quay now ~15-20% of frame, soft but readable.
  h_100 GOOD — heeling visibly (~15 deg, masts leaning), hull/deck still
  fully above water; reads as a warship in trouble, not a wreck.
  h_120 GOOD (ship) — heeled ~19 deg, still clearly a ship; frame shows
  the shot 1->2 crossfade ghosting (XFADE 2: 8 f, f119-127) — by design,
  not a fix failure. h_130 is shot 2 (flash at 123 ends the hook):
  Stockholm aerial, ship upright at the right edge, townsfolk on the quay
  — correct per timeline, not a hook frame.
- Latest bundle: `tmp/remotion-tmp/remotion-webpack-bundle-oVIYJR`.
  Note: stills rendered to `remotion/out/vasa/stills/h_*.jpg` (cwd was the
  remotion dir) and were moved to `out/vasa/stills/`.
