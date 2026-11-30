// Procedural voxel texture atlas: 4x4 tiles painted on a canvas, no image files.
(function () {
  'use strict';
  var GA = (window.GA = window.GA || {});
  var TILE = 32, COLS = 4, ROWS = 4, SIZE = TILE * COLS;

  function rgb(c) { return 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')'; }
  function mix(a, b, t) { return [GA.lerp(a[0], b[0], t), GA.lerp(a[1], b[1], t), GA.lerp(a[2], b[2], t)]; }

  function paintBase(ctx, ox, oy, rnd, base, variance) {
    for (var y = 0; y < TILE; y++) {
      for (var x = 0; x < TILE; x++) {
        var v = (rnd() * 2 - 1) * variance;
        ctx.fillStyle = rgb([base[0] + v, base[1] + v, base[2] + v]);
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }

  function dot(ctx, ox, oy, x, y, color, w, h) {
    ctx.fillStyle = rgb(color);
    ctx.fillRect(ox + x, oy + y, w || 1, h || 1);
  }

  var PAINTERS = {
    0: function (ctx, ox, oy, rnd) { // grass top
      paintBase(ctx, ox, oy, rnd, [92, 139, 63], 16);
      for (var i = 0; i < 90; i++) {
        var c = rnd() < 0.5 ? [64, 108, 46] : [122, 166, 82];
        dot(ctx, ox, oy, (rnd() * TILE) | 0, (rnd() * TILE) | 0, c, 1 + (rnd() < 0.3 ? 1 : 0), 1);
      }
      for (var b = 0; b < 12; b++) {
        var bx = (rnd() * TILE) | 0, by = (rnd() * (TILE - 4)) | 0;
        dot(ctx, ox, oy, bx, by, [110, 154, 72], 1, 3);
      }
    },
    1: function (ctx, ox, oy, rnd) { // grass side: dirt with a ragged grass lip
      paintBase(ctx, ox, oy, rnd, [104, 74, 44], 17);
      for (var i = 0; i < 26; i++) dot(ctx, ox, oy, (rnd() * TILE) | 0, (rnd() * TILE) | 0, [76, 52, 30], 1, 1);
      for (var x = 0; x < TILE; x++) {
        var lip = 7 + ((rnd() * 3) | 0);
        for (var y = 0; y < lip; y++) {
          var c = y < 2 ? [122, 166, 82] : [88, 134, 60];
          dot(ctx, ox, oy, x, y, c);
        }
      }
    },
    2: function (ctx, ox, oy, rnd) { // dirt
      paintBase(ctx, ox, oy, rnd, [110, 78, 47], 19);
      for (var i = 0; i < 34; i++) {
        var c = rnd() < 0.5 ? [82, 56, 32] : [134, 100, 63];
        dot(ctx, ox, oy, (rnd() * TILE) | 0, (rnd() * TILE) | 0, c, 1 + (rnd() < 0.25 ? 1 : 0), 1);
      }
    },
    3: function (ctx, ox, oy, rnd) { // stone
      paintBase(ctx, ox, oy, rnd, [108, 107, 114], 15);
      for (var i = 0; i < 44; i++) {
        var c = rnd() < 0.5 ? [86, 85, 92] : [128, 127, 134];
        dot(ctx, ox, oy, (rnd() * TILE) | 0, (rnd() * TILE) | 0, c, 1 + (rnd() < 0.3 ? 1 : 0), 1);
      }
      for (var k = 0; k < 5; k++) { // a few cracks
        var cx = (rnd() * TILE) | 0, cy = (rnd() * TILE) | 0, len = 3 + ((rnd() * 5) | 0);
        for (var s = 0; s < len; s++) dot(ctx, ox, oy, (cx + s) % TILE, cy + ((s / 3) | 0), [74, 73, 80]);
      }
    },
    4: function (ctx, ox, oy, rnd) { // black sand
      paintBase(ctx, ox, oy, rnd, [58, 52, 46], 13);
      for (var i = 0; i < 120; i++) {
        var c = rnd() < 0.55 ? [38, 34, 30] : [96, 88, 77];
        dot(ctx, ox, oy, (rnd() * TILE) | 0, (rnd() * TILE) | 0, c);
      }
    },
    5: function (ctx, ox, oy, rnd) { // basalt columns
      paintBase(ctx, ox, oy, rnd, [47, 49, 56], 11);
      for (var i = 0; i < 40; i++) dot(ctx, ox, oy, (rnd() * TILE) | 0, (rnd() * TILE) | 0, [34, 36, 43]);
      var seams = [4, 12, 21, 29];
      for (var s = 0; s < seams.length; s++) {
        for (var y = 0; y < TILE; y++) {
          if (rnd() < 0.82) dot(ctx, ox, oy, (seams[s] + ((rnd() * 2) | 0)) % TILE, y, rnd() < 0.4 ? [74, 78, 92] : [26, 28, 34]);
        }
      }
    },
    6: function (ctx, ox, oy, rnd) { // wood
      paintBase(ctx, ox, oy, rnd, [96, 66, 36], 13);
      for (var x = 0; x < TILE; x++) {
        if (rnd() < 0.42) {
          for (var y = 0; y < TILE; y++) if (rnd() < 0.75) dot(ctx, ox, oy, x, y, [70, 46, 24]);
        }
      }
      for (var k = 0; k < 3; k++) dot(ctx, ox, oy, 5 + ((rnd() * 20) | 0), (rnd() * TILE) | 0, [56, 36, 18], 2, 2);
    },
    7: function (ctx, ox, oy, rnd) { // leaves
      paintBase(ctx, ox, oy, rnd, [62, 101, 45], 20);
      for (var i = 0; i < 70; i++) {
        var c = rnd() < 0.45 ? [36, 62, 28] : [96, 136, 62];
        var w = rnd() < 0.35 ? 2 : 1;
        dot(ctx, ox, oy, (rnd() * TILE) | 0, (rnd() * TILE) | 0, c, w, w);
      }
    },
    8: function (ctx, ox, oy, rnd) { // ember ore: stone with glowing veins
      paintBase(ctx, ox, oy, rnd, [100, 99, 106], 14);
      for (var i = 0; i < 30; i++) dot(ctx, ox, oy, (rnd() * TILE) | 0, (rnd() * TILE) | 0, [80, 79, 86]);
      for (var b = 0; b < 5; b++) {
        var cx = 4 + ((rnd() * 23) | 0), cy = 4 + ((rnd() * 23) | 0), r = 1 + ((rnd() * 2) | 0);
        for (var y = -r; y <= r; y++) for (var x = -r; x <= r; x++) {
          if (x * x + y * y > r * r + 1) continue;
          var hot = rnd() < 0.35;
          dot(ctx, ox, oy, cx + x, cy + y, hot ? [255, 226, 130] : [246, 132, 34]);
        }
      }
    },
    9: function (ctx, ox, oy, rnd) { // obsidian
      paintBase(ctx, ox, oy, rnd, [33, 27, 47], 7);
      for (var i = 0; i < 26; i++) {
        var c = rnd() < 0.5 ? [50, 40, 70] : [22, 18, 32];
        dot(ctx, ox, oy, (rnd() * TILE) | 0, (rnd() * TILE) | 0, c, 1, 1 + ((rnd() * 3) | 0));
      }
      for (var s = 0; s < 4; s++) {
        var sx = (rnd() * TILE) | 0, sy = (rnd() * TILE) | 0;
        for (var k = 0; k < 6; k++) dot(ctx, ox, oy, (sx + k) % TILE, (sy + k) % TILE, [83, 66, 118]);
      }
    },
    10: function (ctx, ox, oy, rnd) { // lava
      paintBase(ctx, ox, oy, rnd, [206, 68, 14], 18);
      for (var i = 0; i < 46; i++) dot(ctx, ox, oy, (rnd() * TILE) | 0, (rnd() * TILE) | 0, [150, 40, 8], 1, 1);
      for (var b = 0; b < 7; b++) {
        var cx = (rnd() * TILE) | 0, cy = (rnd() * TILE) | 0, r = 2 + ((rnd() * 2) | 0);
        for (var y = -r; y <= r; y++) for (var x = -r; x <= r; x++) {
          var d = Math.sqrt(x * x + y * y);
          if (d > r) continue;
          var c = d < r * 0.4 ? [255, 242, 176] : d < r * 0.75 ? [255, 186, 52] : [255, 118, 26];
          dot(ctx, ox, oy, cx + x, cy + y, c);
        }
      }
    }
  };

  GA.createTextureAtlas = function (seed) {
    var canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#101015';
    ctx.fillRect(0, 0, SIZE, SIZE);
    var rnd = GA.makeRandom(seed || 1337);
    for (var i = 0; i < 16; i++) {
      var painter = PAINTERS[i];
      var ox = (i % COLS) * TILE;
      var oy = Math.floor(i / COLS) * TILE;
      if (painter) painter(ctx, ox, oy, rnd);
    }
    var texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;

    // UV rectangle of a tile, inset a hair to stop edge bleeding.
    var inset = 0.4 / SIZE;
    function tileUV(index) {
      var col = index % COLS;
      var row = Math.floor(index / COLS);
      var u0 = col / COLS + inset;
      var u1 = (col + 1) / COLS - inset;
      var v1 = 1 - row / ROWS - inset;
      var v0 = 1 - (row + 1) / ROWS + inset;
      return [u0, v0, u1, v1];
    }
    return { canvas: canvas, texture: texture, tileUV: tileUV };
  };
})();
