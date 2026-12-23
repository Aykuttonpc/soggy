import * as THREE from 'three';
import { blob, phong } from './dog.ts';
import { BACK, W } from './room.ts';
import type { Muck } from './rounds.ts';

type Theme = { rays: [string, string]; side: [string, string]; floor: [string, string]; trim: string; rug: [string, string]; pop: string };
// The walls that count for the score stay pale, so every muck shows on them.
const THEMES: Theme[] = [
  { rays: ['#FFF6D2', '#FFE491'], side: ['#FFC2DA', '#FFD5E6'], floor: ['#4CC9EE', '#8FE2FA'], trim: '#FF5C9A', rug: ['#FF5C9A', '#FFE05C'], pop: '#7C5CFF' },
  { rays: ['#F3E9FF', '#D9C2FF'], side: ['#FFE07A', '#FFECA8'], floor: ['#FF86B3', '#FFB0CE'], trim: '#7C4DF0', rug: ['#2FCBA2', '#E9FFF4'], pop: '#FF8A2B' },
  { rays: ['#E4FBF1', '#B4F1D6'], side: ['#B5DDFF', '#D2EBFF'], floor: ['#FFA63D', '#FFC67D'], trim: '#FF6A3D', rug: ['#7C5CFF', '#FFD23F'], pop: '#FF4D8D' },
  { rays: ['#FFECE0', '#FFCFB0'], side: ['#A6EBE4', '#C9F6F1'], floor: ['#9C7BFF', '#BFA8FF'], trim: '#12B5A6', rug: ['#FFC22E', '#FF5C7A'], pop: '#2F8FE8' },
];
const CLASH: Partial<Record<Muck, number>> = { slime: 2 };
export function themeOf(n: number, muck: Muck): Theme {
  const i = n % THEMES.length;
  return THEMES[CLASH[muck] === i ? (i + 1) % THEMES.length : i];
}

const flat = () => new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
const CONFETTI = 110;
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

  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.075, 0.05, 0.008), new THREE.MeshBasicMaterial(), CONFETTI);
  bits.frustumCulled = false;
  bits.count = 0;
  BITS.forEach((c, i) => bits.setColorAt(i, c));
  root.add(bits);
  const fly: { p: THREE.Vector3; v: THREE.Vector3; spin: number; age: number; c: number }[] = [];
  const mat4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
  let turn = 0, shock = 0, clock = 0;

  return {
    dress(t: Theme) {
      m.ray0.color.set(t.rays[0]); m.ray1.color.set(t.rays[1]); m.side0.color.set(t.side[0]); m.side1.color.set(t.side[1]);
      m.floor0.color.set(t.floor[0]); m.floor1.color.set(t.floor[1]); m.trim.color.set(t.trim); m.rug0.color.set(t.rug[0]); m.rug1.color.set(t.rug[1]);
      m.popFlat.color.set(t.pop); pop.color.set(t.pop); trimmed.color.set(t.trim); shadeMesh.material.color.set(t.pop);
      fly.length = 0;
    },
    /** The cake and the cat take the place of whatever stands there. */
    clear(noPlant: boolean, noBall: boolean, noBowl: boolean) { plant.visible = !noPlant; ball.visible = !noBall; bowl.visible = !noBowl; },
    burst(count: number) {
      shock = 1;
      for (let i = 0; i < count && fly.length < CONFETTI; i++) {
        const a = Math.random() * Math.PI * 2, speed = 1.5 + Math.random() * 2.6;
        fly.push({ p: new THREE.Vector3(0, 2, 0.5), v: new THREE.Vector3(Math.cos(a) * speed * 0.7, 2 + Math.random() * 3.4, Math.random() * 1.6), spin: Math.random() * 9, age: 0, c: i % BITS.length });
      }
    },
    update(real: number, dt: number, power: number) {
      clock += dt;
      shock *= Math.exp(-real * 1.8);
      turn += dt * (0.1 + power * 0.9);
      rays.rotation.z = turn;
      lamp.rotation.z = Math.sin(clock * 3.2) * (0.05 + power * 0.1 + shock * 0.35);
      flags.forEach((f, i) => { f.rotation.x = Math.sin(clock * 5 + i) * (0.12 + power * 0.35 + shock * 0.6); });
      plant.rotation.z = Math.sin(clock * 17) * (power * 0.035 + shock * 0.12);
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
