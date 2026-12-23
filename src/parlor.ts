/** The dog salon as the player sees it: five stations, each washing one dog after another. */
import * as THREE from 'three';
import { phong } from './dog.ts';
import { tierOf } from './idle.ts';
import { DOGS } from './shop.ts';

const SPOTS: [number, number][] = [[-1.02, 0.7], [1.02, 0.7], [-1.5, -1.35], [0, -1.6], [1.5, -1.35]];
const STEP = 0.42, lift = (i: number) => (i > 1 ? STEP : 0);
const WASH_S = 7, TAP = 0.2, HALF = 2.75, BACK = -2.75, FRONT = 3.4, BITS = 200;
const TRIMS = ['#FF4D8D', '#7C5CFF', '#2F8FE8', '#25C2A0', '#FF8A2B', '#FFC22E'];
const MUCKS = ['#6B4226', '#C2185B', '#1E6FE0', '#5DBB2A'];
const round = new THREE.SphereGeometry(1, 18, 14);

function dot(parent: THREE.Object3D, mat: THREE.Material, x: number, y: number, z: number, rx: number, ry = rx, rz = rx) {
  const m = new THREE.Mesh(round, mat);
  m.position.set(x, y, z); m.scale.set(rx, ry, rz);
  parent.add(m);
  return m;
}
function put(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const tube = (top: number, low: number, h: number) => new THREE.CylinderGeometry(top, low, h, 32);
const flat = (color: string) => new THREE.MeshBasicMaterial({ color });

function makePup() {
  const g = new THREE.Group(), head = new THREE.Group();
  const fur = phong('#F2B45C', 26, '#443322'), pale = phong('#FFF1D6', 26, '#443322'), ear = phong('#C9782E', 26, '#332211'), mud = phong('#6B4226', 90, '#AA8866');
  const black = phong('#2A1D1A', 80, '#999999'), pink = phong('#F58CA0', 40, '#664444'), ribbon = phong('#FF4D8D', 60, '#885566');
  dot(g, fur, 0, 0.36, 0, 0.37, 0.36, 0.33);
  dot(g, pale, 0, 0.33, 0.12, 0.25, 0.28, 0.25);
  for (const s of [-1, 1]) dot(g, pale, s * 0.17, 0.08, 0.27, 0.12, 0.08, 0.15);
  const tail = new THREE.Group();
  tail.position.set(0.2, 0.3, -0.24);
  dot(tail, fur, 0.08, 0.17, 0, 0.075, 0.2, 0.075);
  g.add(tail, head);
  head.position.set(0, 0.62, 0.06);
  dot(head, fur, 0, 0.2, 0, 0.34, 0.31, 0.3);
  for (const s of [-1, 1]) dot(head, pale, s * 0.08, 0.11, 0.25, 0.12, 0.11, 0.12);
  dot(head, black, 0, 0.19, 0.37, 0.07, 0.05, 0.05);
  const tongue = dot(head, pink, 0, 0.0, 0.31, 0.055, 0.08, 0.03);
  const eyes = [-1, 1].map((s) => dot(head, black, s * 0.14, 0.27, 0.25, 0.05, 0.06, 0.035));
  const ears = [-1, 1].map((s) => {
    const e = new THREE.Group();
    e.position.set(s * 0.27, 0.36, 0);
    dot(e, ear, s * 0.04, -0.19, 0.02, 0.1, 0.24, 0.14);
    head.add(e);
    return e;
  });
  const spots = ([[g, -0.24, 0.42, 0.24, 0.11], [g, 0.24, 0.28, 0.26, 0.12], [g, -0.05, 0.22, 0.35, 0.1], [head, -0.2, 0.36, 0.2, 0.1], [head, 0.22, 0.12, 0.22, 0.09], [head, 0.07, 0.48, 0.12, 0.1]] as const)
    .map(([on, x, y, z, r]) => ({ m: dot(on, mud, x, y, z, r, r * 0.85, r * 0.6), r }));
  const bow = new THREE.Group();
  bow.position.set(0.16, 0.5, 0.14);
  for (const s of [-1, 1]) dot(bow, ribbon, s * 0.09, 0, 0, 0.09, 0.07, 0.045).rotation.z = s * 0.35;
  dot(bow, ribbon, 0, 0, 0.02, 0.04);
  head.add(bow);
  return {
    g,
    dress(kind: number, muck: number) {
      const d = DOGS[kind % DOGS.length];
      fur.color.set(d.fur); pale.color.set(d.pale); ear.color.set(d.ear); ribbon.color.set(d.collar);
      mud.color.set(MUCKS[muck % MUCKS.length]);
    },
    /** p: how clean, 0 to 1. joy: 1 right after a tap. */
    pose(time: number, p: number, joy: number, bowed: boolean) {
      spots.forEach((s, i) => { const k = Math.max(0.001, Math.min(1, (1 - p) * 1.7 - i * 0.12)); s.m.scale.set(s.r * k, s.r * 0.85 * k, s.r * 0.6 * k); });
      head.rotation.set(Math.sin(time * 2.1) * 0.05, Math.sin(time * 1.3) * 0.22, Math.sin(time * 34) * 0.16 * joy);
      ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.z = s * (0.15 + joy * 0.9 + Math.sin(time * 3 + i) * 0.05); });
      tail.rotation.z = Math.sin(time * (8 + p * 12)) * 0.6;
      const blink = time % 3.1 < 0.12 || joy > 0.4 ? 0.012 : 0.06;
      eyes.forEach((e) => { e.scale.y = blink; });
      tongue.visible = p > 0.35;
      bow.visible = bowed;
    },
  };
}

