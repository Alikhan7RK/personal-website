/**
 * 3D mini-me in #avatar-stage (AGENTS.md interaction 8), built with three.js.
 *
 * Optional mode: pose-avatar.js imports this module only when the visitor presses the "3D" button
 * (and only if WebGL exists and reduced motion is off). The 2D pose avatar is the default; it comes
 * back when 3D is switched off or anything fails, so the page never breaks.
 *
 * The character is made of simple shapes (spheres, capsules, cylinders) with toon materials.
 * Every frame we compute a "pose" (a few angles and offsets): idle breathing/sway + the current
 * action (wave, jump, dance, dombyra, football), blended in and out, plus head/eyes following
 * the pointer and a blink every 3–5 s.
 *
 * Actions come from a click/tap on the avatar or from the terminal (event "avatar:action").
 */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, SphereGeometry, CapsuleGeometry,
  CylinderGeometry, BoxGeometry, TorusGeometry, PlaneGeometry, CircleGeometry, IcosahedronGeometry,
  MeshToonMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight, DataTexture, RedFormat,
  NearestFilter, CanvasTexture, SRGBColorSpace, Color, Vector3, Quaternion, BufferAttribute, MathUtils,
} from './vendor/three.module.min.js';
import { t } from './i18n.js?v=dev';
import { DOMBRA_MS } from './sound.js?v=dev';

// ---------- colours (from docs/design/avatar-3d-*.png) ----------
const C = {
  skin: '#f1c3a2', skinDark: '#e4ab8a', hair: '#3b231b', hoodie: '#d9d9d6', hoodieDark: '#c9c9c6',
  string: '#8d8d8b', trousers: '#1e1e1e', shoe: '#ecebe8', watch: '#151515', iris: '#3a2219',
  white: '#fbfaf7', brow: '#3e251d', lips: '#b9776a', wood: '#c99560', woodDark: '#7c4426',
};

const ACTIONS = {
  // seconds; dombyra lasts exactly as long as /audio/dombra.mp3 (sound.js), so pose and sound end together
  wave: 2.2, jump: 1.25, dance: 3.4, dombyra: DOMBRA_MS / 1000, football: 2.6,
};

// Small seeded random, so the "messy" hair looks the same on every visit.
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let r = Math.imul(s ^ (s >>> 15), 1 | s);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const ease = (x) => x * x * (3 - 2 * x);                       // smoothstep 0..1
const clamp = MathUtils.clamp;
const lerp = MathUtils.lerp;

