# Great Molasses Flood — build notes

## Status (2026-12-06, built — NOT rendered)

Queue item after Ever Given (story 1 of the remaining list). Built by copying
`ever-given-short/` as the scaffold and rewriting the story parts, per the
cartoon-3d-short skill: 2K vertical 1440x2560, 30 fps, no captions, English
steady voice, music +3 dB / SFX −6 dB, −14 LUFS, true peak −1.2 dBTP. Same
look values as templates/bridge (lights, ink, lens, composer chain, bean
heads) unchanged.

Ready:
- Script `SCRIPT.md` — facts with sources at top (Wikipedia "Boston Molasses
  Disaster", Britannica, Popular Science), beat formula: Hook / Setting /
  Action (leaks, children collecting drips, warm day, expansion) / Snap /
  Deadpan "Luckily… / Unluckily…" / Explanation via the giant honey-jar
  analogy ("slow as molasses" is a lie, 35 mph) / Consequence (stricter
  construction standards, landmark trial) / Callback (smell on hot days).
  First draft 245 words rendered 75.115 s (too long) → trimmed to 229 words.
- Voice `voice/voice.wav` — 66.891 s (66.890875), 48 kHz mono, 229 words,
  3.42 w/s, TTS speed 135, voice `avocado_v2:vdc_3756` (same steady voice as
  Vasa/Hindenburg/Mississippi/Ever Given). Raw render kept:
  `voice/voice_raw135.wav` (24 kHz, gitignored); `voice.wav` resampled to
  48 kHz for the mix, duration preserved exactly. Blank lines were removed
  from `voice/spoken_text.txt` (they slow the TTS).
- Word timings `voice/words.json` — 229 words, 22 sentences, sentence
  re-synthesis method (copied `make_words.py`, paths adapted), scale 0.8820,
  last end 66.891 s = voice duration. Sentence starts are the reliable
  anchors. Key anchors: rivets 26.059, ripped open 27.72, snap wave 29.068,
  Luckily 33.865, Unluckily 36.781, slow as molasses 40.847, honey jar 46.339,
  Gravity 52.077, stricter 58.082, construction 58.493, longest 60.298,
  Cleanup 61.53, smell 62.877.
- Shot plan `remotion/src/videos/molasses/story.ts` — 10 shots, TOTAL 2007
  frames (66.891 s @ 30 fps), boundaries 157, 475, 734, 872, 1016, 1225,
  1390, 1627, 1846 (timed to words.json sentence starts). Composition
  `MolassesShort` (Bridge.tsx / Root.tsx), 1080x1920 base scaled 1.3333 at
  render. `shots.json` covers 0..2007 continuously, flash [157, 160].
  Physics keyed: `waveFrontX` (0 → 45 m @33 s → 125 m), `waveH` (0 → 7.6 m
  in 0.7 s, decaying to 1.5 m), `burstAt`, `leakAt`, `stickyAt`, `honeyAt`.
  KICKS at rivets/rip/snap/beam-fall. Sign hammer HITS [58.05, 58.46, 60.27],
  one frame before "stricter" / "construction" / "longest".
- World/cast `world.ts` / `cast.ts` — Commercial Street along +x (street
  z −9..9, houses |z|=40.5), tank at (0,0,22) R=13.7 H=15.2 (50 ft tall,
  90 ft diameter), elevated railway z=−11 (beam segment falls at tau 30.5),
  firehouse (38,0,−20) shifts/tilts, 2 wrecked houses, horse cart + Model T
  swept away, kid collecting drips at the tank base (shot 3), giant honey
  jar tipping in the park with the kid (shot 8, golden), text-free pictogram
  sign (thin cracked tank + red X over thick riveted tank + green check,
  shot 9), callback golden street with tourists (shot 10). Wave front is a
  sloped wedge prism (24 m wide) with a lighter crest; flood coating 24 m.
- Audio `audio/mix.wav` — 66.890875 s exact (= voice duration), 48 kHz
  stereo, **−14.0 LUFS, true peak −1.2 dBTP, LRA 2.3 LU** (verified by own
  meter and re-verified with ffmpeg ebur128). Same Bb march theme retimed to
  the molasses anchors; snare roll 24.0–26.05 → dead stop at the rivets;
  warm return at "Luckily"; honey music-box; swung callback; final Bb chord.
  Cues: street beds, leak drips, jar clink, expand groan, rivet bolt-snaps,
  tank rip, snap wave rush, deadpan groans, sticky ooze, honey pour, sign
  hammer ×3, summer smell, final chime. Stems `stem_voice/music/sfx.wav`
  present. `audio/cues.md` written (52 rows).
- `npx tsc --noEmit` clean after every edit (final state clean).

## Stills verification (10 shots, 3 camera-fix passes)

Stills at scale 0.5, one per shot (frames 70, 300, 600, 800, 940, 1120,
1300, 1500, 1730, 1930), each visually inspected. Final verdicts — all 10
read correctly:
1. Hook: brown wave wedge sweeping the street, tank, houses, runners. ✓
2. Setting: whole giant tank on Commercial Street, workers, cart, Model T. ✓
3. Leaks: kid with jar at the tank base, brown leak streaks behind him. ✓
4. Burst: tank close-up with streaks + rings, church spire behind. ✓
5. Snap: wave wedge crossing the street, firehouse, flood coating. ✓
6. Deadpan: rescuers/sitters standing in the brown flood, fallen beam. ✓
7. Explanation: wave wedge sloped profile from the north side. ✓
8. Honey jar: kid + tipped giant jar + parent + honey puddle (golden). ✓
9. Consequence: officer + pictogram sign, fully legible, no words. ✓
10. Callback: golden-hour street, tourists on the far sidewalk. ✓

Fixes found by the stills (passes x_ → y_ → z_/w_):
- Wave was a 6×48 m dark box reading as a black slab → sloped wedge prism,
  24 m wide, lighter crest; molasses #3d2410 → #6b3a18; flood 40 → 24 m.
- Kid (z=9.5) and jar (z=9.8) were INSIDE the tank footprint (south wall at
  z=8.3) → kid z=6.5, jar z=6.8, drips z=7.8.
- S2/S3/S4 cameras too close (tank wall filled the frame) → pulled back
  ~2x (S2a to (95,60,−85), S4a to (−45,14,−35), etc.).
- S6: a railway post ~5 m from the lens filled the frame edge → cameras to
  the north side of the street.
- S7: railway girder blocked the wave → cameras to the north side; the
  wedge profile now reads as a wave.
- S8: transparent jar read as a purple dome in golden light → opaque amber
  glass, tips sideways (+x) instead of toward the camera, kid moved past
  the jar mouth (was hidden behind it), lid plain brown phong (the lam()
  wood lid went violet in golden shade), parent repositioned into frame.
- S9b: sign cut off at the right edge (green check half out) → reframed.
- S10: fallen railway beam dominated the foreground, then the street was
  backlit dark blue → S10b from the south sidewalk looking north, tourists
  moved to the north sidewalk (sunlit faces).

## 2K test (step 8)

5 frames at 1440x2560 via `remotion/scripts/render-frames.mjs`
(`scripts/test2k-netns.sh`, same netns pattern as stills): frames 70, 600,
940, 1500, 1930 — all exactly **1440x2560** with real content (pixel std
39.8–60.1, none black/blank), in `out/test-2k/`. Frames 940/1930 first hit
the 180 s frame timeout on this slow VM (257 s / 217 s locally) →
`timeoutInMilliseconds` raised 180000 → 600000 in render-frames.mjs
(patience only, no output change; never bites on GitHub runners). Local
speed ~3.5–4.3 min/frame at 2K including browser startup — full render is
for GitHub, per instructions. No finished frame was ever re-rendered
(resume semantics verified: existing frames skipped).

## Resilient render scripts (step 9)

- `remotion/scripts/render-frames.mjs` — per-frame JPEGs saved as each
  finishes, resume from last saved frame, ≤10-frame sub-batches, scale
  1.3333, Chrome-wrapper SwiftShader fix (`gl:"swangle"`), comp
  `MolassesShort`. `node --check` OK.
- `run-chunks-frames.sh` — TOTAL=2007, SIZE=50, NCHUNKS=41, verified-skip
  of finished chunks. `bash -n` OK.

## GitHub (step 10)

- Repo: https://github.com/najeebkhan1075/molasses-short (public), 73
  files. Initial commit 64c98f8b8de7cf1d8d33cf43b07e80d53c78f702 (this
  NOTES line filled in by the follow-up commit).
- Workflow file saved OUTSIDE the repo at
  `~/workspace/molasses-workflow-render.yml` (gh token lacks workflow scope;
  parent adds it via browser). 20 ranges covering 0..2006 continuously
  (0-103 … 1976-2006, total 2007 frames), final `molasses-video.mp4`,
  artifact `molasses-final`, QA `out/molasses/qa`. Includes ALL Hindenburg
  fixes: ffmpeg install before encode AND stitch, frames-XX backup
  artifacts before encode, ffprobe -count_frames nb_read_frames check,
  absolute concat paths, image2 demuxer -framerate 30 BEFORE -i + per-range
  -start_number (symlink-normalised %06d), numpy+pillow before
  short_qa.py, QA failure fails the job. No `.github/` in the repo.

## Not done (by design)

- Full render — not run locally (too slow); GitHub Actions via the workflow
  file above.
- Workflow not in the repo — parent adds it via browser.
- No captions (skill rule).

## Rules applied

$0 spent, nothing paid, no login asked, 2K kept, no quality compromise,
50-frame chunks + per-frame save, no finished frame re-rendered, other
projects (Vasa/Halifax/Mississippi/Ever Given) untouched — read-only
reference only.
