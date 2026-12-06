// Resilient per-frame render (resilient_long_renders skill).
// Renders a frame range to individual JPEGs, one file per frame, as soon as
// each frame finishes — so a restart resumes from the last saved frame
// instead of redoing a whole chunk. Frames already on disk are NEVER
// re-rendered: only missing frames are rendered, in sub-batches of at most
// 10 frames, so a kill loses at most 10 frames of work.
// Usage: SERVE_URL=http://127.0.0.1:PORT node scripts/render-frames.mjs <framesDir> <frames "a-b"> [compId]
// Scale is fixed at 1.3333 (1440x2560), concurrency 1, jpeg quality default.
// CHROME_BIN: optional path to chrome-headless-shell; if unset, Remotion
// uses its own installed browser (GitHub Actions: `npx remotion browser ensure`).
// Progress is written to <framesDir>/progress.json after every sub-batch.
import fs from "node:fs";
import path from "node:path";
import { renderFrames, selectComposition } from "@remotion/renderer";

const [framesDir, range, compId = "MolassesShort"] = process.argv.slice(2);
if (!framesDir || !range) throw new Error("usage: render-frames.mjs <framesDir> <a-b> [compId]");
const serveUrl = process.env.SERVE_URL;
if (!serveUrl) throw new Error("SERVE_URL env required");
const rawBrowserExecutable = process.env.CHROME_BIN || undefined;
// Chrome 139+ blocks software WebGL without --enable-unsafe-swiftshader,
// and Remotion 4.0.340 ChromiumOptions has no `args` field to pass it.
// Wrap the Chrome binary so every launch gets the flag.
let browserExecutable = rawBrowserExecutable;
if (rawBrowserExecutable) {
  const wrapper = "/tmp/chrome-swiftshader.sh";
  fs.writeFileSync(wrapper, `#!/bin/sh\nexec "${rawBrowserExecutable.replace(/"/g, "")}" --enable-unsafe-swiftshader "$@"\n`);
  fs.chmodSync(wrapper, 0o755);
  browserExecutable = wrapper;
  console.log(`Chrome wrapped for SwiftShader: ${wrapper}`);
}
const [A, B] = range.split("-").map(Number);
const TOTAL = B - A + 1;
fs.mkdirSync(framesDir, { recursive: true });

const existing = new Set(
  fs.readdirSync(framesDir).filter((f) => /^element-\d+\.jpeg$/.test(f)).map((f) => Number(f.match(/(\d+)\.jpeg$/)[1])),
);
const missing = [];
for (let f = A; f <= B; f++) if (!existing.has(f)) missing.push(f);
console.log(`frames ${A}-${B}: ${TOTAL - missing.length}/${TOTAL} already on disk, ${missing.length} to render`);
const progressPath = path.join(framesDir, "progress.json");
const writeProgress = () => {
  const done = fs.readdirSync(framesDir).filter((f) => /^element-\d+\.jpeg$/.test(f)).length;
  fs.writeFileSync(progressPath, JSON.stringify({ range: [A, B], total: TOTAL, done, lastFrame: Math.max(A, ...[...existing]), updatedAt: new Date().toISOString() }, null, 1));
};
if (missing.length === 0) { writeProgress(); console.log("all frames already saved — nothing to render"); process.exit(0); }

const composition = await selectComposition({ serveUrl, id: compId, ...(browserExecutable ? { browserExecutable } : {}), chromiumOptions: { gl: "swangle" } });
const t0 = Date.now();
// Sub-batches of <=10 consecutive missing frames: a kill mid-batch loses
// at most that batch, never the whole range.
const batches = [];
let cur = [missing[0]];
for (const f of missing.slice(1)) {
  if (f === cur[cur.length - 1] + 1 && cur.length < 10) cur.push(f);
  else { batches.push(cur); cur = [f]; }
}
batches.push(cur);
for (const batch of batches) {
  const [a, b] = [batch[0], batch[batch.length - 1]];
  await renderFrames({
    composition, serveUrl, outputDir: framesDir, imageFormat: "jpeg",
    scale: 1.3333, concurrency: 1, frameRange: [a, b],
    timeoutInMilliseconds: 600000, // slow local VM: a 2K frame can take >3 min here; on GitHub runners this never bites
    ...(browserExecutable ? { browserExecutable } : {}),
    chromiumOptions: { gl: "swangle" },
    onFrameUpdate: (done, frame) => process.stdout.write(`\rframe ${frame} (${done}/${TOTAL} in range)`),
  });
  for (const f of batch) existing.add(f);
  writeProgress();
  console.log(`\nbatch ${a}-${b} saved (${existing.size}/${TOTAL} frames on disk)`);
}
const secs = (Date.now() - t0) / 1000;
console.log(`\nFRAMES done ${framesDir} range=${range} rendered=${missing.length} seconds=${secs.toFixed(1)} sec_per_frame=${(secs / Math.max(1, missing.length)).toFixed(2)}`);
