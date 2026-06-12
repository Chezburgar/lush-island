import * as THREE from 'three';
import { heightAt, WATER_LEVEL, HALF } from './world.js';

function mesh(geo, color, rough = 0.85) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: rough }));
  m.castShadow = m.receiveShadow = true;
  return m;
}

function box(w, h, d, color, rough = 0.85) {
  return mesh(new THREE.BoxGeometry(w, h, d), color, rough);
}

function cyl(r, h, color, seg = 12, rough = 0.85) {
  return mesh(new THREE.CylinderGeometry(r * 0.85, r, h, seg), color, rough);
}

function roof(w, d, color, peak = 2.4) {
  const g = new THREE.ConeGeometry(Math.max(w, d) * 0.72, peak, 4);
  const r = mesh(g, color, 0.9);
  r.rotation.y = Math.PI / 4;
  r.position.y = peak * 0.5;
  return r;
}

function atGround(scene, x, z, fn, rotY = 0) {
  const y = heightAt(x, z);
  if (y < WATER_LEVEL + 0.4) return null;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  fn(g);
  scene.add(g);
  return g;
}

function cottage(g, color = 0xd4b896, roofColor = 0x8b3a2a) {
  const w = 5.5, h = 3.2, d = 4.5;
  const walls = box(w, h, d, color);
  walls.position.y = h / 2;
  g.add(walls);
  const r = roof(w, d, roofColor);
  r.position.y = h;
  g.add(r);
  const door = box(1.1, 2, 0.15, 0x4a2810, 0.95);
  door.position.set(0, 1, d / 2 + 0.05);
  g.add(door);
  const winL = box(0.9, 0.9, 0.12, 0x88ccee, 0.3);
  winL.position.set(w * 0.28, h * 0.65, d / 2 + 0.05);
  g.add(winL);
  const winR = box(0.9, 0.9, 0.12, 0x88ccee, 0.3);
  winR.position.set(-w * 0.28, h * 0.65, d / 2 + 0.05);
  g.add(winR);
  const chim = cyl(0.35, 1.8, 0x6a5040, 8);
  chim.position.set(w * 0.3, h + 0.9, -d * 0.2);
  g.add(chim);
}

function barn(g) {
  const w = 10, h = 5, d = 7;
  const body = box(w, h, d, 0x8b2020);
  body.position.y = h / 2;
  g.add(body);
  const r = roof(w + 1, d + 1, 0x5a1818, 3.5);
  r.position.y = h;
  g.add(r);
  const door = box(3.5, 3.8, 0.2, 0x3a1008);
  door.position.set(0, 1.9, d / 2 + 0.08);
  g.add(door);
  for (let i = -1; i <= 1; i += 2) {
    const silo = cyl(1.2, 6, 0xcccccc, 10);
    silo.position.set(i * 4.5, 3, -d * 0.35);
    g.add(silo);
  }
}

function lighthouse(g) {
  const base = cyl(2.8, 2, 0x888888, 12);
  base.position.y = 1;
  g.add(base);
  for (let i = 0; i < 8; i++) {
    const stripe = cyl(2.2 - i * 0.08, 2.2, i % 2 ? 0xf5f0e8 : 0xc41e3a, 12);
    stripe.position.y = 2.2 + i * 2.1;
    g.add(stripe);
  }
  const top = cyl(1.4, 1.5, 0x333333, 12);
  top.position.y = 19.5;
  g.add(top);
  const lamp = mesh(new THREE.SphereGeometry(1.1, 10, 8), 0xffffaa, 0.2);
  lamp.position.y = 21.2;
  g.add(lamp);
  const light = new THREE.PointLight(0xffeeaa, 2.5, 45);
  light.position.y = 21.2;
  g.add(light);
}

