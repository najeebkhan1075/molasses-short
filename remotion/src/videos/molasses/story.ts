// Great Molasses Flood timeline — adapted from the Ever Given story.ts camera grammar.
// Shot boundaries TIMED 2026-12-06 to voice/words.json (229 words,
// 66.891 s, 22 sentences, TTS speed 135, voice avocado_v2:vdc_3756, same
// estimated-timing method as Vasa/Hindenburg/Ever Given): cuts land on the last word of
// the outgoing sentence, 0-3 f before the next sentence where the crossfade
// allows. TOTAL 2007 f = 66.891 s at 30 fps.
// Beats (words.json sentence starts, seconds): hook 0-5.24, setting
// 5.24-15.85, action/leaks 15.85-24.48, burst 24.48-29.07, snap 29.07-33.87,
// deadpan 33.87-40.85, slow/stored energy 40.85-46.34, honey-jar analogy
// 46.34-54.24, consequence 54.24-61.53, callback 61.53-66.89.
// Boundaries (f): 157, 475, 734, 872, 1016, 1225, 1390, 1627, 1846.
// Every visual reaction lands 0-3 frames before its word (LEAD in cast.ts).
// Street geometry: Commercial Street runs along +x; the street is z -9..+9,
// sidewalks z +/-9..14, brick houses at |z| = 40.5 (buildTown riverfront
// rows). The molasses tank (50 ft tall, 90 ft diameter) stands on the north
// side at (0, D0, +22); the wave runs down the street in +x.
export const FPS = 30;
export const TOTAL = 2007;
export const D0 = 0.0; // street surface (m)
export const PARK: V3 = [70, D0, -75]; // analogy lawn (kept from the bridge world)
export const BOWL_AT: V3 = [78, D0, -66]; // honey-jar analogy spot: the kid at the giant honey jar's near edge
export const POOL_AT: V3 = [78, D0, -71]; // the honey puddle itself, spreading from the tipped jar toward the camera
export const JAR_AT: V3 = [78, D0, -66]; // the giant honey jar, tipped over on the lawn
export const TANK_AT: V3 = [0, D0, 22]; // the molasses tank centre (north side of Commercial Street)
export const TANK_R = 13.7; // 90 ft diameter
export const TANK_H = 15.2; // 50 ft tall
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- tank / wave physics (tau = story time in seconds) ----------------
// Kept names from the Ever Given template where the contract survives:
//   fireAt() = 0 tank intact, 1 burst open (world.ts / cast.ts read it).
export const LEAK0 = 15.845, KID0 = 17.584, WARM0 = 19.873; // tank leaked / kid collects drips / warm day
export const EXPAND0 = 22.658, THIN0 = 24.476; // molasses expands / steel too thin
export const RIVET0 = 26.059, RIP0 = 27.72; // rivets shot off like bullets / tank ripped open
export const SNAP = 29.068; // the wave sweeps down Commercial Street
export const LUCKILY = 33.865, UNLUCKY = 36.781;
export const SLOW0 = 40.847, STORED0 = 44.547; // "slow as molasses" / stored energy
export const HONEY0 = 46.339, GRAV0 = 52.077; // honey jar tipped over / gravity turned height into speed
export const STRONG0 = 54.235, STAND0 = 57.098; // tanks built stronger / stricter standards
export const CLEAN0 = 61.53, SMELL0 = 62.877; // cleanup took two weeks / still smelled of molasses
// The wave front runs down the street in +x at 35 mph (15.6 m/s), then slows
// and sticks as the molasses spreads and hardens (sticky slow-down).
export const waveFrontX = (tau: number) =>
  lin([[-10, 0], [SNAP, 0], [33, 45], [37, 75], [41, 95], [46, 110], [54, 120], [70, 125]], tau);
// Wave height: 0 -> 25 ft (7.6 m) in under a second, then falling as it spreads.
export const waveH = (tau: number) =>
  lin([[-10, 0], [SNAP, 0], [SNAP + 0.7, 7.6], [34, 7.2], [38, 6.0], [44, 4.2], [52, 2.6], [70, 1.5]], tau);
