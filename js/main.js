import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildWorld, updateWorld, sampleSpawn } from './world.js';
import { buildBuildings } from './buildings.js';
import { FlyCamera } from './fly.js';

const lock = document.getElementById('lock');
const btnStart = document.getElementById('btnStart');
const statsEl = document.getElementById('stats');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.4, 2200);
const world = buildWorld(scene);
buildBuildings(scene);
const fly = new FlyCamera(camera, renderer.domElement);

const spawn = sampleSpawn();
fly.setPosition(spawn.x, spawn.y, spawn.z);
fly.lookAt(180, 40, -140);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight), 0.35, 0.5, 0.82);
composer.addPass(bloom);
composer.addPass(new OutputPass());

let locked = false;
function setLocked(v) {
  locked = v;
  fly.setLocked(v);
  lock.classList.toggle('hidden', v);
}

btnStart.addEventListener('click', () => fly.requestLock());
renderer.domElement.addEventListener('click', () => { if (!locked) fly.requestLock(); });
document.addEventListener('pointerlockchange', () => {
  setLocked(document.pointerLockElement === renderer.domElement);
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
let frames = 0, fpsT = 0;

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  fly.update(dt);
  updateWorld(world, t);
  composer.render();

  frames++;
  fpsT += dt;
  if (fpsT >= 0.5) {
    const fps = Math.round(frames / fpsT);
    const p = fly.pos;
    statsEl.textContent = `${fps} fps · alt ${p.y.toFixed(0)}m · speed ${fly.speed.toFixed(0)}`;
    frames = 0;
    fpsT = 0;
  }
}

loop();
window.__island = { scene, camera, fly, world };