function windmill(g) {
  const tower = cyl(2.2, 8, 0xf0e8d8, 8);
  tower.position.y = 4;
  g.add(tower);
  const cap = cyl(2.6, 1.2, 0x5a4030, 8);
  cap.position.y = 8.6;
  g.add(cap);
  const hub = mesh(new THREE.SphereGeometry(0.5, 8, 6), 0x444444);
  hub.position.set(0, 9.2, 1.8);
  g.add(hub);
  for (let i = 0; i < 4; i++) {
    const blade = box(0.25, 5.5, 0.08, 0xf5f5f0, 0.9);
    blade.position.set(0, 9.2, 1.8);
    blade.geometry.translate(0, 2.75, 0);
    const arm = new THREE.Group();
    arm.add(blade);
    arm.rotation.z = (i / 4) * Math.PI * 2;
    g.add(arm);
  }
}

function temple(g) {
  const base = box(12, 1.2, 10, 0xc8b898, 0.95);
  base.position.y = 0.6;
  g.add(base);
  for (const ox of [-4.5, 4.5]) {
    const colFront = cyl(0.55, 5.5, 0xe8e0d0, 10);
    colFront.position.set(ox, 3.5, 3.5);
    g.add(colFront);
    const colBack = cyl(0.55, 5.5, 0xe8e0d0, 10);
    colBack.position.set(ox, 3.5, -3.5);
    g.add(colBack);
  }
  const ped = box(11, 0.8, 9, 0xb8a888);
  ped.position.y = 6.2;
  g.add(ped);
  const r = roof(11, 9, 0x6a5040, 2.8);
  r.position.y = 6.6;
  g.add(r);
  const steps = box(14, 0.5, 4, 0xaaa090);
  steps.position.set(0, 0.25, 5.5);
  g.add(steps);
}

function warehouse(g) {
  const body = box(14, 5, 8, 0x8a8078);
  body.position.y = 2.5;
  g.add(body);
  const r = roof(15, 9, 0x5a5048, 2.2);
  r.position.y = 5;
  g.add(r);
  for (const ox of [-4, 0, 4]) {
    const door = box(2.5, 3.2, 0.15, 0x4a4038);
    door.position.set(ox, 1.6, 4.08);
    g.add(door);
  }
  for (let i = -5; i <= 5; i += 2.5) {
    const crate = box(1.2, 1.2, 1.2, 0x7a5830);
    crate.position.set(i, 0.6, 5.5);
    g.add(crate);
  }
}

function smithy(g) {
  const shop = box(7, 3.5, 5, 0x6a5850);
  shop.position.y = 1.75;
  g.add(shop);
  const r = roof(8, 6, 0x3a2820, 2.8);
  r.position.y = 3.5;
  g.add(r);
  const chimney = cyl(0.5, 2.5, 0x444444, 8);
  chimney.position.set(2.5, 4.5, -1);
  g.add(chimney);
  const anvil = box(0.8, 0.5, 0.5, 0x333333, 0.4);
  anvil.position.set(-1.5, 0.25, 2.5);
  g.add(anvil);
  const forge = box(1.5, 1.2, 1.2, 0x222222);
  forge.position.set(1, 0.6, 2.2);
  g.add(forge);
  const glow = new THREE.PointLight(0xff6622, 1.2, 12);
  glow.position.set(1, 1.2, 2.2);
  g.add(glow);
}

function schoolhouse(g) {
  const body = box(8, 3.8, 6, 0xe8e0d8);
  body.position.y = 1.9;
  g.add(body);
  const r = roof(9, 7, 0x6a3020, 3);
  r.position.y = 3.8;
  g.add(r);
  const bell = cyl(0.35, 0.6, 0xccaa44, 8);
  bell.position.set(0, 5.5, 0);
  g.add(bell);
  for (const ox of [-2.5, 2.5]) {
    const win = box(1, 1, 0.1, 0x88ccee, 0.3);
    win.position.set(ox, 2.5, 3.05);
    g.add(win);
  }
}

