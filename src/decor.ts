import * as THREE from 'three';
import { blob, phong } from './dog.ts';
import { BACK, W } from './room.ts';
import type { Muck } from './rounds.ts';
import type { Prop, Theme } from './shop.ts';

// The walls that count for the score stay pale, so every muck shows on them.
const THEMES: Theme[] = [
  { rays: ['#FFE97A', '#FFC93C'], side: ['#FF86BC', '#FFA5CE'], floor: ['#22B8F0', '#6FDBFF'], trim: '#FF5C9A', rug: ['#FF5C9A', '#FFE05C'], pop: '#7C5CFF' },
  { rays: ['#CFA9FF', '#A97BFF'], side: ['#FFD03A', '#FFE07A'], floor: ['#FF5C9E', '#FF92BF'], trim: '#7C4DF0', rug: ['#2FCBA2', '#E9FFF4'], pop: '#FF8A2B' },
  { rays: ['#8DF0CB', '#4FDDA9'], side: ['#6FBBFF', '#99D0FF'], floor: ['#FF9420', '#FFB85C'], trim: '#FF6A3D', rug: ['#7C5CFF', '#FFD23F'], pop: '#FF4D8D' },
  { rays: ['#FFB48A', '#FF8F66'], side: ['#4FDCCF', '#86EBE1'], floor: ['#8257FF', '#A98AFF'], trim: '#12B5A6', rug: ['#FFC22E', '#FF5C7A'], pop: '#2F8FE8' },
];
const CLASH: Partial<Record<Muck, number>> = { slime: 2 };
export function themeOf(n: number, muck: Muck): Theme {
  const i = n % THEMES.length;
  return THEMES[CLASH[muck] === i ? (i + 1) % THEMES.length : i];
}

const flat = () => new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
const CONFETTI = 260;
const BITS = ['#FF4D8D', '#FFC22E', '#2FC46B', '#2F8FE8', '#7C5CFF', '#FF8A2B'].map((c) => new THREE.Color(c));

