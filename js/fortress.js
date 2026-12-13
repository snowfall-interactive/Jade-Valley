/* ==========================================================
   JADE VALLEY - the Shadow Fortress hub (scene id 'shadow')
   A huge black-and-red courtyard under a pale moon: gorilla and peacock duelists, a bank (links to your normal bank), an ox armorer
   and a duck cook. KFW.Fortress.make() builds the scene; main.js fills it with people (setupShadow) and handles duels / shops.
   Where things stand is in the L table below.
   ========================================================== */
(function () {
  var KFW = window.KFW, g = KFW.g, INK = KFW.INK, Fortress = KFW.Fortress = {};
  var W = 2600, H = 1700, B = { x1: 90, x2: 2510, y1: 590, y2: 1650 };
  var L = {
    bank: { x: 560, y: 790 },                                    // bottom centre of the bank building (its door)
    gear: { x: 900, y: 1240 }, food: { x: 1700, y: 1240 },       // stalls
    gate: { x: 2505, y: 1010, stand: { x: 2415, y: 1015 } },
    braziers: [[1140, 720], [1460, 720], [330, 1000], [2270, 1000], [1300, 1500], [600, 1450], [2000, 1450]],
    homes: [[780, 980], [1050, 900], [1550, 900], [1830, 980], [1300, 1010], [640, 1120], [1990, 1130], [1100, 1330], [1500, 1340], [380, 1330], [2200, 1340], [1300, 1250]]
  };
  Fortress.L = L;

  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function roof(c, cx, y, w, h, fill) {                          // up-turned pagoda roof: y = eave line
    c.beginPath(); c.moveTo(cx - w / 2 - 10, y - 8); c.quadraticCurveTo(cx - w / 2 + 6, y + 3, cx - w / 2 + 16, y);
    c.lineTo(cx - 5, y - h); c.lineTo(cx + 5, y - h); c.lineTo(cx + w / 2 - 16, y);
    c.quadraticCurveTo(cx + w / 2 - 6, y + 3, cx + w / 2 + 10, y - 8); c.quadraticCurveTo(cx + w / 2 - 8, y - 9, cx + w / 2 - 22, y - 16);
    c.lineTo(cx - w / 2 + 22, y - 16); c.quadraticCurveTo(cx - w / 2 + 8, y - 9, cx - w / 2 - 10, y - 8); c.closePath(); g.paint(c, fill, 3);
  }
  function tower(c, cx, base, w, tiers, th) {                      // a tall black tower with red-trimmed roofs and glowing windows
    var y = base, i;
    for (i = 0; i < tiers; i++) {
      var tw = w * (1 - i * 0.14); rr(c, cx - tw / 2, y - th, tw, th, 3); g.paint(c, i % 2 ? '#15141b' : '#1a1920', 3);
      [-0.25, 0.25].forEach(function (k) { rr(c, cx + k * tw - 5, y - th * 0.7, 10, 18, 3); g.paint(c, '#ff3a2e', 1.6); });
      roof(c, cx, y - th + 6, tw + 40, 30, i % 2 ? '#a22820' : '#101015'); y -= th + 12;
    }
    c.beginPath(); c.moveTo(cx, y + 8); c.lineTo(cx, y - 42); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); g.poly(c, [[cx, y - 42], [cx + 28, y - 34], [cx, y - 26]], '#d82a22', 2);
  }

  function paintGround() {
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d'), R = rnd(77), i, x, y;
    var sky = c.createLinearGradient(0, 0, 0, 560); sky.addColorStop(0, '#07060d'); sky.addColorStop(1, '#3a1220'); c.fillStyle = sky; c.fillRect(0, 0, W, 600);
    for (i = 0; i < 90; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.25 + R() * 0.6) + ')'; c.fillRect(R() * W, R() * 300, 2, 2); }
    var mg = c.createRadialGradient(1300, 130, 40, 1300, 130, 260); mg.addColorStop(0, 'rgba(235,235,220,0.55)'); mg.addColorStop(1, 'rgba(235,235,220,0)'); c.fillStyle = mg; c.fillRect(1000, 0, 600, 420);
    g.ell(c, 1300, 130, 62, 62, '#ecece0', 0); g.ell(c, 1322, 118, 14, 14, 'rgba(160,165,150,0.5)', 0); g.ell(c, 1284, 150, 9, 9, 'rgba(160,165,150,0.5)', 0);
    // far mountains
    c.fillStyle = '#120f18'; c.beginPath(); c.moveTo(0, 470); [[180, 330], [380, 440], [600, 300], [820, 430], [1020, 340], [1560, 360], [1800, 440], [2020, 310], [2260, 440], [2440, 350], [2600, 460]].forEach(function (p) { c.lineTo(p[0], p[1]); }); c.lineTo(W, 520); c.lineTo(0, 520); c.fill();
    // castle: a great keep in the middle and towers either side
    tower(c, 1300, 470, 420, 4, 70); tower(c, 1000, 470, 190, 3, 66); tower(c, 1600, 470, 190, 3, 66);
    tower(c, 560, 470, 170, 3, 62); tower(c, 2040, 470, 170, 3, 62); tower(c, 250, 470, 140, 2, 60); tower(c, 2350, 470, 140, 2, 60);
    // the wall
    var wg = c.createLinearGradient(0, 440, 0, 600); wg.addColorStop(0, '#201f27'); wg.addColorStop(1, '#121116'); c.fillStyle = wg; c.fillRect(0, 440, W, 160); c.lineWidth = 3; c.strokeStyle = INK; c.strokeRect(-2, 440, W + 4, 160);
    for (x = 0; x < W; x += 46) { rr(c, x + 4, 424, 34, 22, 3); g.paint(c, '#201f27', 2.4); }
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 2; for (y = 470; y < 600; y += 28) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (x = (y / 28 % 2) * 40; x < W; x += 80) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 28); c.stroke(); } }
    // the great gate in the wall (decorative, shut)
    rr(c, 1190, 470, 220, 140, 4); g.paint(c, '#0c0b10', 3.4); c.beginPath(); c.moveTo(1190, 500); c.quadraticCurveTo(1300, 410, 1410, 500); c.lineTo(1410, 470); c.quadraticCurveTo(1300, 380, 1190, 470); c.closePath(); g.paint(c, '#a22820', 3);
    c.strokeStyle = '#ff3a2e'; c.lineWidth = 3; c.beginPath(); c.moveTo(1300, 480); c.lineTo(1300, 606); c.stroke(); [1240, 1360].forEach(function (gx) { g.ell(c, gx, 540, 9, 9, '#c9a227', 2); });
    c.font = '900 24px "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.fillStyle = '#f2c14e'; c.lineWidth = 5; c.strokeStyle = INK; c.strokeText('GRAND ARENA', 1300, 452); c.fillText('GRAND ARENA', 1300, 452);
    var gg = c.createLinearGradient(0, 480, 0, 610); gg.addColorStop(0, 'rgba(255,58,46,0)'); gg.addColorStop(1, 'rgba(255,58,46,0.35)'); c.fillStyle = gg; c.fillRect(1196, 480, 208, 128);
    // banners
    for (x = 140; x < W; x += 340) { if (Math.abs(x - 1300) < 200) continue; c.beginPath(); c.moveTo(x - 24, 458); c.lineTo(x + 24, 458); c.lineTo(x + 24, 566); c.lineTo(x, 546); c.lineTo(x - 24, 566); c.closePath(); g.paint(c, '#9c1f1a', 3); g.poly(c, [[x, 480], [x + 12, 504], [x, 528], [x - 12, 504]], '#14131a', 2); }
    // courtyard floor
    var fg = c.createLinearGradient(0, 600, 0, H); fg.addColorStop(0, '#2b2830'); fg.addColorStop(1, '#17151b'); c.fillStyle = fg; c.fillRect(0, 600, W, H - 600);
    for (y = 600; y < H; y += 70) for (x = ((y / 70) % 2) * 60; x < W; x += 120) { c.fillStyle = 'rgba(' + (R() < 0.5 ? '255,255,255' : '0,0,0') + ',' + (0.02 + R() * 0.05) + ')'; c.fillRect(x + 2, y + 2, 116, 66); }
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 2; for (y = 600; y < H; y += 70) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (x = ((y - 600) / 70 % 2) * 60; x < W; x += 120) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 70); c.stroke(); } }
    // red carpet from the gate to the plaza, plaza ring
    c.fillStyle = '#7f1712'; c.fillRect(1210, 606, 180, 560); c.fillStyle = '#a82019'; c.fillRect(1226, 606, 148, 560); c.strokeStyle = '#d6a43a'; c.lineWidth = 4; c.strokeRect(1218, 606, 164, 560);
    c.save(); c.translate(1300, 1150); c.scale(1, 0.42);
    [[330, '#1a181f'], [300, '#7f1712'], [250, '#201e26'], [190, '#a82019'], [130, '#17151b']].forEach(function (r) { g.ell(c, 0, 0, r[0], r[0], r[1], 3.4); });
    for (i = 0; i < 12; i++) { var a = i * Math.PI / 6; c.beginPath(); c.moveTo(Math.cos(a) * 130, Math.sin(a) * 130); c.lineTo(Math.cos(a) * 250, Math.sin(a) * 250); c.lineWidth = 3; c.strokeStyle = '#d6a43a'; c.stroke(); }
    c.restore();
    g.poly(c, [[1300, 1090], [1330, 1150], [1300, 1210], [1270, 1150]], '#14131a', 3.4); g.ell(c, 1300, 1150, 9, 9, '#ff3a2e', 2);
    // cracks and bones of past duellists
    for (i = 0; i < 70; i++) { x = B.x1 + R() * (B.x2 - B.x1); y = B.y1 + R() * (B.y2 - B.y1); c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16 + R() * 20, y + (R() - 0.5) * 12); c.lineTo(x + 30 + R() * 20, y + (R() - 0.5) * 22); c.stroke(); }
    // dark edges
    var vg = c.createLinearGradient(0, H - 90, 0, H); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.7)'); c.fillStyle = vg; c.fillRect(0, H - 90, W, 90);
    var sd = c.createLinearGradient(0, 0, 90, 0); sd.addColorStop(0, 'rgba(0,0,0,0.75)'); sd.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sd; c.fillRect(0, 0, 90, H);
    c.save(); c.translate(W, 0); c.scale(-1, 1); c.fillStyle = sd; c.fillRect(0, 0, 90, H); c.restore();
    return cv;
  }

  function bankSprite() {                                          // tall black pagoda bank with a red door, 400 x 320, origin = bottom centre
    var cv = document.createElement('canvas'), w = 400, h = 320; cv.width = w * 2; cv.height = h * 2; var c = cv.getContext('2d'); c.scale(2, 2);
    var cx = w / 2;
    c.save(); c.scale(1, 0.2); g.ell(c, cx, (h - 6) / 0.2, 170, 170, 'rgba(0,0,0,0.4)', 0); c.restore();
    rr(c, cx - 140, h - 120, 280, 112, 4); g.paint(c, '#1a1920', 3.2);
    rr(c, cx - 112, h - 196, 224, 78, 4); g.paint(c, '#15141b', 3.2);
    rr(c, cx - 80, h - 262, 160, 68, 4); g.paint(c, '#1a1920', 3.2);
    roof(c, cx, h - 112, 330, 46, '#a22820'); roof(c, cx, h - 188, 262, 42, '#101015'); roof(c, cx, h - 254, 196, 40, '#a22820');
    [-80, -30, 30, 80].forEach(function (k) { rr(c, cx + k - 8, h - 168, 16, 26, 3); g.paint(c, '#ffb347', 1.6); });
    [-50, 50].forEach(function (k) { rr(c, cx + k - 7, h - 236, 14, 22, 3); g.paint(c, '#ffb347', 1.6); });
    c.beginPath(); c.moveTo(cx, h - 300); c.lineTo(cx, h - 332 + 20); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    g.ell(c, cx, h - 300, 10, 10, '#c9a227', 2.4);                                                   // gold coin finial
    rr(c, cx - 38, h - 104, 76, 96, 4); g.paint(c, '#7f1712', 3.4);                                    // the vault door
    c.beginPath(); c.arc(cx, h - 104, 38, Math.PI, 0); g.paint(c, '#7f1712', 3.4); g.ell(c, cx, h - 70, 15, 15, '#c9a227', 2.4); g.ell(c, cx, h - 70, 7, 7, '#7f1712', 1.6);
    [-1, 1].forEach(function (s) { g.ell(c, cx + s * 74, h - 92, 12, 12, '#d82a22', 2.4); g.ell(c, cx + s * 74, h - 92, 4, 4, '#ffd57a', 0); });
    return cv;
  }
  var stallCv = null;
  function stallSprite() {
    if (stallCv) return stallCv; stallCv = document.createElement('canvas'); stallCv.width = 500; stallCv.height = 430; var c = stallCv.getContext('2d'); c.scale(2, 2);
    KFW.Art.stall(c, 250, 215);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(25,8,40,0.55)'; c.fillRect(0, 0, 500, 430);
    c.fillStyle = 'rgba(200,30,25,0.18)'; c.fillRect(0, 0, 500, 430); return stallCv;
  }
  function brazier(c, x, y, T, seed) {
    c.save(); c.translate(x, y); c.save(); c.scale(1, 0.3); g.ell(c, 0, 0, 30, 30, 'rgba(0,0,0,0.4)', 0); c.restore();
    g.limb(c, -14, -4, -9, -34, 7, '#2a2630', 2.4); g.limb(c, 14, -4, 9, -34, 7, '#2a2630', 2.4); g.limb(c, 0, -2, 0, -34, 7, '#2a2630', 2.4);
    c.beginPath(); c.moveTo(-26, -40); c.lineTo(26, -40); c.lineTo(18, -26); c.lineTo(-18, -26); c.closePath(); g.paint(c, '#33303a', 2.8);
    for (var i = 0; i < 4; i++) { var fl = 12 + Math.sin(T * 9 + seed + i * 1.7) * 5, fx = (i - 1.5) * 9; g.poly(c, [[fx - 7, -40], [fx + Math.sin(T * 5 + i + seed) * 3, -40 - fl - 10], [fx + 7, -40]], i % 2 ? '#ff7a2e' : '#ff3a2e', 0); }
    g.poly(c, [[-4, -40], [Math.sin(T * 7 + seed) * 2, -40 - 14], [4, -40]], '#ffd34d', 0);
    var gl = c.createRadialGradient(0, -48, 4, 0, -48, 110); gl.addColorStop(0, 'rgba(255,110,40,0.34)'); gl.addColorStop(1, 'rgba(255,110,40,0)'); c.fillStyle = gl; c.fillRect(-110, -160, 220, 220);
    c.restore();
  }

  Fortress.make = function () {
    var ground = null, bank = null, s;
    var gate = { id: 'east', to: 'forestW', label: 'Gloomwood Trail', x: L.gate.x, y: L.gate.y, gate: true, stand: L.gate.stand, spawn: { x: 192, y: 655 }, requireClear: false };
    gate.rect = { x: gate.x - 66, y: gate.y - 140, w: 132, h: 150 };
    var bk = L.bank, door = { id: 'bank', to: 'bank', rect: { x: bk.x - 52, y: bk.y - 150, w: 104, h: 150 }, stand: { x: bk.x, y: bk.y + 78 }, outSpawn: { x: bk.x, y: bk.y + 84 } };
    var castle = { id: 'castle', to: 'lobby', rect: { x: 1190, y: 470, w: 220, h: 150 }, stand: { x: 1300, y: 672 } };            // the great gate of the castle -> Grand Tournament lobby
    var rects = [
      { x: bk.x - 150, y: bk.y - 120, w: 300, h: 112 },                                  // bank building
      { x: L.gear.x - 95, y: L.gear.y - 36, w: 190, h: 40 }, { x: L.food.x - 95, y: L.food.y - 36, w: 190, h: 40 }   // stalls
    ];
    var circles = L.braziers.map(function (b) { return { x: b[0], y: b[1], r: 24 }; }).concat([{ x: gate.x - 60, y: gate.y - 4, r: 16 }, { x: gate.x + 60, y: gate.y - 4, r: 16 }]);
    s = {
      id: 'shadow', name: 'Shadow Fortress', W: W, H: H, spawn: { x: L.gate.stand.x - 10, y: L.gate.stand.y }, circles: circles, rects: rects, dummies: [], npcs: [], enemies: [], racks: [], counters: [], hotspots: [], extras: [],
      doors: [gate, door, castle], gates: [gate], def: null, shops: [], locked: false,
      signs: [{ x: bk.x, y: bk.y + 32, title: 'Shadow Bank', w: 140 }]
    };
    s.blocked = function (x, y, pad) {
      pad = pad || 0; var i, r, c;
      if (x < B.x1 + pad || x > B.x2 - pad || y < B.y1 + pad || y > B.y2 - pad) return true;
      for (i = 0; i < s.rects.length; i++) { r = s.rects[i]; if (x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad) return true; }
      for (i = 0; i < s.circles.length; i++) { c = s.circles[i]; var dx = x - c.x, dy = (y - c.y) * 1.2; if (dx * dx + dy * dy < (c.r + pad) * (c.r + pad)) return true; }
      return false;
    };
    var pather = KFW.Interiors.makePather(s.blocked, W, H);
    s.rebuildPaths = function () { pather.rebuild(); };
    s.findPath = function (ax, ay, bx, by) { return pather.find(ax, ay, bx, by); };
    s.draw = function (ctx, cam, vw, vh, T, ents) {
      if (!ground) { ground = paintGround(); bank = bankSprite(); }
      ctx.fillStyle = '#07060d'; ctx.fillRect(0, 0, vw, vh); ctx.drawImage(ground, -cam.x, -cam.y);
      var list = ents.slice(), st = stallSprite();
      list.push({ y: bk.y, draw: function (c) { c.drawImage(bank, bk.x - 200 - cam.x, bk.y - 320 - cam.y, 400, 320); } });
      [L.gear, L.food].forEach(function (p) { list.push({ y: p.y, draw: function (c) { c.drawImage(st, p.x - 125 - cam.x, p.y - 208 - cam.y, 250, 215); } }); });
      L.braziers.forEach(function (b, i) { list.push({ y: b[1], draw: function (c) { brazier(c, b[0] - cam.x, b[1] - cam.y, T, i * 2.1); } }); });
      list.push({ y: gate.y, draw: function (c) { KFW.Areas.drawGate(c, gate.x - cam.x, gate.y - cam.y, { label: gate.label, locked: false, t: T }); } });
      (s.extras || []).forEach(function (e) { list.push({ y: e.y, draw: function (c) { e.draw(c, cam, T); } }); });
      list.sort(function (a, b) { return a.y - b.y; });
      for (var j = 0; j < list.length; j++) list[j].draw(ctx);
      ctx.fillStyle = 'rgba(40,6,14,0.22)'; ctx.fillRect(0, 0, vw, vh);                          // blood-moon tint
      for (var q = 0; q < 26; q++) {                                                              // drifting embers
        var ex = ((q * 173 + T * (14 + q % 5 * 4)) % (W + 200)) - 100 - cam.x, ey = H - ((q * 97 + T * (30 + q % 4 * 10)) % (H - 400)) - cam.y;
        ctx.fillStyle = 'rgba(255,' + (90 + q % 4 * 30) + ',40,' + (0.25 + 0.4 * Math.abs(Math.sin(T + q))) + ')'; ctx.fillRect(ex, ey, 2.4, 2.4);
      }
    };
    return s;
  };
})();