function makeStation(i: number) {
  const g = new THREE.Group(), open = new THREE.Group(), box = new THREE.Group();
  g.position.set(SPOTS[i][0], lift(i), SPOTS[i][1]);
  g.add(open, box);
  const trim = phong(TRIMS[0], 60, '#777777'), white = phong('#ffffff', 60, '#999999'), gold = phong('#FFC22E', 90, '#ffffff'), foam = phong('#F3FBFF', 30, '#666666');
  put(open, tube(0.74, 0.78, 0.1), white, 0, 0.05);
  const rim = put(open, new THREE.TorusGeometry(0.75, 0.045, 8, 36), trim, 0, 0.1);
  rim.rotation.x = Math.PI / 2;
  const pup = makePup();
  open.add(pup.g);
  let seat = 0.1, act = (_time: number, _p: number) => {};

  if (i === 0 || i === 4) {
    const shell = i ? gold : trim;
    put(open, tube(0.56, 0.42, 0.42), i ? gold : white, 0, 0.33);
    const lip = put(open, new THREE.TorusGeometry(0.56, 0.055, 10, 36), shell, 0, 0.54);
    lip.rotation.x = Math.PI / 2;
    put(open, new THREE.CircleGeometry(0.54, 28), flat(i ? '#FFD9EC' : '#BFEAFF'), 0, 0.5).rotation.x = -Math.PI / 2;
    const suds: THREE.Mesh[] = [];
    for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2; suds.push(dot(open, foam, Math.cos(a) * 0.42, 0.55, Math.sin(a) * 0.42, 0.13 + (k % 3) * 0.035)); }
    act = (time) => suds.forEach((m, k) => { m.position.y = 0.55 + Math.sin(time * 2.4 + k * 1.7) * 0.03; });
    if (i) {
      const cloth = phong('#8E2BD6', 40, '#664488');
      for (const s of [-1, 1]) { put(open, tube(0.05, 0.05, 1.75), gold, s * 0.66, 0.95, -0.3); dot(open, gold, s * 0.66, 1.86, -0.3, 0.09); dot(open, cloth, s * 0.6, 1.2, -0.3, 0.12, 0.62, 0.1); }
      dot(open, cloth, 0, 1.74, -0.3, 0.68, 0.14, 0.12);
      for (let k = 0; k < 5; k++) put(open, new THREE.ConeGeometry(0.08, 0.2, 12), gold, -0.32 + k * 0.16, 1.92, -0.3);
    } else {
      const tap = put(open, new THREE.TorusGeometry(0.16, 0.045, 10, 18, Math.PI), gold, 0, 1.2, -0.5);
      tap.rotation.y = Math.PI / 2;
      put(open, tube(0.045, 0.045, 0.9), gold, 0, 0.76, -0.66);
    }
    seat = 0.34;
  } else if (i === 1) {
    put(open, tube(0.05, 0.05, 1.66), white, 0.5, 0.88, -0.35);
    const hood = new THREE.Group();
    hood.position.set(0, 1.58, -0.04);
    const dome = put(hood, new THREE.SphereGeometry(0.42, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#FF8A2B', shininess: 80, specular: '#ffffff', side: THREE.DoubleSide }));
    dome.scale.y = 0.8;
    put(hood, new THREE.TorusGeometry(0.42, 0.05, 8, 30), trim).rotation.x = Math.PI / 2;
    dot(hood, white, 0, 0.35, 0, 0.1);
    const arm = put(hood, tube(0.04, 0.04, 0.5), white, 0.3, 0.12, -0.2);
    arm.rotation.set(0.6, 0, 1.1);
    open.add(hood);
    act = (time) => { hood.position.x = Math.sin(time * 40) * 0.008; hood.position.y = 1.58 + Math.sin(time * 2) * 0.03; };
  } else if (i === 2) {
    const brush = new THREE.Group(), wood = phong('#C9782E', 40, '#553311');
    const pad = put(brush, new THREE.BoxGeometry(0.44, 0.11, 0.24), wood);
    pad.position.y = 0.12;
    put(brush, new THREE.BoxGeometry(0.4, 0.1, 0.2), phong('#7BE3F4', 20), 0, 0.03);
    dot(brush, wood, 0.36, 0.17, 0, 0.2, 0.06, 0.07);
    open.add(brush);
    act = (time) => { brush.position.set(Math.sin(time * 4.5) * 0.26, 1.16 + Math.abs(Math.cos(time * 4.5)) * 0.08, 0.1); brush.rotation.z = Math.sin(time * 4.5) * 0.35; };
    for (const s of [-1, 1]) { put(open, tube(0.06, 0.06, 1.3), trim, s * 0.62, 0.72, -0.35); dot(open, gold, s * 0.62, 1.42, -0.35, 0.09); }
  } else {
    put(open, new THREE.CircleGeometry(0.62, 36), trim, 0, 1.02, -0.45);
    put(open, new THREE.CircleGeometry(0.52, 36), flat('#D7F3FF'), 0, 1.02, -0.44);
    const bulb = flat('#FFE98A');
    const lamps = Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2; return dot(open, bulb, Math.cos(a) * 0.58, 1.02 + Math.sin(a) * 0.58, -0.4, 0.055); });
    act = (time) => lamps.forEach((m, k) => m.scale.setScalar(Math.floor(time * 3 + k) % 2 ? 0.07 : 0.045));
  }

  // One star for every time the station doubled.
  const five = new THREE.Shape();
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + Math.PI / 2, r = k % 2 ? 0.05 : 0.11; if (k) five.lineTo(Math.cos(a) * r, Math.sin(a) * r); else five.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const starGeo = new THREE.ExtrudeGeometry(five, { depth: 0.03, bevelEnabled: false });
  const stars = Array.from({ length: 5 }, (_, k) => { const a = (k - 2) * 0.3; const m = put(open, starGeo, gold, Math.sin(a) * 0.84, 0.17, Math.cos(a) * 0.84); m.rotation.set(-0.45, a, 0); return m; });

  const wrap = phong(['#FF77AE', '#4CC9EE', '#9A7BFF', '#5DD39E', '#FF9A52'][i], 40, '#666666'), band = phong('#FFFFFF', 60, '#888888');
  put(box, new THREE.BoxGeometry(0.78, 0.62, 0.78), wrap, 0, 0.32);
  const cover = new THREE.Group();
  cover.position.y = 0.68;
  put(cover, new THREE.BoxGeometry(0.88, 0.16, 0.88), wrap);
  put(cover, new THREE.BoxGeometry(0.18, 0.17, 0.9), band); put(cover, new THREE.BoxGeometry(0.9, 0.17, 0.18), band);
  for (const s of [-1, 1]) dot(cover, band, s * 0.16, 0.18, 0, 0.17, 0.11, 0.08).rotation.z = s * 0.5;
  box.add(cover);
  put(box, new THREE.BoxGeometry(0.18, 0.63, 0.8), band, 0, 0.32); put(box, new THREE.BoxGeometry(0.8, 0.63, 0.18), band, 0, 0.32);

  const st = { g, open, box, cover, pup, trim, stars, seat, act, level: 0, p: 0, taps: 0, joy: 0, exit: -1, enter: 1, pop: 0, time: i * 1.7, bowed: false };
  return st;
}

