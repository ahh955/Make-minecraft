// Turns the voxel grid into chunk meshes: one quad per exposed face, per-face
// shading and atlas UVs, plus a separate unlit mesh for molten lava.
(function () {
  'use strict';
  var GA = (window.GA = window.GA || {});

  // corners: unit-cube offsets in CCW order seen from outside; uv: local 0..1 corners.
  var FACES = [
    { d: [1, 0, 0], c: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], uv: [[0, 0], [0, 1], [1, 1], [1, 0]], shade: 0.84, part: 'side' },
    { d: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], uv: [[0, 0], [1, 0], [1, 1], [0, 1]], shade: 0.80, part: 'side' },
    { d: [0, 1, 0], c: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], uv: [[0, 0], [0, 1], [1, 1], [1, 0]], shade: 1.0, part: 'top' },
    { d: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], uv: [[0, 0], [1, 0], [1, 1], [0, 1]], shade: 0.40, part: 'bottom' },
    { d: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], uv: [[0, 0], [1, 0], [1, 1], [0, 1]], shade: 0.92, part: 'side' },
    { d: [0, 0, -1], c: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], uv: [[0, 0], [0, 1], [1, 1], [1, 0]], shade: 0.70, part: 'side' }
  ];

  function ChunkMesher(world, atlas) {
    this.world = world;
    this.atlas = atlas;
    this.group = new THREE.Group();
    this.meshes = new Map();
    this.solidMat = new THREE.MeshLambertMaterial({ map: atlas.texture, vertexColors: true });
    this.lavaMat = new THREE.MeshBasicMaterial({ map: atlas.texture, vertexColors: true });
    this.builtChunks = 0;
  }

  ChunkMesher.prototype.bufferFor = function (cx, cz) {
    var w = this.world, cs = w.chunk;
    var S = {
      pos: [], nor: [], uv: [], col: [], idx: []
    };
    var L = { pos: [], nor: [], uv: [], col: [], idx: [] };
    var x0 = cx * cs, z0 = cz * cs;
    var x1 = Math.min(x0 + cs, w.sizeX), z1 = Math.min(z0 + cs, w.sizeZ);
    var maxY = 0;
    for (var hz = z0; hz < z1; hz++) {
      for (var hx = x0; hx < x1; hx++) {
        var sy = w.heights[hz * w.sizeX + hx];
        if (sy > maxY) maxY = sy;
      }
    }
    maxY = Math.min(w.height - 1, maxY + 1);

    for (var y = 0; y <= maxY; y++) {
      for (var z = z0; z < z1; z++) {
        for (var x = x0; x < x1; x++) {
          var id = w.get(x, y, z);
          if (id === 0) continue;
          var def = GA.BLOCKS[id];
          if (!def) continue;
          var isLava = id === 10;
          var target = isLava ? L : S;
          var tint = 0.93 + GA.hash3(x, y, z, 91) * 0.07;
          for (var f = 0; f < 6; f++) {
            var face = FACES[f];
            var nid = w.get(x + face.d[0], y + face.d[1], z + face.d[2]);
            if (nid !== 0) continue; // any neighbour hides the face
            var tile = isLava ? GA.BLOCKS[10].tile : def.tiles[face.part];
            var rect = this.atlas.tileUV(tile);
            var base = target.pos.length / 3;
            var shade = face.shade * tint;
            for (var k = 0; k < 4; k++) {
              var corner = face.c[k];
              target.pos.push(x + corner[0], y + corner[1], z + corner[2]);
              target.nor.push(face.d[0], face.d[1], face.d[2]);
              var lu = face.uv[k][0], lv = face.uv[k][1];
              target.uv.push(rect[0] + (rect[2] - rect[0]) * lu, rect[1] + (rect[3] - rect[1]) * lv);
              target.col.push(shade, shade, shade);
            }
            target.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
          }
        }
      }
    }
    return { solid: S, lava: L };
  };

  ChunkMesher.prototype.makeGeometry = function (buf) {
    if (buf.pos.length === 0) return null;
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(buf.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
    g.setIndex(buf.idx);
    g.computeBoundingSphere();
    return g;
  };

  ChunkMesher.prototype.buildChunk = function (cx, cz) {
    var key = cz * this.world.chunksX + cx;
    var old = this.meshes.get(key);
    if (old) {
      this.group.remove(old.solid, old.lava);
      if (old.solid) old.solid.geometry.dispose();
      if (old.lava) old.lava.geometry.dispose();
      this.meshes.delete(key);
    }
    var buffers = this.bufferFor(cx, cz);
    var entry = { solid: null, lava: null };
    var gs = this.makeGeometry(buffers.solid);
    if (gs) {
      entry.solid = new THREE.Mesh(gs, this.solidMat);
      entry.solid.matrixAutoUpdate = false;
      entry.solid.updateMatrix();
      this.group.add(entry.solid);
    }
    var gl = this.makeGeometry(buffers.lava);
    if (gl) {
      entry.lava = new THREE.Mesh(gl, this.lavaMat);
      entry.lava.matrixAutoUpdate = false;
      entry.lava.updateMatrix();
      this.group.add(entry.lava);
    }
    this.meshes.set(key, entry);
    this.builtChunks++;
  };

  ChunkMesher.prototype.rebuildAll = function () {
    var w = this.world;
    for (var cz = 0; cz < w.chunksZ; cz++) {
      for (var cx = 0; cx < w.chunksX; cx++) this.buildChunk(cx, cz);
    }
    w.dirty.clear();
  };

  // Rebuild a few pending chunks per frame so edits stay cheap.
  ChunkMesher.prototype.update = function (budget) {
    var w = this.world;
    var n = budget || 3;
    while (w.dirty.size > 0 && n > 0) {
      var key = w.dirty.values().next().value;
      w.dirty.delete(key);
      var cx = key % w.chunksX;
      var cz = Math.floor(key / w.chunksX);
      this.buildChunk(cx, cz);
      n--;
    }
  };

  GA.ChunkMesher = ChunkMesher;
})();