// Tank burst: 0 intact, 1 ripped open (0.5 s collapse).
export const burstAt = (tau: number) => smooth((tau - RIP0) / 0.5);
// Same contract name as the Ever Given fireAt(): 0 = intact, 1 = burst.
export const fireAt = burstAt;
// Leaks: drips run down the tank from "leaked" until the burst.
export const leakAt = (tau: number) => smooth((tau - LEAK0) / 1) * (1 - smooth((tau - RIP0) / 0.3));
// The molasses hardens and traps people after the wave passes (sticky slow-down).
export const stickyAt = (tau: number) => smooth((tau - 38) / 8);
// The honey puddle spreads from the tipped jar through the analogy.
export const honeyAt = (tau: number) => smooth((tau - (HONEY0 + 1.5)) / 4);
export type WavePose = { frontX: number; h: number; burst: number };
export const waveAt = (tau: number): WavePose => ({ frontX: waveFrontX(tau), h: waveH(tau), burst: burstAt(tau) });
// Front-centre world position (for fx + cameras that track the wave).
export const frontAt = (tau: number): V3 => [waveFrontX(tau), D0, 0];

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "street" | "workers" | "runners" | "rescue" | "sitters" | "tourists" | "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 157, light: "day", crowd: "runners", tau: (t) => SNAP + t * 0.5, towns: true }, // hook: flash-forward, the wave sweeping down the street
  { id: 2, a: 157, b: 475, light: "day", crowd: "street", tau: (t) => t, towns: true },   // setting: Boston 1919, the giant tank on Commercial Street
  { id: 3, a: 475, b: 734, light: "day", crowd: "workers", tau: (t) => t },               // action: leaked for years, kid collects drips, warm day, expands
  { id: 4, a: 734, b: 872, light: "day", crowd: "workers", tau: (t) => t },               // burst: steel too thin, rivets pop like bullets, tank rips open
  { id: 5, a: 872, b: 1016, light: "day", crowd: "runners", tau: (t) => t },              // snap: the 25 ft wave sweeps down the street
  { id: 6, a: 1016, b: 1225, light: "day", crowd: "rescue", tau: (t) => t },              // deadpan: luckily not explosives / unluckily denser than water
  { id: 7, a: 1225, b: 1390, light: "day", crowd: "rescue", tau: (t) => t },              // explanation: slow as molasses, stored energy, sticky street
  { id: 8, a: 1390, b: 1627, light: "golden", crowd: "none", tau: (t) => t },             // honey-jar analogy: kid tips the giant jar of honey
  { id: 9, a: 1627, b: 1846, light: "day", crowd: "sitters", tau: (t) => t },             // consequence: tanks built stronger, stricter standards
  { id: 10, a: 1846, b: TOTAL, light: "golden", crowd: "tourists", tau: (t) => t, towns: true }, // callback: cleanup, the smell on hot days
];
/** crossfades (frames) at place/time changes; a white 4-frame flash after the hook */
export const XFADE: Record<number, number> = { 2: 8, 6: 6, 8: 8, 9: 8, 10: 8 };
export const FLASH_AT = 157;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** world.ts / cast.ts read this per shot+frame (kept name BridgeState so the
 *  template's world/cast contracts survive the rename). */
export type BridgeState = WavePose & { sunk: boolean };
export const bridgeState = (id: number, t: number): BridgeState => {
  const tau = SHOTS[id - 1].tau(t);
  const p = waveAt(tau);
  if (id === 8 || id === 9) return { ...p, sunk: false }; // park / sign: the wave is off-screen, its pose kept for the flood coating
  return { ...p, sunk: false };
};
export const vasaState = bridgeState;

// ---------------- camera ----------------
// Same grammar as the bridge template: smootherstep glides 18-40 f, cuts on big
// jumps, holds creep (push-in 0.15-0.35 %/f, ~0.6 %/f punch), rolls 4-4.6 deg,
// impact kicks decaying over 7 f. The wave front is tracked via waveFrontX(tau).
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
const FX = (id: number, f: number) => waveFrontX(SHOTS[id - 1].tau(T(f)));
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

// shot 1 (hook, flash-forward wave): wide aerial over Commercial Street, the brown wave mid-street.
const S1a = (f: number) => dolly([-70, 60, -80], [20, 2, 10], pushK(f, 0, 0.0025), { fov: 48 });
const S1b = (f: number) => dolly([-65, 50, -72], [25, 2, 8], pushK(f, 45, 0.001), { fov: 48, roll: -0.04 });
// shot 2 (setting): aerial zoom over the street as the tank looms, then a closer pass on the tank.
const S2a = (f: number) => zoom([95, 60, -85], [0, 6, 18], 44, pushK(f, 157, 0.002));
const S2b = (f: number) => zoom([60, 30, -70], [0, 8, 20], 42, pushK(f, 260, 0.002));
const S2c = (f: number) => zoom([35, 14, -45], [0, 7, 20], 40, pushK(f, 360, 0.0015, 0.006, 35));
// shot 3 (leaks / kid / warm day): street level near the tank base, kid with a jar collecting drips.
const S3a = (f: number) => dolly([-22, 3.5, -10], [0, 4, 10], pushK(f, 475, 0.0025), { fov: 42 });
const S3b = (f: number) => dolly([-7, 2.2, -1], [2, 1.2, 6.5], pushK(f, 580, 0.002), { fov: 40, roll: -0.035 });
// shot 4 (burst): close on the tank mid-height as rivets pop and the tank rips open.
const S4a = (f: number) => dolly([-45, 14, -35], [0, 7, 20], pushK(f, 734, 0.002), { fov: 40 });
const S4b = (f: number) => dolly([-32, 10, -26], [0, 7, 18], pushK(f, 790, 0.0015, 0.006, 30), { fov: 44, roll: 0.04 });
// shot 5 (snap): high wide showing the wave, then lower tracking the front.
const S5a = (f: number) => dolly([-70, 45, -55], [40, 2, 0], pushK(f, 872, 0.002), { fov: 46 });
const S5b = (f: number) => { const x = FX(5, f); return dolly([x - 55, 18, -38], [x, 3, 0], pushK(f, 940, 0.002), { fov: 42, roll: -0.04 }); };
// shot 6 (deadpan): street level, people on the south sidewalk with the sticky street behind them.
const S6a = (f: number) => dolly([16, 2.5, 13], [42, 1, -6], pushK(f, 1016, 0.0025), { fov: 48 });
const S6b = (f: number) => dolly([52, 2.5, 13], [26, 1, -6], pushK(f, 1100, 0.002), { fov: 48, roll: -0.04 });
// shot 7 (slow as molasses / stored energy): low at the sticky street, the wave front slowing to a crawl.
const S7a = (f: number) => { const x = FX(7, f); return dolly([x + 42, 8, 30], [x, 2, 0], pushK(f, 1225, 0.0018), { fov: 40, roll: -0.03 }); };
const S7b = (f: number) => { const x = FX(7, f); return dolly([x + 30, 6, 24], [x, 2.5, 0], pushK(f, 1300, 0.0018), { fov: 46, roll: 0.04 }); };
// shot 8 (honey-jar analogy): park, kid at the giant tipped honey jar — same lawn as the bridge swing.
const S8a = (f: number) => dolly([BOWL_AT[0] + 0.55, D0 + 1.8, BOWL_AT[2] - 6.5], [BOWL_AT[0] + 0.8, D0 + 1.2, BOWL_AT[2]], pushK(f, 1390, 0.001), { fov: 40 });
const S8b = (f: number) => dolly([BOWL_AT[0] - 1.5, D0 + 2.1, BOWL_AT[2] - 7], [BOWL_AT[0] + 0.6, D0 + 1.2, BOWL_AT[2]], pushK(f, 1460, 0.0015), { fov: 42 });
// shot 9 (consequence): the sign on the south sidewalk, then the pictogram close-up.
const S9a = (f: number) => dolly([2.0, D0 + 1.5, -19.0], [2.5, D0 + 1.0, -12.5], pushK(f, 1627, 0.002), { fov: 42 });
const S9b = (f: number) => zoom([1.0, D0 + 1.6, -18.0], [2.6, D0 + 1.35, -12.5], 42, pushK(f, 1700, 0.0025, 0.004, 24));
// shot 10 (callback, golden): wide over the street, the cleaned street with a brown stain, people walking.
const S10a = (f: number) => zoom([60, 40, -70], [10, 2, 0], 44, pushK(f, 1846, 0.0016));
const S10b = (f: number) => dolly([-8, D0 + 2.5, -12], [2, 1.2, 12], pushK(f, 1930, 0.0025), { fov: 42 });

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: S1a },
    { f: 45, dur: 37, s: S1b },
  ],
  2: [
    { f: 157, s: S2a },
    { f: 260, dur: 18, s: S2b },
    { f: 360, dur: 18, s: S2c },
  ],
  3: [
    { f: 475, s: S3a },
    { f: 580, dur: 30, s: S3b },
  ],
  4: [
    { f: 734, s: S4a },
    { f: 790, dur: 20, s: S4b },
    { f: 830, dur: 20, s: rolled(S4b, -0.035) },
  ],
  5: [
    { f: 872, s: S5a },
    { f: 940, dur: 18, s: S5b },
  ],
  6: [
    { f: 1016, s: S6a },
    { f: 1100, cut: true, s: S6b },
  ],
  7: [
    { f: 1225, s: S7a },
    { f: 1300, dur: 18, s: S7b },
  ],
  8: [
    { f: 1390, s: S8a },
    { f: 1460, dur: 28, s: S8b },
  ],
  9: [
    { f: 1627, s: S9a },
    { f: 1700, cut: true, s: S9b },
  ],
  10: [
    { f: 1846, s: S10a },
    { f: 1930, cut: true, s: S10b },
  ],
};

