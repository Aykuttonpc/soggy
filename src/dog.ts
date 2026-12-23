import * as THREE from 'three';

export const ball = new THREE.SphereGeometry(1, 28, 20);
export const phong = (color: string, shine = 12, light = '#333333') => new THREE.MeshPhongMaterial({ color, shininess: shine, specular: light });

export function blob(parent: THREE.Object3D, mat: THREE.Material, x: number, y: number, z: number, rx: number, ry = rx, rz = rx) {
  const m = new THREE.Mesh(ball, mat);
  m.position.set(x, y, z);
  m.scale.set(rx, ry, rz);
  parent.add(m);
  return m;
}

export class Spring {
  x = 0; v = 0;
  constructor(private stiff: number, private drag: number) {}
  to(goal: number, dt: number) {
    this.v += ((goal - this.x) * this.stiff - this.v * this.drag) * dt;
    return (this.x += this.v * dt);
  }
}

const CLEAN = new THREE.Color('#F2B45C'), WET = new THREE.Color('#C98B45');
const LIGHT = new THREE.Color('#FFF1D6'), LIGHT_WET = new THREE.Color('#EBD2AC');

export function makeDog() {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  const fur = phong('#F2B45C', 26, '#443322'), pale = phong('#FFF1D6', 26, '#443322'), ear = phong('#C9782E', 26, '#332211');
  const black = phong('#2A1D1A', 80, '#999999'), pink = phong('#F58CA0', 40, '#664444'), white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const muck = phong('#6B4226', 90, '#AA8866');
  const collar = phong('#E8384F', 40);
  root.add(body);
  body.position.y = 0.8;

  const tail = new THREE.Group();
  tail.position.set(0, 0.1, -0.5);
  blob(tail, fur, 0, 0.3, -0.12, 0.13, 0.36, 0.13);
  body.add(tail);
  const belly = new THREE.Group();
  body.add(belly);
  blob(belly, fur, 0, 0, 0, 0.68, 0.62, 0.62);
  blob(belly, pale, 0, -0.04, 0.2, 0.47, 0.5, 0.48);
  for (const s of [-1, 1]) {
    blob(root, fur, s * 0.47, 0.3, -0.12, 0.23, 0.34, 0.3);
    blob(root, fur, s * 0.29, 0.34, 0.34, 0.18, 0.36, 0.19);
    blob(root, pale, s * 0.3, 0.1, 0.44, 0.21, 0.12, 0.25);
    blob(root, pale, s * 0.53, 0.09, 0.12, 0.2, 0.11, 0.26);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 10, 30), collar);
  ring.position.set(0, 0.52, 0.06);
  ring.rotation.x = Math.PI / 2 - 0.15;
  body.add(ring);
  const tag = blob(body, phong('#FFD23F', 90, '#ffffff'), 0, 0.4, 0.52, 0.09, 0.09, 0.03);

  head.position.set(0, 0.78, 0.12);
  body.add(head);
  blob(head, fur, 0, 0.36, 0, 0.56, 0.5, 0.5);
  blob(head, pale, 0, 0.55, 0.33, 0.13, 0.25, 0.17);
  const mouth = blob(head, black, 0, 0.06, 0.42, 0.15, 0.13, 0.12);
  const tongue = new THREE.Group();
  tongue.position.set(0, 0.03, 0.5);
  blob(tongue, pink, 0, -0.13, 0.02, 0.1, 0.17, 0.05);
  head.add(tongue);
  const cheeks = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.13, 0.24, 0.42);
    blob(g, pale, s * 0.03, -0.05, 0.03, 0.2, 0.19, 0.2);
    head.add(g);
    return g;
  });
  blob(head, black, 0, 0.35, 0.63, 0.12, 0.085, 0.08);
  blob(head, white, -0.035, 0.385, 0.7, 0.025, 0.014, 0.01);
  const open = new THREE.Group(), shut = new THREE.Group();
  const line = new THREE.TorusGeometry(0.085, 0.022, 8, 14, Math.PI);
  for (const s of [-1, 1]) {
    blob(open, black, s * 0.23, 0.47, 0.42, 0.085, 0.1, 0.06);
    blob(open, white, s * 0.23 + 0.03, 0.51, 0.475, 0.028, 0.03, 0.015);
    const lid = new THREE.Mesh(line, black);
    lid.position.set(s * 0.23, 0.44, 0.47);
    lid.rotation.set(-0.15, s * 0.35, 0);
    shut.add(lid);
  }
  head.add(open, shut);
  const brows = [-1, 1].map((s) => { const b = blob(head, ear, s * 0.23, 0.63, 0.4, 0.085, 0.028, 0.04); b.rotation.z = -s * 0.25; return b; });
  const ears = [-1, 1].map((s) => {
    const g = new THREE.Group();
    g.position.set(s * 0.43, 0.62, -0.02);
    blob(g, ear, s * 0.07, -0.34, 0.03, 0.16, 0.4, 0.23);
    head.add(g);
    return g;
  });

  const spots: { mesh: THREE.Mesh; size: THREE.Vector3; gone: number }[] = [];
  const dirty = (on: THREE.Object3D, x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, r: number, gone: number) => {
    const m = blob(on, muck, cx + x * rx, cy + y * ry, cz + z * rz, r, r * 0.85, r * 0.45);
    m.lookAt(m.position.clone().add(new THREE.Vector3(x / rx, y / ry, z / rz)));
    spots.push({ mesh: m, size: m.scale.clone(), gone });
  };
  const around: [number, number, number, number][] = [[-0.75, 0.2, 0.62, 0.17], [0.7, -0.25, 0.66, 0.2], [-0.35, -0.55, 0.75, 0.16], [0.25, 0.4, 0.88, 0.13], [0.85, 0.4, 0.33, 0.16], [-0.93, -0.25, 0.27, 0.18]];
  around.forEach(([x, y, z, r], i) => dirty(belly, x, y, z, 0, 0, 0, 0.69, 0.64, 0.66, r, 0.25 + i * 0.12));
  const upper: [number, number, number, number][] = [[-0.4, 0.8, 0.45, 0.16], [0.55, 0.62, 0.55, 0.13], [0.1, 0.96, 0.25, 0.12], [-0.86, 0.1, 0.5, 0.1], [0.8, -0.2, 0.56, 0.11]];
  upper.forEach(([x, y, z, r], i) => dirty(head, x, y, z, 0, 0.36, 0, 0.57, 0.51, 0.51, r, 0.2 + i * 0.15));

  const roll = new Spring(520, 17), hips = new Spring(300, 11), jowl = new Spring(330, 9), flop = new Spring(230, 7), wobble = new Spring(260, 7);
  let phase = 0, idle = 0;

  return {
    root,
    paint(color: string) { muck.color.set(color); },
    /** wet: 1 soaked, 0 dry. pull: where the finger is in its stroke, -1 to 1. */
    move(dt: number, pull: number, power: number, wet: number, daze: number) {
      idle += dt;
      phase += dt * 32;
      const own = Math.sin(phase) * power * 0.38;
      const was = roll.x;
      roll.to(pull * (0.3 + power * 0.4) + own, dt);
      const speed = dt > 0 ? (roll.x - was) / dt : 0;
      hips.to(roll.x * 0.85, dt);
      jowl.to(Math.max(-1, Math.min(1, -speed * 0.16)), dt);
      flop.to(Math.max(-1.6, Math.min(1.6, -speed * 0.2)), dt);
      wobble.to(Math.abs(speed) * 0.02, dt);
      const breath = Math.sin(idle * 2.6) * 0.015;
      head.rotation.set(Math.sin(idle * 1.3) * 0.03 + power * 0.12, roll.x * 0.55 + Math.sin(idle * 7) * daze * 0.15, roll.x + Math.sin(idle * 5) * daze * 0.16);
      body.rotation.set(0, hips.x * 0.4, -hips.x * 0.42);
      body.position.x = -hips.x * 0.09;
      root.position.x = 0;
      belly.scale.set(1 + breath + wobble.x * 0.5, 1 - breath - wobble.x * 0.35, 1 + breath);
      belly.position.x = jowl.x * 0.08;
      cheeks.forEach((c, i) => {
        const s = i ? 1 : -1;
        c.position.x = s * 0.13 + jowl.x * 0.07;
        c.scale.set(1 + Math.max(0, jowl.x * s) * 0.45, 1 - Math.abs(jowl.x) * 0.2, 1);
        c.rotation.z = jowl.x * 0.3;
      });
      ears.forEach((e, i) => {
        const s = i ? 1 : -1;
        e.rotation.z = s * (0.12 + Math.min(1.5, Math.abs(flop.x) * 0.9)) + flop.x * 0.55;
        e.rotation.x = -Math.abs(flop.x) * 0.25;
      });
      tongue.rotation.z = jowl.x * 1.3;
      tongue.scale.y = 1 + Math.abs(jowl.x) * 0.5;
      const busy = power > 0.24 || Math.abs(speed) > 5;
      open.visible = !busy && (idle % 3.4 > 0.13);
      shut.visible = !open.visible;
      mouth.scale.y = 0.1 + power * 0.07;
      brows.forEach((b) => { b.position.y = busy ? 0.58 : 0.64; });
      tail.rotation.z = Math.sin(idle * (busy ? 26 : 9)) * 0.55;
      tag.position.x = jowl.x * 0.12;
      fur.color.lerpColors(CLEAN, WET, wet);
      pale.color.lerpColors(LIGHT, LIGHT_WET, wet);
      for (const p of spots) {
        const k = Math.max(0.001, Math.min(1, (wet - 1 + p.gone + 0.25) / 0.25));
        p.mesh.scale.copy(p.size).multiplyScalar(k);
      }
    },
  };
}
export type Dog = ReturnType<typeof makeDog>;
