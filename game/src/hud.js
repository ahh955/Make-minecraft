// HUD wiring: health, score, block counts, eruption countdown, lava-line height, hotbar.
(function () {
  'use strict';
  var GA = (window.GA = window.GA || {});

  function Hud() {
    this.root = document.getElementById('hud');
    this.healthFill = document.getElementById('healthFill');
    this.healthText = document.getElementById('healthText');
    this.score = document.getElementById('score');
    this.scoreBreak = document.getElementById('scoreBreak');
    this.blocksLeft = document.getElementById('blocksLeft');
    this.eruption = document.getElementById('eruption');
    this.eruptionNote = document.getElementById('eruptionNote');
    this.lavaLine = document.getElementById('lavaLine');
    this.hotbar = document.getElementById('hotbar');
    this.toastEl = document.getElementById('toast');
    this.alertEl = document.getElementById('alert');
    this.slots = [];
    this.toastTimer = 0;
    this.lastHud = 0;
    this.buildHotbar();
  }

  Hud.prototype.buildHotbar = function () {
    var ids = GA.Config.inventoryOrder || [1, 2, 3, 4, 5, 6, 7, 8, 9];
    GA.Config.inventoryOrder = ids;
    for (var i = 0; i < ids.length; i++) {
      var def = GA.BLOCKS[ids[i]];
      var slot = document.createElement('div');
      slot.className = 'slot';
      var num = document.createElement('span');
      num.className = 'num';
      num.textContent = String(i + 1);
      var sw = document.createElement('span');
      sw.className = 'swatch';
      sw.style.background = def.color;
      var count = document.createElement('span');
      count.className = 'count';
      count.textContent = '0';
      slot.appendChild(num);
      slot.appendChild(sw);
      slot.appendChild(count);
      this.hotbar.appendChild(slot);
      this.slots.push({ el: slot, count: count });
    }
  };

  Hud.prototype.show = function (visible) {
    this.root.classList.toggle('hidden', !visible);
  };

  Hud.prototype.toast = function (text) {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    this.toastTimer = 2.2;
  };

  Hud.prototype.setAlert = function (text) {
    if (!text) {
      this.alertEl.classList.add('hidden');
      return;
    }
    this.alertEl.textContent = text;
    this.alertEl.classList.remove('hidden');
  };

  Hud.prototype.update = function (state) {
    var hp = Math.max(0, Math.round(state.health));
    this.healthFill.style.width = hp + '%';
    this.healthText.textContent = hp;
    this.score.textContent = state.score.toLocaleString('en-US');
    this.scoreBreak.textContent = 'embers ' + state.embers + ' \u00b7 built ' + state.placed + ' \u00b7 time ' + state.seconds + 's';
    this.blocksLeft.textContent = state.blocksLeft;
    if (state.erupting) {
      this.eruption.textContent = 'NOW';
      this.eruption.classList.add('warn');
      this.eruptionNote.textContent = 'the cone is spilling';
    } else {
      this.eruption.textContent = GA.formatClock(state.eruptionIn);
      this.eruption.classList.toggle('warn', state.eruptionIn < 15);
      this.eruptionNote.textContent = 'until the cone blows';
    }
    this.lavaLine.textContent = state.lavaLine + ' m';
    for (var i = 0; i < this.slots.length; i++) {
      var id = GA.Config.inventoryOrder[i];
      var n = state.inventory[id] || 0;
      this.slots[i].count.textContent = n;
      this.slots[i].el.classList.toggle('selected', i === state.selected);
      this.slots[i].el.classList.toggle('empty', n === 0);
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= state.dt || 0;
      if (this.toastTimer <= 0) this.toastEl.classList.remove('show');
    }
  };

  GA.Hud = Hud;
})();