// impact kicks: rivets pop + tank rips open + wave snap + wave smashes the first houses;
// flip sign every frame, decay over 7 f. Times in story seconds from words.json:
// rivets 26.059, rip 27.72, snap 29.068, houses 30.5.
const KICKS: [number, number][] = [[26.059, 0.8], [27.72, 1.2], [29.068, 1.0], [30.5, 0.8]];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens: depth of field + foreground framing ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const waveFront = (id: number) => (f: number): V3 => [FX(id, f), 2, 0];
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: waveFront(1) },
  { f: 45, dur: 37, cInf: 10, focus: waveFront(1) },
  { f: 157, cInf: 0 }, // setting aerial (establishing)
  { f: 475, cInf: 12, focus: () => [2, 1.0, 6.5] }, // kid with a jar at the tank base
  { f: 734, cInf: 12, focus: () => [0, 6, 18] }, // tank burst CU
  { f: 872, cInf: 0 }, // snap wide, kept sharp
  { f: 1016, cInf: 10, focus: (f) => [35, 1.2, 0] }, // deadpan: focus ON the rescuers, sticky street soft behind them
  { f: 1225, cInf: 16, focus: waveFront(7) }, // sticky wave front slowing
  { f: 1390, cInf: 7 }, // honey jar: focus = look (kid + jar)
  { f: 1627, cInf: 8 }, // sidewalk, sitters
  { f: 1700, cInf: 12, focus: () => [2.9, D0 + 1.3, -12.5] }, // tank-safety sign
  { f: 1846, cInf: 0 }, // callback wide, kept sharp
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};

export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: 1627, b: 1700, kit: "cart", pos: [-3.8, D0, -16.0], s: 0.85, yaw: 0.6 },
];
