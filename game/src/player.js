// The walker: first-person movement, gravity, voxel collision and camera placement.
(function () {
  'use strict';
  var GA = (window.GA = window.GA || {});

  function Player(world) {
    var P = GA.Config.player;
    this.world = world;
    this.pos = new THREE.Vector3(0, 0, 0);
    this.vel = new THREE.Vector3(0, 0, 0);
    this.half = P.halfWidth;
    this.height = P.height;
    this.eye = P.eye;
    this.onGround = false;
    this.walkPhase = 0;
    this.spawn = { x: 0, y: 0, z: 0 };
    this.reset(world.spawn);
  }

  Player.prototype.reset = function (spawn) {
    this.spawn = { x: spawn.x, y: spawn.y, z: spawn.z };
    this.pos.set(spawn.x, spawn.y + 0.02, spawn.z);
    this.vel.set(0, 0, 0);
    this.onGround = false;
    this.walkPhase = 0;
  };

  Player.prototype.isColliding = function (px, py, pz) {
    var hw = this.half;
    var x0 = Math.floor(px - hw), x1 = Math.floor(px + hw);
    var y0 = Math.floor(py + 0.001), y1 = Math.floor(py + this.height - 0.001);
    var z0 = Math.floor(pz - hw), z1 = Math.floor(pz + hw);
    for (var y = y0; y <= y1; y++) {
      for (var z = z0; z <= z1; z++) {
        for (var x = x0; x <= x1; x++) {
          if (this.world.solidAt(x, y, z)) return true;
        }
      }
    }
    return false;
  };

  Player.prototype.moveAxis = function (axis, amount) {
    if (amount === 0) return;
    var old = this.pos[axis];
    this.pos[axis] += amount;
    if (this.isColliding(this.pos.x, this.pos.y, this.pos.z)) {
      this.pos[axis] = old;
      if (axis === 'y') {
        if (amount < 0) this.onGround = true;
        this.vel.y = 0;
      } else {
        this.vel[axis] = 0;
      }
    }
  };

  // input: { forward, back, left, right, jump, sprint }
  Player.prototype.update = function (dt, input, yaw) {
    var P = GA.Config.player;
    var fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    var rx = Math.cos(yaw), rz = -Math.sin(yaw);
    var mx = 0, mz = 0;
    if (input.forward) { mx += fx; mz += fz; }
    if (input.back) { mx -= fx; mz -= fz; }
    if (input.right) { mx += rx; mz += rz; }
    if (input.left) { mx -= rx; mz -= rz; }
    var len = Math.sqrt(mx * mx + mz * mz);
    if (len > 0) { mx /= len; mz /= len; }
    var speed = input.sprint ? P.sprintSpeed : P.walkSpeed;
    this.vel.x = mx * speed;
    this.vel.z = mz * speed;

    this.vel.y -= P.gravity * dt;
    if (input.jump && this.onGround) {
      this.vel.y = P.jumpSpeed;
      this.onGround = false;
    }
    this.onGround = false;
    this.moveAxis('x', this.vel.x * dt);
    this.moveAxis('z', this.vel.z * dt);
    this.moveAxis('y', this.vel.y * dt);

    if (len > 0 && this.onGround) this.walkPhase += dt * 9;
    else this.walkPhase *= 0.9;

    // keep the walker on the island's little patch of world
    this.pos.x = GA.clamp(this.pos.x, 2, this.world.sizeX - 2);
    this.pos.z = GA.clamp(this.pos.z, 2, this.world.sizeZ - 2);
    if (this.pos.y < -8) this.reset(this.spawn);
  };

  Player.prototype.feetBlock = function () {
    return this.world.get(
      Math.floor(this.pos.x), Math.floor(this.pos.y + 0.3), Math.floor(this.pos.z)
    );
  };

  Player.prototype.applyCamera = function (camera, yaw, pitch) {
    var bob = Math.sin(this.walkPhase) * 0.045 * (this.onGround ? 1 : 0);
    camera.position.set(this.pos.x, this.pos.y + this.eye + bob, this.pos.z);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  };

  GA.Player = Player;
})();
