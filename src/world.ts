import * as THREE from 'three';
import { blob, makeDog, phong } from './dog.ts';
import { makeDecor, themeOf } from './decor.ts';
import { BACK, DOG, W, besideDog, land, stain, throwDrop, type Dirt, type Side, type Thing, type Things } from './room.ts';
import type { Muck } from './rounds.ts';
import type { Bit, Run } from './run.ts';
import { makeParlor } from './parlor.ts';
import { makeTrack } from './track.ts';
import { dogOf, muckOf, roomItemOf, type Look } from './shop.ts';

const COLORS: Record<Muck, [string, string, string]> = {
  mud: ['#6B4226', '#8A5A33', '#543018'],
  berry: ['#C2185B', '#E0407F', '#96104A'],
  paint: ['#1E6FE0', '#3F92F5', '#1553B5'],
  slime: ['#5DBB2A', '#83D94B', '#3E941A'],
};
const PARTY = ['#FF2E88', '#FFC400', '#22C55E', '#1E8BFF', '#8B3DFF', '#FF7A1A', '#19D3DA'].map((c) => new THREE.Color(c));
const SPLATS = 420, DROPS = 170, LENS = 7;

function splatShape(seed: number, drip: boolean) {
  let n = seed;
  const rand = () => (n = (n * 16807) % 2147483647) / 2147483647;
  // Round lobes on short necks read as a splash; sharp points read as stars.
  const outline: THREE.Vector2[] = [];
  const lobes = Array.from({ length: 9 }, (_, i) => ({ a: ((i + rand() * 0.7) / 9) * Math.PI * 2, r: 0.12 + rand() * 0.42, w: 0.13 + rand() * 0.1 }));
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    let r = 0.8;
    for (const l of lobes) {
      const off = Math.atan2(Math.sin(a - l.a), Math.cos(a - l.a)) / l.w;
      r += l.r / (1 + off * off * off * off);
    }
    outline.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
  }
  const shapes = [new THREE.Shape(outline)];
  for (let i = 0; i < 4; i++) {
    const a = rand() * 7, d = 1.45 + rand() * 0.45;
    shapes.push(new THREE.Shape().absarc(Math.cos(a) * d, Math.sin(a) * d, 0.07 + rand() * 0.11, 0, Math.PI * 2));
  }
  if (drip) for (const [x, l, w] of [[-0.3, 2, 0.11], [0.32, 2.7, 0.13]]) {
    const s = new THREE.Shape();
    s.moveTo(x - w, 0); s.lineTo(x - w * 0.7, -l); s.absarc(x, -l, w, Math.PI, 0); s.lineTo(x + w, 0);
    shapes.push(s);
  }
  return new THREE.ShapeGeometry(shapes, 5);
}

const FACING: Record<Side, THREE.Quaternion> = {
  back: new THREE.Quaternion(),
  left: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)),
  right: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0)),
  floor: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)),
};

function makeCake() {
  const g = new THREE.Group();
  const wood = phong('#C98F5A'), cream = phong('#FFF3E4', 30), pinkish = phong('#FF9DB5', 40), red = phong('#E8384F', 90, '#ffffff');
  const cyl = (mat: THREE.Material, r: number, h: number, y: number, top = r) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(top, r, h, 32), mat);
    m.position.y = y;
    g.add(m);
  };
  cyl(wood, 0.36, 0.06, 0.93);
  cyl(wood, 0.05, 0.9, 0.45);
  cyl(wood, 0.24, 0.05, 0.03, 0.18);
  cyl(phong('#DDEAF5', 60, '#ffffff'), 0.32, 0.03, 0.98);
  cyl(cream, 0.27, 0.24, 1.11);
  cyl(pinkish, 0.28, 0.06, 1.24);
  cyl(cream, 0.18, 0.18, 1.36);
  cyl(pinkish, 0.19, 0.05, 1.46);
  for (let i = 0; i < 8; i++) blob(g, pinkish, Math.cos(i * 0.785) * 0.26, 1.2, Math.sin(i * 0.785) * 0.26, 0.06, 0.08, 0.06);
  blob(g, red, 0, 1.53, 0, 0.07);
  return g;
}

