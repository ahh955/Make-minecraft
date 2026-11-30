// Keyboard/mouse input: pointer lock look, WASD/jump state, hotbar keys, mine/build clicks.
(function () {
  'use strict';
  var GA = (window.GA = window.GA || {});

  function Input(canvas) {
    this.canvas = canvas;
    this.keys = Object.create(null);
    this.yaw = 0;
    this.pitch = 0;
    this.locked = false;
    this.onLook = null;
    this.onMine = null;
    this.onBuild = null;
    this.onHotbar = null;
    this.onKey = null;
    this.onLockChange = null;
    this.everLocked = false;
    this.lastWheel = 0;
    this.bind();
  }

  Input.prototype.sensitivity = 0.0022;

  Input.prototype.bind = function () {
    var self = this;
    window.addEventListener('keydown', function (e) {
      if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
      if (!self.keys[e.code] && self.onKey) self.onKey(e.code, e);
      self.keys[e.code] = true;
      if (e.code === 'Space') e.preventDefault();
    });
    window.addEventListener('keyup', function (e) {
      self.keys[e.code] = false;
    });
    window.addEventListener('blur', function () {
      self.keys = Object.create(null);
    });

    this.canvas.addEventListener('mousedown', function (e) {
      if (!self.locked) return;
      if (e.button === 0) { if (self.onMine) self.onMine(); }
      else if (e.button === 2) { if (self.onBuild) self.onBuild(); }
    });
    window.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    window.addEventListener('mousemove', function (e) {
      if (!self.locked) return;
      self.yaw -= e.movementX * self.sensitivity;
      self.pitch -= e.movementY * self.sensitivity;
      self.pitch = GA.clamp(self.pitch, -1.45, 1.45);
      if (self.onLook) self.onLook(self.yaw, self.pitch);
    });

    window.addEventListener('wheel', function (e) {
      if (!self.locked) return;
      var now = performance.now();
      if (now - self.lastWheel < 120) return;
      self.lastWheel = now;
      if (self.onHotbar) self.onHotbar(e.deltaY > 0 ? 1 : -1);
    }, { passive: true });

    document.addEventListener('pointerlockchange', function () {
      self.locked = document.pointerLockElement === self.canvas;
      if (self.locked) self.everLocked = true;
      if (self.onLockChange) self.onLockChange(self.locked);
    });
    document.addEventListener('pointerlockerror', function () {
      self.locked = false;
    });
  };

  Input.prototype.requestLock = function () {
    var self = this;
    try {
      var p = this.canvas.requestPointerLock();
      if (p && p.catch) p.catch(function () { self.locked = false; });
    } catch (err) {
      this.locked = false;
    }
  };

  Input.prototype.releaseLock = function () {
    if (document.pointerLockElement) document.exitPointerLock();
  };

  Input.prototype.moveState = function () {
    return {
      forward: !!this.keys.KeyW,
      back: !!this.keys.KeyS,
      left: !!this.keys.KeyA,
      right: !!this.keys.KeyD,
      jump: !!this.keys.Space,
      sprint: !!(this.keys.ShiftLeft || this.keys.ShiftRight)
    };
  };

  GA.Input = Input;
})();