export function makeDecor(root: THREE.Group) {
  const m = { ray0: flat(), ray1: flat(), side0: flat(), side1: flat(), floor0: flat(), floor1: flat(), trim: flat(), rug0: flat(), rug1: flat(), white: flat(), sky: flat(), popFlat: flat(), ink: flat() };
  m.sky.color.set('#6FD0FF'); m.ink.color.set('#243056');
  const pop = phong('#7C5CFF', 60, '#777777'), trimmed = phong('#FF5C9A', 60, '#777777'), leaf = phong('#2FB56A', 40), white = phong('#ffffff', 50, '#777777'), gold = phong('#FFC22E', 70, '#888888');
  const add = (g: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, on: 'back' | 'left' | 'right' | 'floor' = 'back', parent: THREE.Object3D = root) => {
    const mesh = new THREE.Mesh(g, mat);
    mesh.position.set(x, y, z);
    if (on === 'left') mesh.rotation.y = Math.PI / 2; else if (on === 'right') mesh.rotation.y = -Math.PI / 2; else if (on === 'floor') mesh.rotation.x = -Math.PI / 2;
    parent.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
  const disc = (r: number, n = 36) => new THREE.CircleGeometry(r, n);
  const deep = 7, mid = BACK + deep / 2, tall = 9;

  add(box(2 * W, tall), m.ray0, 0, tall / 2, BACK);
  const wedge: number[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, b = a + Math.PI / 12;
    wedge.push(0, 0, 0, Math.cos(a) * 9, Math.sin(a) * 9, 0, Math.cos(b) * 9, Math.sin(b) * 9, 0);
  }
  const rays = add(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wedge, 3)), m.ray1, 0, 1.9, BACK + 0.001);
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) add(box(0.5, tall), i % 2 ? m.side1 : m.side0, s * W, tall / 2, BACK + 0.25 + i * 0.5, s < 0 ? 'left' : 'right');
  for (let i = 0; i < 6; i++) for (let j = 0; j < 14; j++) add(box(0.5, 0.5), (i + j) % 2 ? m.floor1 : m.floor0, -W + 0.25 + i * 0.5, 0, BACK + 0.25 + j * 0.5, 'floor');
  add(box(2 * W, 0.16), m.trim, 0, 0.08, BACK + 0.002);
  add(box(deep, 0.16), m.trim, -W + 0.002, 0.08, mid, 'left');
  add(box(deep, 0.16), m.trim, W - 0.002, 0.08, mid, 'right');
  for (const [r, mat, y] of [[1.12, m.rug0, 1], [0.92, m.rug1, 2], [0.72, m.rug0, 3]] as const) add(disc(r, 48), mat, 0, y * 0.001, 0.25, 'floor').scale.y = 0.8;

  const picture = (x: number, y: number, tilt: number, back: THREE.Material, draw: (g: THREE.Group) => void) => {
    const g = new THREE.Group();
    g.position.set(x, y, BACK + 0.0015); g.rotation.z = tilt;
    add(box(0.7, 0.7), m.trim, 0, 0, 0, 'back', g);
    add(box(0.56, 0.56), back, 0, 0, 0.0004, 'back', g);
    draw(g);
    root.add(g);
  };
  picture(-1.02, 3.2, 0.06, m.white, (g) => {
    add(disc(0.12), m.popFlat, 0, -0.07, 0.0008, 'back', g);
    for (const [x, y] of [[-0.15, 0.03], [-0.055, 0.12], [0.055, 0.12], [0.15, 0.03]]) add(disc(0.05, 20), m.popFlat, x, y, 0.0008, 'back', g);
  });
  picture(1.02, 2.95, -0.07, m.sky, (g) => {
    add(box(0.24, 0.09), m.white, 0, 0, 0.0008, 'back', g);
    for (const x of [-0.14, 0.14]) for (const y of [-0.05, 0.05]) add(disc(0.065, 20), m.white, x, y, 0.0008, 'back', g);
  });
  const flags: THREE.Mesh[] = [];
  const pennant = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-0.16, 0, 0, 0, -0.36, 0, 0.16, 0, 0], 3));
  for (let i = 0; i < 8; i++) {
    const x = -1.33 + i * 0.38, mat = flat();
    mat.color.copy(BITS[i % BITS.length]);
    flags.push(add(pennant, mat, x, 3.93 + x * x * 0.16, BACK + 0.06));
  }
  for (const s of [-1, 1]) {
    const x = s * (W - 0.0015), on = s < 0 ? 'left' : 'right';
    add(box(1.3, 1.5), m.white, x, 2.7, 0.2, on);
    for (const z of [-0.12, 0.52]) for (const y of [2.36, 3.04]) add(box(0.54, 0.6), m.sky, x - s * 0.0005, y, z, on);
  }

  const plant = new THREE.Group();
  plant.position.set(-1.16, 0, -1.12);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.34, 24), pop);
  pot.position.y = 0.17;
  plant.add(pot);
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9, lean = i ? 0.42 : 0, b = blob(plant, leaf, Math.cos(a) * lean * 0.42, 0.7 - lean * 0.2, Math.sin(a) * lean * 0.42, 0.075, 0.36, 0.04);
    b.rotation.set(Math.sin(a) * lean, 0, -Math.cos(a) * lean);
  }
  root.add(plant);
  const lamp = new THREE.Group();
  lamp.position.set(0, 5.2, -0.5);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.5, 6), phong('#243056'));
  wire.position.y = -0.7;
  const shadeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.34, 0.3, 28, 1, true), new THREE.MeshPhongMaterial({ color: '#FF5C9A', side: THREE.DoubleSide }));
  shadeMesh.position.y = -1.5;
  lamp.add(wire, shadeMesh);
  blob(lamp, new THREE.MeshBasicMaterial({ color: '#FFF3B0' }), 0, -1.63, 0, 0.12);
  root.add(lamp);

  const ball = new THREE.Group();
  blob(ball, trimmed, 0, 0, 0, 0.17);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.028, 8, 28), white);
  ball.add(band);
  root.add(ball);
  const bowl = new THREE.Group();
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.25, 0.14, 28), pop);
  dish.position.y = 0.07;
  bowl.add(dish);
  for (let i = 0; i < 9; i++) blob(bowl, gold, Math.cos(i * 2.4) * 0.05 * Math.sqrt(i), 0.15, Math.sin(i * 2.4) * 0.05 * Math.sqrt(i), 0.05, 0.04, 0.05);
  bowl.position.set(0.88, 0, 0.98);
  root.add(bowl);

  // Each bought room brings a pair of things for the two back corners.
  const props = {} as Record<Prop, [THREE.Group, THREE.Group]>;
  const pair = (name: Prop, build: (g: THREE.Group, s: number) => void) => {
    props[name] = [-1, 1].map((s) => {
      const g = new THREE.Group();
      g.position.set(s * 1.1, 0, -1.08);
      build(g, s);
      root.add(g);
      return g;
    }) as [THREE.Group, THREE.Group];
  };
  const pole = (g: THREE.Object3D, mat: THREE.Material, r: number, h: number, y: number, top = r) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(top, r, h, 24), mat);
    p.position.y = y;
    g.add(p);
    return p;
  };
  const red = phong('#FF4D5E', 60, '#886666'), blue = phong('#2FA8F0', 60, '#668899'), dark = phong('#2A2347', 30), stone = phong('#D9DEEC', 40), wood = phong('#A86B3C'), orange = phong('#FF8A1F', 40), glow = new THREE.MeshBasicMaterial({ color: '#FFE45C' });
  pair('lollipops', (g, s) => {
    for (const [x, h, r, mat] of [[0, 1.25, 0.3, s < 0 ? red : blue], [-s * 0.28, 0.72, 0.2, s < 0 ? gold : trimmed]] as const) {
      const p = pole(g, white, 0.03, h, h / 2);
      p.position.x = x;
      blob(g, mat, x, h + r * 0.7, 0, r, r, 0.08);
      for (const k of [0.72, 0.4]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r * k, 0.025, 8, 30), white);
        ring.position.set(x, h + r * 0.7, 0.06);
        g.add(ring);
      }
    }
  });
  pair('beach', (g, s) => {
    if (s < 0) {
      for (let i = 0; i < 6; i++) blob(g, wood, Math.sin(i * 0.3) * 0.12, 0.12 + i * 0.24, 0, 0.085, 0.14, 0.085);
      for (let i = 0; i < 7; i++) { const a = i * 0.9, b = blob(g, leaf, 0.12 + Math.cos(a) * 0.26, 1.5 - (i % 2) * 0.05, Math.sin(a) * 0.26, 0.32, 0.035, 0.09); b.rotation.set(0, -a, -0.35); }
      for (const x of [0.06, 0.2]) blob(g, wood, x, 1.38, 0.1, 0.065);
    } else {
      pole(g, white, 0.025, 1.5, 0.75).rotation.z = 0.12;
      const top = new THREE.Group();
      top.position.set(-0.09, 1.42, 0); top.rotation.z = 0.12;
      for (let i = 0; i < 8; i++) top.add(new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.28, 6, 1, false, i * Math.PI / 4, Math.PI / 4), i % 2 ? white : red));
      g.add(top);
    }
  });
  pair('moon', (g, s) => {
    if (s < 0) {
      pole(g, stone, 0.17, 0.7, 0.6);
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.32, 24), red);
      nose.position.y = 1.11; g.add(nose);
      blob(g, blue, 0, 0.74, 0.15, 0.085, 0.085, 0.04);
      for (const a of [0.6, 2.54, 4.71]) { const fin = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 4), red); fin.position.set(Math.cos(a) * 0.19, 0.28, Math.sin(a) * 0.19); g.add(fin); }
      blob(g, glow, 0, 0.17, 0, 0.09, 0.15, 0.09);
    } else {
      blob(g, orange, 0, 1.35, 0, 0.27);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 8, 40), glow);
      ring.position.y = 1.35; ring.rotation.set(1.25, 0.3, 0); g.add(ring);
      for (const [x, r] of [[-0.12, 0.2], [0.18, 0.14]]) blob(g, stone, x, r * 0.5, 0.05, r, r * 0.8, r);
    }
  });
  pair('palace', (g) => {
    pole(g, gold, 0.25, 0.14, 0.07); pole(g, white, 0.15, 1.6, 0.94, 0.13); pole(g, gold, 0.16, 0.1, 1.78, 0.24);
    blob(g, trimmed, 0, 2, 0, 0.17);
    for (const y of [0.45, 0.95, 1.45]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.02, 8, 28), gold); ring.position.y = y; ring.rotation.x = Math.PI / 2; g.add(ring); }
  });
  pair('spooky', (g, s) => {
    const face = (x: number, y: number, k: number) => {
      for (const e of [-1, 0, 1]) blob(g, orange, x + e * 0.12 * k, y, 0, 0.19 * k, 0.21 * k, 0.2 * k);
      pole(g, leaf, 0.03 * k, 0.12 * k, y + 0.24 * k).position.x = x;
      for (const e of [-1, 1]) blob(g, glow, x + e * 0.1 * k, y + 0.05 * k, 0.19 * k, 0.05 * k, 0.05 * k, 0.03);
      blob(g, glow, x, y - 0.08 * k, 0.19 * k, 0.11 * k, 0.03 * k, 0.03);
    };
    if (s < 0) { face(0, 0.27, 1.25); face(0.06, 0.74, 0.8); }
    else {
      blob(g, white, 0, 1.25, 0, 0.23, 0.27, 0.18); blob(g, white, 0, 0.98, 0, 0.21, 0.26, 0.15);
      for (const x of [-0.14, 0, 0.14]) blob(g, white, x, 0.78, 0, 0.075, 0.1, 0.09);
      for (const x of [-0.08, 0.08]) blob(g, dark, x, 1.3, 0.17, 0.035, 0.055, 0.02);
      blob(g, dark, 0, 1.17, 0.18, 0.035, 0.045, 0.02);
    }
  });
  let own: Prop | undefined;

  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.065, 0.008), new THREE.MeshBasicMaterial(), CONFETTI);
  bits.frustumCulled = false;
  bits.count = 0;
  BITS.forEach((c, i) => bits.setColorAt(i, c));
  root.add(bits);
  const fly: { p: THREE.Vector3; v: THREE.Vector3; spin: number; age: number; c: number }[] = [];
  const mat4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  let turn = 0, shock = 0, clock = 0;

  return {
    dress(t: Theme, prop?: Prop) {
      own = prop;
      m.ray0.color.set(t.rays[0]); m.ray1.color.set(t.rays[1]); m.side0.color.set(t.side[0]); m.side1.color.set(t.side[1]);
      m.floor0.color.set(t.floor[0]); m.floor1.color.set(t.floor[1]); m.trim.color.set(t.trim); m.rug0.color.set(t.rug[0]); m.rug1.color.set(t.rug[1]);
      m.popFlat.color.set(t.pop); pop.color.set(t.pop); trimmed.color.set(t.trim); shadeMesh.material.color.set(t.pop);
      fly.length = 0;
    },
    /** The cake and the cat take the place of whatever stands there. */
    clear(noPlant: boolean, noBall: boolean, noBowl: boolean, noRight: boolean) {
      plant.visible = !noPlant && !own; ball.visible = !noBall; bowl.visible = !noBowl;
      for (const [name, [l, r]] of Object.entries(props)) { l.visible = name === own && !noPlant; r.visible = name === own && !noRight; }
    },
    burst(count: number) {
      shock = 1;
      for (let i = 0; i < count && fly.length < CONFETTI; i++) {
        const a = Math.random() * Math.PI * 2, speed = 1.5 + Math.random() * 2.6;
        fly.push({ p: new THREE.Vector3(0, 2, 0.5), v: new THREE.Vector3(Math.cos(a) * speed * 0.8, 2 + Math.random() * 3.8, Math.random() * 1.8), spin: Math.random() * 9, age: 0, c: i % BITS.length });
      }
    },
    update(real: number, dt: number, power: number) {
      clock += dt;
      shock *= Math.exp(-real * 1.8);
      turn += dt * (0.15 + power * 1.3) + real * shock * 1.6;
      rays.rotation.z = turn;
      lamp.rotation.z = Math.sin(clock * 3.2) * (0.05 + power * 0.1 + shock * 0.35);
      flags.forEach((f, i) => { f.rotation.x = Math.sin(clock * 5 + i) * (0.12 + power * 0.35 + shock * 0.6); });
      plant.rotation.z = Math.sin(clock * 17) * (power * 0.035 + shock * 0.12);
      if (own) for (const g of props[own]) g.rotation.z = Math.sin(clock * 15 + g.position.x) * (power * 0.03 + shock * 0.1);
      const hop = Math.abs(Math.sin(clock * 9)) * (power * 0.12 + shock * 0.5);
      ball.position.set(-0.9, 0.17 + hop, 0.95);
      ball.rotation.set(0.5, clock * (0.4 + power * 4), 0.4);
      bowl.rotation.z = Math.sin(clock * 24) * (power * 0.04 + shock * 0.1);
      for (let i = fly.length - 1; i >= 0; i--) {
        const b = fly[i];
        b.age += dt;
        b.v.y -= dt * 4.2; b.v.multiplyScalar(Math.exp(-dt * 0.9));
        b.p.addScaledVector(b.v, dt);
        if (b.age > 3.4 || b.p.y < 0.02) fly.splice(i, 1);
      }
      fly.forEach((b, i) => {
        q.setFromEuler(e.set(b.spin + b.age * 7, b.spin * 2 + b.age * 5, b.age * 3));
        bits.setMatrixAt(i, mat4.compose(b.p, q, one));
        bits.setColorAt(i, BITS[b.c]);
      });
      bits.count = fly.length;
      bits.instanceMatrix.needsUpdate = true;
      bits.instanceColor!.needsUpdate = true;
    },
  };
}
