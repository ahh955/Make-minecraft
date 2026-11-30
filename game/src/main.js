// Boot and glue: renderer, island, screens, input wiring, scoring, the game loop.
(function () {
  'use strict';
  var GA = window.GA;
  var C = GA.Config;

  var canvas = document.getElementById('game');
  var state = {
    mode: 'title',
    health: 100,
    embers: 0,
    placed: 0,
    elapsed: 0,
    score: 0,
    selected: 2,
    inventory: {},
    lavaLineY: 0,
    dt: 0
  };

  var renderer, scene, camera, atlas, world, mesher, player, input, audio, hud;
  var embers, smoke, eruption, lavaPlane, lavaTexture, sunLight;
  var clock = new THREE.Clock();
  var titleTime = 0;
  var hurtTimer = 0;
  var hudTimer = 0;
  var lastErupting = false;
  var firstFrame = true;
  var seed = 7;
  var flashTimer = null;

  function seedFromUrl() {
    try {
      var p = new URLSearchParams(window.location.search).get('seed');
      if (p !== null) return (parseInt(p, 10) || 7) | 0;
    } catch (e) { /* ignore */ }
    return 7;
  }

  // ---------------------------------------------------------------- scene
  function buildSky() {
    var c = document.createElement('canvas');
    c.width = 4; c.height = 256;
    var g = c.getContext('2d');
    var grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#0a0610');
    grad.addColorStop(0.45, '#24111a');
    grad.addColorStop(0.72, '#5c2a20');
    grad.addColorStop(0.88, '#a84926');
    grad.addColorStop(1.0, '#d9743a');
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 256);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    var sky = new THREE.Mesh(
      new THREE.SphereGeometry(700, 32, 24),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    sky.renderOrder = -10;
    scene.add(sky);
    return sky;
  }

  function lavaPlaneTexture() {
    var src = atlas.canvas;
    var tile = 32;
    var c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(src, 2 * tile, 2 * tile, tile, tile, 0, 0, 128, 128);
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(70, 70);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  function init() {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(new THREE.Color('#321814'), 0.0034);

    camera = new THREE.PerspectiveCamera(74, window.innerWidth / window.innerHeight, 0.08, 1600);

    buildSky();

    var hemi = new THREE.HemisphereLight(0xc07a58, 0x1a0f0c, 0.85);
    scene.add(hemi);
    sunLight = new THREE.DirectionalLight(0xffb98a, 2.1);
    sunLight.position.set(150, 210, 60);
    scene.add(sunLight);
    var fill = new THREE.DirectionalLight(0x6a3a50, 0.5);
    fill.position.set(-120, 90, -80);
    scene.add(fill);

    atlas = GA.createTextureAtlas(2029);
    world = new GA.VoxelWorld();
    seed = seedFromUrl();
    world.load(GA.generateIsland(seed));
    mesher = new GA.ChunkMesher(world, atlas);
    scene.add(mesher.group);
    mesher.rebuildAll();

    var ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(1400, 1400),
      new THREE.MeshBasicMaterial({ color: 0x0c1c22 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(64, C.world.seaLevel, 64);
    scene.add(ocean);

    lavaTexture = lavaPlaneTexture();
    lavaPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1200, 1200),
      new THREE.MeshBasicMaterial({
        map: lavaTexture,
        transparent: true,
        opacity: 0.93,
        color: 0xffb070,
        side: THREE.DoubleSide,
        depthWrite: true
      })
    );
    lavaPlane.rotation.x = -Math.PI / 2;
    lavaPlane.position.set(64, 0, 64);
    scene.add(lavaPlane);

    var craterGlow = new THREE.PointLight(0xff5a14, 380, 90, 2);
    craterGlow.position.set(C.volcano.centerX, 41, C.volcano.centerZ);
    scene.add(craterGlow);

    embers = new GA.Particles(scene, { capacity: 520, additive: true, gravity: 7, drag: 0.65 });
    smoke = new GA.Particles(scene, { capacity: 280, additive: false, gravity: 0.4, drag: 0.5 });
    player = new GA.Player(world);
    input = new GA.Input(canvas);
    audio = new GA.Audio();
    hud = new GA.Hud();
    eruption = new GA.Eruption(world, embers, smoke, audio);

    bindEvents();
    resetState(false);
    updatePixelScale();

    expose();
    animate();
    if (GA.stageShot) GA.stageShot(game);
  }

  function updatePixelScale() {
    var s = window.innerHeight * 0.42 * Math.min(window.devicePixelRatio || 1, 2);
    embers.setPixelScale(s);
    smoke.setPixelScale(s);
  }

  // ---------------------------------------------------------------- state
  function resetInventory() {
    state.inventory = { 1: 12, 2: 18, 3: 20, 4: 8, 5: 8, 6: 6, 7: 4, 8: 0, 9: 0 };
  }

  function resetState(regenerate) {
    if (regenerate) {
      seed = (Math.random() * 1e9) | 0;
      world.load(GA.generateIsland(seed));
      mesher.rebuildAll();
    }
    state.health = 100;
    state.embers = 0;
    state.placed = 0;
    state.elapsed = 0;
    state.score = 0;
    state.selected = 2;
    state.lavaLineY = 0;
    resetInventory();
    player.reset(world.spawn);
    eruption.reset();
    lavaPlane.position.y = 0;
    input.yaw = 0;
    input.pitch = 0.16;
    hurtTimer = 0;
    lastErupting = false;
    hud.setAlert(null);
  }

  function score() {
    return state.embers + state.placed + Math.floor(state.elapsed);
  }

  // ---------------------------------------------------------------- actions
  function targetBlock() {
    var dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    return world.raycast(camera.position.x, camera.position.y, camera.position.z, dir.x, dir.y, dir.z, C.rules.reach);
  }

  function intersectsPlayer(x, y, z) {
    var p = player.pos, hw = player.half;
    return (x + 1 > p.x - hw && x < p.x + hw &&
      z + 1 > p.z - hw && z < p.z + hw &&
      y + 1 > p.y && y < p.y + player.height);
  }

  function chips(x, y, z, color) {
    embers.burst(x + 0.5, y + 0.5, z + 0.5, {
      count: 8, speed: 3.4, up: 1.6, spread: 0.55,
      color: color || 0xa08668, size: 0.2, life: 0.8, gravity: 12
    });
  }

  function mineBlockAt(x, y, z, silent) {
    var id = world.get(x, y, z);
    if (id === 0 || id === 10) return false;
    if (!world.set(x, y, z, 0)) return false;
    var drop = GA.BLOCKS[id].drop || id;
    state.inventory[drop] = (state.inventory[drop] || 0) + 1;
    if (id === 8) {
      state.embers++;
      if (!silent) { audio.ember(); hud.toast('Ember ore +1'); }
    } else if (!silent) {
      hud.toast(GA.BLOCKS[id].name + ' +1');
    }
    if (!silent) {
      audio.mine(id);
      chips(x, y, z, GA.BLOCKS[id].color);
    }
    state.score = score();
    return true;
  }

  function placeBlockAt(x, y, z, id, silent) {
    if (id === undefined) id = C.inventoryOrder[state.selected];
    if (!id || !GA.BLOCKS[id] || id === 10) return false;
    if (y < 0 || y >= world.height) return false;
    if (world.get(x, y, z) !== 0) return false;
    if (intersectsPlayer(x, y, z)) {
      if (!silent) hud.toast('No room to build there');
      return false;
    }
    if ((state.inventory[id] || 0) <= 0) {
      if (!silent) hud.toast('No ' + GA.BLOCKS[id].name + ' left - mine more');
      return false;
    }
    world.set(x, y, z, id);
    state.inventory[id]--;
    state.placed++;
    state.score = score();
    if (!silent) {
      audio.place();
      chips(x, y, z, GA.BLOCKS[id].color);
    }
    return true;
  }

  function mine() {
    if (state.mode !== 'playing') return;
    var hit = targetBlock();
    if (!hit) return;
    if (hit.block === 10) {
      hud.toast('Lava cannot be mined - let it cool');
      return;
    }
    mineBlockAt(hit.x, hit.y, hit.z, false);
  }

  function build() {
    if (state.mode !== 'playing') return;
    var hit = targetBlock();
    if (!hit) return;
    var x = hit.x + hit.nx, y = hit.y + hit.ny, z = hit.z + hit.nz;
    placeBlockAt(x, y, z, C.inventoryOrder[state.selected], false);
  }

  function cycleHotbar(dir) {
    var n = C.inventoryOrder.length;
    state.selected = GA.mod(state.selected + dir, n);
    audio.ui();
  }

  // ---------------------------------------------------------------- screens
  function show(id, visible) {
    document.getElementById(id).classList.toggle('hidden', !visible);
  }

  function flash() {
    var el = document.getElementById('flash');
    el.classList.add('on');
    if (flashTimer) clearTimeout(flashTimer);
    flashTimer = setTimeout(function () { el.classList.remove('on'); }, 260);
  }

  function startGame(requestLock) {
    if (state.mode === 'dead') resetState(false);
    audio.init();
    audio.ui();
    show('title', false);
    show('lose', false);
    show('pause', false);
    hud.show(true);
    state.mode = 'playing';
    clock.getDelta();
    if (requestLock !== false) input.requestLock();
  }

  function restartGame(requestLock) {
    resetState(true);
    startGame(requestLock);
    hud.toast('A fresh island - the mountain is already grumbling');
  }

  function die(cause) {
    if (state.mode === 'dead' || state.mode === 'title') return;
    state.mode = 'dead';
    state.health = 0;
    state.score = score();
    audio.death();
    input.releaseLock();
    hud.setAlert(null);
    hud.show(false);
    flash();
    document.getElementById('loseCause').textContent = cause;
    document.getElementById('loseScore').textContent = state.score;
    document.getElementById('loseEmbers').textContent = state.embers;
    document.getElementById('losePlaced').textContent = state.placed;
    document.getElementById('loseTime').textContent = Math.floor(state.elapsed) + 's';
    setTimeout(function () {
      if (state.mode !== 'dead') return;
      show('lose', true);
      window.__loseShown = true;
    }, 550);
  }

  function pauseGame() {
    if (state.mode !== 'playing') return;
    state.mode = 'paused';
    show('pause', true);
  }

  function resumeGame() {
    if (state.mode !== 'paused') return;
    show('pause', false);
    state.mode = 'playing';
    audio.init();
    input.requestLock();
  }

  function bindEvents() {
    document.getElementById('playBtn').addEventListener('click', function () {
      audio.init();
      startGame(true);
    });
    document.getElementById('restartTitleBtn').addEventListener('click', function () {
      audio.init();
      restartGame(true);
    });
    document.getElementById('restartBtn').addEventListener('click', function () {
      restartGame(true);
    });
    document.getElementById('resumeBtn').addEventListener('click', function () {
      resumeGame();
    });
    canvas.addEventListener('mousedown', function () {
      if (state.mode === 'playing' && !input.locked) input.requestLock();
    });

    input.onMine = mine;
    input.onBuild = build;
    input.onHotbar = cycleHotbar;
    input.onLook = function () { /* camera is applied in the loop */ };
    input.onLockChange = function (locked) {
      if (!locked && state.mode === 'playing' && input.everLocked) pauseGame();
    };
    input.onKey = function (code) {
      if (code === 'KeyR') {
        audio.init();
        restartGame(false);
        return;
      }
      if (state.mode === 'title' || state.mode === 'dead') {
        if (code === 'Space' || code === 'Enter') {
          audio.init();
          if (state.mode === 'dead') resetState(true);
          startGame(true);
        }
        return;
      }
      if (state.mode !== 'playing') return;
      var m = /^Digit([1-9])$/.exec(code);
      if (m) {
        state.selected = parseInt(m[1], 10) - 1;
        audio.ui();
      }
    };

    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      updatePixelScale();
    });
  }

  // ---------------------------------------------------------------- loop
  function updateTitle(dt) {
    titleTime += dt;
    var angle = titleTime * 0.055;
    camera.position.set(64 + Math.sin(angle) * 88, 60 + Math.sin(titleTime * 0.21) * 3, 64 + Math.cos(angle) * 88);
    camera.lookAt(64, 30, 64);
  }

  function updatePlaying(dt) {
    state.elapsed += dt;
    var ms = input.moveState();
    if (ms.jump && player.onGround) audio.jump();
    player.update(dt, ms, input.yaw);
    eruption.update(dt, state.elapsed, false);

    state.lavaLineY = Math.min(C.world.height - 2, state.lavaLineY + C.rules.lavaLineSpeed * dt);
    lavaPlane.position.y = state.lavaLineY;
    lavaTexture.offset.y -= dt * 0.012;

    var inLava = world.get(Math.floor(player.pos.x), Math.floor(player.pos.y + 0.45), Math.floor(player.pos.z)) === 10 ||
      world.get(Math.floor(player.pos.x), Math.floor(player.pos.y + 0.05), Math.floor(player.pos.z)) === 10;
    if (inLava) {
      state.health -= C.rules.lavaDamagePerSecond * dt;
      hurtTimer -= dt;
      if (hurtTimer <= 0) { audio.hurt(); hurtTimer = 0.75; }
      if (state.health <= 0) { die('You melted in the lava'); return; }
    }
    if (state.lavaLineY > player.pos.y + 0.2) { die('The lava line swallowed you'); return; }

    if (eruption.active && !lastErupting) {
      hud.setAlert('ERUPTION');
      flash();
      hud.toast('The crater is spilling - get uphill');
    } else if (!eruption.active && lastErupting) {
      hud.setAlert(null);
      hud.toast('The flow cools to obsidian');
    }
    lastErupting = eruption.active;

    player.applyCamera(camera, input.yaw, input.pitch);
    if (eruption.shake > 0.001) {
      var s = eruption.shake * 0.14;
      camera.position.x += (Math.random() - 0.5) * s;
      camera.position.y += (Math.random() - 0.5) * s;
      camera.position.z += (Math.random() - 0.5) * s;
    }
  }

  function updateHud(dt) {
    hudTimer += dt;
    if (hudTimer < 0.08) return;
    hudTimer = 0;
    state.score = score();
    var total = 0;
    for (var k in state.inventory) total += state.inventory[k];
    hud.update({
      health: state.health,
      score: state.score,
      embers: state.embers,
      placed: state.placed,
      seconds: Math.floor(state.elapsed),
      blocksLeft: total,
      eruptionIn: eruption.nextIn(state.elapsed),
      erupting: eruption.active,
      lavaLine: Math.floor(state.lavaLineY),
      selected: state.selected,
      inventory: state.inventory,
      dt: 0.08
    });
  }

  function animate() {
    requestAnimationFrame(animate);
    var dt = Math.min(clock.getDelta(), 0.05);
    state.dt = dt;

    if (state.mode === 'playing') {
      updatePlaying(dt);
    } else if (state.mode === 'title') {
      updateTitle(dt);
    }

    if (state.mode !== 'paused') {
      embers.update(dt);
      smoke.update(dt);
      lavaTexture.offset.x += dt * 0.004;
    }
    mesher.update(4);

    if (state.mode === 'playing') updateHud(dt);
    renderer.render(scene, camera);

    if (firstFrame) {
      firstFrame = false;
      window.__gameReady = true;
    }
  }

  // ---------------------------------------------------------------- staging (screenshots / verification)
  var stage = {
    start: function (lock) { startGame(lock === true); },
    restart: function () { restartGame(false); },
    teleport: function (x, y, z) {
      player.pos.set(x, y + 0.02, z);
      player.vel.set(0, 0, 0);
      player.applyCamera(camera, input.yaw, input.pitch);
    },
    lookAt: function (tx, ty, tz) {
      var p = player.pos;
      var dx = tx - p.x, dy = ty - (p.y + player.eye), dz = tz - p.z;
      var horiz = Math.sqrt(dx * dx + dz * dz);
      input.yaw = Math.atan2(-dx, -dz);
      input.pitch = Math.atan2(dy, horiz);
      player.applyCamera(camera, input.yaw, input.pitch);
    },
    mineAt: function (x, y, z) { return mineBlockAt(x, y, z, true); },
    placeAt: function (x, y, z, id) { return placeBlockAt(x, y, z, id, true); },
    give: function (id, n) { state.inventory[id] = (state.inventory[id] || 0) + (n || 1); },
    select: function (i) { state.selected = GA.clamp(i, 0, 8); },
    setElapsed: function (t) { state.elapsed = t; },
    setLavaLine: function (y) { state.lavaLineY = y; lavaPlane.position.y = y; },
    setHealth: function (h) { state.health = h; },
    setCounts: function (embers, placed, elapsed) {
      state.embers = embers; state.placed = placed; state.elapsed = elapsed;
      state.score = score();
    },
    forceEruption: function () {
      eruption.nextAt = state.elapsed;
      eruption.start();
      eruption.nextAt = state.elapsed + C.rules.eruptionEvery;
    },
    kill: function (cause) { die(cause || 'The lava line swallowed you'); },
    surfaceY: function (x, z) { return world.surfaceY(x, z); },
    spawn: function () { return world.spawn; },
    terrain: function (x, z) { return world.get(x, Math.floor(world.surfaceY(x, z)), z); },
    updateHudNow: function () { updateHud(1); },
    ready: function () { window.__shotReady = true; }
  };

  // The debug/stage handle. init() fills it once the world, player, input and the
  // rest exist: built as an object literal before init ran, its world, player,
  // input, eruption, hud and audio fields all read back as undefined.
  var game = {};

  function expose() {
    game.state = state;
    game.stage = stage;
    game.start = startGame;
    game.restart = restartGame;
    game.mine = mine;
    game.build = build;
    game.world = world;
    game.eruption = eruption;
    game.player = player;
    game.input = input;
    game.hud = hud;
    game.audio = audio;
    window.GA.game = game;
  }

  init();
})();
