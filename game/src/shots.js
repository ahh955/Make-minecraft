// Screenshot staging: ?shot=start|play|erupt|end drives the stage API in main.js,
// then raises window.__shotReady so a headless browser knows the frame is set.
(function () {
  'use strict';
  var GA = (window.GA = window.GA || {});

  GA.stageShot = function (game) {
    var shot = null;
    try { shot = new URLSearchParams(window.location.search).get('shot'); } catch (err) { return; }
    if (!shot) return;

    var stage = game.stage;
    var phase = 0;
    var phaseAt = 0;
    var done = false;

    function finish() {
      if (done) return;
      done = true;
      stage.ready();
    }

    function advance(now) { phase++; phaseAt = now; }

    function ground(x, z) { return stage.surfaceY(x, z); }

    function playScene(now) {
      if (phase === 0) {
        stage.start(false);
        var s = stage.spawn();
        var sx = Math.floor(s.x), sz = Math.floor(s.z);
        stage.teleport(s.x, s.y, s.z);
        stage.give(3, 20);
        stage.give(9, 12);
        // a few blocks down the open beach (south of spawn, no trees): a small
        // stone shelf with an obsidian corner and a freshly dug pit beside it
        var fz = sz + 7;
        for (var i = -2; i <= 2; i++) stage.mineAt(sx + i, ground(sx + i, fz), fz);
        var baseY = ground(sx, fz) + 1;
        for (var j = -1; j <= 1; j++) stage.placeAt(sx + j, baseY, fz, 3);
        stage.placeAt(sx + 1, baseY + 1, fz, 9);
        stage.placeAt(sx + 1, baseY + 2, fz, 9);
        stage.placeAt(sx - 3, ground(sx - 3, fz) + 1, fz, 9);
        stage.select(8);
        stage.lookAt(sx, baseY + 0.6, fz);
        stage.setCounts(4, 7, 52);
        stage.updateHudNow();
        advance(now);
        return;
      }
      if (now - phaseAt > 900) finish();
    }

    function eruptScene(now) {
      if (phase === 0) {
        stage.start(false);
        var vx = 64;
        var vz = 64;
        var standZ = 104;
        var gy = ground(vx + 9, standZ);
        stage.teleport(vx + 9, gy + 1, standZ);
        stage.lookAt(vx, 36, vz);
        stage.setElapsed(94);
        stage.setLavaLine(4);
        stage.setCounts(5, 9, 94);
        stage.forceEruption();
        stage.select(8);
        stage.updateHudNow();
        advance(now);
        return;
      }
      stage.updateHudNow();
      // let the flow run downhill so the eruption is visible in the shot
      if (now - phaseAt > 4200) finish();
    }

    function endScene(now) {
      if (phase === 0) {
        stage.start(false);
        var s = stage.spawn();
        stage.teleport(s.x, s.y, s.z);
        stage.lookAt(64, 34, 64);
        stage.setCounts(9, 14, 133);
        stage.setHealth(0);
        stage.updateHudNow();
        stage.kill('You melted in the lava');
        advance(now);
        return;
      }
      if (window.__loseShown) finish();
    }

    function titleScene(now) {
      if (phase === 0) advance(now);
      if (now - phaseAt > 800) finish();
    }

    function frame(now) {
      if (done) return;
      if (!window.__gameReady) { requestAnimationFrame(frame); return; }
      if (phaseAt === 0) phaseAt = now;
      if (shot === 'start') titleScene(now);
      else if (shot === 'play') playScene(now);
      else if (shot === 'erupt') eruptScene(now);
      else if (shot === 'end') endScene(now);
      else finish();
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  };
})();
