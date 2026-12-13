/* ==========================================================
   JADE VALLEY - the world map (bottom-left button)
   Seven places. A place becomes clickable once it has been visited (KFW.WorldMap.visit('id')); the hub and the Shadow Fortress exist so far.
   Clicking a visited place teleports you there (for now: the hub teleports to the middle of the village).
   Visited places are saved in the account:  data.mapVisited = { hub:true, ... }
   To add a new area later: set its `go` function below and call KFW.WorldMap.visit('<id>') when the player arrives.
   ========================================================== */
(function () {
  var KFW = window.KFW, WM = KFW.WorldMap = {};
  var RB = { white: 0, yellow: 1, orange: 2, green: 3, blue: 4, purple: 5, brown: 6, red: 7, redblack: 8, black: 9 };

  /* x / y are percentages of the map. rec = [first belt, last belt] or a list of belt ids */
  var PLACES = [
    { id: 'jade', name: 'Jade Valley', x: 50, y: 15, rec: null, recText: 'All belts',
      desc: 'A misty mountaintop village of mossy wooden halls, waterfalls and terraced gardens. Where every martial artist begins.' },
    { id: 'hub', name: 'Village Square', x: 50, y: 50, rec: ['white', 'yellow'], home: true,
      desc: 'The heart of the valley: shops, the dojo, the bank and friendly sparring partners.' },
    { id: 'shadow', name: 'Shadow Fortress', x: 17, y: 38, rec: ['red', 'redblack'], list: true,
      desc: 'A tall, menacing black-and-red fortress under a pale moon. Only the bravest dare cross its gates.' },
    { id: 'frost', name: 'Frostborn Valley', x: 15, y: 82, rec: ['redblack', 'black'], list: true,
      desc: 'A dark, frozen prison-city in permanent lockdown. Cold, silent and always watched.' },
    { id: 'golden', name: 'Golden Rod City', x: 84, y: 28, rec: ['green', 'blue'],
      desc: 'A wealthy city of white walls and glowing orange roofs, bustling with merchants and champions.' },
    { id: 'dragon', name: 'Dragon Harbor', x: 84, y: 57, rec: ['purple', 'brown'],
      desc: 'A lively little harbor town of blue-tiled inns, lantern-lit docks and sailing ships.' },
    { id: 'celestial', name: 'Celestial Valley', x: 84, y: 86, rec: ['brown', 'red', 'redblack'], list: true,
      desc: 'A heavenly city of golden palaces floating above a sea of clouds.' }
  ];
  var ROADS = [['jade', 'hub'], ['hub', 'shadow'], ['shadow', 'frost'], ['hub', 'golden'], ['golden', 'dragon'], ['dragon', 'celestial']];
  WM.PLACES = PLACES;

  function $(id) { return document.getElementById(id); }
  function data() { var d = KFW.Account.data(); if (!d.mapVisited) d.mapVisited = {}; d.mapVisited.hub = true; return d.mapVisited; }
  WM.visited = function (id) { return !!data()[id]; };
  WM.visit = function (id) { var v = data(); if (!v[id]) { v[id] = true; KFW.Account.save(); if ($('mapModal') && !$('mapModal').classList.contains('hidden')) render(); } };

  /* ---------- icons (all drawn here, 120 x 96) ---------- */
  var W = 120, H = 96, INK = '#2a1a12';
  function P(c, fill, lw) { if (fill) { c.fillStyle = fill; c.fill(); } c.lineWidth = lw == null ? 2 : lw; c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = INK; if (c.lineWidth) c.stroke(); }
  function poly(c, pts, fill, lw) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); P(c, fill, lw); }
  function rect(c, x, y, w, h, fill, lw) { c.beginPath(); c.rect(x, y, w, h); P(c, fill, lw); }
  function circ(c, x, y, r, fill, lw) { c.beginPath(); c.arc(x, y, r, 0, 6.3); P(c, fill, lw); }
  function roof(c, cx, y, w, h, fill, lw) {                // curved, up-turned eaves: y = eave line, h = height
    c.beginPath(); c.moveTo(cx - w / 2 - 5, y - 4); c.quadraticCurveTo(cx - w / 2 + 6, y + 1, cx - w / 2 + 10, y);
    c.lineTo(cx - 3, y - h); c.lineTo(cx + 3, y - h); c.lineTo(cx + w / 2 - 10, y);
    c.quadraticCurveTo(cx + w / 2 - 6, y + 1, cx + w / 2 + 5, y - 4); c.quadraticCurveTo(cx + w / 2 - 6, y - 5, cx + w / 2 - 14, y - 10);
    c.lineTo(cx - w / 2 + 14, y - 10); c.quadraticCurveTo(cx - w / 2 + 6, y - 5, cx - w / 2 - 5, y - 4); c.closePath(); P(c, fill, lw == null ? 1.8 : lw);
  }
  function bg(c, top, bot) { var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  function cloud(c, x, y, s, col) { c.fillStyle = col || 'rgba(255,255,255,0.9)'; [[0, 0, 9], [9, 3, 7], [-9, 3, 7], [3, -5, 7]].forEach(function (b) { c.beginPath(); c.arc(x + b[0] * s, y + b[1] * s, b[2] * s, 0, 6.3); c.fill(); }); }

  var ICONS = {
    hub: function (c) {                                      // a small round village on grass
      bg(c, '#bfe6f5', '#f6f0d0'); poly(c, [[0, 60], [25, 38], [50, 56], [78, 34], [120, 58], [120, 96], [0, 96]], '#9db8cf', 0);
      c.beginPath(); c.ellipse(60, 70, 54, 22, 0, 0, 6.3); P(c, '#7fbf68', 2.4);
      rect(c, 30, 56, 38, 16, '#fbeccb', 1.8); roof(c, 49, 56, 52, 16, '#2d8a8a'); rect(c, 44, 62, 10, 10, '#a8362b', 1.4);
      rect(c, 84, 58, 14, 14, '#fbeccb', 1.6); roof(c, 91, 58, 26, 11, '#d9822b', 1.5); rect(c, 87, 44, 8, 14, '#fbeccb', 1.4); roof(c, 91, 46, 20, 8, '#bf3a2f', 1.4);
      c.lineWidth = 4; c.strokeStyle = '#6b4a34'; c.beginPath(); c.moveTo(14, 76); c.lineTo(14, 62); c.stroke();
      circ(c, 14, 56, 9, '#f6b6c8', 1.6); circ(c, 7, 60, 6, '#f6b6c8', 1.4); circ(c, 21, 60, 6, '#f6b6c8', 1.4);
    },
    jade: function (c) {                                     // mountain-top village with mossy wooden halls, a waterfall and a blue pine
      bg(c, '#9fe0d8', '#dff5cf'); poly(c, [[0, 70], [22, 10], [44, 46], [70, 4], [100, 48], [120, 22], [120, 96], [0, 96]], '#8fb9c0', 2);
      poly(c, [[22, 10], [30, 28], [18, 30]], '#f4fbff', 1.2); poly(c, [[70, 4], [78, 20], [62, 22]], '#f4fbff', 1.2);
      rect(c, 12, 36, 6, 30, '#bfeaf5', 1); cloud(c, 90, 30, 0.6); cloud(c, 22, 50, 0.5);
      poly(c, [[0, 96], [0, 70], [40, 62], [80, 66], [120, 60], [120, 96]], '#5fae5a', 2);
      rect(c, 28, 52, 48, 16, '#c89a5a', 1.8); roof(c, 52, 52, 62, 14, '#6e9a4a'); rect(c, 38, 38, 28, 14, '#c89a5a', 1.6); roof(c, 52, 38, 40, 13, '#7aa852', 1.6);
      rect(c, 84, 46, 22, 18, '#c89a5a', 1.6); roof(c, 95, 46, 34, 12, '#6e9a4a', 1.6);
      c.strokeStyle = '#6b4a34'; c.lineWidth = 3; c.beginPath(); c.moveTo(12, 70); c.lineTo(14, 52); c.quadraticCurveTo(10, 46, 18, 42); c.stroke();
      circ(c, 18, 38, 10, '#3d6fb0', 1.6); circ(c, 8, 44, 7, '#4a80c0', 1.4); circ(c, 26, 44, 7, '#4a80c0', 1.4);
      [[40, 56], [60, 56], [74, 56]].forEach(function (p) { c.fillStyle = '#e8553a'; c.beginPath(); c.arc(p[0], p[1] + 3, 2, 0, 6.3); c.fill(); });
    },
    shadow: function (c) {                                   // tall, menacing black and red castle under a moon
      bg(c, '#3a4a4f', '#1c2226'); circ(c, 60, 34, 30, '#dfe8d6', 0); circ(c, 60, 34, 36, 'rgba(223,232,214,0.25)', 0);
      poly(c, [[2, 96], [2, 50], [12, 30], [22, 52], [22, 96]], '#1a1a1f', 1.6); poly(c, [[98, 96], [98, 52], [108, 30], [118, 50], [118, 96]], '#1a1a1f', 1.6);
      rect(c, 36, 38, 48, 58, '#15151a', 2); rect(c, 28, 60, 64, 36, '#1a1a1f', 2);
      roof(c, 60, 24, 34, 18, '#101014', 2); roof(c, 60, 40, 52, 14, '#14141a', 2); roof(c, 60, 56, 70, 12, '#101014', 2); roof(c, 60, 76, 96, 14, '#14141a', 2);
      poly(c, [[57, 6], [60, -2], [63, 6]], '#101014', 1.4);
      [[50, 32], [70, 32], [48, 48], [72, 48], [40, 66], [80, 66], [30, 84], [90, 84]].forEach(function (p) { circ(c, p[0], p[1], 2.2, '#ff3a2e', 0); });
      poly(c, [[52, 96], [52, 82], [60, 74], [68, 82], [68, 96]], '#d82a22', 1.6); poly(c, [[57, 96], [57, 86], [60, 82], [63, 86], [63, 96]], '#ffb089', 0);
      c.fillStyle = '#101014'; poly(c, [[88, 14], [96, 10], [100, 16], [94, 14]], '#101014', 1);
    },
    frost: function (c) {                                    // dark frozen lock-down prison city: walls, watchtowers, searchlights, snow
      bg(c, '#1e2a3a', '#4b6378');
      c.fillStyle = 'rgba(190,230,255,0.28)'; poly(c, [[22, 30], [10, 96], [44, 96]], 'rgba(190,230,255,0.28)', 0); poly(c, [[98, 30], [78, 96], [112, 96]], 'rgba(190,230,255,0.22)', 0);
      poly(c, [[0, 96], [0, 62], [120, 62], [120, 96]], '#2b3947', 2.2);
      for (var x = 4; x < 120; x += 14) rect(c, x, 56, 8, 8, '#33465a', 1.4);
      rect(c, 14, 28, 16, 36, '#27333f', 2); poly(c, [[10, 28], [22, 14], [34, 28]], '#3c566f', 2); rect(c, 18, 32, 8, 6, '#bfe8ff', 1);
      rect(c, 90, 28, 16, 36, '#27333f', 2); poly(c, [[86, 28], [98, 14], [110, 28]], '#3c566f', 2); rect(c, 94, 32, 8, 6, '#bfe8ff', 1);
      rect(c, 40, 40, 40, 36, '#222d38', 2); poly(c, [[36, 40], [60, 24], [84, 40]], '#3c566f', 2);
      c.strokeStyle = '#9fd0ee'; c.lineWidth = 1.8; for (var b = 0; b < 5; b++) { c.beginPath(); c.moveTo(48 + b * 6, 50); c.lineTo(48 + b * 6, 68); c.stroke(); }     // prison bars
      rect(c, 44, 46, 32, 4, '#3c566f', 1.2);
      poly(c, [[0, 96], [0, 86], [30, 82], [60, 88], [90, 82], [120, 86], [120, 96]], '#e6f4ff', 1.8);
      [[34, 66], [54, 66], [78, 66], [96, 66]].forEach(function (p) { poly(c, [[p[0], p[1]], [p[0] + 3, p[1]], [p[0] + 1.5, p[1] + 8]], '#bfe8ff', 0.8); });   // icicles
    },
    golden: function (c) {                                   // wealthy city: white walls, orange roofs
      bg(c, '#f6b58a', '#fde9c0'); poly(c, [[0, 54], [30, 34], [60, 50], [90, 32], [120, 52], [120, 96], [0, 96]], '#d9a06a', 1.6);
      rect(c, 0, 70, 120, 26, '#f7f2e6', 2); for (var x = 4; x < 120; x += 14) rect(c, x, 66, 8, 6, '#f7f2e6', 1.4);
      rect(c, 12, 54, 24, 18, '#f7f2e6', 1.8); roof(c, 24, 54, 36, 12, '#e8863a', 1.6); rect(c, 84, 54, 24, 18, '#f7f2e6', 1.8); roof(c, 96, 54, 36, 12, '#e8863a', 1.6);
      rect(c, 34, 38, 52, 32, '#f7f2e6', 2); roof(c, 60, 38, 74, 16, '#f08a24', 2); roof(c, 60, 24, 46, 14, '#f4a23a', 2); rect(c, 46, 44, 28, 20, '#f7f2e6', 0);
      rect(c, 40, 46, 4, 20, '#c8372d', 1); rect(c, 76, 46, 4, 20, '#c8372d', 1); rect(c, 52, 50, 16, 20, '#c8372d', 1.8); rect(c, 58, 54, 4, 16, '#f2c14e', 1);
      circ(c, 60, 12, 3.4, '#f2c14e', 1.4);
      [[6, 86], [112, 86]].forEach(function (p) { circ(c, p[0], p[1] - 6, 9, '#c2791e', 1.6); circ(c, p[0] - 4, p[1] - 2, 6, '#d9822b', 1.4); });
    },
    dragon: function (c) {                                   // harbor: blue-tiled lantern inns, a sailboat, water
      bg(c, '#f1a96b', '#fbe3b0'); poly(c, [[0, 40], [30, 24], [60, 38], [96, 20], [120, 36], [120, 60], [0, 60]], '#9a8fb0', 1.4);
      rect(c, 0, 58, 120, 38, '#3b7fae', 0); var gw = c.createLinearGradient(0, 58, 0, 96); gw.addColorStop(0, '#f0a35a'); gw.addColorStop(1, '#2d6c9a'); c.fillStyle = gw; c.fillRect(0, 58, 120, 38);
      rect(c, 64, 30, 50, 36, '#c8372d', 2); roof(c, 89, 30, 60, 12, '#2f5f9a', 1.8); rect(c, 70, 46, 38, 20, '#c8372d', 0); roof(c, 89, 46, 56, 11, '#2f5f9a', 1.6);
      [[72, 54], [84, 54], [96, 54], [106, 54]].forEach(function (p) { rect(c, p[0], p[1], 6, 8, '#ffd57a', 1); });
      [[66, 62], [112, 62]].forEach(function (p) { circ(c, p[0], p[1], 3, '#ff6a3a', 1); });
      rect(c, 56, 66, 64, 8, '#6a4a34', 1.8); for (var x = 60; x < 118; x += 12) rect(c, x, 66, 4, 14, '#4a3626', 1);
      c.strokeStyle = '#2a1a12'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(30, 28); c.lineTo(30, 68); c.stroke();                              // sailboat mast
      poly(c, [[32, 30], [50, 62], [32, 62]], '#f6e3b0', 1.6); poly(c, [[28, 34], [28, 62], [14, 62]], '#f1d08a', 1.6); poly(c, [[30, 28], [38, 30], [30, 32]], '#c8372d', 1);
      poly(c, [[10, 64], [56, 64], [48, 76], [18, 76]], '#7a3a24', 2);
      c.strokeStyle = 'rgba(255,214,140,0.7)'; c.lineWidth = 2; [[20, 84, 40], [60, 88, 36], [90, 82, 22]].forEach(function (l) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[0] + l[2], l[1]); c.stroke(); });
    },
    celestial: function (c) {                                // heaven-like city on a sea of clouds
      bg(c, '#6a56b0', '#f4c98a'); [[20, 12], [48, 8], [88, 14], [104, 30], [8, 34]].forEach(function (s) { c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(s[0], s[1], 1.2, 0, 6.3); c.fill(); });
      circ(c, 98, 36, 8, '#fff2b0', 0); circ(c, 98, 36, 13, 'rgba(255,242,176,0.3)', 0);
      cloud(c, 20, 70, 1.4, 'rgba(255,255,255,0.7)');
      rect(c, 30, 52, 60, 20, '#f6ead0', 1.8); rect(c, 38, 36, 44, 18, '#c8372d', 1.8);
      roof(c, 60, 36, 66, 14, '#e8b730', 2); roof(c, 60, 24, 40, 12, '#f2c94c', 2); circ(c, 60, 10, 3, '#f2c14e', 1.4);
      rect(c, 14, 54, 20, 16, '#c8372d', 1.6); roof(c, 24, 54, 34, 11, '#3a6fc4', 1.6); rect(c, 86, 54, 20, 16, '#c8372d', 1.6); roof(c, 96, 54, 34, 11, '#3a6fc4', 1.6);
      [[44, 56], [56, 56], [68, 56]].forEach(function (p) { rect(c, p[0], p[1], 8, 10, '#ffd57a', 1); });
      cloud(c, 22, 84, 1.7); cloud(c, 60, 88, 2); cloud(c, 98, 84, 1.7); cloud(c, 40, 76, 1.2); cloud(c, 82, 76, 1.2);
    }
  };
  function iconCanvas(id, locked) {
    var cv = document.createElement('canvas'), S = 2; cv.width = W * S; cv.height = H * S; cv.className = 'mapIcon';
    var c = cv.getContext('2d'); c.scale(S, S);
    c.save(); c.beginPath(); c.roundRect ? c.roundRect(2, 2, W - 4, H - 4, 14) : c.rect(2, 2, W - 4, H - 4); c.clip();
    ICONS[id](c); c.restore();
    c.beginPath(); c.roundRect ? c.roundRect(2, 2, W - 4, H - 4, 14) : c.rect(2, 2, W - 4, H - 4); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    return cv;
  }

  /* ---------- the map window ---------- */
  var built = false, tip = null;
  function chip(i) {
    var r = KFW.RANKS[i], s = document.createElement('span'); s.className = 'beltChip'; s.style.background = r.color; s.title = r.name;
    if (r.stripe) s.style.backgroundImage = 'linear-gradient(90deg,transparent 40%,' + r.stripe + ' 40%,' + r.stripe + ' 60%,transparent 60%)';
    return s;
  }
  function recBelts(p) {
    if (!p.rec) return [];
    if (p.list) return p.rec.map(function (id) { return RB[id]; });
    var out = [], a = RB[p.rec[0]], b = RB[p.rec[1]]; for (var i = a; i <= b; i++) out.push(i); return out;
  }
  function recLabel(p) {
    if (!p.rec) return p.recText;
    var ids = recBelts(p).map(function (i) { return KFW.RANKS[i].name.replace(' Belt', ''); });
    return ids.length > 2 && !p.list ? ids[0] + ' to ' + ids[ids.length - 1] : ids.join(', ');
  }
  function showTip(p, ev, open) {
    if (!tip) { tip = document.createElement('div'); tip.id = 'mapTip'; document.body.appendChild(tip); }
    tip.innerHTML = '';
    var h = document.createElement('b'); h.textContent = p.name; tip.appendChild(h);
    var d = document.createElement('div'); d.textContent = p.desc; tip.appendChild(d);
    var r = document.createElement('div'); r.className = 'mapRec'; r.appendChild(document.createTextNode('Recommended: '));
    recBelts(p).forEach(function (i) { r.appendChild(chip(i)); }); r.appendChild(document.createTextNode(' ' + recLabel(p))); tip.appendChild(r);
    var s = document.createElement('div'); s.className = 'mapState'; s.textContent = open ? (p.home ? 'Click to travel to the middle of the village' : (p.id === 'shadow' ? 'Click to travel to the Shadow Fortress' : 'Click to travel')) : 'Not discovered yet - visit it once to unlock'; tip.appendChild(s);
    tip.style.display = 'block'; moveTip(ev);
  }
  function moveTip(ev) {
    if (!tip) return; var x = ev.clientX + 18, y = ev.clientY + 16, w = tip.offsetWidth, h = tip.offsetHeight;
    if (x + w > innerWidth - 8) x = ev.clientX - w - 18; if (y + h > innerHeight - 8) y = ev.clientY - h - 16;
    tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, y) + 'px';
  }
  function hideTip() { if (tip) tip.style.display = 'none'; }

  function travel(p) {
    var G = KFW.Game;
    if (!WM.visited(p.id)) return;
    if (G.travelLocked && G.travelLocked()) { KFW.Inventory.toast('You cannot teleport while you are escorting someone!', true); return; }
    if (G.isBusy && G.isBusy()) { KFW.Inventory.toast('Finish what you are doing first!', true); return; }
    if (p.id === 'hub') { WM.close(); G.go('hub', G.hubCenter()); }
    else if (p.id === 'shadow') { WM.close(); G.go('shadow', { x: 1300, y: 1020 }); }
  }
  function render() {
    var host = $('mapArea'); host.innerHTML = '';
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.id = 'mapRoads';
    ROADS.forEach(function (r) {
      var a = PLACES.filter(function (p) { return p.id === r[0]; })[0], b = PLACES.filter(function (p) { return p.id === r[1]; })[0];
      var l = document.createElementNS(svg.namespaceURI, 'line'); l.setAttribute('x1', a.x); l.setAttribute('y1', a.y); l.setAttribute('x2', b.x); l.setAttribute('y2', b.y);
      l.setAttribute('class', WM.visited(a.id) && WM.visited(b.id) ? 'road open' : 'road'); svg.appendChild(l);
    });
    host.appendChild(svg);
    PLACES.forEach(function (p) {
      var open = WM.visited(p.id), el = document.createElement('div'); el.className = 'mapPlace' + (open ? ' open' : ' locked') + (p.home ? ' home' : '');
      el.style.left = p.x + '%'; el.style.top = p.y + '%';
      el.appendChild(iconCanvas(p.id, !open));
      var lab = document.createElement('div'); lab.className = 'mapName'; lab.textContent = p.name; el.appendChild(lab);
      if (!open) { var lk = document.createElement('div'); lk.className = 'mapLock'; lk.textContent = '🔒'; el.appendChild(lk); }
      if (p.home) { var yh = document.createElement('div'); yh.className = 'mapHere'; yh.textContent = 'You are here'; el.appendChild(yh); }
      el.onmouseenter = function (ev) { showTip(p, ev, open); }; el.onmousemove = moveTip; el.onmouseleave = hideTip;
      el.onclick = function () { travel(p); };
      host.appendChild(el);
    });
  }
  WM.open = function () { if (!built) build(); hideTip(); $('mapModal').classList.remove('hidden'); render(); };
  WM.close = function () { var m = $('mapModal'); if (m) m.classList.add('hidden'); hideTip(); };

  function build() {
    built = true;
    var m = document.createElement('div'); m.id = 'mapModal'; m.className = 'modal hidden';
    m.innerHTML = '<div class="panel" id="mapPanel"><button class="xbtn" id="mapClose" aria-label="Close">&times;</button><h2>World Map</h2><div id="mapArea"></div>' +
      '<div class="note" style="max-width:none">Places unlock once you have visited them. Hover a place to see what it is like and which belts it suits.</div></div>';
    document.body.appendChild(m);
    $('mapClose').onclick = WM.close; m.addEventListener('mousedown', function (e) { if (e.target === m) WM.close(); });
  }
  function init() {
    if ($('mapBtn')) return;
    var b = document.createElement('button'); b.id = 'mapBtn'; b.title = 'World Map'; b.setAttribute('aria-label', 'World Map');
    b.innerHTML = '<svg viewBox="0 0 48 48" width="34" height="34"><path d="M6 12l12-4 12 4 12-4v28l-12 4-12-4-12 4z" fill="#f6e7b8" stroke="#2a1a12" stroke-width="3" stroke-linejoin="round"/><path d="M18 8v28M30 12v28" stroke="#2a1a12" stroke-width="2.4"/><path d="M12 28l6-6 5 5 7-9 6 6" fill="none" stroke="#bf3a2f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    b.onclick = function () { if ($('mapModal') && !$('mapModal').classList.contains('hidden')) WM.close(); else WM.open(); };
    $('hud').appendChild(b);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') WM.close(); });
  }
  document.addEventListener('DOMContentLoaded', init); if (document.readyState !== 'loading') init();
})();
