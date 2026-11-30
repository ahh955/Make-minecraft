// Island generator: black-sand shore, basalt cliffs, one volcano with a lava lake,
// ember veins in the rock, trees, and a lava gully running down the south face.
(function () {
  'use strict';
  var GA = (window.GA = window.GA || {});

  GA.generateIsland = function (seed) {
    seed = (seed | 0) || 7;
    var C = GA.Config;
    var W = C.world.sizeX, D = C.world.sizeZ, H = C.world.height;
    var seaLevel = C.world.seaLevel;
    var cx = C.island.centerX, cz = C.island.centerZ, R = C.island.radius;
    var vx = C.volcano.centerX, vz = C.volcano.centerZ;

    var data = new Uint8Array(W * D * H);
    var heights = new Uint8Array(W * D);   // top non-air y of each column
    var surface = new Uint8Array(W * D);   // block that sits on top
    var hmap = new Float32Array(W * D);    // unrounded ground height

    var B = GA.BLOCKS;
    var AIR = 0, GRASS = 1, DIRT = 2, STONE = 3, SAND = 4, BASALT = 5;
    var WOOD = 6, LEAVES = 7, EMBER = 8, OBSIDIAN = 9, LAVA = 10;

    function col(x, z) { return z * W + x; }
    function idx(x, y, z) { return (y * D + z) * W + x; }

    function set(x, y, z, id) {
      if (x < 0 || x >= W || y < 0 || y >= H || z < 0 || z >= D) return;
      data[idx(x, y, z)] = id;
    }

    // ---- pass 1: shape ----------------------------------------------------
    for (var z = 0; z < D; z++) {
      for (var x = 0; x < W; x++) {
        var dx = x - cx, dz = z - cz;
        var dist = Math.sqrt(dx * dx + dz * dz);
        var edge = 1 - GA.smoothstep(0.60, 1.02, dist / R);
        var n = GA.fbm2(x * 0.045, z * 0.045, seed, 3) - 0.5;
        var base = 7.8 + 7.0 * edge + n * 4.0 * edge;

        var vdx = x - vx, vdz = z - vz;
        var dv = Math.sqrt(vdx * vdx + vdz * vdz);
        var h;
        if (dv < 7) {
          // crater bowl, its floor is filled with lava further down
          h = 35 + 2.4 * (dv / 7) * (dv / 7);
        } else {
          h = base + 33 * GA.smoothstep(26, 7, dv);
        }
        // a gully down the south flank: the volcano leaks toward the beach
        if (vdz > 0 && Math.abs(vdx) < 7 && dv > 6 && dv < 39) {
          h -= 4.2 * (1 - GA.smoothstep(0, 7, Math.abs(vdx)));
        }
        hmap[col(x, z)] = GA.clamp(h, 7.2, H - 6);
      }
    }

    // ---- pass 2: fill columns --------------------------------------------
    for (z = 0; z < D; z++) {
      for (x = 0; x < W; x++) {
        var c = col(x, z);
        var g = Math.floor(hmap[c]);
        var vdx2 = x - vx, vdz2 = z - vz;
        var dv2 = Math.sqrt(vdx2 * vdx2 + vdz2 * vdz2);
        var hx0 = hmap[col(Math.max(0, x - 1), z)];
        var hx1 = hmap[col(Math.min(W - 1, x + 1), z)];
        var hz0 = hmap[col(x, Math.max(0, z - 1))];
        var hz1 = hmap[col(x, Math.min(D - 1, z + 1))];
        var slope = (Math.abs(hx1 - hx0) + Math.abs(hz1 - hz0)) * 0.5;
        var r = GA.hash3(x, 0, z, seed + 17);

        var top;
        if (dv2 < 7.2) {
          top = null; // handled as the lava lake below
        } else if (g <= seaLevel + 1.4) {
          top = SAND;
        } else if (g > 32 || slope > 2.1) {
          top = BASALT;
        } else if (dv2 < 12.5) {
          top = BASALT;
        } else if (slope > 1.35) {
          top = STONE;
        } else if (r < 0.035) {
          top = BASALT;
        } else {
          top = GRASS;
        }

        if (top === null) {
          // lava lake: floor 33, obsidian shell, molten surface at y 38
          for (var y0 = 0; y0 <= 38; y0++) {
            var id0 = STONE;
            if (y0 >= 33) id0 = LAVA;
            if (y0 >= 29 && y0 < 33) id0 = OBSIDIAN;
            if (y0 === 0) id0 = STONE;
            set(x, y0, z, id0);
          }
          heights[c] = 38;
          surface[c] = LAVA;
          continue;
        }

        for (var y = 0; y <= g; y++) {
          var depth = g - y;
          var id = STONE;
          if (depth === 0) {
            id = top;
          } else if (depth <= 3) {
            id = top === SAND ? SAND : top === GRASS ? DIRT : STONE;
          }
          // ember veins in the rock; a few break the surface and glow
          if (id === STONE && y < 24 && GA.hash3(x, y, z, seed + 31) < 0.013) id = EMBER;
          if (depth === 0 && (id === BASALT || id === STONE) && r > 0.988) id = EMBER;
          if (depth === 0 && id === BASALT && dv2 < 15 && r > 0.94) id = OBSIDIAN;
          set(x, y, z, id);
        }
        heights[c] = g;
        surface[c] = data[idx(x, g, z)];
      }
    }

    // ---- pass 3: a shallow lava creek in the south gully -----------------
    for (z = 0; z < D; z++) {
      for (x = 0; x < W; x++) {
        var c3 = col(x, z);
        var vdx3 = x - vx, vdz3 = z - vz;
        var dv3 = Math.sqrt(vdx3 * vdx3 + vdz3 * vdz3);
        if (vdz3 <= 0 || dv3 < 7.4 || dv3 > 34) continue;
        var ad = Math.abs(vdx3);
        if (ad > 2.6) continue;
        var h3 = heights[c3];
        if (surface[c3] === LAVA) continue;
        set(x, h3 + 1, z, LAVA);
        heights[c3] = h3 + 1;
        surface[c3] = LAVA;
        if (ad > 2.0) { // charred banks
          set(x, h3, z, OBSIDIAN);
          surface[c3] = OBSIDIAN;
          heights[c3] = h3;
        }
      }
    }

    // ---- pass 4: trees ----------------------------------------------------
    var trnd = GA.makeRandom(seed * 131 + 7);
    var trees = [];
    for (var attempt = 0; attempt < 900; attempt++) {
      var tx = 10 + Math.floor(trnd() * (W - 20));
      var tz = 10 + Math.floor(trnd() * (D - 20));
      var tc = col(tx, tz);
      if (surface[tc] !== GRASS) continue;
      var th = heights[tc];
      if (th < seaLevel + 2 || th > 27) continue;
      var tdv = Math.sqrt((tx - vx) * (tx - vx) + (tz - vz) * (tz - vz));
      if (tdv < 17) continue;
      var clear = true;
      for (var t = 0; t < trees.length; t++) {
        if (Math.abs(trees[t][0] - tx) < 5 && Math.abs(trees[t][1] - tz) < 5) { clear = false; break; }
      }
      if (!clear) continue;
      trees.push([tx, tz]);

      var len = 4 + Math.floor(trnd() * 3);
      for (var ty = 1; ty <= len; ty++) set(tx, th + ty, tz, WOOD);
      var crownY = th + len;
      for (var lz = -2; lz <= 2; lz++) {
        for (var lx = -2; lx <= 2; lx++) {
          for (var ly = -1; ly <= 1; ly++) {
            var d2 = lx * lx + lz * lz + ly * ly;
            if (d2 > 5) continue;
            if (ly === 1 && d2 > 2) continue;
            if (lx === 0 && lz === 0 && ly < 1) continue;
            var wy = crownY + ly;
            if (wy >= H) continue;
            if (getRaw(tx + lx, wy, tz + lz) === AIR) set(tx + lx, wy, tz + lz, LEAVES);
          }
        }
      }
      var topY = crownY + 1;
      if (topY < H && getRaw(tx, topY, tz) === AIR) set(tx, topY, tz, LEAVES);
      heights[tc] = Math.max(heights[tc], topY);
      surface[tc] = GRASS;
    }

    function getRaw(x, y, z) {
      if (x < 0 || x >= W || y < 0 || y >= H || z < 0 || z >= D) return AIR;
      return data[idx(x, y, z)];
    }

    // ---- spawn: a black-sand beach facing the cone -----------------------
    var spawnX = Math.floor(cx), spawnZ = 0, spawnY = 0;
    var found = false;
    for (var sz = D - 8; sz > D * 0.55; sz--) {
      var sc = col(spawnX, sz);
      if (heights[sc] >= seaLevel + 1 && surface[sc] !== LAVA && surface[sc] !== WOOD && surface[sc] !== LEAVES) {
        spawnZ = sz;
        spawnY = heights[sc] + 1;
        found = true;
        break;
      }
    }
    if (!found) { spawnZ = cz + 46; spawnY = heights[col(spawnX, spawnZ)] + 1; }

    // clear a little camp at the spawn point
    for (var cz2 = -3; cz2 <= 3; cz2++) {
      for (var cx2 = -3; cx2 <= 3; cx2++) {
        for (var cy2 = 1; cy2 <= 6; cy2++) {
          if (getRaw(spawnX + cx2, spawnY + cy2 - 1, spawnZ + cz2) !== AIR) {
            set(spawnX + cx2, spawnY + cy2 - 1, spawnZ + cz2, AIR);
          }
        }
      }
    }

    return {
      seed: seed,
      data: data,
      heights: heights,
      surface: surface,
      width: W,
      depth: D,
      height: H,
      spawn: { x: spawnX + 0.5, y: spawnY, z: spawnZ + 0.5 }
    };
  };
})();
