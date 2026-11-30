// The mountain's rule: every 90 seconds the crater overflows. Lava climbs out,
// runs downhill, sets wood and leaves alight, and cools into obsidian behind it.
(function () {
  'use strict';
  var GA = (window.GA = window.GA || {});

  function Eruption(world, embers, smoke, audio) {
    this.world = world;
    this.embers = embers;
    this.smoke = smoke;
    this.audio = audio;
    this.cells = new Map();
    this.front = [];
    this.craterCols = [];
    this.reset();
  }

  Eruption.prototype.reset = function () {
    this.active = false;
    this.activeTime = 0;
    this.tickTimer = 0;
    this.nextAt = GA.Config.rules.eruptionEvery;
    this.lavaLevel = 38;
    this.lastFill = 38;
    this.shake = 0;
    this.cells.clear();
    this.front.length = 0;
    this.burned = 0;
    this.eruptions = 0;
    this.sizzleTimer = 0;
    this.buildCraterCols();
  };

  Eruption.prototype.buildCraterCols = function () {
    var w = this.world;
    var cx = GA.Config.volcano.centerX, cz = GA.Config.volcano.centerZ;
    this.craterCols.length = 0;
    for (var z = cz - 8; z <= cz + 8; z++) {
      for (var x = cx - 8; x <= cx + 8; x++) {
        var dx = x - cx, dz = z - cz;
        if (dx * dx + dz * dz > 6.8 * 6.8) continue;
        if (w.get(x, 38, z) === 10 || w.get(x, 37, z) === 10) {
          this.craterCols.push({ x: x, z: z });
        }
      }
    }
  };

  Eruption.prototype.addCell = function (x, y, z, source) {
    var w = this.world;
    if (!w.inBounds(x, y, z)) return;
    var key = w.idx(x, y, z);
    if (this.cells.has(key)) {
      if (source) this.cells.get(key).source = true;
      return;
    }
    if (this.cells.size > 780) {
      // oldest overflow cools first rather than growing forever
      var firstKey = this.cells.keys().next().value;
      var first = this.cells.get(firstKey);
      if (first && !first.source) {
        w.set(first.x, first.y, first.z, 9);
        this.cells.delete(firstKey);
      }
    }
    var cell = { x: x, y: y, z: z, age: 0, source: !!source, cooled: false };
    this.cells.set(key, cell);
    this.front.push(cell);
    if (this.embers && Math.random() < 0.3) {
      this.embers.burst(x + 0.5, y + 0.8, z + 0.5, { count: 1, speed: 1.5, up: 1.2, color: 0xffb23a, size: 0.22, life: 0.9, gravity: 6 });
    }
  };

  Eruption.prototype.start = function () {
    this.active = true;
    this.activeTime = 0;
    this.tickTimer = 0;
    this.shake = 1;
    this.eruptions++;
    this.lavaLevel = 38;
    this.lastFill = 38;
    if (this.audio) this.audio.eruption();
    if (this.embers) {
      this.embers.burst(64.5, 42, 64.5, { count: 60, speed: 9, up: 6, color: 0xff7a20, size: 0.5, life: 2.4, spread: 4, gravity: 9 });
    }
    if (this.smoke) {
      this.smoke.burst(64.5, 42, 64.5, { count: 26, speed: 5, up: 4, color: 0x4a4038, size: 3.4, life: 5, spread: 5, gravity: 1.2 });
    }
    // the whole lake becomes a live source
    for (var i = 0; i < this.craterCols.length; i++) {
      var c = this.craterCols[i];
      var top = this.world.surfaceY(c.x, c.z);
      if (this.world.get(c.x, top, c.z) === 10) this.addCell(c.x, top, c.z, true);
    }
  };

  Eruption.prototype.raiseCrater = function () {
    this.lavaLevel = Math.min(45, this.lavaLevel + 0.55 * 0.16);
    var fillY = Math.floor(this.lavaLevel);
    if (fillY <= this.lastFill) return;
    this.lastFill = fillY;
    for (var i = 0; i < this.craterCols.length; i++) {
      var c = this.craterCols[i];
      if (this.world.get(c.x, fillY, c.z) === 0) {
        this.world.set(c.x, fillY, c.z, 10);
        this.addCell(c.x, fillY, c.z, true);
      }
    }
  };

  Eruption.prototype.spillVents = function () {
    // pressure blasts a little lava past the crater lip so it can run downhill
    var w = this.world;
    var cx = GA.Config.volcano.centerX, cz = GA.Config.volcano.centerZ;
    for (var i = 0; i < 2; i++) {
      var ang = Math.random() * Math.PI * 2;
      var rad = 7.5 + Math.random() * 5;
      var x = Math.round(cx + Math.cos(ang) * rad);
      var z = Math.round(cz + Math.sin(ang) * rad);
      var top = w.surfaceY(x, z);
      if (w.get(x, top + 1, z) === 0) {
        w.set(x, top + 1, z, 10);
        this.addCell(x, top + 1, z, false);
      }
    }
  };

  Eruption.prototype.burnAround = function (cell) {
    var w = this.world;
    var dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (var i = 0; i < dirs.length; i++) {
      var x = cell.x + dirs[i][0], y = cell.y + dirs[i][1], z = cell.z + dirs[i][2];
      var id = w.get(x, y, z);
      if (id === 6 || id === 7) {
        w.set(x, y, z, 0);
        this.burned++;
        if (this.embers) this.embers.burst(x + 0.5, y + 0.5, z + 0.5, { count: 4, speed: 2, up: 2, color: 0xffb45a, size: 0.3, life: 1.1 });
        if (this.smoke) this.smoke.burst(x + 0.5, y + 0.6, z + 0.5, { count: 3, speed: 1.4, up: 2, color: 0x3d3733, size: 1.9, life: 3, gravity: 0.6 });
        if (this.audio) this.audio.burn();
      }
    }
  };

  Eruption.prototype.spread = function (cell) {
    var w = this.world;
    if (w.get(cell.x, cell.y, cell.z) !== 10) return;

    this.burnAround(cell);

    if (cell.y <= 1) return;
    if (w.get(cell.x, cell.y - 1, cell.z) === 0) {
      w.set(cell.x, cell.y - 1, cell.z, 10);
      this.addCell(cell.x, cell.y - 1, cell.z, false);
      return;
    }
    // find the lowest open neighbour: lava runs down the cone
    var options = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    if (Math.random() < 0.5) options.reverse();
    var best = null, bestH = 1e9;
    for (var i = 0; i < options.length; i++) {
      var x = cell.x + options[i][0], z = cell.z + options[i][1];
      if (w.get(x, cell.y, z) !== 0) continue;
      var h = w.surfaceY(x, z);
      if (h < cell.y && h < bestH) { bestH = h; best = { x: x, z: z }; }
    }
    if (best) {
      w.set(best.x, cell.y, best.z, 10);
      this.addCell(best.x, cell.y, best.z, false);
    } else if (Math.random() < 0.09) {
      // pooled lava creeps sideways a little
      for (var j = 0; j < options.length; j++) {
        var ax = cell.x + options[j][0], az = cell.z + options[j][1];
        if (w.get(ax, cell.y, az) === 0 && Math.abs(w.surfaceY(ax, az) - cell.y) < 2.2) {
          w.set(ax, cell.y, az, 10);
          this.addCell(ax, cell.y, az, false);
          break;
        }
      }
    }
  };

  Eruption.prototype.flowTick = function () {
    var w = this.world;
    if (this.activeTime < 10) {
      this.raiseCrater();
      if (Math.random() < 0.55) this.spillVents();
    }
    var list = this.front;
    this.front = [];
    var budget = 150;
    var start = list.length > budget ? Math.floor(Math.random() * (list.length - budget)) : 0;
    for (var i = start; i < Math.min(list.length, start + budget); i++) {
      var cell = list[i];
      if (cell.cooled) continue;
      if (cell.age > 4.6) continue;
      this.spread(cell);
    }
    if (this.audio) {
      this.sizzleTimer -= 0.16;
      if (this.sizzleTimer <= 0) {
        this.sizzleTimer = 1.5 + Math.random() * 2;
        this.audio.sizzle();
      }
    }
  };

  Eruption.prototype.update = function (dt, elapsed, paused) {
    if (paused) return;
    if (!this.active && elapsed >= this.nextAt) {
      this.start();
      this.nextAt += GA.Config.rules.eruptionEvery;
    }
    if (this.active) {
      this.activeTime += dt;
      this.shake = Math.max(0, this.shake - dt * 0.55) + (this.activeTime < 2 ? 0.25 : 0);
      this.tickTimer += dt;
      var guard = 0;
      while (this.tickTimer >= 0.16 && guard < 5) {
        this.tickTimer -= 0.16;
        this.flowTick();
        guard++;
      }
      if (this.activeTime > GA.Config.rules.eruptionDuration) this.active = false;
    } else {
      this.shake = Math.max(0, this.shake - dt);
    }

    // lava that stops moving cools into obsidian
    var cooled = [];
    var self = this;
    this.cells.forEach(function (cell, key) {
      cell.age += dt;
      if (cell.source) return;
      if (cell.age > 6.5 + ((cell.x * 7 + cell.z * 13) % 40) / 10) {
        if (self.world.get(cell.x, cell.y, cell.z) === 10) {
          self.world.set(cell.x, cell.y, cell.z, 9);
          if (self.smoke && Math.random() < 0.4) {
            self.smoke.burst(cell.x + 0.5, cell.y + 0.8, cell.z + 0.5, { count: 1, speed: 1.1, up: 1.6, color: 0x3a3532, size: 1.6, life: 2.4, gravity: 0.4 });
          }
        }
        cell.cooled = true;
        cooled.push(key);
      }
    });
    for (var i = 0; i < cooled.length; i++) this.cells.delete(cooled[i]);

    // idle crater glow
    this.glowTimer = (this.glowTimer || 0) + dt;
    if (this.glowTimer > 0.12) {
      this.glowTimer = 0;
      if (this.embers) this.embers.burst(64.5, 39.5, 64.5, { count: 2, speed: 0.9, up: 1.8, color: 0xff8c30, size: 0.3, life: 2, spread: 4, gravity: 1.2 });
      if (this.smoke && Math.random() < 0.5) this.smoke.burst(64.5, 40, 64.5, { count: 1, speed: 0.5, up: 1.3, color: 0x453d38, size: 2.8, life: 5, spread: 4, gravity: 0.3 });
    }
  };

  Eruption.prototype.nextIn = function (elapsed) {
    if (this.active) return 0;
    return Math.max(0, this.nextAt - elapsed);
  };

  GA.Eruption = Eruption;
})();