function fishShack(g) {
  const shack = box(5, 2.5, 4, 0x9a8878);
  shack.position.y = 1.25;
  g.add(shack);
  const r = roof(5.5, 4.5, 0x4a5848, 1.8);
  r.position.y = 2.5;
  g.add(r);
  const net = box(3, 0.05, 2, 0xccccaa, 0.9);
  net.position.set(0, 0.15, 3);
  g.add(net);
  for (let i = 0; i < 3; i++) {
    const fish = box(0.6, 0.15, 0.25, 0xc0a080);
    fish.position.set(-1 + i * 0.8, 0.9, 2.3);
    g.add(fish);
  }
}

function guardhouse(g) {
  const body = box(5, 3, 4, 0x7a7068);
  body.position.y = 1.5;
  g.add(body);
  const r = roof(5.5, 4.5, 0x4a4038, 2);
  r.position.y = 3;
  g.add(r);
  const gate = box(3, 2.5, 0.2, 0x5a4838);
  gate.position.set(0, 1.25, 2.1);
  g.add(gate);
  for (const ox of [-1.8, 1.8]) {
    const post = cyl(0.15, 3.5, 0x5a4030, 6);
    post.position.set(ox, 1.75, 2.5);
    g.add(post);
  }
}

function workshop(g) {
  const body = box(6, 3, 5, 0x8a7868);
  body.position.y = 1.5;
  g.add(body);
  const r = roof(7, 6, 0x5a4030, 2.5);
  r.position.y = 3;
  g.add(r);
  const bench = box(4, 0.8, 1.2, 0x6a5038);
  bench.position.set(0, 0.4, 2.8);
  g.add(bench);
  const logs = cyl(0.35, 3, 0x5a4028, 8);
  logs.rotation.z = Math.PI / 2;
  logs.position.set(-1, 0.35, 3.5);
  g.add(logs);
}

function inn(g) {
  tavern(g);
  const rooms = box(6, 3.5, 5, 0x8a7058);
  rooms.position.set(7, 1.75, 0);
  g.add(rooms);
  const rr = roof(7, 6, 0x4a2818, 2.5);
  rr.position.set(7, 3.5, 0);
  g.add(rr);
}

function well(g) {
  const base = cyl(1.2, 0.8, 0x888888, 10);
  base.position.y = 0.4;
  g.add(base);
  const roofPostL = cyl(0.1, 2.8, 0x5a4030, 6);
  roofPostL.position.set(-1, 1.4, 0);
  g.add(roofPostL);
  const roofPostR = cyl(0.1, 2.8, 0x5a4030, 6);
  roofPostR.position.set(1, 1.4, 0);
  g.add(roofPostR);
  const beam = box(2.4, 0.12, 0.12, 0x5a4030);
  beam.position.y = 2.8;
  g.add(beam);
  const bucket = cyl(0.25, 0.5, 0x6a5030, 8);
  bucket.position.set(0, 2.2, 0);
  g.add(bucket);
}

function storehouse(g) {
  const body = box(6, 4, 5, 0xa89888);
  body.position.y = 2;
  g.add(body);
  const r = roof(7, 6, 0x5a4038, 2.2);
  r.position.y = 4;
  g.add(r);
  for (let i = 0; i < 4; i++) {
    const sack = box(0.8, 1, 0.8, 0xc8b888);
    sack.position.set(-1.5 + i * 1, 0.5, 2.8);
    g.add(sack);
  }
}

function marketStall(g) {
  const post = cyl(0.12, 2.8, 0x5a3818, 6);
  for (const [px, pz] of [[-1.5, -1], [1.5, -1], [-1.5, 1], [1.5, 1]]) {
    const p = post.clone();
    p.position.set(px, 1.4, pz);
    g.add(p);
  }
  const awning = box(3.8, 0.12, 2.8, 0xe85d04);
  awning.position.y = 2.85;
  g.add(awning);
  const counter = box(3.2, 0.9, 1.2, 0x7a5230);
  counter.position.set(0, 0.45, 0.3);
  g.add(counter);
}

