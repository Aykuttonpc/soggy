import * as THREE from 'three';
import { ball, blob, phong } from './dog.ts';
import { LANE_W, type Bit, type Kind, type Run } from './run.ts';

const SEE = 38, TILE = 2, TILES = 24, SPARKS = 60;
const flat = (color: string) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
type Spark = { p: THREE.Vector3; v: THREE.Vector3; age: number; size: number; color: THREE.Color };

/** The back yard. The dog stays put and the ground runs under it. */
export function makeTrack(root: THREE.Group) {
  const white = phong('#ffffff', 40, '#777777'), pink = phong('#FF5C9A', 50, '#885566'), wood = phong('#B5743F'), leaf = phong('#2FB56A', 20), leaf2 = phong('#7ED957', 20), gold = phong('#FFC22E', 80, '#ffffff'), water = phong('#5CC8FF', 120, '#ffffff'), foam = phong('#F4FBFF', 60);
  const muck = phong('#6B4226', 90, '#AA8866'), muckRim = phong('#543018', 40, '#665544');
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

  const sky = mesh(new THREE.PlaneGeometry(140, 80), flat('#7FD8FF'), 0, 20, -52, root);
  sky.renderOrder = -2;
  mesh(new THREE.CircleGeometry(5, 40), flat('#FFF3B0'), -8, 21, -51, root);
  for (const [x, y, k] of [[7, 19, 1.3], [-4, 13.5, 1], [11, 12, 0.8], [-13, 17, 1.1]]) for (const [dx, r] of [[-2, 1.1], [0, 1.7], [2, 1.2]]) mesh(new THREE.CircleGeometry(r * k, 24), flat('#ffffff'), x + dx * k, y, -50.5, root);
  for (const [x, r, c] of [[-16, 12, '#59C77A'], [4, 10, '#6BD48A'], [20, 14, '#59C77A']] as const) mesh(new THREE.CircleGeometry(r, 48), flat(c), x, -4, -50, root);

  const ground = new THREE.Group();
  root.add(ground);
  const lawn = [flat('#8BE05C'), flat('#7AD34C')], path = [flat('#FFD9A0'), flat('#FFCB85')];
  const lawnG = new THREE.PlaneGeometry(40, TILE), pathG = new THREE.PlaneGeometry(LANE_W * 3 + 0.5, TILE);
  for (let i = 0; i < TILES; i++) {
    const z = 4 - i * TILE;
    mesh(lawnG, lawn[i % 2], 0, -0.02, z, ground).rotation.x = -Math.PI / 2;
    mesh(pathG, path[i % 2], 0, 0, z, ground).rotation.x = -Math.PI / 2;
  }
  // Fence posts, bushes and trees repeat every 12 steps, so sliding them back is not seen.
  const sides = new THREE.Group(), LAP = 12;
  root.add(sides);
  const slat = box(0.16, 0.8, 0.06), rail = box(0.06, 0.09, LAP);
  for (let lap = 0; lap < 4; lap++) for (const s of [-1, 1]) {
    const x = s * 2.3, z0 = 4 - lap * LAP;
    for (const y of [0.3, 0.6]) mesh(rail, white, x, y, z0 - LAP / 2, sides);
    for (let i = 0; i < 15; i++) mesh(slat, i % 5 ? white : pink, x, 0.42, z0 - i * 0.8, sides).rotation.y = Math.PI / 2;
    for (const [dz, k, m] of [[2, 0.7, leaf], [5.5, 0.5, leaf2], [9, 0.8, leaf]] as const) { blob(sides, m, s * 3.5, k * 0.6, z0 - dz, k); blob(sides, pink, s * 3.05, k * 0.8, z0 - dz + 0.4, 0.1); }
    const trunk = mesh(new THREE.CylinderGeometry(0.14, 0.2, 2, 10), wood, s * 4.6, 1, z0 - (s < 0 ? 4 : 10), sides);
    for (const [dx, dy, r] of [[0, 1.6, 1], [-0.6, 1.1, 0.7], [0.6, 1.2, 0.75]]) blob(sides, dx ? leaf : leaf2, trunk.position.x + dx, 1 + dy, trunk.position.z, r);
  }

  const build: Record<Kind, () => THREE.Group> = {
    puddle: () => {
      const g = new THREE.Group();
      blob(g, muckRim, 0, 0, 0, 0.46, 0.035, 0.6); blob(g, muck, 0, 0.015, 0, 0.4, 0.04, 0.53);
      blob(g, muckRim, 0.36, 0, 0.42, 0.14, 0.03, 0.16); blob(g, muckRim, -0.36, 0, -0.44, 0.16, 0.03, 0.18);
      blob(g, foam, -0.14, 0.05, 0.16, 0.08, 0.008, 0.05);
      return g;
    },
    bone: () => {
      const g = new THREE.Group();
      mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.26, 12), gold, 0, 0, 0, g).rotation.z = Math.PI / 2;
      for (const x of [-0.14, 0.14]) for (const y of [-0.055, 0.055]) blob(g, gold, x, y, 0, 0.075);
      return g;
    },
    hurdle: () => {
      const g = new THREE.Group();
      for (const x of [-0.4, 0.4]) { mesh(box(0.1, 0.56, 0.1), pink, x, 0.28, 0, g); blob(g, gold, x, 0.6, 0, 0.075); }
      for (let i = 0; i < 5; i++) mesh(box(0.15, 0.14, 0.07), i % 2 ? pink : white, -0.3 + i * 0.15, 0.4, 0, g);
      return g;
    },
    tub: () => {
      const g = new THREE.Group();
      const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.55, 28), white);
      tub.position.y = 0.34;
      g.add(tub);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 10, 32), pink);
      lip.position.y = 0.61; lip.rotation.x = Math.PI / 2;
      g.add(lip);
      blob(g, water, 0, 0.58, 0, 0.42, 0.05, 0.42);
      for (const [x, y, z, r] of [[0, 0.72, 0, 0.2], [-0.2, 0.68, 0.12, 0.15], [0.2, 0.7, 0.1, 0.16], [0.05, 0.86, 0.02, 0.13], [-0.14, 0.95, 0, 0.08], [0.2, 1.05, 0.05, 0.06]]) blob(g, foam, x, y, z, r);
      return g;
    },
  };
  const COUNT: Record<Kind, number> = { puddle: 8, bone: 22, hurdle: 14, tub: 9 };
  const pool = {} as Record<Kind, THREE.Group[]>;
  for (const k of Object.keys(COUNT) as Kind[]) pool[k] = Array.from({ length: COUNT[k] }, () => { const g = build[k](); g.visible = false; root.add(g); return g; });

  const house = new THREE.Group();
  mesh(box(7, 3.4, 2), phong('#FFE27A'), 0, 1.7, -1, house);
  mesh(new THREE.CircleGeometry(1.05, 40), flat('#3A2A55'), 0, 1.15, 0.02, house);
  mesh(new THREE.PlaneGeometry(2.1, 1.15), flat('#3A2A55'), 0, 0.575, 0.02, house);
  const arch = mesh(new THREE.TorusGeometry(1.1, 0.12, 10, 40, Math.PI), white, 0, 1.15, 0.03, house);
  arch.scale.y = 1;
  for (const x of [-1.1, 1.1]) mesh(box(0.24, 1.15, 0.2), white, x, 0.575, 0.03, house);
  const roof = mesh(new THREE.CylinderGeometry(0, 5.4, 2, 4), pink, 0, 4.4, -1, house);
  roof.rotation.y = Math.PI / 4;
  for (const x of [-2.35, 2.35]) { mesh(box(1.1, 1.1, 0.1), white, x, 1.8, 0.02, house); mesh(box(0.9, 0.9, 0.1), water, x, 1.8, 0.05, house); }
  root.add(house);

  const sparks = new THREE.InstancedMesh(ball, new THREE.MeshBasicMaterial(), SPARKS);
  sparks.frustumCulled = false;
  sparks.count = 0;
  sparks.setColorAt(0, new THREE.Color());
  root.add(sparks);
  const fly: Spark[] = [], mat = new THREE.Matrix4(), q = new THREE.Quaternion(), size = new THREE.Vector3();
  const BONE = [new THREE.Color('#FFD93B'), new THREE.Color('#FFFFFF')], WASH = [new THREE.Color('#5CC8FF'), new THREE.Color('#FFFFFF')], DUST = [new THREE.Color('#FF5C9A'), new THREE.Color('#FFFFFF')];
  let colors = [new THREE.Color('#6B4226')], clock = 0;

  return {
    begin(muckColors: string[]) {
      colors = muckColors.map((c) => new THREE.Color(c));
      muck.color.set(muckColors[0]); muckRim.color.set(muckColors[0]).multiplyScalar(0.62);
      fly.length = 0;
    },
    splash(hit: 'mud' | 'bone' | 'bump' | 'wash', x: number, y: number) {
      const from = hit === 'mud' ? colors : hit === 'bone' ? BONE : hit === 'wash' ? WASH : DUST;
      for (let i = 0; i < (hit === 'bone' ? 7 : 18) && fly.length < SPARKS; i++) {
        const a = Math.random() * Math.PI * 2, s = hit === 'bone' ? 1.6 : 2.4;
        fly.push({ p: new THREE.Vector3(x, y + 0.15, 0.1), v: new THREE.Vector3(Math.cos(a) * s * Math.random(), 1.5 + Math.random() * 2.6, Math.sin(a) * s * 0.7), age: 0, size: 0.035 + Math.random() * (hit === 'bone' ? 0.03 : 0.075), color: from[i % from.length] });
      }
    },
    update(dt: number, r: Run, bits: Bit[]) {
      clock += dt;
      ground.position.z = r.z % (TILE * 2);
      sides.position.z = r.z % LAP;
      const used: Record<Kind, number> = { puddle: 0, bone: 0, hurdle: 0, tub: 0 };
      for (const b of bits) {
        const away = b.z - r.z;
        if (away > SEE || away < -5 || (b.gone && b.kind !== 'puddle' && b.kind !== 'tub')) continue;
        const g = pool[b.kind][used[b.kind]];
        if (!g) continue;
        used[b.kind]++;
        g.visible = true;
        g.position.set(b.lane * LANE_W, b.y, -away);
        // Things spring up out of the grass in the distance instead of blinking into view.
        g.scale.setScalar(Math.max(0.01, Math.min(1, (SEE - away) / 6)));
        if (b.kind === 'bone') g.rotation.y = clock * 4 + b.z; else if (b.kind === 'tub') g.rotation.z = Math.sin(clock * 9 + b.z) * 0.04;
      }
      for (const k of Object.keys(pool) as Kind[]) for (let i = used[k]; i < pool[k].length; i++) pool[k][i].visible = false;
      house.position.z = -(r.long - r.z) - 8;
      house.visible = r.long - r.z < 46;
      for (let i = fly.length - 1; i >= 0; i--) {
        const f = fly[i];
        f.age += dt; f.v.y -= dt * 9;
        f.p.addScaledVector(f.v, dt); f.p.z += dt * r.fast * 0.35;
        if (f.age > 0.8) fly.splice(i, 1);
      }
      fly.forEach((f, i) => { sparks.setMatrixAt(i, mat.compose(f.p, q, size.setScalar(f.size * (1 - f.age / 0.85)))); sparks.setColorAt(i, f.color); });
      sparks.count = fly.length;
      sparks.instanceMatrix.needsUpdate = true;
      sparks.instanceColor!.needsUpdate = true;
    },
  };
}