function makeCat() {
  const g = new THREE.Group(), cat = new THREE.Group();
  const gray = phong('#8C93A8'), dark = phong('#626A82'), pink = phong('#F58CA0'), black = phong('#22202A', 70, '#888888');
  blob(g, phong('#B79CF0'), 0, 0.08, 0, 0.42, 0.1, 0.36);
  g.add(cat);
  blob(cat, gray, 0, 0.26, 0, 0.31, 0.19, 0.23);
  const head = new THREE.Group();
  head.position.set(-0.1, 0.3, 0.16);
  cat.add(head);
  blob(head, gray, 0, 0, 0, 0.17, 0.145, 0.14);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 4), dark);
    ear.position.set(s * 0.1, 0.14, 0);
    ear.rotation.z = -s * 0.25;
    head.add(ear);
  }
  blob(head, pink, 0, -0.01, 0.14, 0.022, 0.016, 0.015);
  const shut = new THREE.Group(), wide = new THREE.Group();
  for (const s of [-1, 1]) {
    const lid = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 6, 10, Math.PI), black);
    lid.position.set(s * 0.07, 0.03, 0.125);
    lid.rotation.z = Math.PI;
    shut.add(lid);
    blob(wide, phong('#D8F24B', 60, '#ffffff'), s * 0.07, 0.035, 0.115, 0.045, 0.05, 0.03);
    blob(wide, black, s * 0.07, 0.035, 0.143, 0.013, 0.036, 0.008);
  }
  wide.visible = false;
  head.add(shut, wide);
  const tail = blob(cat, dark, 0.2, 0.19, 0.2, 0.2, 0.06, 0.06);
  tail.rotation.y = 0.5;
  return { g, cat, head, shut, wide };
}

type Drop = { from: THREE.Vector3; to: THREE.Vector3; t: number; time: number; size: number; on: Side | Thing | 'glass'; tint?: THREE.Color };
export type Events = { onLand: (on: Side | Thing | 'glass', big: boolean) => void; onClean: (station: number, taps: number) => void };
export type Place = 'room' | 'yard' | 'salon';