function beachBungalow(g) {
  const deck = box(7, 0.25, 5, 0x8a6840);
  deck.position.y = 0.12;
  g.add(deck);
  const hut = box(5, 2.5, 4, 0xf5e6c8);
  hut.position.set(0, 1.5, -0.3);
  g.add(hut);
  const r = roof(6, 5, 0x3a8a5a, 2);
  r.position.set(0, 2.75, -0.3);
  g.add(r);
  const palm = cyl(0.18, 4, 0x6a4828, 6);
  palm.position.set(3.5, 2, 2);
  g.add(palm);
  const leaves = mesh(new THREE.SphereGeometry(1.2, 6, 5), 0x2a7a30);
  leaves.position.set(3.5, 4.5, 2);
  g.add(leaves);
}

function mountainLodge(g) {
  const base = box(8, 3.5, 6, 0x6a5040);
  base.position.y = 1.75;
  g.add(base);
  const upper = box(6, 2.5, 5, 0x7a6050);
  upper.position.set(0, 4.75, 0);
  g.add(upper);
  const r1 = roof(8.5, 6.5, 0x3a2820, 3);
  r1.position.y = 3.5;
  g.add(r1);
  const r2 = roof(6.5, 5.5, 0x4a3028, 2.5);
  r2.position.y = 6;
  g.add(r2);
  const porch = box(4, 0.15, 2.5, 0x5a4030);
  porch.position.set(0, 0.08, 3.8);
  g.add(porch);
}

function dockHouse(g) {
  const house = box(4, 2.8, 3.5, 0xa89070);
  house.position.set(0, 1.4, -1);
  g.add(house);
  const r = roof(4.5, 4, 0x5a3020, 1.8);
  r.position.set(0, 2.8, -1);
  g.add(r);
  for (let i = 0; i < 5; i++) {
    const plank = box(0.45, 0.1, 2.5, 0x6a4828);
    plank.position.set(i * 0.5 - 1, 0.05, 2.5);
    g.add(plank);
  }
  const pile = cyl(0.2, 2.2, 0x4a3018, 6);
  pile.position.set(-1.2, -0.5, 2.5);
  g.add(pile);
}

function chapel(g) {
  const nave = box(5, 4, 8, 0xd8d0c0);
  nave.position.y = 2;
  g.add(nave);
  const steeple = cyl(0.8, 6, 0xe8e0d0, 8);
  steeple.position.set(0, 6, -3);
  g.add(steeple);
  const sr = roof(1.6, 1.6, 0x3a3028, 2);
  sr.position.set(0, 9, -3);
  g.add(sr);
  const nr = roof(5.5, 8.5, 0x5a4030, 2.5);
  nr.position.y = 4;
  g.add(nr);
  const cross = box(0.12, 1.2, 0.12, 0xccaa44);
  cross.position.set(0, 10.2, -3);
  g.add(cross);
}

