// Gunung Api - all tunable numbers and the block table in one place.
(function () {
  'use strict';
  var GA = (window.GA = window.GA || {});

  // Block ids are indices into this table; 0 is empty air.
  GA.BLOCKS = [
    { id: 0, key: 'air', name: 'Air', solid: false, placeable: false, tile: null },
    { id: 1, key: 'grass', name: 'Grass', solid: true, placeable: true, drop: 1, tiles: { top: 0, side: 1, bottom: 2 }, color: '#5d8f3d' },
    { id: 2, key: 'dirt', name: 'Dirt', solid: true, placeable: true, drop: 2, tiles: { top: 2, side: 2, bottom: 2 }, color: '#6c4c2e' },
    { id: 3, key: 'stone', name: 'Stone', solid: true, placeable: true, drop: 3, tiles: { top: 3, side: 3, bottom: 3 }, color: '#6d6c72' },
    { id: 4, key: 'sand', name: 'Black Sand', solid: true, placeable: true, drop: 4, tiles: { top: 4, side: 4, bottom: 4 }, color: '#3a342f' },
    { id: 5, key: 'basalt', name: 'Basalt', solid: true, placeable: true, drop: 5, tiles: { top: 5, side: 5, bottom: 5 }, color: '#2f3037' },
    { id: 6, key: 'wood', name: 'Wood', solid: true, placeable: true, drop: 6, tiles: { top: 6, side: 6, bottom: 6 }, color: '#5e4224' },
    { id: 7, key: 'leaves', name: 'Leaves', solid: true, placeable: true, drop: 7, tiles: { top: 7, side: 7, bottom: 7 }, color: '#406a2e' },
    { id: 8, key: 'ember', name: 'Ember Ore', solid: true, placeable: true, drop: 8, tiles: { top: 8, side: 8, bottom: 8 }, color: '#8a4b25' },
    { id: 9, key: 'obsidian', name: 'Obsidian', solid: true, placeable: true, drop: 9, tiles: { top: 9, side: 9, bottom: 9 }, color: '#251d34' },
    { id: 10, key: 'lava', name: 'Lava', solid: false, placeable: false, tile: 10, color: '#ff6a1c' }
  ];

  // A block is solid for walking and for hiding the face behind it.
  GA.isSolid = function (id) { return id !== 0 && id !== 10; };
  GA.isOpaque = function (id) { return id !== 0; };

  GA.Config = {
    world: { sizeX: 128, sizeZ: 128, height: 80, seaLevel: 9, chunk: 16 },
    island: { centerX: 64, centerZ: 64, radius: 56 },
    volcano: { centerX: 64, centerZ: 64, radius: 26, height: 34, craterFloor: 37 },
    player: {
      spawnX: 64,
      spawnZ: 110,
      eye: 1.62,
      halfWidth: 0.32,
      height: 1.78,
      walkSpeed: 4.8,
      sprintSpeed: 6.9,
      jumpSpeed: 8.4,
      gravity: 26
    },
    rules: {
      eruptionEvery: 90,
      eruptionDuration: 13,
      lavaLineStart: 0,
      lavaLineSpeed: 0.062,
      lavaDamagePerSecond: 42,
      reach: 6.5
    },
    palette: {
      skyTop: '#120c14',
      skyBottom: '#5b2a20',
      fog: '#2b1512',
      lava: '#ff7a20'
    }
  };
})();