// ---------- building the character ----------
function toonGradient() {
  const tex = new DataTexture(new Uint8Array([120, 190, 255]), 3, 1, RedFormat);
  tex.minFilter = NearestFilter;
  tex.magFilter = NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function makeBuilder() {
  const gradientMap = toonGradient();
  const mats = new Map();
  const mat = (hex) => {
    if (!mats.has(hex)) mats.set(hex, new MeshToonMaterial({ color: hex, gradientMap }));
    return mats.get(hex);
  };
  const mesh = (geo, hex, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new Mesh(geo, typeof hex === 'string' ? mat(hex) : hex);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    return m;
  };
  return { mat, mesh, gradientMap };
}

function kbtuTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#3a3a3a';
  g.font = '600 64px system-ui, "Segoe UI", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('KBTU', 128, 52);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.55)');
  grad.addColorStop(0.6, 'rgba(0,0,0,0.25)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function buildHair(b, head) {
  const rand = seeded(87);
  const center = new Vector3(0, 0.42, 0);
  const R = 0.43;
  const clumpGeo = new SphereGeometry(1, 14, 10);
  const zAxis = new Vector3(0, 0, 1);
  const hair = new Group();

  // Base cap over the top and the back of the head (never over the face).
  hair.add(b.mesh(new SphereGeometry(0.445, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.36), C.hair, 0, 0.44, -0.01, 1.03, 1.08, 1.05));
  const back = b.mesh(new SphereGeometry(0.445, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), C.hair, 0, 0.5, -0.02, 1.02, 1.04, 0.8);
  back.rotation.x = -Math.PI / 2;   // the bowl faces backwards; local z (squashed) is world y
  hair.add(back);

  // Rounded clumps: placed on the head sphere, pointing down along the surface, a bit random.
  const clump = (azimuth, elevation, len, width) => {
    const n = new Vector3(Math.sin(azimuth) * Math.cos(elevation), Math.sin(elevation), Math.cos(azimuth) * Math.cos(elevation));
    const down = new Vector3(Math.sin(azimuth) * Math.sin(elevation), -Math.cos(elevation), Math.cos(azimuth) * Math.sin(elevation));
    const dir = down.addScaledVector(n, 0.1 + rand() * 0.12)
      .add(new Vector3((rand() - 0.5) * 0.25, 0, 0)).normalize();
    const m = b.mesh(clumpGeo, C.hair);
    m.position.copy(center).addScaledVector(n, R - 0.015).addScaledVector(dir, len * 0.4);
    m.scale.set(width, width * 0.55, len);
    m.quaternion.setFromUnitVectors(zAxis, dir);
    hair.add(m);
  };
  // Fringe over the forehead, swept a little to one side.
  for (let i = 0; i < 8; i++) clump(-0.95 + i * 0.27 + (rand() - 0.5) * 0.1, 0.66 + rand() * 0.1, 0.17 + rand() * 0.04, 0.08 + rand() * 0.015);
  // Crown: messy clumps in all directions.
  for (let i = 0; i < 12; i++) clump(i * 0.52 + rand() * 0.3, 1.0 + rand() * 0.3, 0.17 + rand() * 0.05, 0.095);
  // Sides and back, above the ears.
  for (let i = 0; i < 11; i++) clump(1.3 + i * 0.33 + (rand() - 0.5) * 0.1, 0.42 + rand() * 0.3, 0.16 + rand() * 0.04, 0.09);
  // One clump sticking up, like in the side view.
  const tuft = b.mesh(clumpGeo, C.hair, 0.08, 0.88, -0.1, 0.055, 0.1, 0.045);
  tuft.rotation.z = -0.4;
  hair.add(tuft);
  head.add(hair);
}

function buildFace(b, head) {
  const eyes = [];
  [-1, 1].forEach((s) => {
    const eye = new Group();
    eye.position.set(s * 0.15, 0.4, 0.36);
    eye.rotation.y = s * 0.28;
    eye.add(b.mesh(new SphereGeometry(0.068, 18, 14), C.white, 0, 0, 0, 1, 1.15, 0.45));
    const iris = new Group();
    iris.add(b.mesh(new SphereGeometry(0.047, 16, 12), C.iris, 0, 0, 0.022, 1, 1.1, 0.45));
    iris.add(new Mesh(new SphereGeometry(0.013, 8, 6), new MeshBasicMaterial({ color: '#ffffff' })));
    iris.children[1].position.set(0.016, 0.02, 0.046);
    eye.add(iris);
    head.add(eye);
    eyes.push({ eye, iris });

    const brow = b.mesh(new CapsuleGeometry(0.022, 0.1, 4, 8), C.brow, s * 0.15, 0.535, 0.37);
    brow.rotation.z = Math.PI / 2 + s * 0.1;
    brow.rotation.y = s * 0.3;
    head.add(brow);

    head.add(b.mesh(new SphereGeometry(0.075, 12, 10), C.skin, s * 0.415, 0.37, -0.01, 0.45, 1, 0.7));   // ear
  });
  head.add(b.mesh(new SphereGeometry(0.036, 12, 10), C.skinDark, 0, 0.3, 0.405, 0.8, 1.1, 0.9));       // nose
  const mouth = b.mesh(new TorusGeometry(0.058, 0.009, 6, 16, Math.PI), C.lips, 0, 0.19, 0.368);
  mouth.rotation.z = Math.PI;   // lower half of the ring = a small smile
  mouth.rotation.x = -0.25;
  head.add(mouth);
  return eyes;
}

