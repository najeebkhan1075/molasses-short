// The whole place as one three.js scene: sky, Commercial Street in Boston's
// North End, brick houses, the 50 ft molasses tank, the elevated railway, the
// firehouse, the brown molasses wave, horse cart and Model T, the park honey-jar
// lawn, smoke, clouds and the cast. update(id, f, camera) poses everything
// for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { Batch, Strand, boxGeo, V, lam, buildTown, Kit, Ray, kitClone } from "./build";
import { beam, ctex, stoneHD, cobbleHD, grassHD, cloudHD } from "./paint";
import { Pen, fxSignMolasses } from "./toon";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, LFB, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, splashFx, quakeDustFx, snapFx, SIGN_AT, SU_SWING } from "./cast";
import { FPS, D0, SHOTS, PARK, POOL_AT, JAR_AT, BOWL_AT, TANK_AT, TANK_R, TANK_H, camAt, bridgeState, BridgeState, V3, smooth, waveFrontX, waveH, burstAt, leakAt, honeyAt, FOREGROUND, ShotDef, SNAP, RIP0, RIVET0, LEAK0 } from "./story";

// ---------------- assets ----------------
const KENNEY = ["tree_oak", "tree_default", "tree_detailed", "tree_fat", "tree-high-round", "tree", "plant_bushLarge", "plant_bushDetailed",
  "plant_bush", "hedge", "flower_redA", "flower_yellowA", "flower_purpleA", "grass_large", "grass", "lily_large", "lantern", "cart", "stall-red",
  "stall-green", "stall-bench", "banner-red", "banner-green", "windmill", "canoe"];
let kitP: Promise<Kit> | null = null;
export const loadKit = () => {
  if (!kitP) {
    const loader = new GLTFLoader();
    kitP = Promise.all(KENNEY.map((n) => loader.loadAsync(staticFile(`bridge/kenney/${n}.glb`)).then((g) => [n, g.scene] as const).catch(() => [n, null] as const)))
      .then((list) => Object.fromEntries(list.filter((e) => e[1]).map(([n, s]) => [n, s!])) as Kit);
  }
  return kitP;
};

// ---------------- street geometry constants ----------------
const beamBetween = (a: THREE.Vector3, b: THREE.Vector3, th: number) => {
  const g = new THREE.BoxGeometry(th, a.distanceTo(b), th);
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1));
  return g.applyMatrix4(m);
};
/** sun disc (solid, soft rim) and the flat golden halo (lighting.md 6 / depth.md 6.4: r50 13-26 % of the frame width) */
const discTex = () => ctex("sunDisc", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const haloTex = () => ctex("sunHalo", 256, 256, (g) => {
  const im = g.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = Math.hypot(x - 127.5, y - 127.5) / 128;
    const a = (0.55 * Math.exp(-((u / 0.25) ** 2)) + 0.35 * Math.exp(-((u / 0.6) ** 2))) * (1 - Math.min(1, Math.max(0, (u - 0.8) / 0.2)));
    const i = (y * 256 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * Math.min(1, a));
  }
  g.putImageData(im, 0, 0);
});
/** per-shot sun override (lighting.md 9.1 notes: front-light the town wide); story.ts ShotDef sunAz/sunEl win if present */
// shot 8: the park is ringed by trees and houses, so a low sun ahead-right puts the whole lawn in their shadow
const SUN_SHOT: Record<number, { az?: number; el?: number }> = { 1: { az: 165 }, 2: { az: 120 }, 3: { az: 170 }, 4: { az: 160 }, 5: { az: 165 }, 6: { az: 150 }, 7: { az: 170 }, 8: { az: -30, el: 18 }, 10: { az: -70, el: 8 } };
const smokeTex = () => ctex("smoke", 256, 256, (g) => {
  const p = new Pen(g);
  for (const [x, y, r, c] of [[90, 150, 60, "#8f8d96"], [150, 120, 70, "#a3a1aa"], [170, 165, 55, "#8f8d96"], [120, 100, 50, "#b4b2ba"]] as const) p.ell(x, y, r, r * 0.85, c, 0);
});

