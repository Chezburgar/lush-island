import * as THREE from 'three';
import { SimplexNoise } from './noise.js';

export const HALF = 420; // 840m island
export const WATER_LEVEL = 2.8;

const noise = new SimplexNoise(1337);
const noise2 = new SimplexNoise(9001);

export function heightAt(x, z) {
  const nx = x / HALF;
  const nz = z / HALF;
  const dist = Math.sqrt(nx * nx + nz * nz);

  // island falloff — soft beach at edges
  const island = Math.pow(Math.max(0, 1 - Math.pow(dist, 1.65)), 1.4);

  // rolling hills + ridged mountains
  const hills = noise.fbm(x * 0.0045, z * 0.0045, 6, 2.1, 0.52);
  const detail = noise2.fbm(x * 0.018, z * 0.018, 4, 2.3, 0.45) * 0.35;
  const ridge = Math.pow(Math.abs(noise.fbm(x * 0.007, z * 0.007, 4, 2, 0.5)), 1.6);

  // central lake basin
  const lakeCx = -80, lakeCz = 60;
  const lakeD = Math.hypot(x - lakeCx, z - lakeCz);
  const lakeBowl = Math.exp(-lakeD * lakeD / (180 * 180)) * 14;

  // NE mountain peak
  const peakCx = 180, peakCz = -140;
  const peakD = Math.hypot(x - peakCx, z - peakCz);
  const peak = Math.exp(-peakD * peakD / (220 * 220)) * 52;

  let h = (hills * 22 + detail * 8 + ridge * 18 + peak) * island - lakeBowl * island;
  h = Math.max(h, -6 * island);
  return h;
}

function slopeAt(x, z, eps = 1.5) {
  const h = heightAt(x, z);
  const hx = heightAt(x + eps, z) - h;
  const hz = heightAt(x, z + eps) - h;
  return Math.sqrt(hx * hx + hz * hz) / eps;
}

function canvasTex(w, h, draw) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

function buildTerrain(scene) {
  const segs = 220;
  const geo = new THREE.PlaneGeometry(HALF * 2, HALF * 2, segs, segs);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = heightAt(x, z);
    pos.setY(i, y);

    // vertex color by height / slope
    const slope = slopeAt(x, z);
    const t = THREE.MathUtils.clamp((y - WATER_LEVEL) / 38, 0, 1);
    const sand = y < WATER_LEVEL + 1.2 ? 1 : 0;
    const rock = slope > 0.55 || y > 38 ? Math.min(1, (slope - 0.45) * 2 + (y - 30) * 0.03) : 0;
    const lush = (1 - rock) * (1 - sand) * (0.55 + t * 0.45);

    const r = THREE.MathUtils.lerp(0.72, 0.18, rock) * sand + (1 - sand) * THREE.MathUtils.lerp(0.22, 0.12, t) * lush + sand * 0.76;
    const g = THREE.MathUtils.lerp(0.68, 0.22, rock) * sand + (1 - sand) * THREE.MathUtils.lerp(0.48, 0.38, t) * lush + sand * 0.62;
    const b = THREE.MathUtils.lerp(0.55, 0.18, rock) * sand + (1 - sand) * THREE.MathUtils.lerp(0.18, 0.14, t) * lush + sand * 0.38;
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const grassTex = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#3d6b32';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      c.fillStyle = `rgba(${40 + Math.random() * 40},${90 + Math.random() * 50},${30 + Math.random() * 30},${0.15 + Math.random() * 0.2})`;
      c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2);
    }
  });
  grassTex.repeat.set(48, 48);

  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      map: grassTex,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
    }));
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  scene.add(mesh);
  return mesh;
}