function buildArm(b, side) {
  const pivot = new Group();
  pivot.position.set(side * 0.41, 1.6, 0);
  pivot.add(b.mesh(new CapsuleGeometry(0.105, 0.42, 6, 12), C.hoodie, 0, -0.28, 0));          // sleeve
  pivot.add(b.mesh(new CylinderGeometry(0.1, 0.1, 0.07, 14), C.hoodieDark, 0, -0.55, 0));      // cuff
  pivot.add(b.mesh(new SphereGeometry(0.082, 14, 10), C.skin, 0, -0.65, 0.01, 0.9, 1.1, 0.8)); // hand
  if (side > 0) {   // smartwatch on the LEFT wrist (the character's left is +x, he faces the camera)
    pivot.add(b.mesh(new CylinderGeometry(0.083, 0.083, 0.045, 16), C.watch, 0, -0.6, 0));
    pivot.add(b.mesh(new BoxGeometry(0.05, 0.06, 0.03), C.watch, 0.07, -0.6, 0.02));
  }
  return pivot;
}

function buildLeg(b, side) {
  const pivot = new Group();
  pivot.position.set(side * 0.17, 0.95, 0);
  pivot.add(b.mesh(new CylinderGeometry(0.15, 0.175, 0.86, 16), C.trousers, 0, -0.44, 0));
  pivot.add(b.mesh(new SphereGeometry(1, 16, 12), C.shoe, 0, -0.88, 0.07, 0.14, 0.085, 0.24));  // sneaker
  return pivot;
}

function buildDombyra(b) {
  const g = new Group();
  g.add(b.mesh(new SphereGeometry(0.2, 18, 14), C.wood, 0, 0, 0, 0.78, 1, 0.32));
  g.add(b.mesh(new CylinderGeometry(0.035, 0.03, 0.04, 12), C.woodDark, 0, -0.02, 0.06));     // sound hole
  g.add(b.mesh(new BoxGeometry(0.06, 0.78, 0.035), C.woodDark, 0, 0.55, 0.02));
  g.add(b.mesh(new BoxGeometry(0.08, 0.12, 0.05), C.woodDark, 0, 0.98, 0.02));
  g.position.set(0.02, 1.2, 0.36);
  g.rotation.z = -0.95;
  g.visible = false;
  return g;
}

function buildBall() {
  // Black-and-white ball: an icosahedron with every face coloured black or white.
  const geo = new IcosahedronGeometry(0.11, 1);
  const count = geo.attributes.position.count;
  const colors = new Float32Array(count * 3);
  const black = new Color('#1b1b1b');
  const white = new Color('#f4f4f2');
  for (let f = 0; f < count / 3; f++) {
    const c = f % 5 === 0 ? black : white;
    for (let v = 0; v < 3; v++) colors.set([c.r, c.g, c.b], (f * 3 + v) * 3);
  }
  geo.setAttribute('color', new BufferAttribute(colors, 3));
  const m = new Mesh(geo, new MeshToonMaterial({ vertexColors: true, gradientMap: toonGradient() }));
  m.visible = false;
  return m;
}