export function makeParlor(cat: { g: THREE.Group; cat: THREE.Group }, onClean: (i: number, taps: number) => void) {
  const root = new THREE.Group();
  root.visible = false;
  const wide = HALF * 2, deep = FRONT - BACK;
  put(root, new THREE.PlaneGeometry(wide, deep), flat('#5FDCF5'), 0, 0, (FRONT + BACK) / 2).rotation.x = -Math.PI / 2;
  const at = new THREE.Matrix4(), turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), pos = new THREE.Vector3(), size = new THREE.Vector3(1, 1, 1);
  const tile = wide / 8, tiles = new THREE.InstancedMesh(new THREE.PlaneGeometry(tile, tile), flat('#D9F8FF'), 40);
  let n = 0;
  for (let x = 0; x < 8; x++) for (let z = 0; z < 9; z++) if ((x + z) % 2 && n < 40) tiles.setMatrixAt(n++, at.compose(pos.set(-HALF + (x + 0.5) * tile, 0.004, BACK + (z + 0.5) * tile), turn, size));
  tiles.count = n; tiles.frustumCulled = false;
  root.add(tiles);
  const wall = flat('#FF9CCB'), beam = flat('#FFD84D');
  put(root, new THREE.PlaneGeometry(wide, 5), wall, 0, 2.5, BACK);
  const rays = new THREE.Group();
  rays.position.set(0, 1.5, BACK + 0.006);
  for (let i = 0; i < 9; i++) put(rays, new THREE.CircleGeometry(4.6, 6, (i / 9) * Math.PI * 2, Math.PI / 9), beam);
  root.add(rays);
  for (const s of [-1, 1]) {
    put(root, new THREE.PlaneGeometry(deep, 5), flat(s < 0 ? '#A98BFF' : '#9474FF'), s * HALF, 2.5, (FRONT + BACK) / 2).rotation.y = -s * Math.PI / 2;
    put(root, new THREE.PlaneGeometry(deep, 0.2), flat('#7C5CFF'), s * (HALF - 0.01), 0.1, (FRONT + BACK) / 2).rotation.y = -s * Math.PI / 2;
  }
  put(root, new THREE.PlaneGeometry(wide, 0.2), flat('#FF4D8D'), 0, 0.1, BACK + 0.01);

  // The back row stands on a step, or the front row would hide it.
  put(root, new THREE.BoxGeometry(wide, STEP, 2.2), [flat('#8B6CF5'), flat('#8B6CF5'), flat('#FFF3D6'), flat('#8B6CF5'), flat('#8B6CF5'), flat('#8B6CF5')], 0, STEP / 2 - 0.002, BACK + 1.1);
  put(root, new THREE.BoxGeometry(wide, 0.07, 0.06), flat('#FFC22E'), 0, STEP - 0.03, BACK + 2.21);

  const gold = phong('#FFC22E', 90, '#ffffff'), white = phong('#FFFFFF', 60, '#999999');
  const sign = new THREE.Group();
  sign.position.set(0, 2.5, BACK + 0.12); sign.scale.setScalar(0.72);
  put(sign, new THREE.CapsuleGeometry(0.42, 1.15, 6, 24), phong('#7C5CFF', 30)).rotation.z = Math.PI / 2;
  const bar = put(sign, tube(0.13, 0.13, 0.9), white, 0, 0, 0.42);
  bar.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) for (const t of [-1, 1]) dot(sign, white, s * 0.5, t * 0.13, 0.42, 0.17);
  const bulbs = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return dot(sign, flat('#FFE98A'), Math.cos(a) * 1.02, Math.sin(a) * 0.46, 0.3, 0.05); });
  root.add(sign);
  const flags = ['#FF4D8D', '#FFC22E', '#2F8FE8', '#5DD39E', '#FF8A2B'].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  const flag = new THREE.ConeGeometry(0.15, 0.3, 3);
  for (let i = 0; i < 13; i++) { const x = -2.55 + i * 0.425, f = put(root, flag, flags[i % 5], x, 3.42 - Math.cos((x / HALF) * Math.PI * 1.5) * 0.12, BACK + 0.15); f.rotation.x = Math.PI; f.scale.z = 0.1; }
  for (const s of [-1, 1]) {
    put(root, new THREE.BoxGeometry(1, 0.08, 0.3), gold, s * 2.05, 2.3, BACK + 0.16);
    ['#4CC9EE', '#FF77AE', '#5DD39E'].forEach((c, i) => { put(root, tube(0.09, 0.1, 0.3), phong(c, 80, '#ffffff'), s * 2 + (i - 1) * 0.28, 2.49, BACK + 0.18); dot(root, white, s * 2 + (i - 1) * 0.28, 2.68, BACK + 0.18, 0.06); });
  }

  const stations = SPOTS.map((_, i) => makeStation(i));
  stations.forEach((s) => root.add(s.g));
  cat.g.scale.setScalar(0.72);
  cat.g.position.set(0, 0, 1.55);
  root.add(cat.g);

  const bits: { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; r: number; c: number }[] = [];
  const inks = ['#FFFFFF', '#D9F4FF', '#FFC400', '#FF2E88', '#19D3DA', '#8B3DFF', '#22C55E', '#FF7A1A'].map((c) => new THREE.Color(c));
  const cloud = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), phong('#ffffff', 90, '#777777'), BITS);
  cloud.frustumCulled = false;
  cloud.setColorAt(0, inks[0]);
  root.add(cloud);
  const puff = (i: number, count: number, party: boolean) => {
    const [x, z] = SPOTS[i];
    for (let k = 0; k < count && bits.length < BITS; k++) {
      const a = Math.random() * 6.3, v = party ? 1 + Math.random() : 0.25;
      bits.push({ x: x + Math.cos(a) * 0.3, y: lift(i) + 0.75 + Math.random() * 0.4, z: z + 0.2 + Math.sin(a) * 0.3, vx: Math.cos(a) * v, vy: party ? 1.8 + Math.random() * 1.4 : 0.6 + Math.random() * 0.4, vz: Math.sin(a) * v, age: 0, life: party ? 0.9 : 1.2, r: 0.035 + Math.random() * 0.05, c: party ? 2 + (k % 6) : k % 2 });
    }
  };

  let seen = false, pace = 1, clock = 0, guest = 3;
  const spin = new THREE.Quaternion(), spot = new THREE.Vector3();
  const welcome = (s: (typeof stations)[number]) => { s.p = 0; s.taps = 0; s.exit = -1; s.enter = 0; s.bowed = false; s.pup.dress(guest, guest * 3 + 1); guest += 1 + Math.floor(Math.random() * 3); };
  stations.forEach((s, i) => { welcome(s); s.enter = 1; s.p = i * 0.13; });

  const disco = ['#FF5CA8', '#8B6CFF', '#2FB4FF', '#2FD39A', '#FF9A3D'].map((c) => new THREE.Color(c)), plain = wall.color.clone(), gleam = beam.color.clone();

  const api = {
    root,
    party(i: number) { puff(i, 34, true); stations.forEach((s) => { s.joy = 1; }); },
    enter() { seen = false; },
    /** What the wallet says is standing here. The first look must not pop everything at once. */
    sync(levels: number[], help: number, rushed: boolean) {
      stations.forEach((s, i) => {
        if (seen && levels[i] > s.level) { s.pop = 1; puff(i, levels[i] === 1 || tierOf(levels[i]) > tierOf(s.level) ? 60 : 16, true); }
        s.level = levels[i];
        s.open.visible = levels[i] > 0; s.box.visible = !levels[i];
        const tier = tierOf(levels[i]);
        s.trim.color.set(TRIMS[tier]);
        s.stars.forEach((m, k) => { m.visible = k < tier; });
      });
      cat.g.visible = help > 0;
      pace = rushed ? 2 : 1;
      seen = true;
    },
    /** Finds the station under a point of the picture, -1 to 1 both ways. */
    under(x: number, y: number, camera: THREE.PerspectiveCamera) {
      let best = -1, near = 1;
      stations.forEach((s, i) => {
        spot.set(SPOTS[i][0], lift(i) + 0.7, SPOTS[i][1]).project(camera);
        const d = Math.hypot((spot.x - x) * camera.aspect, spot.y - y) / 0.24;
        if (d < near) { near = d; best = i; }
      });
      return best;
    },
    above(i: number, camera: THREE.PerspectiveCamera) { spot.set(SPOTS[i][0], lift(i) + 0.95, SPOTS[i][1]).project(camera); return { x: spot.x, y: spot.y }; },
    scrub(i: number) {
      const s = stations[i];
      if (!s.level) { s.pop = 1; return false; }
      if (s.exit >= 0 || s.enter < 1) return false;
      s.p += TAP; s.taps++; s.joy = 1;
      puff(i, 5, false);
      return true;
    },
    update(dt: number) {
      clock += dt;
      stations.forEach((s, i) => {
        s.time += dt;
        s.pop *= Math.exp(-dt * 6); s.joy *= Math.exp(-dt * 5);
        const big = (i > 1 ? 1.02 : 0.94) * (1 + Math.sin(s.pop * Math.PI) * 0.12);
        s.g.scale.setScalar(big);
        if (!s.level) { s.box.rotation.y = Math.sin(s.time * 0.9) * 0.25; s.cover.position.y = 0.68 + Math.max(0, Math.sin(s.time * 3)) * 0.05 + s.pop * 0.3; return; }
        s.act(s.time, s.p);
        s.enter = Math.min(1, s.enter + dt * 2.6);
        if (s.exit < 0 && s.enter >= 1) {
          s.p += (dt * pace) / WASH_S;
          if (Math.random() < dt * 1.6) puff(i, 1, false);
          if (s.p >= 1) { s.exit = 0; s.bowed = true; puff(i, 26, true); onClean(i, s.taps); }
        }
        let y = s.seat, k = Math.min(1, 0.3 + s.enter * 0.7);
        if (s.enter < 1) y += Math.sin(s.enter * Math.PI) * 0.6;
        if (s.exit >= 0) {
          s.exit += dt;
          y += Math.abs(Math.sin(s.exit * 7)) * 0.34;
          if (s.exit > 0.95) k = Math.max(0.001, 1 - (s.exit - 0.95) * 5);
          if (s.exit > 1.15) { welcome(s); k = 0.3; }
        }
        s.pup.g.position.set(0, y, 0.02);
        s.pup.g.scale.setScalar(k);
        s.pup.pose(s.time, Math.min(1, s.p), s.joy, s.bowed || (i === 3 && s.p > 0.5));
      });
      // Double time looks like a disco, slow enough not to flicker.
      rays.rotation.z = clock * (pace > 1 ? 0.7 : 0.12);
      const beat = clock * 0.8, a = Math.floor(beat) % disco.length;
      if (pace > 1) { wall.color.copy(disco[a]).lerp(disco[(a + 1) % disco.length], beat % 1); beam.color.copy(gleam); } else { wall.color.lerp(plain, Math.min(1, dt * 4)); beam.color.copy(gleam); }
      cat.cat.scale.y = 1 + Math.sin(clock * 2) * 0.04;
      bulbs.forEach((b, i) => b.scale.setScalar((Math.floor(clock * 3) + i) % 2 ? 0.065 : 0.045));
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.age += dt;
        if (b.age > b.life) { bits.splice(i, 1); continue; }
        if (b.c > 1) b.vy -= dt * 5;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      }
      bits.forEach((b, i) => { cloud.setMatrixAt(i, at.compose(pos.set(b.x, b.y, b.z), spin, size.setScalar(b.r * Math.sin(Math.min(1, (1 - b.age / b.life) * 1.6) * 1.57)))); cloud.setColorAt(i, inks[b.c]); });
      cloud.count = bits.length;
      cloud.instanceMatrix.needsUpdate = true;
      cloud.instanceColor!.needsUpdate = true;
    },
  };
  return api;
}