export function makeWorld(events: Events) {
  const all = new THREE.Group(), root = new THREE.Group(), yard = new THREE.Group(), camera = new THREE.PerspectiveCamera(60, 0.5, 0.6, 20);
  const dog = makeDog();
  all.add(root, yard, dog.root, new THREE.HemisphereLight('#ffffff', '#cfc4bb', 2.1));
  const sun = new THREE.DirectionalLight('#fff4e2', 1.7);
  sun.position.set(1.6, 5, 4.5);
  all.add(sun);
  yard.visible = false;
  const track = makeTrack(yard), parlor = makeParlor(makeCat(), events.onClean);
  all.add(parlor.root);

  const decor = makeDecor(root);
  const shade = (x: number, z: number, r: number, parent: THREE.Object3D = root) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: '#1B2550', transparent: true, opacity: 0.25, depthWrite: false }));
    m.scale.set(r, r * 0.75, 1);
    m.position.set(x, 0.03, z);
    m.quaternion.copy(FACING.floor);
    m.renderOrder = 3;
    parent.add(m);
    return m;
  };
  const dogShade = shade(0, 0.1, 0.8, all);

  const cake = makeCake(), cat = makeCat();
  shade(0, 0, 0.34, cake); shade(0, 0, 0.46, cat.g);
  root.add(cake, cat.g);
  const muckMat = phong('#ffffff', 90, '#776655');
  const crusts: Record<Thing, THREE.Mesh[]> = { cake: [], cat: [] };
  let n = 77;
  const fixed = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26; i++) {
    const a = fixed() * Math.PI - 0.2, tier = i % 3 === 0;
    const m = blob(cake, muckMat, Math.cos(a) * (tier ? 0.18 : 0.27), tier ? 1.32 + fixed() * 0.2 : 1.02 + fixed() * 0.24, Math.sin(a) * (tier ? 0.18 : 0.27), 0.05 + fixed() * 0.06, 0.05 + fixed() * 0.05, 0.05);
    crusts.cake.push(m);
  }
  for (let i = 0; i < 9; i++) {
    const a = fixed() * Math.PI;
    crusts.cat.push(blob(cat.cat, muckMat, Math.cos(a) * 0.24, 0.3 + fixed() * 0.1, Math.sin(a) * 0.17, 0.05, 0.035, 0.04));
  }

  // Splats lie a hair apart in the order they land, so newer ones always cover older ones.
  const inkMat = new THREE.MeshBasicMaterial({ color: '#ffffff', depthWrite: false, side: THREE.DoubleSide });
  const shapes = [splatShape(3, false), splatShape(91, false), splatShape(417, true)];
  const inks = shapes.map((g) => {
    const m = new THREE.InstancedMesh(g, inkMat, SPLATS);
    m.frustumCulled = false;
    m.renderOrder = 1;
    m.setColorAt(0, new THREE.Color());
    root.add(m);
    return m;
  });
  const used = [0, 0, 0];
  let order = 0;
  const growing: { ink: number; i: number; at: THREE.Vector3; q: THREE.Quaternion; r: number; age: number }[] = [];
  const flyer = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), phong('#ffffff', 90, '#998877'), DROPS);
  flyer.frustumCulled = false;
  flyer.setColorAt(0, new THREE.Color());
  root.add(flyer);
  const drops: Drop[] = [];

  camera.position.set(0, 2.35, 6.3);
  // Otherwise the canvas changes the shape first on a resize and fit() never hears of it.
  Object.assign(camera, { manual: true });
  all.add(camera);
  const lensMat = new THREE.MeshBasicMaterial({ color: '#6B4226', transparent: true, opacity: 0.93, depthTest: false, depthWrite: false });
  const lens = Array.from({ length: LENS }, () => {
    const m = new THREE.Mesh(shapes[0], lensMat);
    m.renderOrder = 9;
    m.visible = false;
    camera.add(m);
    return { m, age: 9, r: 0, x: 0, y: 0 };
  });

  const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
  let palette = COLORS.mud.map((c) => new THREE.Color(c));
  let dirt: Dirt, things: Things = {};
  const hits: Record<Thing, number> = { cake: 0, cat: 0 };
  const jolt: Record<Thing, number> = { cake: 0, cat: 0 };
  let slow = 0, kick = 0, leaving = -1, awake = false, clock = 0, aspect = 0.5, raised = 0;

  let place: Place = 'room', rest = 0;
  const go = (to: Place) => {
    place = to;
    root.visible = to === 'room'; yard.visible = to === 'yard'; parlor.root.visible = to === 'salon';
    dog.stand();
    dog.root.visible = dogShade.visible = to !== 'salon';
    dogShade.position.set(0, 0.03, 0.1); dogShade.scale.set(0.8, 0.6, 1);
    lens.forEach((l) => { l.age = 9; l.m.visible = false; });
    api.fit(aspect);
  };

  const splat = (on: Side, at: THREE.Vector3, r: number, tint?: THREE.Color) => {
    const wall = on !== 'floor';
    const k = r > 0.15 && wall && Math.random() < 0.5 ? 2 : Math.random() < 0.5 ? 0 : 1;
    const i = used[k]++ % SPLATS;
    const lift = 0.004 + (order++ % 4000) * 0.000004;
    const spot = at.clone();
    if (on === 'back') spot.z = BACK + lift; else if (on === 'floor') spot.y = lift; else spot.x = on === 'left' ? -W + lift : W - lift;
    const turn = new THREE.Quaternion().setFromAxisAngle(up, k === 2 ? 0 : Math.random() * 6.3);
    growing.push({ ink: k, i, at: spot, q: FACING[on].clone().multiply(turn), r, age: 0 });
    inks[k].setColorAt(i, tint ?? palette[Math.floor(Math.random() * palette.length)]);
    inks[k].instanceColor!.needsUpdate = true;
    inks[k].count = Math.min(SPLATS, used[k]);
    mat.compose(spot, q, sc.setScalar(0.0001));
    inks[k].setMatrixAt(i, mat);
  };

  const smear = () => {
    const l = lens.find((v) => v.age > 5);
    if (!l) return;
    const h = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    l.age = 0; l.r = h * (0.05 + Math.random() * 0.06);
    l.x = (Math.random() * 1.7 - 0.85) * h * aspect; l.y = (Math.random() * 1.3 - 0.6) * h;
    l.m.rotation.z = Math.random() * 6;
  };

  const settle = (d: Drop) => {
    events.onLand(d.on, d.size > 0.075);
    if (d.on === 'glass') { if (Math.random() < 0.13) smear(); return; }
    if (d.on === 'cake' || d.on === 'cat') {
      const list = crusts[d.on], i = hits[d.on]++;
      if (i < list.length) list[i].visible = true;
      jolt[d.on] = 1;
      return;
    }
    let r = d.size * 2.6;
    if (d.on === 'back') r = besideDog(d.to.x, d.to.y, r);
    splat(d.on, d.to, r, d.tint);
    stain(dirt, d.on, d.to, r);
  };

  const api = {
    root: all, camera, dog, hits,
    get dirt() { return dirt; },
    get place() { return place; },
    begin(fresh: Dirt, next: Things, muck: Muck, n: number, look: Look) {
      go('room');
      const mine = muckOf(look), room = roomItemOf(look), colors = mine.price ? mine.colors : COLORS[muck];
      decor.dress(room.theme ?? themeOf(n, muck), room.prop);
      decor.clear((next.cake?.x ?? 0) < 0, (next.cat?.x ?? 0) < 0, (next.cat?.x ?? 0) > 0, (next.cake?.x ?? 0) > 0);
      dirt = fresh; things = next;
      palette = colors.map((c) => new THREE.Color(c));
      dog.paint(colors);
      dog.wear(dogOf(look));
      lensMat.color.set(colors[0]);
      muckMat.color.set(colors[0]);
      drops.length = 0; growing.length = 0; order = 0;
      used.fill(0);
      inks.forEach((i) => { i.count = 0; });
      hits.cake = hits.cat = 0;
      Object.values(crusts).flat().forEach((m) => { m.visible = false; });
      cake.visible = !!next.cake; cat.g.visible = !!next.cat;
      if (next.cake) cake.position.set(next.cake.x, 0, next.cake.z);
      if (next.cat) { cat.g.position.set(next.cat.x, 0, next.cat.z); cat.g.rotation.y = next.cat.x > 0 ? -0.35 : 0.35; }
      api.wake(false);
      slow = 0; leaving = -1;
      dog.root.position.set(0, 0, 0); dog.root.rotation.y = 0;
      dogShade.visible = true;
    },
    wake(on: boolean) { awake = on; cat.shut.visible = !on; cat.wide.visible = on; if (on) jolt.cat = 1.6; },
    leave() { if (leaving < 0) leaving = 0; },
    startRun(muck: Muck, look: Look) {
      const mine = muckOf(look), colors = mine.price ? mine.colors : COLORS[muck];
      raised = 0; rest = 0;
      go('yard');
      dog.paint(colors); dog.wear(dogOf(look));
      track.begin(colors);
    },
    openSalon() { parlor.enter(); go('salon'); },
    syncSalon: parlor.sync,
    tending(dt: number) { parlor.update(dt); },
    /** The station under a point of the picture, -1 to 1 both ways; -1 when there is none. */
    stationAt: (x: number, y: number) => parlor.under(x, y, camera),
    scrub: parlor.scrub, party: parlor.party,
    above: (i: number) => parlor.above(i, camera),
    splash(hit: 'mud' | 'bone' | 'bump' | 'wash', r: Run) { track.splash(hit, r.x, r.y); if (hit === 'bump' || hit === 'wash') kick = 0.6; },
    running(dt: number, r: Run, bits: Bit[]) {
      clock += dt;
      track.update(dt, r, bits);
      dog.gallop(dt, r.over ? 0 : r.fast * (r.trip > 0 ? 0.4 : 1), r.x, r.y, r.lane * 0.95 - r.x, r.trip, 0.1 + r.mud * 0.009);
      dogShade.position.set(r.x, 0.03, 0.05);
      const k = 1 - Math.min(0.5, r.y * 0.5);
      dogShade.scale.set(0.5 * k, 0.42 * k, 1);
      kick *= Math.exp(-dt * 6);
      camera.position.set(r.x * 0.55 + Math.sin(clock * 55) * 0.05 * kick, 4.5 + r.y * 0.1, 4.7);
      // The card takes the lower half at the end, so the dog moves up into view.
      rest += ((r.over ? 1 : 0) - rest) * (1 - Math.exp(-dt * 5));
      camera.lookAt(r.x * 0.45, 0.75 - rest * 3.4, -4.2);
    },
    /** Brings the dog back for a few more seconds of the same room. */
    stay() { leaving = -1; dog.root.position.set(0, 0, 0); dogShade.visible = true; },
    /** Moves the picture up, so the dog stands clear of a sheet over the lower part. */
    lift(share: number) { raised = share; api.fit(aspect); },
    /** `bright` is the share of drops that come out as party paint instead of mud. */
    spray(count: number, aimX: number, aimY: number, big: boolean, bright = 0) {
      for (let i = 0; i < count && drops.length < DROPS; i++) {
        const d = throwDrop(aimX, aimY, Math.random), hit = land(d, things);
        if (!hit) continue;
        const from = new THREE.Vector3(d.x, d.y, d.z).multiplyScalar(0.62).add(new THREE.Vector3(DOG.x, DOG.y, DOG.z));
        const size = big ? 0.065 + Math.random() * 0.062 : 0.031 + Math.random() * 0.046;
        drops.push({ from, to: new THREE.Vector3(hit.x, hit.y, hit.z), t: 0, time: 0.16 + hit.far * 0.13 * (0.8 + Math.random() * 0.5), size, on: hit.on, tint: Math.random() < bright ? PARTY[Math.floor(Math.random() * PARTY.length)] : undefined });
      }
    },
    mega() { slow = 0.85; kick = 1; decor.burst(90); },
    cheer() { decor.burst(220); },
    fit(a: number) {
      aspect = a;
      camera.far = place === 'yard' ? 70 : 20;
      if (place === 'salon') {
        camera.position.set(0, 4.3, 7.6);
        camera.lookAt(0, 0.75, -0.6);
        camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(0.245 / a, 0.5)));
        camera.aspect = a;
        camera.setViewOffset(a, 1, 0, raised, a, 1);
        camera.updateProjectionMatrix();
        return;
      }
      if (place === 'yard') {
        camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(0.35 / a, 0.5)));
        camera.aspect = a;
        camera.clearViewOffset();
        camera.updateProjectionMatrix();
        return;
      }
      // The side walls must stay in the picture on any phone, so the width decides the view.
      const half = Math.max((W * 0.98) / (6.3 - 0.35), 0.52 * a);
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(half / a));
      camera.aspect = a;
      if (raised) camera.setViewOffset(a, 1, 0, raised, a, 1); else camera.clearViewOffset();
      camera.updateProjectionMatrix();
    },
    update(real: number, pull: number, power: number, wet: number, daze: number) {
      slow = Math.max(0, slow - real);
      const dt = real * (slow > 0.12 ? 0.13 : slow > 0 ? 0.5 : 1);
      clock += dt;
      if (leaving < 0) for (let left = dt; left > 0; left -= 0.008) dog.move(Math.min(left, 0.008), pull, slow > 0 ? 1.5 : power, wet, daze);
      else {
        leaving += real;
        dog.move(real, 0, 0, wet, 0);
        const t = Math.max(0, leaving - 0.35), hop = Math.abs(Math.sin(t * 7)) * 0.35;
        dog.root.position.set(t * t * 0.9, hop, t * 3.6);
        dogShade.visible = t < 0.02;
        dog.root.visible = dog.root.position.z < 5.2;
      }
      if (leaving < 0) dog.root.visible = true;

      decor.update(real, dt, power);
      let shown = 0;
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.t += dt / d.time;
        if (d.t >= 1) { drops.splice(i, 1); settle(d); }
      }
      for (const d of drops) {
        p.lerpVectors(d.from, d.to, d.t);
        p.y += Math.sin(d.t * Math.PI) * 0.12;
        q.setFromUnitVectors(up, sc.subVectors(d.to, d.from).normalize());
        mat.compose(p, q, sc.set(d.size * 0.8, d.size * 0.8, d.size * 1.5));
        flyer.setMatrixAt(shown, mat);
        flyer.setColorAt(shown, d.tint ?? palette[shown % palette.length]);
        shown++;
      }
      flyer.count = shown;
      flyer.instanceMatrix.needsUpdate = true;
      flyer.instanceColor!.needsUpdate = true;

      for (let i = growing.length - 1; i >= 0; i--) {
        const g = growing[i];
        g.age += real / 0.13;
        const k = Math.min(1, g.age), pop = g.r * (1 + 0.35 * Math.sin(k * Math.PI)) * (0.35 + 0.65 * k);
        mat.compose(g.at, g.q, sc.setScalar(pop));
        inks[g.ink].setMatrixAt(g.i, mat);
        inks[g.ink].instanceMatrix.needsUpdate = true;
        if (k >= 1) growing.splice(i, 1);
      }
      for (const l of lens) {
        l.age += real;
        l.m.visible = l.age < 3.2;
        if (!l.m.visible) continue;
        const pop = Math.min(1, l.age / 0.09), away = Math.max(0, l.age - 1.9) / 1.3;
        l.m.position.set(l.x, l.y - l.age * l.age * 0.018 * camera.fov / 60, -1);
        l.m.scale.set(l.r * pop * (1 - away), l.r * pop * (1 + l.age * 0.25) * (1 - away), 1);
      }
      jolt.cake *= Math.exp(-real * 7); jolt.cat *= Math.exp(-real * 5);
      cake.rotation.z = Math.sin(clock * 38) * 0.06 * jolt.cake;
      const puff = awake ? 1.12 : 1;
      cat.cat.scale.set(puff, puff * (1 + (awake ? 0.12 : Math.sin(clock * 2) * 0.03)), puff);
      cat.cat.position.y = jolt.cat * 0.14;
      cat.head.position.y = awake ? 0.42 : 0.3;
      kick *= Math.exp(-real * 2.6);
      camera.position.set(Math.sin(clock * 60) * 0.02 * kick, 2.35 - kick * 0.12, 6.3 - kick * 1.15);
      camera.lookAt(0, 1.72 + kick * 0.1, 0);
    },
  };
  return api;
}
export type World = ReturnType<typeof makeWorld>;