function buildCharacter() {
  const b = makeBuilder();
  const root = new Group();      // moves for jumps
  const body = new Group();      // sways and breathes
  root.add(body);

  const legs = [buildLeg(b, -1), buildLeg(b, 1)];   // [right, left]
  legs.forEach((l) => body.add(l));
  body.add(b.mesh(new CylinderGeometry(0.33, 0.33, 0.2, 20), C.trousers, 0, 0.98, 0, 1, 1, 0.8));

  const torso = new Group();
  torso.position.y = 1.3;
  body.add(torso);
  // Hoodie body: a slightly tapered cylinder, rounded shoulders on top, ribbed hem at the bottom.
  torso.add(b.mesh(new CylinderGeometry(0.335, 0.37, 0.6, 28), C.hoodie, 0, -0.03, 0, 1, 1, 0.72));
  torso.add(b.mesh(new SphereGeometry(0.335, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), C.hoodie, 0, 0.26, 0, 1.1, 0.42, 0.72));
  const hem = b.mesh(new TorusGeometry(0.365, 0.04, 8, 32), C.hoodieDark, 0, -0.33, 0, 1, 0.72, 1);
  hem.rotation.x = Math.PI / 2;
  torso.add(hem);
  torso.add(b.mesh(new BoxGeometry(0.38, 0.16, 0.025), C.hoodieDark, 0, -0.2, 0.262));         // front pocket
  const hood = b.mesh(new TorusGeometry(0.19, 0.075, 10, 24), C.hoodie, 0, 0.42, -0.02, 1, 1, 0.9);
  hood.rotation.x = Math.PI / 2 - 0.2;
  torso.add(hood);
  torso.add(b.mesh(new SphereGeometry(0.24, 16, 12), C.hoodie, 0, 0.34, -0.22, 1, 0.85, 0.6));  // hood at the back
  [-1, 1].forEach((s) => {                                                                       // drawstrings
    torso.add(b.mesh(new CylinderGeometry(0.012, 0.012, 0.22, 6), C.string, s * 0.075, 0.2, 0.25));
    torso.add(b.mesh(new CylinderGeometry(0.017, 0.017, 0.04, 6), '#6f6f6d', s * 0.075, 0.08, 0.252));
  });
  const logo = new Mesh(new PlaneGeometry(0.2, 0.075), new MeshBasicMaterial({ map: kbtuTexture(), transparent: true }));
  logo.position.set(0.15, 0.1, 0.255);   // on his left chest, like the hoodie in the photos
  logo.rotation.y = 0.32;
  torso.add(logo);

  const arms = [buildArm(b, -1), buildArm(b, 1)];   // [right, left]
  arms.forEach((a) => body.add(a));

  body.add(b.mesh(new CylinderGeometry(0.085, 0.095, 0.16, 12), C.skin, 0, 1.72, 0));            // neck
  const head = new Group();
  head.position.y = 1.74;
  head.scale.setScalar(1.1);   // caricature: big head
  body.add(head);
  head.add(b.mesh(new SphereGeometry(0.42, 32, 24), C.skin, 0, 0.42, 0, 0.95, 1.04, 0.95));
  head.add(b.mesh(new SphereGeometry(0.3, 24, 16), C.skin, 0, 0.27, 0.07, 0.98, 0.85, 0.9));     // cheeks and chin
  const eyes = buildFace(b, head);
  buildHair(b, head);

  const dombyra = buildDombyra(b);
  body.add(dombyra);
  const ball = buildBall();

  return { root, body, torso, head, eyes, arms, legs, dombyra, ball };
}

// ---------- poses ----------
function idlePose(time) {
  const breath = Math.sin(time * 2.1);
  return {
    rootY: 0, rootRotY: 0, bodyY: 0, bodyRotZ: Math.sin(time * 0.8) * 0.025, breath,
    armR: { x: 0.02 * breath, z: -0.13 }, armL: { x: 0.02 * breath, z: 0.13 },
    legR: { x: 0, z: 0 }, legL: { x: 0, z: 0 }, headZ: Math.sin(time * 0.7) * 0.03, smile: 0,
  };
}

