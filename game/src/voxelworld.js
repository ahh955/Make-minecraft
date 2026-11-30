// Voxel storage: a flat byte grid with chunk dirty tracking, surface queries and a DDA raycast.
(function () {
  'use strict';
  var GA = (window.GA = window.GA || {});

  function VoxelWorld() {
    var C = GA.Config.world;
    this.sizeX = C.sizeX;
    this.sizeZ = C.sizeZ;
    this.height = C.height;
    this.chunk = C.chunk;
    this.data = new Uint8Array(C.sizeX * C.sizeZ * C.height);
    this.heights = new Uint8Array(C.sizeX * C.sizeZ);
    this.surface = new Uint8Array(C.sizeX * C.sizeZ);
    this.spawn = { x: 64.5, y: 20, z: 110.5 };
    this.dirty = new Set();
    this.seed = 7;
    this.chunksX = Math.ceil(this.sizeX / this.chunk);
    this.chunksZ = Math.ceil(this.sizeZ / this.chunk);
  }

  VoxelWorld.prototype.idx = function (x, y, z) {
    return (y * this.sizeZ + z) * this.sizeX + x;
  };

  VoxelWorld.prototype.inBounds = function (x, y, z) {
    return x >= 0 && x < this.sizeX && y >= 0 && y < this.height && z >= 0 && z < this.sizeZ;
  };

  VoxelWorld.prototype.get = function (x, y, z) {
    x |= 0; y |= 0; z |= 0;
    if (y < 0) return 3; // bedrock below the world reads as stone
    if (x < 0 || x >= this.sizeX || y >= this.height || z < 0 || z >= this.sizeZ) return 0;
    return this.data[this.idx(x, y, z)];
  };

  VoxelWorld.prototype.solidAt = function (x, y, z) {
    return GA.isSolid(this.get(x, y, z));
  };

  VoxelWorld.prototype.load = function (gen) {
    this.data = gen.data;
    this.heights = gen.heights;
    this.surface = gen.surface;
    this.spawn = gen.spawn;
    this.seed = gen.seed;
    this.dirty.clear();
    for (var cz = 0; cz < this.chunksZ; cz++) {
      for (var cx = 0; cx < this.chunksX; cx++) this.dirty.add(cz * this.chunksX + cx);
    }
  };

  VoxelWorld.prototype.markDirtyAt = function (x, z) {
    var cx = Math.floor(x / this.chunk);
    var cz = Math.floor(z / this.chunk);
    this.dirty.add(cz * this.chunksX + cx);
    var lx = x - cx * this.chunk, lz = z - cz * this.chunk;
    if (lx === 0 && cx > 0) this.dirty.add(cz * this.chunksX + cx - 1);
    if (lx === this.chunk - 1 && cx < this.chunksX - 1) this.dirty.add(cz * this.chunksX + cx + 1);
    if (lz === 0 && cz > 0) this.dirty.add((cz - 1) * this.chunksX + cx);
    if (lz === this.chunk - 1 && cz < this.chunksZ - 1) this.dirty.add((cz + 1) * this.chunksX + cx);
  };

  VoxelWorld.prototype.set = function (x, y, z, id) {
    x |= 0; y |= 0; z |= 0;
    if (!this.inBounds(x, y, z)) return false;
    var i = this.idx(x, y, z);
    if (this.data[i] === id) return false;
    this.data[i] = id;
    var c = z * this.sizeX + x;
    var h = this.heights[c];
    if (id !== 0) {
      if (y > h) {
        this.heights[c] = y;
        this.surface[c] = id;
      } else if (y === h) {
        this.surface[c] = id;
      }
    } else if (y === h) {
      var ny = y;
      while (ny > 0 && this.data[this.idx(x, ny, z)] === 0) ny--;
      this.heights[c] = ny;
      this.surface[c] = this.data[this.idx(x, ny, z)];
    }
    this.markDirtyAt(x, z);
    return true;
  };

  // Highest non-air block in a column (heights is kept current by set()).
  VoxelWorld.prototype.surfaceY = function (x, z) {
    if (x < 0 || x >= this.sizeX || z < 0 || z >= this.sizeZ) return 0;
    return this.heights[z * this.sizeX + x];
  };

  // Amanatides & Woo voxel walk. Returns the first non-air block and the face normal.
  VoxelWorld.prototype.raycast = function (ox, oy, oz, dx, dy, dz, maxDist) {
    var x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
    var stepX = dx > 0 ? 1 : -1, stepY = dy > 0 ? 1 : -1, stepZ = dz > 0 ? 1 : -1;
    var tDeltaX = Math.abs(1 / (dx || 1e-9));
    var tDeltaY = Math.abs(1 / (dy || 1e-9));
    var tDeltaZ = Math.abs(1 / (dz || 1e-9));
    var boundX = dx > 0 ? x + 1 - ox : ox - x;
    var boundY = dy > 0 ? y + 1 - oy : oy - y;
    var boundZ = dz > 0 ? z + 1 - oz : oz - z;
    var tMaxX = tDeltaX * boundX;
    var tMaxY = tDeltaY * boundY;
    var tMaxZ = tDeltaZ * boundZ;
    var nx = 0, ny = 0, nz = 0;
    var t = 0;
    for (var i = 0; i < 256; i++) {
      var id = this.get(x, y, z);
      if (id !== 0) return { x: x, y: y, z: z, nx: nx, ny: ny, nz: nz, block: id, distance: t };
      if (tMaxX < tMaxY && tMaxX < tMaxZ) {
        x += stepX; t = tMaxX; tMaxX += tDeltaX; nx = -stepX; ny = 0; nz = 0;
      } else if (tMaxY < tMaxZ) {
        y += stepY; t = tMaxY; tMaxY += tDeltaY; nx = 0; ny = -stepY; nz = 0;
      } else {
        z += stepZ; t = tMaxZ; tMaxZ += tDeltaZ; nx = 0; ny = 0; nz = -stepZ;
      }
      if (t > maxDist) break;
    }
    return null;
  };

  GA.VoxelWorld = VoxelWorld;
})();