function observatory(g) {
  const dome = mesh(new THREE.SphereGeometry(2.8, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xf0f0f0, 0.4);
  dome.position.y = 5;
  g.add(dome);
  const base = cyl(3, 4, 0x888888, 12);
  base.position.y = 2;
  g.add(base);
  const scope = cyl(0.25, 3, 0x222222, 8);
  scope.rotation.z = -0.4;
  scope.position.set(0, 6, 1.5);
  g.add(scope);
}

function tavern(g) {
  const body = box(9, 4, 6, 0x7a5840);
  body.position.y = 2;
  g.add(body);
  const r = roof(10, 7, 0x4a2818, 3);
  r.position.y = 4;
  g.add(r);
  const sign = box(2.5, 0.8, 0.12, 0xcc8800);
  sign.position.set(0, 3.2, 3.1);
  g.add(sign);
  for (let i = -3; i <= 3; i += 3) {
    const barrel = cyl(0.45, 0.9, 0x5a3818, 8);
    barrel.position.set(i, 0.45, 3.5);
    g.add(barrel);
  }
}

function pier(g, length = 8) {
  for (let i = 0; i < length; i++) {
    const plank = box(1.8, 0.15, 0.4, 0x6a4828);
    plank.position.set(0, 0.08, i * 0.55);
    g.add(plank);
    if (i % 2 === 0) {
      const pileL = cyl(0.1, 2.5, 0x4a3018, 6);
      pileL.position.set(-0.7, -0.8, i * 0.55);
      g.add(pileL);
      const pileR = cyl(0.1, 2.5, 0x4a3018, 6);
      pileR.position.set(0.7, -0.8, i * 0.55);
      g.add(pileR);
    }
  }
}

const SETTLEMENTS = [
  {
    name: 'Harbor Village',
    x: -220, z: 120, rot: 0.4,
    items: [
      { fn: dockHouse, ox: 0, oz: 0 },
      { fn: cottage, ox: 8, oz: -6, args: [0xc8b090, 0x6a3020] },
      { fn: cottage, ox: -9, oz: -4, args: [0xd0c0a0, 0x7a4020] },
      { fn: tavern, ox: 5, oz: 8 },
      { fn: fishShack, ox: -12, oz: 2 },
      { fn: warehouse, ox: 14, oz: -2 },
      { fn: marketStall, ox: -6, oz: 6 },
      { fn: marketStall, ox: -3, oz: 7 },
      { fn: well, ox: 3, oz: -4 },
      { fn: (g) => pier(g, 10), ox: 2, oz: 4 },
    ],
  },
  {
    name: 'Meadow Hamlet',
    x: -60, z: -90, rot: -0.3,
    items: [
      { fn: windmill, ox: 0, oz: 0 },
      { fn: barn, ox: 14, oz: 2 },
      { fn: cottage, ox: -10, oz: 5 },
      { fn: cottage, ox: -8, oz: -6 },
      { fn: cottage, ox: 6, oz: -8, args: [0xe0d0b0, 0x5a2818] },
      { fn: chapel, ox: 12, oz: -10 },
      { fn: schoolhouse, ox: -14, oz: -2 },
      { fn: storehouse, ox: 8, oz: 6 },
      { fn: well, ox: -4, oz: 0 },
    ],
  },
  {
    name: 'Eastern Outpost',
    x: 260, z: 40, rot: 1.2,
    items: [
      { fn: guardhouse, ox: 0, oz: 0 },
      { fn: cottage, ox: -8, oz: 4 },
      { fn: cottage, ox: 6, oz: -5 },
      { fn: barn, ox: 12, oz: 8 },
      { fn: warehouse, ox: -12, oz: -8 },
      { fn: smithy, ox: 8, oz: 5 },
      { fn: marketStall, ox: -5, oz: -6 },
      { fn: workshop, ox: 4, oz: -10 },
    ],
  },
  {
    name: 'Mountain Refuge',
    x: 140, z: -170, rot: 0.8,
    items: [
      { fn: mountainLodge, ox: 0, oz: 0 },
      { fn: observatory, ox: 12, oz: -4 },
      { fn: cottage, ox: -10, oz: 3, args: [0x8a7868, 0x3a2820] },
      { fn: cottage, ox: -6, oz: -10, args: [0x7a6860, 0x3a2820] },
      { fn: storehouse, ox: -14, oz: -4 },
      { fn: smithy, ox: 8, oz: 4 },
      { fn: workshop, ox: 6, oz: -8 },
    ],
  },
  {
    name: 'Southern Beach',
    x: -80, z: -260, rot: -0.1,
    items: [
      { fn: beachBungalow, ox: 0, oz: 0 },
      { fn: beachBungalow, ox: 9, oz: 3 },
      { fn: beachBungalow, ox: -8, oz: 5 },
      { fn: fishShack, ox: -12, oz: -2 },
      { fn: tavern, ox: 12, oz: 6 },
      { fn: (g) => pier(g, 6), ox: 4, oz: 8 },
      { fn: lighthouse, ox: 18, oz: -12 },
    ],
  },
  {
    name: 'Northern Monastery',
    x: 10, z: 290, rot: 3.14,
    items: [
      { fn: temple, ox: 0, oz: 0 },
      { fn: chapel, ox: -14, oz: 6 },
      { fn: cottage, ox: 14, oz: 5, args: [0xe8e0d0, 0x5a4030] },
      { fn: cottage, ox: 12, oz: -8 },
      { fn: cottage, ox: -10, oz: -8 },
      { fn: storehouse, ox: 16, oz: -2 },
      { fn: marketStall, ox: -10, oz: -5 },
      { fn: well, ox: 5, oz: 8 },
    ],
  },
  {
    name: 'River Market',
    x: -30, z: -20, rot: 0.6,
    items: [
      { fn: marketStall, ox: 0, oz: 0 },
      { fn: marketStall, ox: 4, oz: 1 },
      { fn: marketStall, oz: 3, ox: -3 },
      { fn: marketStall, ox: -5, oz: 4 },
      { fn: tavern, ox: -10, oz: -4 },
      { fn: inn, ox: 8, oz: -6 },
      { fn: smithy, ox: 10, oz: 3 },
      { fn: fishShack, ox: -8, oz: 6 },
    ],
  },
  {
    name: 'Western Lighthouse',
    x: -330, z: -30, rot: 1.5,
    items: [
      { fn: lighthouse, ox: 0, oz: 0 },
      { fn: cottage, ox: 8, oz: 4 },
      { fn: cottage, ox: -6, oz: 5 },
      { fn: fishShack, ox: 10, oz: -3 },
      { fn: (g) => pier(g, 8), ox: -3, oz: 6 },
      { fn: dockHouse, ox: 6, oz: -5 },
      { fn: warehouse, ox: -10, oz: -4 },
    ],
  },
  {
    name: 'Lakeside Camp',
    x: -160, z: 70, rot: -0.5,
    items: [
      { fn: dockHouse, ox: 0, oz: 0 },
      { fn: cottage, ox: 7, oz: -5 },
      { fn: cottage, ox: -8, oz: -3 },
      { fn: fishShack, ox: 5, oz: 6 },
      { fn: (g) => pier(g, 7), ox: -2, oz: 5 },
      { fn: marketStall, ox: 6, oz: 4 },
      { fn: well, ox: -4, oz: 2 },
    ],
  },
  {
    name: 'Highland Farms',
    x: 80, z: 150, rot: 0.2,
    items: [
      { fn: barn, ox: 0, oz: 0 },
      { fn: windmill, ox: -14, oz: 4 },
      { fn: cottage, ox: 10, oz: -6 },
      { fn: cottage, ox: 8, oz: 6 },
      { fn: cottage, ox: -8, oz: -5 },
      { fn: storehouse, ox: 12, oz: 2 },
      { fn: workshop, ox: -10, oz: 6 },
      { fn: well, ox: 2, oz: -8 },
    ],
  },
  {
    name: 'Crossroads Trading Post',
    x: 40, z: -50, rot: 0.9,
    items: [
      { fn: inn, ox: 0, oz: 0 },
      { fn: warehouse, ox: 12, oz: -2 },
      { fn: marketStall, ox: -6, oz: 4 },
      { fn: marketStall, ox: -3, oz: 6 },
      { fn: smithy, ox: 8, oz: 6 },
      { fn: guardhouse, ox: -10, oz: -4 },
      { fn: cottage, ox: 6, oz: -8 },
      { fn: well, ox: -2, oz: -2 },
    ],
  },
  {
    name: 'Falls Outlook',
    x: 185, z: -75, rot: -0.4,
    items: [
      { fn: mountainLodge, ox: 0, oz: 0 },
      { fn: cottage, ox: -9, oz: 4 },
      { fn: cottage, ox: 8, oz: 3 },
      { fn: observatory, ox: 10, oz: -6 },
      { fn: storehouse, ox: -8, oz: -5 },
      { fn: workshop, ox: 5, oz: -8 },
    ],
  },
  {
    name: 'Sunset Cove',
    x: -280, z: -180, rot: 0.3,
    items: [
      { fn: beachBungalow, ox: 0, oz: 0 },
      { fn: beachBungalow, ox: 8, oz: -2 },
      { fn: fishShack, ox: -7, oz: 3 },
      { fn: dockHouse, ox: 5, oz: 5 },
      { fn: tavern, ox: -10, oz: -4 },
      { fn: (g) => pier(g, 8), ox: 2, oz: 7 },
    ],
  },
  {
    name: 'Ruin Quarter',
    x: 115, z: 95, rot: 1.1,
    items: [
      { fn: chapel, ox: 0, oz: 0 },
      { fn: cottage, ox: -8, oz: 5, args: [0xb8a898, 0x5a4030] },
      { fn: cottage, ox: 7, oz: -4 },
      { fn: storehouse, ox: 10, oz: 5 },
      { fn: marketStall, ox: -5, oz: -6 },
      { fn: smithy, ox: 6, oz: 6 },
      { fn: well, ox: -2, oz: 3 },
    ],
  },
  {
    name: 'East Ridge Farms',
    x: 200, z: 120, rot: -0.6,
    items: [
      { fn: barn, ox: 0, oz: 0 },
      { fn: windmill, ox: 12, oz: -3 },
      { fn: cottage, ox: -9, oz: 4 },
      { fn: cottage, ox: -7, oz: -5 },
      { fn: cottage, ox: 6, oz: 6 },
      { fn: storehouse, ox: 8, oz: -6 },
      { fn: workshop, ox: -12, oz: -2 },
    ],
  },
];

function placeSettlement(scene, { x, z, rot, items }) {
  atGround(scene, x, z, (root) => {
    for (const item of items) {
      const child = new THREE.Group();
      child.position.set(item.ox || 0, 0, item.oz || 0);
      if (item.rotY) child.rotation.y = item.rotY;
      item.fn(child, ...(item.args || []));
      root.add(child);
    }
  }, rot);
}

function scatterCottages(scene, count = 65) {
  const rng = (seed) => {
    let s = seed;
    return () => { s = (s * 16807 + 0) % 2147483647; return (s - 1) / 2147483646; };
  };
  const rand = rng(4242);
  const colors = [[0xd4b896, 0x8b3a2a], [0xc8b090, 0x6a3020], [0xe0d0b0, 0x5a2818], [0xb8a888, 0x7a4020]];
  let placed = 0;
  for (let tries = 0; tries < count * 20 && placed < count; tries++) {
    const x = (rand() * 2 - 1) * HALF * 0.82;
    const z = (rand() * 2 - 1) * HALF * 0.82;
    const y = heightAt(x, z);
    if (y < WATER_LEVEL + 1.2 || y > 28 || Math.abs(heightAt(x + 2, z) - y) > 1.5) continue;
    const tooClose = SETTLEMENTS.some((s) => Math.hypot(x - s.x, z - s.z) < 28);
    if (tooClose) continue;
    const [c, r] = colors[placed % colors.length];
    atGround(scene, x, z, (g) => cottage(g, c, r), rand() * Math.PI * 2);
    placed++;
  }
}

export function buildBuildings(scene) {
  for (const settlement of SETTLEMENTS) {
    placeSettlement(scene, settlement);
  }
  scatterCottages(scene, 65);
}