function actionPose(name, p, time, base) {
  const P = structuredClone(base);
  if (name === 'wave') {
    P.armR = { x: -0.15, z: -2.55 + Math.sin(p * Math.PI * 2 * 3.2) * 0.32 };
    P.headZ = -0.1;
    P.smile = 1;
  } else if (name === 'jump') {
    const air = clamp((p - 0.22) / 0.56, 0, 1);
    const crouch = p < 0.22 ? Math.sin((p / 0.22) * Math.PI) : p > 0.78 ? Math.sin(((p - 0.78) / 0.22) * Math.PI) : 0;
    P.rootY = Math.sin(air * Math.PI) * 0.55 - crouch * 0.07;
    const up = air > 0 && air < 1 ? 1 : 0.3;
    P.armR = { x: -0.1, z: -2.7 * up };
    P.armL = { x: -0.1, z: 2.7 * up };
    P.legR = { x: -0.5 * Math.sin(air * Math.PI), z: 0 };
    P.legL = { x: 0.45 * Math.sin(air * Math.PI), z: 0 };
    P.smile = 1;
  } else if (name === 'dance') {
    const beat = time * Math.PI * 2 * 1.6;
    P.bodyY = Math.abs(Math.sin(beat)) * 0.05;
    P.rootRotY = Math.sin(beat / 2) * 0.35;
    P.bodyRotZ = Math.sin(beat) * 0.08;
    P.armR = { x: -0.8 - Math.sin(beat) * 0.4, z: -1.0 + Math.sin(beat) * 0.3 };
    P.armL = { x: -0.3 + Math.sin(beat) * 0.4, z: 1.6 + Math.cos(beat) * 0.4 };
    P.legR = { x: Math.max(0, Math.sin(beat)) * -0.5, z: 0 };
    P.legL = { x: Math.max(0, -Math.sin(beat)) * -0.5, z: 0 };
    P.headZ = Math.sin(beat) * 0.12;
    P.smile = 1;
  } else if (name === 'dombyra') {
    const strum = Math.sin(time * Math.PI * 2 * 3);
    P.armR = { x: -1.05 + strum * 0.12, z: 0.55 };   // strumming hand in front of the body
    P.armL = { x: -1.25, z: 0.35 };                   // holding the neck
    P.headZ = 0.12 + Math.sin(time * 2.5) * 0.04;
    P.bodyRotZ = Math.sin(time * 2.5) * 0.04;
    P.smile = 1;
  } else if (name === 'football') {
    // 0–0.25 ball arrives, 0.25–0.48 leg back, 0.48–0.58 kick, then back to normal.
    const back = clamp((p - 0.25) / 0.23, 0, 1);
    const kick = clamp((p - 0.48) / 0.1, 0, 1);
    const recover = clamp((p - 0.62) / 0.3, 0, 1);
    P.legR = { x: (0.65 * ease(back) - 1.6 * ease(kick)) * (1 - ease(recover)), z: 0 };
    P.armR = { x: 0.5 * ease(back) * (1 - recover), z: -0.5 };
    P.armL = { x: -0.5 * ease(back) * (1 - recover), z: 0.6 };
    P.bodyRotZ = 0.05;
    P.smile = kick > 0 ? 1 : 0;
  }
  return P;
}

function mixPose(a, b, w) {
  const out = {};
  for (const k of Object.keys(a)) {
    out[k] = typeof a[k] === 'object'
      ? { x: lerp(a[k].x, b[k].x, w), z: lerp(a[k].z, b[k].z, w) }
      : lerp(a[k], b[k], w);
  }
  return out;
}

// ---------- the scene ----------
/**
 * Starts the 3D mini-me in `stage`. Returns a function that removes it again, or null when it
 * cannot start. `onFail` is called if it stops by itself later (WebGL lost, reduced motion on).
 */