/** every lens position of the film looking at its subject: centre, sides and top of frame (houses there are left out) */
const sightLines = (): Ray[] => {
  const out: Ray[] = [];
  for (const s of SHOTS) for (let f = s.a - 8; f < s.b + 8; f += 2) {
    const c = camAt(s.id, Math.max(0, f)), o = V(...c.pos), look = V(...c.look);
    const fw = look.clone().sub(o), len = fw.length();
    fw.normalize();
    const rt = fw.clone().cross(V(0, 1, 0)).normalize(), up = rt.clone().cross(fw);
    const ty = Math.tan((c.fov * Math.PI) / 360), tx = ty * (9 / 16);
    for (const [sx, sy] of [[0, 0], [-0.6, 0], [0.6, 0], [0, 0.6], [0, -0.4]])
      out.push({ o, d: fw.clone().addScaledVector(rt, sx * tx).addScaledVector(up, sy * ty), len, core: sx === 0 && sy === 0 });
  }
  return out;
};

type Mats = Record<string, THREE.Material>;

/** glossy dark-brown molasses (phong so the sun puts a specular streak on the wave) */
const molassesMat = () => new THREE.MeshPhongMaterial({ color: "#6b3a18", specular: "#d0a060", shininess: 90 });
const honeyMat = () => new THREE.MeshPhongMaterial({ color: "#d98a1e", specular: "#ffd070", shininess: 110, transparent: true, opacity: 0.9 });

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private swing: Actor;
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 25, 420);
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private cloudMaps: Record<"day" | "golden", THREE.Texture[]>;
  private fgs: { o: THREE.Object3D; a: number; b: number }[] = [];
  private tank: THREE.Group | null = null;
  private tankPanels: THREE.Group[] = [];
  private waveFront: THREE.Mesh | null = null;
  private flood: THREE.Mesh | null = null;
  private stain: THREE.Mesh | null = null;
  private railBeam: THREE.Group | null = null;
  private firehouse: THREE.Group | null = null;
  private wrecks: THREE.Group[] = [];
  private cart: THREE.Object3D | null = null;
  private modelT: THREE.Group | null = null;
  private drips: THREE.Mesh[] = [];
  private jar: THREE.Group | null = null;
  private honeyJar: THREE.Group | null = null;
  private honeyPuddle: THREE.Mesh | null = null;
  private smoke: { m: THREE.Mesh; mat: THREE.MeshLambertMaterial; top: V3; k: number }[] = [];
  private clouds: THREE.Mesh[] = [];
  private sign = new THREE.Group();
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(kit: Kit) {
    const R = this.root, M: Mats = {};
    // ---- sky + light ----
    // sky: 5 colour stops by elevation (textures.md 5.2 #5 + depth.md 2/6.5), written as tone-map-inverted linear values
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() },
        c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el));
          c = mix(c, c2, smoothstep(e.x, e.y, el));
          c = mix(c, c3, smoothstep(e.y, e.z, el));
          c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1, 1, 1), fog: false, depthWrite: false, depthTest: true,
      transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.renderOrder = -0.5; this.sunHalo.renderOrder = 5;
    for (const m of [this.sunDisc, this.sunHalo]) { m.frustumCulled = false; m.layers.set(NOINK); R.add(m); }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, d = 620 + (i % 3) * 60;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      const w = 130 + (i % 4) * 30;
      m.position.set(Math.cos(a) * d, 120 + (i % 4) * 38, Math.sin(a) * d); m.scale.set(w, w / 2, 1);
      m.layers.set(NOINK);
      this.clouds.push(m); R.add(m);
    }

    // ---- ground: Commercial Street (cobble), sidewalks, front gardens (static batch) ----
    const b = new Batch();
    // HD painted textures (textures.md 5.1/5.2); every material is two-tone via lam() (shade.ts)
    M.grass = lam("grassHD", () => ({ map: grassHD() }));
    M.cobble = lam("cobbleHD", () => ({ map: cobbleHD() }));
    M.street = lam("streetHD", () => ({ map: cobbleHD() }));
    M.brick = lam("brickHD", () => ({ map: stoneHD("brickHD", ["#a8543c", "#9c4a34", "#b05a42", "#8f4430"], "#6e3a2c") }));
    M.wall = lam("wallHD", () => ({ map: stoneHD("wallHD", ["#c9bcaa", "#bfb19f", "#d1c5b4", "#b8aa97"], "#958776") }));
    M.cope = lam("copeHD", () => ({ map: stoneHD("copeHD", ["#e6dccd", "#ddd3c3", "#ece4d6", "#d6cbba"], "#aea293") }));
    // iron: a coloured dark (navy, L* 16-22 in shade, never black) with one soft metal highlight (lighting.md 9.3)
    M.iron = twoTone(new THREE.MeshPhongMaterial({ color: "#3d414c", specular: "#8a8a8a", shininess: 60 }), 0.15);
    M.steel = twoTone(new THREE.MeshPhongMaterial({ color: "#7d8088", specular: "#b0b0b0", shininess: 45 }), 0.15); // tank steel
    M.wood = lam("wood", () => ({ map: beam() }));
    for (const s of [-1, 1]) {
      const zn = s * 14, zf = s * 900;
      b.add(s < 0 ? quadUp(-900, 900, zf, zn, 450, 221.25) : quadUp(-900, 900, zn, zf, 450, 221.25), M.grass);
      // brick sidewalk (9..14 m out from the street centre), slightly raised
      b.add(s < 0 ? quadUp(-900, 900, -14, -9, 450, 1.25, 0.012) : quadUp(-900, 900, 9, 14, 450, 1.25, 0.012), M.cobble);
    }
    // the cobbled street itself, z -9..+9
    b.add(quadUp(-900, 900, -9, 9, 450, 4.5, 0.006), M.street);
    // park swing set (frame only; the swing itself is a sprite hanging from the bar at PARK, travelling in x):
    // top bar along z, one A-frame at each end (legs spread in x, wide enough that the arc stays inside both A's
    // on screen), the seat midway between them
    // (A's at z +-2.2 with legs +-3.0: the near A is close enough to the lens that the parent and the arc stay inside it)
    for (const zz of [-2.2, 2.2]) for (const s of [-1, 1])
      b.add(beamBetween(V(PARK[0], D0 + 3.0, PARK[2] + zz), V(PARK[0] + s * 3.0, D0, PARK[2] + zz), 0.15), M.wood);
    b.add(beamBetween(V(PARK[0], D0 + 3.0, PARK[2] - 2.35), V(PARK[0], D0 + 3.0, PARK[2] + 2.35), 0.17), M.wood);
    const sandG = new THREE.CircleGeometry(3.4, 32); sandG.rotateX(-Math.PI / 2);
    b.add(sandG, M.cobble, new THREE.Matrix4().makeTranslation(PARK[0], D0 + 0.012, PARK[2]));
    b.build(R);
    buildTown(R, kit, sightLines());

    // ---- the molasses tank (dynamic: intact, then ripped open) ----
    // 50 ft tall, 90 ft diameter: cylinder + top disc + steel ring bands, on the
    // north side of Commercial Street at TANK_AT.
    {
      const tank = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(TANK_R, TANK_R, TANK_H, 40, 1, true), M.steel);
      body.position.y = TANK_H / 2; body.castShadow = true; body.receiveShadow = true; tank.add(body);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(TANK_R, TANK_R, 0.4, 40), M.steel);
      top.position.y = TANK_H + 0.2; top.castShadow = true; tank.add(top);
      for (const y of [3.8, 7.6, 11.4]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(TANK_R + 0.08, 0.18, 8, 40), M.iron);
        ring.rotation.x = Math.PI / 2; ring.position.y = y; ring.castShadow = true; tank.add(ring);
      }
      // leak streaks down the south face (visible while the tank leaks)
      const leakM = molassesMat();
      for (const [dx, w, h] of [[-4, 0.5, 6], [0, 0.7, 9], [4, 0.45, 5]] as const) {
        const streak = new THREE.Mesh(new THREE.PlaneGeometry(w, h), leakM);
        streak.position.set(dx, TANK_H / 2 - 1, -TANK_R - 0.06);
        streak.rotation.y = Math.PI; // face -z, toward the street cameras
        tank.add(streak);
        this.drips.push(streak);
      }
      tank.position.set(...TANK_AT);
      tank.traverse((o) => { o.frustumCulled = false; });
      R.add(tank);
      this.tank = tank;
      // four steel panels that fly off when the tank rips open
      const panelM = M.steel;
      for (let k = 0; k < 4; k++) {
        const p = new THREE.Group();
        const plate = new THREE.Mesh(new THREE.BoxGeometry(4.5, 6, 0.25), panelM);
        plate.castShadow = true; p.add(plate);
        const a = (k / 4) * Math.PI * 2 + 0.4;
        p.position.set(TANK_AT[0] + Math.cos(a) * (TANK_R - 1), TANK_H * 0.55, TANK_AT[2] + Math.sin(a) * (TANK_R - 1));
        p.rotation.y = -a + Math.PI / 2;
        p.visible = false;
        p.traverse((o) => { o.frustumCulled = false; });
        R.add(p);
        this.tankPanels.push(p);
      }
    }

    // ---- the molasses wave: a glossy brown wall + the flood coating on the street ----
    {
      const waveM = molassesMat();
      // the wave front is a sloped wedge (high at the back, low at the leading
      // edge), 24 m wide: a vertical box read as a black slab, not a wave.
      const tri = new THREE.Shape();
      tri.moveTo(0, 0); tri.lineTo(-8, 0); tri.lineTo(-8, 7.6); tri.closePath();
      const wedgeG = new THREE.ExtrudeGeometry(tri, { depth: 24, bevelEnabled: false });
      wedgeG.translate(0, 0, -12);
      const front = new THREE.Mesh(wedgeG, waveM);
      front.castShadow = true; front.receiveShadow = true; front.visible = false;
      const crest = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 24),
        new THREE.MeshPhongMaterial({ color: "#8a5a28", specular: "#e0b070", shininess: 110 }));
      crest.position.set(-7.2, 7.2, 0); crest.castShadow = true;
      front.add(crest);
      front.traverse((o) => { o.frustumCulled = false; });
      R.add(front);
      this.waveFront = front;
      // flood coating: a 1x1 plane scaled to (frontX - tank) x 40 m, laid on the street
      const floodG = new THREE.PlaneGeometry(1, 1); floodG.rotateX(-Math.PI / 2);
      const flood = new THREE.Mesh(floodG, molassesMat());
      flood.receiveShadow = true; flood.visible = false;
      flood.traverse((o) => { o.frustumCulled = false; });
      R.add(flood);
      this.flood = flood;
      // cleaned-street stain for the callback (shot 10): a faint brown strip
      const stainG = new THREE.PlaneGeometry(1, 1); stainG.rotateX(-Math.PI / 2);
      const stain = new THREE.Mesh(stainG, new THREE.MeshPhongMaterial({ color: "#5a3a1c", specular: "#8a6a40", shininess: 40, transparent: true, opacity: 0.45 }));
      stain.receiveShadow = true; stain.visible = false;
      stain.traverse((o) => { o.frustumCulled = false; });
      R.add(stain);
      this.stain = stain;
    }

    // ---- elevated railway along the north sidewalk (z = -11): posts, rails, girder ----
    {
      const rail = new THREE.Group();
      for (let x = -120; x <= 120; x += 10) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6, 0.5), M.iron);
        post.position.set(x, 3, -11); post.castShadow = true; rail.add(post);
      }
      for (const dz of [-0.8, 0.8]) {
        const girder = new THREE.Mesh(new THREE.BoxGeometry(244, 0.7, 0.4), M.iron);
        girder.position.set(0, 6.2, -11 + dz); girder.castShadow = true; rail.add(girder);
      }
      // the beam that gets ripped off at the snap: a 16 m girder segment at x 14..30
      const beamG = new THREE.Group();
      const seg = new THREE.Mesh(new THREE.BoxGeometry(16, 0.9, 0.5), M.iron);
      seg.castShadow = true; beamG.add(seg);
      beamG.position.set(22, 6.2, -11);
      beamG.traverse((o) => { o.frustumCulled = false; });
      R.add(beamG);
      this.railBeam = beamG;
      rail.traverse((o) => { o.frustumCulled = false; });
      R.add(rail);
    }

    // ---- the firehouse (knocked off its foundation by the wave) ----
    {
      const fh = new THREE.Group();
      const main = new THREE.Mesh(new THREE.BoxGeometry(10, 7, 8), M.brick);
      main.position.y = 3.5; main.castShadow = true; main.receiveShadow = true; fh.add(main);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3, 12, 3), M.brick);
      tower.position.set(3.5, 6, -2); tower.castShadow = true; fh.add(tower);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.5, 8.6), M.iron);
      roof.position.y = 7.2; fh.add(roof);
      fh.position.set(38, D0, -20);
      fh.traverse((o) => { o.frustumCulled = false; });
      R.add(fh);
      this.firehouse = fh;
    }

    // ---- two houses demolished by the wave (tilt and sink as the front passes) ----
    {
      for (const [x, z] of [[26, 18], [52, -18]] as const) {
        const h = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(8, 7, 7), M.brick);
        body.position.y = 3.5; body.castShadow = true; body.receiveShadow = true; h.add(body);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 3, 4), M.iron);
        roof.rotation.y = Math.PI / 4; roof.position.y = 8.5; roof.castShadow = true; h.add(roof);
        h.position.set(x, D0, z);
        h.traverse((o) => { o.frustumCulled = false; });
        R.add(h);
        this.wrecks.push(h);
      }
    }

    // ---- horse cart + Model T on the street (swept away by the wave) ----
    {
      const cart = kitClone(kit, "cart", 1.6);
      if (cart) {
        cart.position.set(12, D0, -4); cart.rotation.y = 0.3;
        cart.traverse((o) => { o.frustumCulled = false; });
        R.add(cart);
        this.cart = cart;
      }
      const t = new THREE.Group();
      const bodyM = lam("modelT", () => ({ color: "#1e2a38" }));
      const cabM = lam("modelTCab", () => ({ color: "#1e2a38" }));
      const wheelM = lam("modelTWheel", () => ({ color: "#14100c" }));
      const bodyB = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.9, 1.8), bodyM);
      bodyB.position.y = 0.75; bodyB.castShadow = true; t.add(bodyB);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 1.7), cabM);
      cab.position.set(-0.5, 1.7, 0); cab.castShadow = true; t.add(cab);
      for (const [wx, wz] of [[1.5, 0.95], [1.5, -0.95], [-1.5, 0.95], [-1.5, -0.95]] as const) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 12), wheelM);
        w.rotation.x = Math.PI / 2; w.position.set(wx, 0.45, wz); w.castShadow = true; t.add(w);
      }
      t.position.set(22, D0, -3); t.rotation.y = -0.2;
      t.traverse((o) => { o.frustumCulled = false; });
      R.add(t);
      this.modelT = t;
    }

    // ---- the kid's jar at the tank base (shot 3) + the giant honey jar (shot 8) ----
    {
      const jar = new THREE.Group();
      const glassM = new THREE.MeshPhongMaterial({ color: "#c8b898", specular: "#ffffff", shininess: 60, transparent: true, opacity: 0.75 });
      const jarBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 12), glassM);
      jarBody.position.y = 0.15; jarBody.castShadow = true; jar.add(jarBody);
      const syrup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 12), molassesMat());
      syrup.position.y = 0.12; jar.add(syrup);
      jar.position.set(2.6, D0, 6.8);
      jar.traverse((o) => { o.frustumCulled = false; });
      jar.visible = false;
      R.add(jar);
      this.jar = jar;
      // the giant honey jar on the park lawn: upright, then tipped over by the kid
      const hj = new THREE.Group();
      // opaque amber glass: the transparent version read as a purple dome in the golden light
      const glass = new THREE.MeshPhongMaterial({ color: "#e8a020", specular: "#ffe0a0", shininess: 100 });
      const hjBody = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.5, 20), glass);
      hjBody.position.y = 0.75; hjBody.castShadow = true; hj.add(hjBody);
      const hjHoney = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.25, 20), honeyMat());
      hjHoney.position.y = 0.7; hj.add(hjHoney);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.14, 20),
        new THREE.MeshPhongMaterial({ color: "#6b4a2a", specular: "#a08050", shininess: 40 }));
      lid.position.y = 1.55; lid.castShadow = true; hj.add(lid);
      hj.position.set(...JAR_AT);
      hj.traverse((o) => { o.frustumCulled = false; });
      hj.visible = false;
      R.add(hj);
      this.honeyJar = hj;
      // the honey puddle spreading from the tipped jar (flat amber ellipse)
      const pudG = new THREE.CircleGeometry(1, 32); pudG.rotateX(-Math.PI / 2);
      const pud = new THREE.Mesh(pudG, honeyMat());
      pud.position.set(POOL_AT[0], D0 + 0.03, POOL_AT[2]);
      pud.visible = false;
      pud.traverse((o) => { o.frustumCulled = false; });
      R.add(pud);
      this.honeyPuddle = pud;
    }

    // chimney smoke
    const smokeT = smokeTex();
    for (const [top, n] of [[[-22, D0 + 30.6, -77], 7], [[-80, D0 + 24.6, 93], 6]] as const)
      for (let k = 0; k < n; k++) {
        const mat = new THREE.MeshLambertMaterial({ map: smokeT, transparent: true, depthWrite: false });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
        m.layers.set(NOINK);
        this.smoke.push({ m, mat, top: top as unknown as V3, k: k / n }); R.add(m);
      }
    // the tank-safety sign (shot 9): thin tank with a red X, thick tank with a green check
    // unlit painted face: lit by the side sun it went grey-blue and the pictogram could not be read
    const board = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.04), new THREE.MeshBasicMaterial({ map: ctex("signMolasses", 700, 520, (g) => fxSignMolasses(new Pen(g))), alphaTest: 0.5, color: 0xe6e6e6 }));
    board.layers.set(NOINK);
    board.position.set(SIGN_AT[0], D0 + 1.62, SIGN_AT[2] - 0.04); board.rotation.y = Math.PI;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.46, 1.1, 0.06), M.wood); back.position.set(SIGN_AT[0], D0 + 1.62, SIGN_AT[2] + 0.0);
    this.sign.add(board, back);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.15, 0.12), M.wood); p.position.set(SIGN_AT[0] + s * 0.52, D0 + 1.07, SIGN_AT[2] + 0.07); this.sign.add(p); }
    this.sign.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
    R.add(this.sign);
    this.swing = new Actor(R, swingGeo);
    // the CAM agent's near framing objects: built once, never passed through the sight-line filter, toggled per frame
    for (const fg of FOREGROUND) {
      const o = kitClone(kit, fg.kit, fg.s ?? 1);
      if (!o) continue;
      o.position.set(...fg.pos); o.rotation.y = fg.yaw ?? 0; o.visible = false;
      this.fgs.push({ o, a: fg.a, b: fg.b }); R.add(o);
    }
  }

  /** camera-relative sun, frozen per shot: the shot's mean view direction turned by az toward screen right, lifted by el */
  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) {
      const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1;
      fx += x / n; fz += z / n;
    }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const ss = s as ShotDef & { sunAz?: number; sunEl?: number };
    const az = THREE.MathUtils.degToRad(ss.sunAz ?? SUN_SHOT[id]?.az ?? L.az), el = THREE.MathUtils.degToRad(ss.sunEl ?? SUN_SHOT[id]?.el ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az); // screen right = (-fz, fx)
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], tau = s.tau(t), b = bridgeState(id, t), L = LIGHTS[s.light];
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK); // sky, clouds, smoke and sun sprites live on the no-ink layer but are still rendered
    // ---- light rig (lighting.md 9.4): camera-relative sun frozen per shot, two-tone uniforms, shadow fit ----
    const K = LOOK[s.light], sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    let Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, 95);
    if (s.light === "golden") Rr = Math.max(Rr, 30); // el 7: 2 m cards throw ~16 m shadows, houses much longer
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0; // not used by the two-tone shading
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...LOOK[s.light].bounce); TONE.uSat.value = LOOK[s.light].sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog (colour = horizon colour, linear fogNear -> fogFar), sun disc + halo, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((deg) => THREE.MathUtils.degToRad(deg));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden";
    this.sunDisc.visible = this.sunHalo.visible = showSun;
    if (showSun) {
      this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 900);
      this.sunDisc.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(1.7)));
      this.sunHalo.position.copy(this.sunDisc.position); this.sunHalo.scale.setScalar(2 * 900 * Math.tan(THREE.MathUtils.degToRad(24)));
      (this.sunHalo.material as THREE.SpriteMaterial).color.set(L.sunDisc).multiplyScalar(1.3);
    }
    for (let i = 0; i < this.clouds.length; i++) {
      const m = this.clouds[i], mat = m.material as THREE.MeshBasicMaterial;
      m.lookAt(cam.position.x, m.position.y, cam.position.z);
      mat.map = this.cloudMaps[s.light][i % 4];
    }
    // ---- foreground framing objects: inside their frames AND their own shot (so a crossfade layer never shows them) ----
    for (const g of this.fgs) g.o.visible = f >= g.a && f < g.b && g.a < s.b && g.b > s.a;
    // ---- the tank, the wave, the street ----
    this.poseTank(b, t, tau, id);
    this.poseStreet(tau, t, id);
    this.sign.visible = id === 9;
    if (this.jar) this.jar.visible = id === 3;
    const hjK = id === 8 ? smooth((tau - 46.339 - 1.0) / 2.0) : 0; // the kid tips the jar through the analogy
    if (this.honeyJar) {
      this.honeyJar.visible = id === 8;
      if (id === 8) this.honeyJar.rotation.z = -hjK * Math.PI * 0.42; // tips over sideways: tipping toward the camera presented the circular end as a dome
    }
    if (this.honeyPuddle) {
      const hk = id === 8 ? honeyAt(tau) : 0;
      this.honeyPuddle.visible = id === 8 && hk > 0.01;
      this.honeyPuddle.scale.set(1 + hk * 3.5, 1, 1 + hk * 2.5);
    }
    for (const sm of this.smoke) {
      const u = (t * 0.11 + sm.k) % 1, sz = 3 + u * 9;
      sm.m.position.set(sm.top[0] - u * 18, sm.top[1] + u * 13 + u * u * 4, sm.top[2] + u * 3);
      sm.m.scale.set(sz, sz, 1); sm.m.quaternion.copy(cam.quaternion);
      sm.mat.opacity = 0.85 * (1 - u) ** 1.2;
    }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, b, { pos: cam.position, right });
    if (id === 4) splashFx(tau, st);
    if (id === 3 || id === 4 || id === 5) quakeDustFx(tau, st);
    if (id === 5) snapFx(tau, [waveFrontX(tau), D0, 0], st);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const tint = s.light === "golden" ? "#ffcf9e" : "#ffffff";
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (p.geo !== "swing" && !this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = p.geo === "swing" ? this.swing : this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set(tint); // legacy emissive card until the CHAR agent's cardShade lands
      a.mesh.castShadow = p.geo === "swing" ? true : L.actorShadow; // day: soft contact blobs instead (CHAR agent)
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    if (!used.includes(this.swing)) this.swing.mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }

  private poseTank(b: BridgeState, t: number, tau: number, id: number) {
    // The tank stands intact until the burst, then collapses and its panels fly off.
    const burst = burstAt(tau);
    const vis = id !== 8 && id !== 10; // the tank is off-screen in the park and in the callback
    if (this.tank) {
      this.tank.visible = vis;
      if (vis) {
        this.tank.scale.y = 1 - 0.75 * burst;
        this.tank.rotation.z = 0.10 * burst; // three.js rotation: local +x toward -z; a small tilt reads either way
        this.tank.position.y = -0.4 * burst;
      }
    }
    // leak streaks run while the tank leaks, and vanish in the burst
    const lk = leakAt(tau);
    for (const d of this.drips) d.visible = vis && lk > 0.05;
    // steel panels fly off at the burst, then lie on the ground
    this.tankPanels.forEach((p, k) => {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      p.visible = vis && burst > 0.02;
      if (!p.visible) return;
      const fly = Math.min(1, burst * 2.5);
      p.position.set(TANK_AT[0] + Math.cos(a) * (TANK_R - 1 + fly * 14), Math.max(0.2, TANK_H * 0.55 * (1 - fly) + 0.2), TANK_AT[2] + Math.sin(a) * (TANK_R - 1 + fly * 10));
      p.rotation.set(0.5 * fly, -a + Math.PI / 2, 0.9 * fly);
    });
    // the wave front wall + the flood coating on the street
    const frontX = waveFrontX(tau), h = waveH(tau);
    if (this.waveFront) {
      this.waveFront.visible = vis && h > 0.15 && tau >= SNAP - 0.1;
      if (this.waveFront.visible) {
        this.waveFront.scale.set(1, h / 7.6, 1);
        this.waveFront.position.set(frontX, 0, 0);
      }
    }
    if (this.flood) {
      const show = vis && tau >= SNAP && frontX > 2;
      this.flood.visible = show;
      if (show) {
        const len = Math.max(1, frontX + 14);
        this.flood.scale.set(len, 1, 24);
        this.flood.position.set((frontX - 14) / 2, D0 + 0.06, 0);
      }
    }
    // callback: the street is cleaned, only a brown stain strip remains
    if (this.stain) {
      this.stain.visible = id === 10;
      if (id === 10) {
        this.stain.scale.set(120, 1, 12);
        this.stain.position.set(50, D0 + 0.05, 0);
      }
    }
    void t; void b;
  }

  private poseStreet(tau: number, t: number, id: number) {
    // Elevated railway beam ripped off at the snap (tau 30.5): drops and twists.
    if (this.railBeam) {
      const k = smooth((tau - 30.5) / 0.8);
      this.railBeam.position.set(22 + 2.5 * k, 6.2 - 5.4 * k, -11 + 3 * k);
      this.railBeam.rotation.set(0.3 * k, 0, 0.5 * k);
    }
    // Firehouse knocked off its foundation when the wave reaches it (x = 38, tau ~31.9).
    if (this.firehouse) {
      const k = smooth((tau - 31.9) / 1.0);
      this.firehouse.position.set(38 + 1.2 * k, D0 - 0.3 * k, -20 + 0.4 * k);
      this.firehouse.rotation.z = -0.10 * k;
    }
    // Wrecked houses tilt and sink as the wave front passes them.
    this.wrecks.forEach((w, i) => {
      const x = i === 0 ? 26 : 52;
      const k = smooth((waveFrontX(tau) - x) / 10);
      w.rotation.z = 0.25 * k * (i === 0 ? 1 : -1);
      w.position.y = D0 - 0.5 * k;
    });
    // Horse cart swept away once the front passes it (x = 12).
    if (this.cart) {
      const k = smooth((waveFrontX(tau) - 12) / 20);
      this.cart.position.set(12 + 34 * k, D0 + 0.4 * Math.sin(k * Math.PI), -4 + 2 * k);
      this.cart.rotation.z = 0.5 * k;
    }
    // Model T swept away once the front passes it (x = 22).
    if (this.modelT) {
      const k = smooth((waveFrontX(tau) - 22) / 20);
      this.modelT.position.set(22 + 30 * k, D0 + 0.3 * Math.sin(k * Math.PI), -3 + 3 * k);
      this.modelT.rotation.z = 0.35 * k;
      this.modelT.rotation.y = -0.2 + 0.4 * k;
    }
    void t; void id;
  }
}

const swingGeo = (() => { const g = new THREE.PlaneGeometry(700 * SU_SWING, 2300 * SU_SWING); g.translate(0, -(1150 - 20) * SU_SWING, 0); return g; })();
/** horizontal quad facing up at height D0 + dy covering x0..x1, z0..z1 (z0 < z1) */
function quadUp(x0: number, x1: number, z0: number, z1: number, u: number, v: number, dy = 0) {
  const y = D0 + dy, g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  return g;
}
