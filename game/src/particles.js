// GPU point sprites with a tiny custom shader: sparks, smoke and block chips.
(function () {
  'use strict';
  var GA = (window.GA = window.GA || {});

  var VERT = [
    'attribute float aSize;',
    'attribute float aAlpha;',
    'attribute vec3 aColor;',
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'uniform float uPixelScale;',
    'void main() {',
    '  vColor = aColor;',
    '  vAlpha = aAlpha;',
    '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
    '  gl_PointSize = aSize * uPixelScale / max(1.0, -mv.z);',
    '  gl_Position = projectionMatrix * mv;',
    '}'
  ].join('\n');

  var FRAG = [
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'void main() {',
    '  vec2 d = gl_PointCoord - vec2(0.5);',
    '  float r = length(d);',
    '  if (r > 0.5) discard;',
    '  float soft = smoothstep(0.5, 0.05, r);',
    '  gl_FragColor = vec4(vColor, vAlpha * soft);',
    '}'
  ].join('\n');

  function Particles(scene, options) {
    options = options || {};
    this.cap = options.capacity || 300;
    this.gravity = options.gravity === undefined ? 9 : options.gravity;
    this.drag = options.drag === undefined ? 0.5 : options.drag;
    this.blend = options.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    this.positions = new Float32Array(this.cap * 3);
    this.colors = new Float32Array(this.cap * 3);
    this.sizes = new Float32Array(this.cap);
    this.alphas = new Float32Array(this.cap);
    this.vels = new Float32Array(this.cap * 3);
    this.life = new Float32Array(this.cap);
    this.maxLife = new Float32Array(this.cap);
    this.cursor = 0;

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(64, 40, 64), 400);

    this.material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { uPixelScale: { value: 600 } },
      transparent: true,
      depthWrite: false,
      blending: this.blend
    });
    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    scene.add(this.points);
    this.geo = geo;
  }

  Particles.prototype.setPixelScale = function (scale) {
    this.material.uniforms.uPixelScale.value = scale;
  };

  /**
   * burst(x, y, z, { count, speed, spread, color, size, life, up, gravity })
   */
  Particles.prototype.burst = function (x, y, z, opts) {
    var o = opts || {};
    var count = o.count || 10;
    var color = new THREE.Color(o.color === undefined ? 0xff8a2a : o.color);
    var speed = o.speed === undefined ? 3 : o.speed;
    for (var i = 0; i < count; i++) {
      var k = this.cursor;
      this.cursor = (this.cursor + 1) % this.cap;
      this.positions[k * 3] = x + (Math.random() - 0.5) * (o.spread || 0.3);
      this.positions[k * 3 + 1] = y + (Math.random() - 0.5) * (o.spread || 0.3);
      this.positions[k * 3 + 2] = z + (Math.random() - 0.5) * (o.spread || 0.3);
      var dirX = (Math.random() - 0.5) * 2;
      var dirY = (Math.random() - 0.5) * 2;
      var dirZ = (Math.random() - 0.5) * 2;
      var l = Math.sqrt(dirX * dirX + dirY * dirY + dirZ * dirZ) || 1;
      this.vels[k * 3] = (dirX / l) * speed * (0.4 + Math.random() * 0.8);
      this.vels[k * 3 + 1] = (dirY / l) * speed * (0.4 + Math.random() * 0.8) + (o.up || 0);
      this.vels[k * 3 + 2] = (dirZ / l) * speed * (0.4 + Math.random() * 0.8);
      this.colors[k * 3] = color.r;
      this.colors[k * 3 + 1] = color.g;
      this.colors[k * 3 + 2] = color.b;
      this.sizes[k] = (o.size || 0.24) * (0.6 + Math.random() * 0.8);
      var life = (o.life || 1) * (0.6 + Math.random() * 0.8);
      this.life[k] = life;
      this.maxLife[k] = life;
      this.alphas[k] = 1;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.aColor.needsUpdate = true;
    this.geo.attributes.aSize.needsUpdate = true;
    this.geo.attributes.aAlpha.needsUpdate = true;
  };

  Particles.prototype.update = function (dt) {
    var any = false;
    for (var i = 0; i < this.cap; i++) {
      if (this.life[i] <= 0) continue;
      any = true;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.alphas[i] = 0;
        this.sizes[i] = 0;
        continue;
      }
      var damping = Math.max(0, 1 - this.drag * dt);
      this.vels[i * 3] *= damping;
      this.vels[i * 3 + 1] = this.vels[i * 3 + 1] * damping - this.gravity * dt;
      this.vels[i * 3 + 2] *= damping;
      this.positions[i * 3] += this.vels[i * 3] * dt;
      this.positions[i * 3 + 1] += this.vels[i * 3 + 1] * dt;
      this.positions[i * 3 + 2] += this.vels[i * 3 + 2] * dt;
      var t = this.life[i] / this.maxLife[i];
      this.alphas[i] = Math.min(1, t * 2.2);
    }
    if (any) {
      this.geo.attributes.position.needsUpdate = true;
      this.geo.attributes.aAlpha.needsUpdate = true;
      this.geo.attributes.aSize.needsUpdate = true;
    }
  };

  GA.Particles = Particles;
})();