export function initAvatar(stage, onFail) {
  const live = document.getElementById('avatar-live');
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduceQuery.matches) return null;

  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) {
    return null;   // no WebGL: the 2D avatar stays
  }
  const listeners = new AbortController();   // removes every listener below in one call
  const { signal } = listeners;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.className = 'avatar-canvas';
  canvas.setAttribute('role', 'img');

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 1.7, 7.3);
  camera.lookAt(0, 1.5, 0);
  scene.add(new HemisphereLight('#ffffff', '#5a5a5a', 1.6));
  const sun = new DirectionalLight('#ffffff', 2.1);
  sun.position.set(2.5, 4, 5);
  scene.add(sun);

  const ch = buildCharacter();
  scene.add(ch.root);
  scene.add(ch.ball);
  const shadow = new Mesh(new CircleGeometry(0.62, 32), new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.002;
  scene.add(shadow);

  // ----- state -----
  let action = null;            // { name, start, duration }
  let ballState = null;         // { pos, vel } while the ball is flying
  let lookTarget = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };
  let nextBlink = 3 + Math.random() * 2;
  let blinkStart = -1;
  let frame = 0;
  let last = 0;
  let clock = 0;
  let visible = false;
  let dead = false;

  const label = () => canvas.setAttribute('aria-label', t('avatar.label'));
  label();
  document.addEventListener('langchange', label, { signal });

  const announce = (name) => { if (live) live.textContent = t(`terminal.avatar_${name}`); };

  function play(name, source) {
    if (dead) return;
    if (name === 'reset') {
      action = null;
      ballState = null;
      ch.ball.visible = false;
      lookTarget = { x: 0, y: 0 };
    } else if (ACTIONS[name]) {
      action = { name, start: clock, duration: ACTIONS[name] };
      if (name === 'football') {
        ch.ball.visible = true;
        ballState = null;
      }
    } else {
      return;
    }
    // Only a click/tap is announced: terminal commands are read out by the terminal's log, idle poses are decoration.
    if (source === 'pointer') announce(name);
    start();
  }

  function updateBall(p, dt) {
    const b = ch.ball;
    if (!action || action.name !== 'football') { b.visible = false; return; }
    if (p < 0.53) {
      // rolling in to the right foot
      const k = ease(clamp(p / 0.25, 0, 1));
      b.position.set(lerp(-0.9, -0.2, k), 0.11, 0.42);
      b.rotation.z += dt * 6 * (1 - k);
      b.scale.setScalar(1);
    } else {
      if (!ballState) ballState = { pos: new Vector3(-0.2, 0.14, 0.42), vel: new Vector3(-1.1, 2.6, 0.9) };
      ballState.vel.y -= 7 * dt;
      ballState.pos.addScaledVector(ballState.vel, dt);
      if (ballState.pos.y < 0.11) { ballState.pos.y = 0.11; ballState.vel.y *= -0.5; ballState.vel.x *= 0.8; }
      b.position.copy(ballState.pos);
      b.rotation.x += dt * 9;
      b.scale.setScalar(p > 0.85 ? Math.max(0.001, 1 - (p - 0.85) / 0.15) : 1);
    }
  }

  function applyPose(P) {
    ch.root.position.y = P.rootY;
    ch.root.rotation.y = P.rootRotY + look.x * 0.15;
    ch.body.position.y = P.bodyY;
    ch.body.rotation.z = P.bodyRotZ;
    ch.torso.scale.set(1 + P.breath * 0.006, 1 + P.breath * 0.012, 1 + P.breath * 0.008);
    const [armR, armL] = ch.arms;
    armR.rotation.set(P.armR.x, 0, P.armR.z);
    armL.rotation.set(P.armL.x, 0, P.armL.z);
    const [legR, legL] = ch.legs;
    legR.rotation.set(P.legR.x, 0, P.legR.z);
    legL.rotation.set(P.legL.x, 0, P.legL.z);
    ch.head.rotation.set(-look.y * 0.35, look.x * 0.55, P.headZ);
    ch.dombyra.visible = !!(action && action.name === 'dombyra');
    shadow.scale.setScalar(1 - P.rootY * 0.6);
    shadow.material.opacity = 1 - P.rootY * 0.9;
  }

  function render(now) {
    frame = 0;
    if (dead) return;
    try {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      clock += dt;

      look.x += (lookTarget.x - look.x) * Math.min(1, dt * 6);
      look.y += (lookTarget.y - look.y) * Math.min(1, dt * 6);

      let pose = idlePose(clock);
      let p = 0;
      if (action) {
        p = (clock - action.start) / action.duration;
        if (p >= 1) {
          action = null;
          ch.ball.visible = false;
        } else {
          const w = Math.min(ease(clamp(p * action.duration / 0.25, 0, 1)), ease(clamp((1 - p) * action.duration / 0.3, 0, 1)));
          pose = mixPose(pose, actionPose(action.name, p, clock, pose), w);
        }
      }
      applyPose(pose);
      updateBall(p, dt);

      // Eyes follow the pointer; blink every 3–5 s.
      if (blinkStart < 0 && clock > nextBlink) blinkStart = clock;
      let lid = 1;
      if (blinkStart >= 0) {
        const bp = (clock - blinkStart) / 0.16;
        lid = bp < 1 ? Math.max(0.08, Math.abs(1 - bp * 2)) : 1;
        if (bp >= 1) { blinkStart = -1; nextBlink = clock + 3 + Math.random() * 2; }
      }
      ch.eyes.forEach(({ eye, iris }) => {
        eye.scale.y = lid;
        iris.position.set(clamp(look.x, -1, 1) * 0.017, clamp(look.y, -1, 1) * 0.013, 0);
      });

      renderer.render(scene, camera);
      start();
    } catch (e) {
      fail(e);
    }
  }

  function start() { if (!frame && visible && !document.hidden && !dead) frame = requestAnimationFrame(render); }
  function stop() { cancelAnimationFrame(frame); frame = 0; last = 0; }

  function resize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Keep the whole character in view on narrow screens.
    camera.fov = w / h < 0.85 ? 30 / Math.max(0.62, w / h / 0.85) : 30;
    camera.updateProjectionMatrix();
    if (!frame) renderer.render(scene, camera);
  }

  // Remove the canvas, listeners and observers; the 2D avatar takes over again.
  function destroy() {
    if (dead) return;
    dead = true;
    stop();
    listeners.abort();
    visibleObserver.disconnect();
    resizeObserver.disconnect();
    canvas.remove();
    stage.classList.remove('is-3d');
    renderer.dispose();
  }

  function fail(err) {
    if (dead) return;
    if (err) console.warn('3D avatar stopped:', err);
    destroy();
    if (onFail) onFail();
  }

  // ----- pointer: head and eyes follow the mouse; on touch they look at the last tap -----
  const aim = (e) => {
    const r = canvas.getBoundingClientRect();
    const hx = r.left + r.width / 2;
    const hy = r.top + r.height * 0.27;
    lookTarget = {
      x: clamp((e.clientX - hx) / (window.innerWidth / 2), -1, 1),
      y: clamp((e.clientY - hy) / (window.innerHeight / 2), -1, 1),
    };
    start();
  };
  window.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' && visible) aim(e); }, { passive: true, signal });
  window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && visible) aim(e); }, { passive: true, signal });
  // Sent as an event like the terminal's, so sound.js hears it too (another pose stops the dombyra sound).
  canvas.addEventListener('click', () => {
    document.dispatchEvent(new CustomEvent('avatar:action', { detail: { name: 'wave', source: 'pointer' } }));
  }, { signal });
  document.addEventListener('avatar:action', (e) => play(e.detail.name, e.detail.source), { signal });
  // The recording started (late on first use): move the dombyra action so it ends when the sound ends.
  document.addEventListener('dombra:playing', (e) => {
    if (action && action.name === 'dombyra') action.start = clock + e.detail.left / 1000 - action.duration;
  }, { signal });

  // ----- run only while #playground is on screen and the tab is visible -----
  const visibleObserver = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) start(); else stop();
  });
  visibleObserver.observe(stage);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); }, { signal });
  reduceQuery.addEventListener('change', () => { if (reduceQuery.matches) fail(); }, { signal });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail(new Error('WebGL context lost')); }, { signal });

  // ----- show it -----
  stage.classList.add('is-3d');
  stage.prepend(canvas);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(stage);
  resize();
  visible = true;
  start();
  return destroy;
}
