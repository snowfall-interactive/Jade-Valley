/* ==========================================================
   JADE VALLEY - skills (data, skill bar, keys Q W E R T Y U I O P)
   Skill rules live in js/main.js (useSkill / enemy AI). To add a skill:
     1. add a line to Skills.defs (slot = its position in the list)
     2. add an icon in Skills.icons
     3. add its effect in main.js (performSkill) and its animation in character.js (attackPose)
   Enemies with a belt may use any skill whose rank is <= their own rank.
   ========================================================== */
(function () {
  var KFW = window.KFW, g = KFW.g, INK = KFW.INK, Skills = KFW.Skills = {};
  var KEYS = ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'];
  function $(id) { return document.getElementById(id); }

  Skills.defs = [
    { id: 'meditate', name: 'Meditate', rank: 0, cd: 5, sp: 0, target: false, dur: 1.1,
      desc: 'Focus your mind. +5% evasion per use (stacks to 50%) and restores 15 stamina. The buff is lost 1 minute after your FIRST use (re-using adds stacks but does not reset the timer).' },
    { id: 'backflip', name: 'Backflip Kick', rank: 1, cd: 10, sp: 15, target: true, dur: 1.0,
      desc: 'A flipping kick. 15 damage + 20% of the target\'s missing HP (that bonus is capped at 20).' },
    { id: 'fury', name: 'Fury Fist', rank: 2, cd: 15, sp: 25, target: true, dur: 1.3,
      desc: '5 rapid punches. Each hits for 1/10 of the target\'s remaining HP, so it can never kill.' }
  ];
  Skills.byId = function (id) { for (var i = 0; i < Skills.defs.length; i++) if (Skills.defs[i].id === id) return Skills.defs[i]; return null; };
  Skills.KEYS = KEYS;

  /* ---------- icons (64x64 design space) ---------- */
  Skills.icons = {
    meditate: function (c) {
      var gr = c.createRadialGradient(32, 34, 4, 32, 34, 30); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(32, 34, 30, 0, 6.3); c.fill();
      g.ell(c, 32, 22, 8, 8, '#f6d8a8', 2.4);                                        // head
      c.beginPath(); c.moveTo(20, 54); c.quadraticCurveTo(32, 20, 44, 54); c.closePath(); g.paint(c, '#c8372d', 2.6);   // robe
      g.ell(c, 22, 52, 12, 5, '#c8372d', 2.2); g.ell(c, 42, 52, 12, 5, '#c8372d', 2.2);                                  // crossed legs
      g.ell(c, 32, 40, 5, 4, '#f6d8a8', 1.8);                                        // joined hands
    },
    backflip: function (c) {
      c.beginPath(); c.arc(32, 32, 22, Math.PI * 0.9, Math.PI * 2.3); c.lineWidth = 6; c.lineCap = 'round'; c.strokeStyle = '#fff'; c.stroke();
      c.beginPath(); c.arc(32, 32, 22, Math.PI * 0.9, Math.PI * 2.3); c.lineWidth = 2.4; c.strokeStyle = '#3a6fc4'; c.stroke();
      g.poly(c, [[48, 8], [56, 22], [40, 22]], '#3a6fc4', 2);                         // arrow head
      c.beginPath(); c.moveTo(22, 30); c.lineTo(36, 30); c.lineTo(36, 44); c.lineTo(52, 48); c.lineTo(52, 56); c.lineTo(20, 56); c.closePath(); g.paint(c, '#4a3a2a', 2.6);   // boot
      c.beginPath(); c.moveTo(20, 53); c.lineTo(52, 53); c.lineWidth = 3; c.strokeStyle = '#f2c14e'; c.stroke();
    },
    fury: function (c) {
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3; c.lineCap = 'round';
      [[4, 22, 20, 22], [2, 32, 18, 32], [4, 42, 20, 42]].forEach(function (l) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); });
      c.beginPath(); c.moveTo(22, 20); c.lineTo(46, 20); c.quadraticCurveTo(58, 20, 58, 32); c.quadraticCurveTo(58, 46, 46, 46); c.lineTo(22, 46); c.closePath(); g.paint(c, '#f09a2e', 2.8);
      for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(34 + i * 8, 22); c.lineTo(34 + i * 8, 34); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); }
      g.ell(c, 24, 33, 5, 11, '#e0861f', 2);
    }
  };

  function iconCanvas(id, size) {
    var cv = document.createElement('canvas'); cv.width = cv.height = size * 2; cv.style.width = cv.style.height = size + 'px';
    var c = cv.getContext('2d'); c.scale(size / 32, size / 32);
    Skills.icons[id](c); return cv;
  }

  /* ---------- the bar ---------- */
  var slots = [];
  Skills.build = function () {
    var bar = $('skillbar'); if (!bar || slots.length) return;
    KEYS.forEach(function (k, i) {
      var d = Skills.defs[i], el = document.createElement('div'); el.className = 'skillSlot';
      var key = document.createElement('span'); key.className = 'skKey'; key.textContent = k;
      el.appendChild(key);
      var s = { el: el, def: d };
      if (d) {
        el.appendChild(iconCanvas(d.id, 38));
        s.cd = document.createElement('div'); s.cd.className = 'skCd'; el.appendChild(s.cd);
        s.cdTxt = document.createElement('span'); s.cdTxt.className = 'skCdTxt'; el.appendChild(s.cdTxt);
        s.lock = document.createElement('div'); s.lock.className = 'skLock'; s.lock.textContent = '🔒'; el.appendChild(s.lock);
        el.addEventListener('click', function () { Skills.use(i); });
        el.addEventListener('mouseenter', function (ev) { tip(d, ev); });
        el.addEventListener('mousemove', function (ev) { KFW.Inventory.moveTip(ev); });
        el.addEventListener('mouseleave', function () { KFW.Inventory.hideTip(); });
      } else el.classList.add('empty');
      bar.appendChild(el); slots.push(s);
    });
    Skills.refresh();
  };

  function tip(d, ev) {
    var t = $('tip'); t.innerHTML = '';
    function line(cls, txt) { var e = document.createElement('div'); e.className = cls; e.textContent = txt; t.appendChild(e); }
    var head = document.createElement('div'); head.className = 'tipHead'; head.appendChild(iconCanvas(d.id, 48)); t.appendChild(head);
    line('tipName', d.name);
    var unlocked = KFW.Ranks.current() >= d.rank;
    line('tipRar', unlocked ? 'Skill' : 'Unlocks at ' + KFW.Ranks.get(d.rank).name);
    t.lastChild.style.color = unlocked ? '#9ad0ff' : '#ff8a7a';
    line('tipStat', d.desc);
    line('tipMeta', 'Cooldown ' + d.cd + 's' + (d.sp ? ' - costs ' + d.sp + ' SP' : ' - costs no SP'));
    t.className = 'show'; KFW.Inventory.moveTip(ev);
  }

  Skills.refresh = function () {
    var r = KFW.Ranks.current();
    slots.forEach(function (s) { if (s.def) s.el.classList.toggle('locked', r < s.def.rank); });
  };

  /* called every frame by main.js; remaining(id) = seconds of cooldown left */
  Skills.update = function (remaining) {
    slots.forEach(function (s) {
      if (!s.def) return;
      var rem = remaining(s.def.id), f = Math.max(0, Math.min(1, rem / s.def.cd));
      s.cd.style.height = (f * 100) + '%';
      s.cdTxt.textContent = rem > 0 ? Math.ceil(rem) : '';
    });
  };

  Skills.use = function (i) {
    var d = Skills.defs[i]; if (!d || !KFW.Game.isRunning()) return;
    if (KFW.Ranks.current() < d.rank) { KFW.Inventory.toast('Unlocks at ' + KFW.Ranks.get(d.rank).name + '.', true); return; }
    KFW.Game.useSkill(d.id);
  };

  document.addEventListener('keydown', function (e) {
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    var i = KEYS.indexOf((e.key || '').toUpperCase());
    if (i >= 0 && KFW.Game.isRunning()) Skills.use(i);
  });
  document.addEventListener('DOMContentLoaded', Skills.build);
  if (document.readyState !== 'loading') Skills.build();
})();
