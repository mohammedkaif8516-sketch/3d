import * as THREE from 'three';

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.yaw = 0;
    this.pitch = 0.42;
    this.distance = 13.5;

    this.currentPos = new THREE.Vector3(0, 8, 26);
    this.currentLookAt = new THREE.Vector3(0, 1.8, 0);
    this.desiredPos = new THREE.Vector3();
    this.desiredLookAt = new THREE.Vector3();

    this.shakeTime = 0;
    this.shakeDuration = 0.001;
    this.shakeIntensity = 0;
    this.screenShakeEnabled = true;

    this._raycaster = new THREE.Raycaster();
    this._aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.4);
    this._hitPoint = new THREE.Vector3();
    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();
    this._up = new THREE.Vector3(0, 1, 0);
    this._menuOrigin = new THREE.Vector3(0, 1.5, 0);
    this._menuLook = new THREE.Vector3(0, 3.0, -4);
    this._aimOut = new THREE.Vector3();
    this._projVec = new THREE.Vector3();
  }

  setScreenShakeEnabled(enabled) {
    this.screenShakeEnabled = Boolean(enabled);
    if (!this.screenShakeEnabled) {
      this.shakeTime = 0;
    }
  }

  addShake(intensity = 0.35, duration = 0.25) {
    if (!this.screenShakeEnabled) return;
    if (intensity >= this.shakeIntensity || this.shakeTime <= 0) {
      this.shakeIntensity = intensity;
      this.shakeDuration = Math.max(0.05, duration);
      this.shakeTime = this.shakeDuration;
    }
  }

  snapTo(playerPos, targetPos = null) {
    if (targetPos) {
      const dx = targetPos.x - playerPos.x;
      const dz = targetPos.z - playerPos.z;
      this.yaw = Math.atan2(-dx, -dz);
    } else {
      this.yaw = 0;
    }
    this.pitch = 0.42;
    this._computeDesired(playerPos, targetPos);
    this.currentPos.copy(this.desiredPos);
    this.currentLookAt.copy(this.desiredLookAt);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLookAt);
  }

  _computeDesired(playerPos, lockTargetPos) {
    const horizDist = Math.cos(this.pitch) * this.distance;
    const vertDist = Math.sin(this.pitch) * this.distance + 2.4;

    this.desiredPos.set(
      playerPos.x + Math.sin(this.yaw) * horizDist,
      playerPos.y + vertDist,
      playerPos.z + Math.cos(this.yaw) * horizDist
    );

    if (lockTargetPos) {
      this.desiredLookAt.set(
        playerPos.x * 0.62 + lockTargetPos.x * 0.38,
        playerPos.y * 0.55 + (lockTargetPos.y + 1.8) * 0.45,
        playerPos.z * 0.62 + lockTargetPos.z * 0.38
      );
    } else {
      this.desiredLookAt.set(
        playerPos.x - Math.sin(this.yaw) * 4.0,
        playerPos.y + 2.1,
        playerPos.z - Math.cos(this.yaw) * 4.0
      );
    }
  }

  update(dt, playerPos, lockTargetPos, yawDelta, pitchDelta, isMenuOrbit = false) {
    if (isMenuOrbit) {
      this.yaw += dt * 0.18;
      this.pitch = 0.34;
      this._computeDesired(this._menuOrigin, null);
      this.desiredPos.multiplyScalar(1.45);
      this.currentPos.lerp(this.desiredPos, 1 - Math.exp(-3 * dt));
      this.currentLookAt.lerp(this._menuLook, 1 - Math.exp(-3 * dt));
      this.camera.position.copy(this.currentPos);
      this.camera.lookAt(this.currentLookAt);
      return;
    }

    if (lockTargetPos) {
      const dx = lockTargetPos.x - playerPos.x;
      const dz = lockTargetPos.z - playerPos.z;
      const targetYaw = Math.atan2(-dx, -dz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * (1 - Math.exp(-5.5 * dt));
    } else {
      this.yaw += yawDelta;
    }

    this.pitch = THREE.MathUtils.clamp(this.pitch + pitchDelta, 0.22, 0.85);
    this._computeDesired(playerPos, lockTargetPos);

    const smooth = 1 - Math.exp(-8.5 * dt);
    this.currentPos.lerp(this.desiredPos, smooth);
    this.currentLookAt.lerp(this.desiredLookAt, smooth);

    this.camera.position.copy(this.currentPos);

    if (this.shakeTime > 0 && this.screenShakeEnabled) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const decay = this.shakeTime / this.shakeDuration;
      const mag = this.shakeIntensity * decay;
      this.camera.position.x += (Math.random() - 0.5) * mag * 2;
      this.camera.position.y += (Math.random() - 0.5) * mag * 1.6;
      this.camera.position.z += (Math.random() - 0.5) * mag * 2;
    }

    this.camera.lookAt(this.currentLookAt);
  }

  getMovementBasis() {
    this._forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    this._right.crossVectors(this._forward, this._up).normalize();
    return { forward: this._forward, right: this._right };
  }

  getAimPoint(playerPos, mouseNdc, lockTargetPos, isTouchActive) {
    if (lockTargetPos) {
      return this._aimOut.set(lockTargetPos.x, lockTargetPos.y + 2.2, lockTargetPos.z);
    }

    if (isTouchActive) {
      const { forward } = this.getMovementBasis();
      return this._aimOut.set(
        playerPos.x + forward.x * 20,
        playerPos.y + 1.6,
        playerPos.z + forward.z * 20
      );
    }

    this._raycaster.setFromCamera(mouseNdc, this.camera);
    const hit = this._raycaster.ray.intersectPlane(this._aimPlane, this._hitPoint);
    if (hit) {
      return this._aimOut.copy(this._hitPoint);
    }
    const { forward } = this.getMovementBasis();
    return this._aimOut.set(
      playerPos.x + forward.x * 20,
      playerPos.y + 1.5,
      playerPos.z + forward.z * 20
    );
  }

  projectToScreen(worldPos) {
    const v = this._projVec.copy(worldPos).project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight,
      visible: v.z >= -1 && v.z <= 1
    };
  }
}
