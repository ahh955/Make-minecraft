// Small deterministic helpers: seeded random, value noise, clamp/lerp/smoothstep.
(function () {
  'use strict';
  var GA = (window.GA = window.GA || {});

  GA.clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
  GA.lerp = function (a, b, t) { return a + (b - a) * t; };
  GA.smoothstep = function (a, b, x) {
    var t = GA.clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  GA.mod = function (n, m) { return ((n % m) + m) % m; };

  // mulberry32: tiny deterministic generator for terrain and texturing.
  GA.makeRandom = function (seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Stable per-coordinate hash in [0,1) for crystal/colour jitter.
  GA.hash3 = function (x, y, z, seed) {
    var h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177) + Math.imul(seed | 0, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };

  // 2D value noise with smooth interpolation, and a 3-octave version.
  GA.noise2 = function (x, z, seed) {
    var xi = Math.floor(x), zi = Math.floor(z);
    var xf = x - xi, zf = z - zi;
    var u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    var a = GA.hash3(xi, 0, zi, seed), b = GA.hash3(xi + 1, 0, zi, seed);
    var c = GA.hash3(xi, 0, zi + 1, seed), d = GA.hash3(xi + 1, 0, zi + 1, seed);
    return GA.lerp(GA.lerp(a, b, u), GA.lerp(c, d, u), v);
  };

  GA.fbm2 = function (x, z, seed, octaves) {
    var total = 0, amp = 0.5, freq = 1, norm = 0;
    var n = octaves || 3;
    for (var i = 0; i < n; i++) {
      total += GA.noise2(x * freq, z * freq, seed + i * 101) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.03;
    }
    return total / norm;
  };

  GA.formatClock = function (seconds) {
    var s = Math.max(0, Math.ceil(seconds));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  };
})();
