import * as THREE from 'three';
import { HALF } from './world.js';

export class FlyCamera {
  constructor(camera, dom) {
    this.camera = camera;
    this.dom = dom;
    this.pos = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = -0.25;
    this.speed = 28;
    this.speedMin = 8;
    this.speedMax = 120;
    this.keys = {};
    this.locked = false;

    window.addEventListener('keydown', (e) => { this.keys[e.code] = true; });
    window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    window.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      this.yaw -= e.movementX * 0.0022;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * 0.0022, -1.52, 1.52);
    });
    dom.addEventListener('wheel', (e) => {
      e.preventDefault();
      const f = e.deltaY > 0 ? 0.88 : 1.14;
      this.speed = THREE.MathUtils.clamp(this.speed * f, this.speedMin, this.speedMax);
    }, { passive: false });
  }

  setPosition(x, y, z) {
    this.pos.set(x, y, z);
  }

  lookAt(x, y, z) {
    const dx = x - this.pos.x, dy = y - this.pos.y, dz = z - this.pos.z;
    this.yaw = Math.atan2(-dx, -dz);
    this.pitch = Math.atan2(dy, Math.hypot(dx, dz));
  }

  requestLock() {
    this.dom.requestPointerLock();
  }

  setLocked(v) {
    this.locked = v;
  }

  update(dt) {
    if (!this.locked) return;

    let fx = 0, fz = 0, fy = 0;
    if (this.keys['KeyW']) fz += 1;
    if (this.keys['KeyS']) fz -= 1;
    if (this.keys['KeyD']) fx += 1;
    if (this.keys['KeyA']) fx -= 1;
    if (this.keys['Space']) fy += 1;
    if (this.keys['ShiftLeft'] || this.keys['ShiftRight']) fy -= 1;

    const sprint = this.keys['ControlLeft'] || this.keys['ControlRight'] ? 2.2 : 1;
    const sp = this.speed * sprint * dt;

    const forward = new THREE.Vector3(
      -Math.sin(this.yaw) * Math.cos(this.pitch),
      Math.sin(this.pitch),
      -Math.cos(this.yaw) * Math.cos(this.pitch));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const up = new THREE.Vector3(0, 1, 0);

    if (fx || fz) {
      const move = new THREE.Vector3();
      move.addScaledVector(forward, fz);
      move.addScaledVector(right, fx);
      if (move.lengthSq() > 0) move.normalize();
      this.pos.addScaledVector(move, sp);
    }
    if (fy) this.pos.y += fy * sp;

    // soft bounds — can fly over ocean but not infinitely
    const lim = HALF + 120;
    this.pos.x = THREE.MathUtils.clamp(this.pos.x, -lim, lim);
    this.pos.z = THREE.MathUtils.clamp(this.pos.z, -lim, lim);
    this.pos.y = THREE.MathUtils.clamp(this.pos.y, 1.5, 220);

    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(this.pitch, this.yaw, 0);
    this.camera.position.copy(this.pos);
  }
}