function buildWater(scene) {
  const geo = new THREE.PlaneGeometry(HALF * 2.2, HALF * 2.2, 64, 64);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x2a8faa,
    transparent: true,
    opacity: 0.78,
    roughness: 0.15,
    metalness: 0.35,
    envMapIntensity: 1.2,
  });
  mat.userData.time = 0;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = { value: 0 };
    mat.userData.shader = shader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>\nuniform float uTime;`);
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float wave = sin(position.x * 0.08 + uTime * 1.2) * 0.12 + sin(position.z * 0.06 + uTime * 0.9) * 0.1;
       transformed.y += wave;`);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      `#include <common>\nuniform float uTime;`);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.92, 0.85), 0.25 + 0.15 * sin(vViewPosition.x * 0.02 + uTime));`);
  };
  const water = new THREE.Mesh(geo, mat);
  water.position.y = WATER_LEVEL;
  scene.add(water);
  return water;
}

function buildSky(scene) {
  const skyTex = canvasTex(16, 512, (c, w, h) => {
    const grad = c.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1a4a7a');
    grad.addColorStop(0.35, '#4a8ec4');
    grad.addColorStop(0.55, '#8ec8e8');
    grad.addColorStop(0.72, '#f0c890');
    grad.addColorStop(0.85, '#f8a860');
    grad.addColorStop(1, '#ffd898');
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
  });
  skyTex.wrapS = skyTex.wrapT = THREE.ClampToEdgeWrapping;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1800, 32, 24),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
  scene.add(dome);

  const sunTex = canvasTex(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,248,220,1)');
    g.addColorStop(0.2, 'rgba(255,210,130,0.9)');
    g.addColorStop(1, 'rgba(255,160,60,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({
    map: sunTex, blending: THREE.AdditiveBlending, fog: false, depthWrite: false,
  }));
  sun.position.set(520, 280, -380);
  sun.scale.set(420, 420, 1);
  scene.add(sun);

  const cloudTex = canvasTex(256, 128, (c, w, h) => {
    for (const [bx, by, br] of [[50, 55, 32], [100, 45, 38], [170, 58, 30], [130, 68, 28]]) {
      const g = c.createRadialGradient(bx, by, 2, bx, by, br);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.65, 'rgba(255,255,255,0.45)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }
  });
  for (let i = 0; i < 18; i++) {
    const a = i * 0.55 + 0.2;
    const cl = new THREE.Sprite(new THREE.SpriteMaterial({
      map: cloudTex, transparent: true, opacity: 0.55 + (i % 3) * 0.1,
      color: 0xffeedd, fog: false, depthWrite: false,
    }));
    const r = 280 + (i * 97) % 520;
    cl.position.set(Math.cos(a) * r, 120 + (i * 41) % 100, Math.sin(a) * r);
    const s = 180 + (i * 53) % 160;
    cl.scale.set(s, s * 0.38, 1);
    scene.add(cl);
  }
}

function buildLighting(scene) {
  scene.add(new THREE.HemisphereLight(0xb8e8ff, 0x3a5a28, 0.55));
  const sun = new THREE.DirectionalLight(0xffe8c0, 2.1);
  sun.position.set(520, 280, -380);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 1200;
  Object.assign(sun.shadow.camera, { left: -500, right: 500, top: 500, bottom: -500 });
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0x88c8ff, 0.35);
  fill.position.set(-200, 120, 300);
  scene.add(fill);
}

function gatherPlacements(count, placeFn, maxTries) {
  const out = [];
  const tries = maxTries ?? count * 8;
  for (let i = 0; i < tries && out.length < count; i++) {
    const p = placeFn();
    if (p) out.push(p);
  }
  return out;
}

function scatterFromPlacements(scene, placements, geo, mat) {
  if (!placements.length) return null;
  const mesh = new THREE.InstancedMesh(geo, mat, placements.length);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < placements.length; i++) {
    const p = placements[i];
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
    dummy.scale.setScalar(p.s || 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
  return mesh;
}

function scatterInstances(scene, count, geo, mat, placeFn) {
  return scatterFromPlacements(scene, gatherPlacements(count, placeFn), geo, mat);
}

function buildVegetation(scene) {
  const grassGeo = new THREE.ConeGeometry(0.08, 0.55, 4);
  grassGeo.translate(0, 0.28, 0);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4a8f3a, roughness: 0.95 });
  scatterInstances(scene, 12000, grassGeo, grassMat, () => {
    const x = (Math.random() * 2 - 1) * HALF * 0.92;
    const z = (Math.random() * 2 - 1) * HALF * 0.92;
    const y = heightAt(x, z);
    if (y < WATER_LEVEL + 0.5 || y > 42) return null;
    if (slopeAt(x, z) > 0.42) return null;
    return { x, y, z, ry: Math.random() * Math.PI * 2, s: 0.7 + Math.random() * 1.4,
      rx: (Math.random() - 0.5) * 0.2, rz: (Math.random() - 0.5) * 0.2 };
  });

  const flowerGeo = new THREE.ConeGeometry(0.06, 0.2, 5);
  flowerGeo.translate(0, 0.1, 0);
  const flowerColors = [0xff6b9d, 0xffd166, 0xc77dff, 0xff8c42, 0xffffff];
  for (const col of flowerColors) {
    scatterInstances(scene, 400, flowerGeo,
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 }), () => {
        const x = (Math.random() * 2 - 1) * HALF * 0.7;
        const z = (Math.random() * 2 - 1) * HALF * 0.7;
        const y = heightAt(x, z);
        if (y < WATER_LEVEL + 1 || y > 18 || slopeAt(x, z) > 0.3) return null;
        return { x, y, z, ry: Math.random() * 6, s: 0.8 + Math.random() * 0.6 };
      });
  }

  // oak trees — shared placements so trunk and canopy align
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.55, 5.5, 8);
  trunkGeo.translate(0, 2.75, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d22, roughness: 0.9 });
  const canopyGeo = new THREE.SphereGeometry(2.8, 10, 8);
  canopyGeo.translate(0, 6.8, 0);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x2d6b28, roughness: 0.95 });
  const canopy2Geo = new THREE.SphereGeometry(1.9, 8, 6);
  canopy2Geo.translate(0.6, 7.4, 0.4);
  const canopy2Mat = new THREE.MeshStandardMaterial({ color: 0x3a7a32, roughness: 0.95 });

  const treePlace = () => {
    const x = (Math.random() * 2 - 1) * HALF * 0.88;
    const z = (Math.random() * 2 - 1) * HALF * 0.88;
    const y = heightAt(x, z);
    if (y < WATER_LEVEL + 1.5 || y > 35 || slopeAt(x, z) > 0.35) return null;
    return { x, y, z, ry: Math.random() * Math.PI * 2, s: 0.85 + Math.random() * 0.7 };
  };

  const oakTrees = gatherPlacements(900, treePlace);
  scatterFromPlacements(scene, oakTrees, trunkGeo, trunkMat);
  scatterFromPlacements(scene, oakTrees, canopyGeo, canopyMat);
  scatterFromPlacements(scene, oakTrees, canopy2Geo, canopy2Mat);

  // pines on hills — shared placements for trunk + layered cones
  const pineTrunk = new THREE.CylinderGeometry(0.22, 0.32, 3.2, 7);
  pineTrunk.translate(0, 1.6, 0);
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: 0.92 });
  const pineCone = new THREE.ConeGeometry(1.6, 3.5, 8);
  pineCone.translate(0, 4.2, 0);
  const pineConeTop = new THREE.ConeGeometry(1.1, 2.8, 8);
  pineConeTop.translate(0, 6.5, 0);
  const pineLeaf = new THREE.MeshStandardMaterial({ color: 0x1f4a22, roughness: 0.95 });

  const pinePlace = () => {
    const x = (Math.random() * 2 - 1) * HALF * 0.85;
    const z = (Math.random() * 2 - 1) * HALF * 0.85;
    const y = heightAt(x, z);
    if (y < 12 || y > 48 || slopeAt(x, z) > 0.5) return null;
    return { x, y, z, ry: Math.random() * 6, s: 0.9 + Math.random() * 0.8 };
  };
  const pineTrees = gatherPlacements(450, pinePlace);
  scatterFromPlacements(scene, pineTrees, pineTrunk, pineMat);
  scatterFromPlacements(scene, pineTrees, pineCone, pineLeaf);
  scatterFromPlacements(scene, pineTrees, pineConeTop, pineLeaf);
}

function box(scene, w, h, d, x, y, z, color, opts = {}) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness: opts.rough ?? 0.85, ...opts.mat }));
  m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  return m;
}

function cyl(scene, r, h, x, y, z, color, opts = {}) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.85, r, h, opts.seg ?? 12),
    new THREE.MeshStandardMaterial({ color, roughness: opts.rough ?? 0.8 }));
  m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  return m;
}

function buildPOIs(scene) {
  // stone ruins on a hill
  const rx = 120, rz = 100;
  const ry = heightAt(rx, rz);
  const stone = 0x8a8a82;
  for (const [w, h, d, ox, oz] of [[3, 2.5, 3, 0, 0], [2, 4, 2, 4, 2], [2.5, 1.8, 2.5, -3, 1], [1.5, 3.2, 1.5, 2, -3]]) {
    box(scene, w, h, d, rx + ox, ry, rz + oz, stone, { rough: 0.95 });
  }
  box(scene, 4, 0.3, 4, rx, ry + 0.1, rz, 0x6a6a62, { rough: 1 });

  // wooden bridge over stream
  const bx = -20, bz = -30;
  const by = heightAt(bx, bz);
  for (let i = 0; i < 8; i++) {
    box(scene, 1.2, 0.18, 0.35, bx + i * 1.3 - 4, by + 3.5, bz, 0x7a5230);
    cyl(scene, 0.08, 3.8, bx + i * 1.3 - 4, by, bz - 0.5, 0x5a3818);
    cyl(scene, 0.08, 3.8, bx + i * 1.3 - 4, by, bz + 0.5, 0x5a3818);
  }

  // waterfall cliff
  const wx = 200, wz = -60;
  const wy = heightAt(wx, wz);
  box(scene, 14, 22, 8, wx, wy + 4, wz, 0x6a7068, { rough: 0.98 });
  const fall = new THREE.Mesh(
    new THREE.PlaneGeometry(3, 18),
    new THREE.MeshStandardMaterial({
      color: 0xa8e8ff, transparent: true, opacity: 0.65, roughness: 0.1, metalness: 0.2,
      side: THREE.DoubleSide,
    }));
  fall.position.set(wx - 2, wy + 12, wz + 4.5);
  scene.add(fall);

  // lakeside dock
  const dx = -140, dz = 90;
  const dy = heightAt(dx, dz);
  for (let i = 0; i < 6; i++) box(scene, 0.5, 0.12, 2.2, dx + i * 0.55, dy + 0.2, dz, 0x6a4828);
  cyl(scene, 0.25, 2.5, dx - 0.5, dy - 0.5, dz, 0x4a3018);

  // scattered boulders
  for (let i = 0; i < 80; i++) {
    const x = (Math.random() * 2 - 1) * HALF * 0.9;
    const z = (Math.random() * 2 - 1) * HALF * 0.9;
    const y = heightAt(x, z);
    if (y < WATER_LEVEL + 0.3) continue;
    const r = 0.6 + Math.random() * 2.2;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 0),
      new THREE.MeshStandardMaterial({ color: 0x7a8288, roughness: 0.98 }));
    rock.position.set(x, y + r * 0.4, z);
    rock.rotation.set(Math.random(), Math.random(), Math.random());
    rock.scale.y = 0.55 + Math.random() * 0.35;
    rock.castShadow = rock.receiveShadow = true;
    scene.add(rock);
  }
}

function buildDistantMountains(scene) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x6a8a72, roughness: 1, flatShading: true });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const h = 80 + (i * 37) % 120;
    const mtn = new THREE.Mesh(new THREE.ConeGeometry(h * 1.8, h, 6), mat);
    mtn.position.set(Math.cos(a) * (HALF + 180 + (i * 29) % 100), h / 2 - 15, Math.sin(a) * (HALF + 180 + (i * 23) % 100));
    mtn.rotation.y = i * 0.8;
    scene.add(mtn);
  }
}

export function buildWorld(scene) {
  scene.background = new THREE.Color(0x7ec8e8);
  scene.fog = new THREE.FogExp2(0xb8dce8, 0.00085);

  buildLighting(scene);
  buildSky(scene);
  buildDistantMountains(scene);

  const terrain = buildTerrain(scene);
  const water = buildWater(scene);
  buildVegetation(scene);
  buildPOIs(scene);

  return { terrain, water };
}

export function updateWorld(world, t) {
  if (world.water?.material?.userData?.shader) {
    world.water.material.userData.shader.uniforms.uTime.value = t;
  }
}

export function sampleSpawn() {
  // start above the lake looking at the peak
  const y = heightAt(-60, 40) + 35;
  return { x: -60, y: Math.max(y, 25), z: 40 };
}
