// All sounds are synthesised with WebAudio: no audio files anywhere.
(function () {
  'use strict';
  var GA = (window.GA = window.GA || {});

  function Audio() {
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.muted = false;
  }

  Audio.prototype.init = function () {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch (err) {
      this.ctx = null;
      return;
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);

    var len = Math.floor(this.ctx.sampleRate * 2);
    var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
  };

  Audio.prototype.now = function () {
    return this.ctx ? this.ctx.currentTime : 0;
  };

  Audio.prototype.ready = function () {
    return !!(this.ctx && this.master && !this.muted);
  };

  Audio.prototype.tone = function (freq, endFreq, dur, type, gain, delay) {
    if (!this.ready()) return;
    var t = this.now() + (delay || 0);
    var osc = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq && endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.02, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  };

  Audio.prototype.noiseBurst = function (dur, freq, q, gain, delay, type) {
    if (!this.ready()) return;
    var t = this.now() + (delay || 0);
    var src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    var filt = this.ctx.createBiquadFilter();
    filt.type = type || 'bandpass';
    filt.frequency.setValueAtTime(freq, t);
    filt.Q.value = q || 1;
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start(t, Math.random());
    src.stop(t + dur + 0.02);
  };

  Audio.prototype.mine = function (block) {
    if (block === 6 || block === 7) {
      this.noiseBurst(0.11, 620, 1.4, 0.35, 0, 'bandpass');
      this.tone(190, 120, 0.1, 'triangle', 0.12);
    } else if (block === 9) {
      this.noiseBurst(0.12, 2600, 2.5, 0.22);
      this.tone(680, 420, 0.09, 'square', 0.07);
    } else {
      this.noiseBurst(0.08, 900, 1.2, 0.3);
      this.tone(140, 90, 0.07, 'triangle', 0.1);
    }
  };

  Audio.prototype.place = function () {
    this.tone(150, 70, 0.13, 'sine', 0.28);
    this.noiseBurst(0.06, 500, 1, 0.16);
  };

  Audio.prototype.ember = function () {
    this.tone(880, 1320, 0.16, 'sine', 0.16);
    this.tone(1320, 1760, 0.2, 'sine', 0.09, 0.05);
  };

  Audio.prototype.jump = function () {
    this.tone(300, 430, 0.1, 'sine', 0.08);
  };

  Audio.prototype.hurt = function () {
    this.tone(180, 60, 0.28, 'sawtooth', 0.2);
    this.noiseBurst(0.25, 320, 0.8, 0.2);
  };

  Audio.prototype.sizzle = function () {
    this.noiseBurst(0.5, 1800, 0.6, 0.07, 0, 'highpass');
  };

  Audio.prototype.burn = function () {
    this.noiseBurst(0.4, 700, 0.7, 0.13, 0, 'lowpass');
  };

  Audio.prototype.eruption = function () {
    if (!this.ready()) return;
    var t = this.now();
    var src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    var filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(220, t);
    filt.frequency.exponentialRampToValueAtTime(60, t + 4);
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.5, t + 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 4.5);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start(t);
    src.stop(t + 4.6);
    this.tone(46, 28, 3.6, 'sine', 0.35);
    this.tone(92, 40, 2.4, 'triangle', 0.12, 0.1);
  };

  Audio.prototype.death = function () {
    this.tone(420, 55, 1.2, 'sawtooth', 0.22);
    this.noiseBurst(1.1, 260, 0.7, 0.22, 0, 'lowpass');
  };

  Audio.prototype.ui = function () {
    this.tone(520, 780, 0.09, 'square', 0.07);
  };

  GA.Audio = Audio;
})();
