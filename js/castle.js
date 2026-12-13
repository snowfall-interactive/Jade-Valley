/* ==========================================================
   JADE VALLEY - the Grand Tournament castle scenes: the lobby (scene 'lobby') and the cage arena (scene 'tarena').
   KFW.Castle.makeLobby() / makeArena() build scenes with the same shape as the fortress hub. js/tournament.js fills them with people and runs the quest.
   Layout numbers live in LB (lobby) and AR (arena) below.
   ========================================================== */
(function () {
  var KFW = window.KFW, g = KFW.g, INK = KFW.INK, Castle = KFW.Castle = {};
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function brazier(c, x, y, T, seed) {
    c.save(); c.translate(x, y); c.save(); c.scale(1, 0.3); g.ell(c, 0, 0, 30, 30, 'rgba(0,0,0,0.4)', 0); c.restore();
    g.limb(c, -14, -4, -9, -34, 7, '#2a2630', 2.4); g.limb(c, 14, -4, 9, -34, 7, '#2a2630', 2.4); g.limb(c, 0, -2, 0, -34, 7, '#2a2630', 2.4);
    c.beginPath(); c.moveTo(-26, -40); c.lineTo(26, -40); c.lineTo(18, -26); c.lineTo(-18, -26); c.closePath(); g.paint(c, '#33303a', 2.8);
    for (var i = 0; i < 4; i++) { var fl = 12 + Math.sin(T * 9 + seed + i * 1.7) * 5, fx = (i - 1.5) * 9; g.poly(c, [[fx - 7, -40], [fx + Math.sin(T * 5 + i + seed) * 3, -40 - fl - 10], [fx + 7, -40]], i % 2 ? '#ff7a2e' : '#ff3a2e', 0); }
    var gl = c.createRadialGradient(0, -48, 4, 0, -48, 110); gl.addColorStop(0, 'rgba(255,110,40,0.3)'); gl.addColorStop(1, 'rgba(255,110,40,0)'); c.fillStyle = gl; c.fillRect(-110, -160, 220, 220);
    c.restore();
  }
  function pillar(c, x, y) {
    c.save(); c.translate(x, y); c.save(); c.scale(1, 0.3); g.ell(c, 0, 0, 40, 40, 'rgba(0,0,0,0.4)', 0); c.restore();
    rr(c, -30, -34, 60, 34, 4); g.paint(c, '#201f27', 3); rr(c, -22, -250, 44, 220, 4); g.paint(c, '#2a2830', 3);
    c.fillStyle = '#9c1f1a'; c.fillRect(-22, -170, 44, 14); c.fillRect(-22, -90, 44, 14); rr(c, -34, -270, 68, 26, 4); g.paint(c, '#201f27', 3); g.ell(c, 0, -258, 8, 8, '#c9a227', 2);
    c.restore();
  }
  function banner(c, x, y, h, col) { c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x + 30, y); c.lineTo(x + 30, y + h); c.lineTo(x, y + h - 24); c.lineTo(x - 30, y + h); c.closePath(); g.paint(c, col, 3); g.poly(c, [[x, y + 24], [x + 15, y + 54], [x, y + 84], [x - 15, y + 54]], '#14131a', 2); g.ell(c, x, y + 54, 6, 6, '#c9a227', 1.6); }
  function stoneFloor(c, x0, y0, x1, y1, R, light) {
    var fg = c.createLinearGradient(0, y0, 0, y1); fg.addColorStop(0, light ? '#33303a' : '#2b2830'); fg.addColorStop(1, '#17151b'); c.fillStyle = fg; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    var x, y; for (y = y0; y < y1; y += 70) for (x = x0 + ((y - y0) / 70 % 2) * 60; x < x1; x += 120) { c.fillStyle = 'rgba(' + (R() < 0.5 ? '255,255,255' : '0,0,0') + ',' + (0.02 + R() * 0.05) + ')'; c.fillRect(x + 2, y + 2, 116, 66); }
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 2; for (y = y0; y < y1; y += 70) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); for (x = x0 + ((y - y0) / 70 % 2) * 60; x < x1; x += 120) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 70); c.stroke(); } }
  }

  /* shared scene plumbing */
  function baseScene(o) {
    var s = { id: o.id, name: o.name, W: o.W, H: o.H, spawn: o.spawn, circles: o.circles || [], rects: o.rects || [], dummies: [], npcs: [], enemies: [], racks: [], counters: [], hotspots: [], extras: [],
      doors: o.doors || [], gates: [], def: null, shops: [], locked: false, signs: o.signs || [], B: o.B };
    s.blocked = function (x, y, pad) {
      pad = pad || 0; var i, r, c, B = o.B;
      if (x < B.x1 + pad || x > B.x2 - pad || y < B.y1 + pad || y > B.y2 - pad) return true;
      for (i = 0; i < s.rects.length; i++) { r = s.rects[i]; if (x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad) return true; }
      for (i = 0; i < s.circles.length; i++) { c = s.circles[i]; var dx = x - c.x, dy = (y - c.y) * 1.2; if (dx * dx + dy * dy < (c.r + pad) * (c.r + pad)) return true; }
      if (o.extraBlock && o.extraBlock(s, x, y, pad)) return true;
      return false;
    };
    var pather = KFW.Interiors.makePather(s.blocked, o.W, o.H);
    s.rebuildPaths = function () { pather.rebuild(); };
    s.findPath = function (ax, ay, bx, by) { return pather.find(ax, ay, bx, by); };
    return s;
  }

  /* =================== THE LOBBY =================== */
  var LB = {
    B: { x1: 100, x2: 1900, y1: 400, y2: 1240 },
    booth: { x: 760, y: 560 },                                 // counter centre-bottom; the gorilla clerk stands behind it
    arenaDoor: { x: 1500, y: 400, stand: { x: 1500, y: 452 }, spawn: { x: 330, y: 1330 } },
    exit: { x: 1000, y: 1240, stand: { x: 1000, y: 1196 }, spawn: { x: 1300, y: 700 } },
    pillars: [[400, 780], [1600, 780], [400, 1080], [1600, 1080], [980, 700]],
    braziers: [[250, 520], [1750, 520], [250, 1150], [1750, 1150], [1250, 1190], [760, 1190]],
    roam: [[640, 900], [900, 940], [1200, 900], [1380, 1010], [620, 1100], [1250, 1100], [1450, 660], [300, 700], [1750, 860], [1000, 1060], [560, 680], [1700, 1100]]
  };
  Castle.LB = LB;
  var lobbyGround = null;
  function paintLobby() {
    var W = 2000, H = 1300, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d'), R = rnd(31), i, x, y;
    var wg = c.createLinearGradient(0, 0, 0, 420); wg.addColorStop(0, '#0d0b12'); wg.addColorStop(1, '#2a1018'); c.fillStyle = wg; c.fillRect(0, 0, W, 420);
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 2; for (y = 30; y < 420; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); for (x = (y / 40 % 2) * 50; x < W; x += 100) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 40); c.stroke(); } }
    c.fillStyle = '#6d1410'; c.fillRect(0, 372, W, 12); c.fillStyle = '#c9a227'; c.fillRect(0, 370, W, 3); c.fillRect(0, 384, W, 3);
    for (x = 160; x < W; x += 320) { if (Math.abs(x - 1500) < 200) continue; banner(c, x, 60, 250, '#9c1f1a'); }
    // great arena doors
    var ax = LB.arenaDoor.x; rr(c, ax - 120, 170, 240, 230, 6); g.paint(c, '#0c0b10', 3.4);
    c.beginPath(); c.moveTo(ax - 120, 230); c.quadraticCurveTo(ax, 110, ax + 120, 230); c.lineTo(ax + 120, 190); c.quadraticCurveTo(ax, 70, ax - 120, 190); c.closePath(); g.paint(c, '#a22820', 3);
    rr(c, ax - 100, 220, 96, 180, 3); g.paint(c, '#5a1410', 3); rr(c, ax + 4, 220, 96, 180, 3); g.paint(c, '#5a1410', 3);
    [-1, 1].forEach(function (s) { g.ell(c, ax + s * 20, 320, 9, 9, '#c9a227', 2); for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(ax + s * (14 + i * 22), 224); c.lineTo(ax + s * (14 + i * 22), 396); c.lineWidth = 2; c.strokeStyle = 'rgba(0,0,0,0.5)'; c.stroke(); } });
    c.font = '900 26px "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.fillStyle = '#f2c14e'; c.lineWidth = 5; c.strokeStyle = INK; c.strokeText('GRAND ARENA', ax, 154); c.fillText('GRAND ARENA', ax, 154);
    // crossed swords mural
    c.save(); c.translate(1000, 190); g.poly(c, [[-170, -80], [-150, -90], [170, 80], [150, 92]], '#9aa3ad', 2.4); g.poly(c, [[170, -80], [150, -90], [-170, 80], [-150, 92]], '#9aa3ad', 2.4); g.ell(c, 0, 0, 40, 40, '#9c1f1a', 3); g.ell(c, 0, 0, 20, 20, '#c9a227', 2.4); c.restore();
    stoneFloor(c, 0, 400, W, H, R, true);
    // L-shaped red carpet (exit -> turn -> arena door)
    function carpet(x0, y0, w, h) { c.fillStyle = '#7f1712'; c.fillRect(x0, y0, w, h); c.fillStyle = '#a82019'; c.fillRect(x0 + 14, y0 + 8, w - 28, h - 16); c.strokeStyle = '#d6a43a'; c.lineWidth = 4; c.strokeRect(x0 + 6, y0 + 4, w - 12, h - 8); }
    carpet(920, 830, 160, 410); carpet(920, 760, 700, 130); carpet(1420, 400, 160, 440);
    // the ticket office rug and floor medallion
    c.save(); c.translate(1000, 1000); c.scale(1, 0.4); g.ell(c, 0, 0, 150, 150, '#1a181f', 3); g.ell(c, 0, 0, 110, 110, '#7f1712', 3); g.ell(c, 0, 0, 60, 60, '#c9a227', 3); c.restore();
    // wall vignettes
    var sd = c.createLinearGradient(0, 0, 100, 0); sd.addColorStop(0, 'rgba(0,0,0,0.75)'); sd.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sd; c.fillRect(0, 0, 100, H);
    c.save(); c.translate(W, 0); c.scale(-1, 1); c.fillStyle = sd; c.fillRect(0, 0, 100, H); c.restore();
    var vg = c.createLinearGradient(0, H - 80, 0, H); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.7)'); c.fillStyle = vg; c.fillRect(0, H - 80, W, 80);
    return cv;
  }
  function boothSprite() {
    var cv = document.createElement('canvas'), w = 460, h = 250; cv.width = w * 2; cv.height = h * 2; var c = cv.getContext('2d'); c.scale(2, 2);
    c.save(); c.scale(1, 0.18); g.ell(c, w / 2, (h - 8) / 0.18, 210, 210, 'rgba(0,0,0,0.4)', 0); c.restore();
    rr(c, 24, 20, 412, 150, 6); g.paint(c, '#1a1920', 3.2);                                   // back wall with ticket window
    rr(c, 60, 56, 340, 92, 4); g.paint(c, '#0c0b10', 3); for (var i = 0; i < 9; i++) { c.beginPath(); c.moveTo(78 + i * 36, 58); c.lineTo(78 + i * 36, 146); c.lineWidth = 3; c.strokeStyle = '#6d6a72'; c.stroke(); }
    c.beginPath(); c.moveTo(14, 26); c.quadraticCurveTo(w / 2, -8, w - 14, 26); c.lineTo(w - 24, 50); c.lineTo(24, 50); c.closePath(); g.paint(c, '#a22820', 3.2);
    rr(c, 150, 2, 160, 34, 6); g.paint(c, '#0c0b10', 3); c.font = '900 17px "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.fillStyle = '#f2c14e'; c.fillText('TICKETS', w / 2, 25);
    rr(c, 20, 170, 420, 62, 6); g.paint(c, '#4a2418', 3.2); c.fillStyle = '#6a3524'; c.fillRect(30, 176, 400, 8);          // counter front
    rr(c, 20, 160, 420, 18, 5); g.paint(c, '#7a4430', 3);
    for (i = 0; i < 6; i++) { rr(c, 40 + i * 66, 190, 52, 34, 3); g.paint(c, '#3a1a12', 2); g.ell(c, 66 + i * 66, 207, 6, 6, '#c9a227', 1.4); }
    return cv;
  }
  Castle.makeLobby = function () {
    var ad = LB.arenaDoor, ex = LB.exit, bt = LB.booth, ground = null, booth = null;
    var arenaDoor = { id: 'arenadoor', to: 'tarena', rect: { x: ad.x - 100, y: 220, w: 200, h: 180 }, stand: ad.stand, spawn: ad.spawn };
    var exitDoor = { id: 'exit', to: 'shadow', rect: { x: ex.x - 110, y: ex.y - 90, w: 220, h: 100 }, stand: ex.stand, spawn: ex.spawn };
    var s = baseScene({
      id: 'lobby', name: 'Grand Tournament Lobby', W: 2000, H: 1300, spawn: { x: ex.x, y: ex.y - 100 }, B: LB.B, doors: [arenaDoor, exitDoor],
      rects: [{ x: bt.x - 210, y: bt.y - 30, w: 420, h: 62 }],
      circles: LB.pillars.map(function (p) { return { x: p[0], y: p[1], r: 28 }; }).concat(LB.braziers.map(function (b) { return { x: b[0], y: b[1], r: 22 }; })),
      signs: []
    });
    s.draw = function (ctx, cam, vw, vh, T, ents) {
      if (!ground) { ground = paintLobby(); booth = boothSprite(); }
      ctx.fillStyle = '#07060d'; ctx.fillRect(0, 0, vw, vh); ctx.drawImage(ground, -cam.x, -cam.y);
      var list = ents.slice();
      list.push({ y: bt.y + 30, draw: function (c) { c.drawImage(booth, bt.x - 230 - cam.x, bt.y + 34 - 250 - cam.y, 460, 250); } });
      LB.pillars.forEach(function (p) { list.push({ y: p[1], draw: function (c) { pillar(c, p[0] - cam.x, p[1] - cam.y); } }); });
      LB.braziers.forEach(function (b, i) { list.push({ y: b[1], draw: function (c) { brazier(c, b[0] - cam.x, b[1] - cam.y, T, i * 2.3); } }); });
      list.push({ y: ex.y, draw: function (c) { var x = ex.x - cam.x, y = ex.y - cam.y; rr(c, x - 110, y - 100, 220, 100, 4); g.paint(c, '#0c0b10', 3); c.beginPath(); c.moveTo(x - 110, y - 100); c.quadraticCurveTo(x, y - 160, x + 110, y - 100); g.paint(c, '#a22820', 3); } });
      (s.extras || []).forEach(function (e) { list.push({ y: e.y, draw: function (c) { e.draw(c, cam, T); } }); });
      list.sort(function (a, b) { return a.y - b.y; });
      for (var j = 0; j < list.length; j++) list[j].draw(ctx);
      ctx.fillStyle = 'rgba(40,6,14,0.18)'; ctx.fillRect(0, 0, vw, vh);
    };
    return s;
  };

  /* =================== THE ARENA =================== */
  var AR = {
    B: { x1: 120, x2: 2280, y1: 650, y2: 1430 },
    ring: { x1: 640, x2: 1760, y1: 700, y2: 1260 }, gapY: [930, 1030],               // the cage floor and the door gaps at its west and east ends
    exit: { x: 300, y: 1430, stand: { x: 300, y: 1380 }, spawn: { x: 1500, y: 456 } },
    spawn: { x: 330, y: 1330 },
    rows: [420, 505, 590],                                                          // spectator rows (y)
    vip: { x: 1200, y: 320 }
  };
  Castle.AR = AR;
  var arenaGround = null;
  function paintArena() {
    var W = 2400, H = 1500, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d'), R = rnd(91), i, x, y;
    c.fillStyle = '#0b0910'; c.fillRect(0, 0, W, H);
    // stands: stepped tiers climbing to the back
    for (i = 0; i < 5; i++) {
      var ty = 640 - i * 100, g1 = c.createLinearGradient(0, ty - 100, 0, ty); g1.addColorStop(0, i % 2 ? '#26212b' : '#201c26'); g1.addColorStop(1, '#14111a');
      c.fillStyle = g1; c.fillRect(0, ty - 100, W, 100); c.fillStyle = '#7f1712'; c.fillRect(0, ty - 6, W, 6); c.fillStyle = '#c9a227'; c.fillRect(0, ty - 8, W, 2);
      c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 2; for (x = 0; x < W; x += 80) { c.beginPath(); c.moveTo(x, ty - 94); c.lineTo(x, ty - 8); c.stroke(); }
    }
    var tg = c.createLinearGradient(0, 0, 0, 200); tg.addColorStop(0, '#05040a'); tg.addColorStop(1, 'rgba(5,4,10,0)'); c.fillStyle = tg; c.fillRect(0, 0, W, 200);
    // VIP box in the middle of the top tier
    var vx = AR.vip.x; rr(c, vx - 330, 130, 660, 230, 8); g.paint(c, '#1a1519', 3.4); rr(c, vx - 310, 150, 620, 190, 6); g.paint(c, '#3a0f12', 3);
    c.fillStyle = '#a82019'; c.fillRect(vx - 300, 290, 600, 44); c.strokeStyle = '#d6a43a'; c.lineWidth = 3; c.strokeRect(vx - 300, 290, 600, 44);
    for (i = 0; i < 7; i++) banner(c, vx - 270 + i * 90, 156, 120, i % 2 ? '#14131a' : '#9c1f1a');
    // arena floor
    stoneFloor(c, 0, 650, W, H, R, false);
    // ring platform (raised 36px) with mat
    var r = AR.ring, px = r.x1 - 40, py = r.y1 - 30, pw = r.x2 - r.x1 + 80, ph = r.y2 - r.y1 + 60;
    rr(c, px, py + 36, pw, ph, 10); g.paint(c, '#121018', 3.4);                                  // the raised front wall
    for (i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#7f1712' : '#14111a'; c.fillRect(px + 10 + i * ((pw - 20) / 12), py + ph + 6, (pw - 20) / 12, 28); }
    rr(c, px, py, pw, ph, 10); g.paint(c, '#2a2630', 3.4);
    rr(c, px + 14, py + 14, pw - 28, ph - 28, 6); g.paint(c, '#16131c', 3);
    c.save(); c.translate((r.x1 + r.x2) / 2, (r.y1 + r.y2) / 2); c.scale(1, 0.4); g.ell(c, 0, 0, 230, 230, '#7f1712', 4); g.ell(c, 0, 0, 190, 190, '#1a1519', 3); g.ell(c, 0, 0, 120, 120, '#a82019', 3); g.ell(c, 0, 0, 56, 56, '#c9a227', 3); c.restore();
    c.strokeStyle = '#d6a43a'; c.lineWidth = 3; c.strokeRect(r.x1 + 6, r.y1 + 6, r.x2 - r.x1 - 12, r.y2 - r.y1 - 12);
    // stairs at both ends of the ring (they climb to the cage doors)
    [-1, 1].forEach(function (s) {
      var sx = s < 0 ? r.x1 - 40 : r.x2 + 40, dirX = s;
      for (var k = 0; k < 5; k++) { var xx = sx - dirX * (k * 26 + 26) - (s < 0 ? 0 : 0), w2 = 26; c.fillStyle = k % 2 ? '#3b3642' : '#2f2b37'; c.fillRect(Math.min(sx - dirX * k * 26, sx - dirX * (k * 26 + 26)), AR.gapY[0] - 6 - k * 0, 26, AR.gapY[1] - AR.gapY[0] + 12 + 52); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(Math.min(sx - dirX * k * 26, sx - dirX * (k * 26 + 26)), AR.gapY[0] - 6, 26, AR.gapY[1] - AR.gapY[0] + 64); }
      [AR.gapY[0] - 12, AR.gapY[1] + 58].forEach(function (ry) { c.beginPath(); c.moveTo(sx, ry); c.lineTo(sx - dirX * 130, ry + 20); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#c9a227'; c.stroke(); });
    });
    var vg = c.createLinearGradient(0, H - 90, 0, H); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.7)'); c.fillStyle = vg; c.fillRect(0, H - 90, W, 90);
    return cv;
  }
  var bfSprites = null;
  Castle.makeSpectators = function () {                                // pre-drawn crowd sprites: 3 frames each (arms down, arms up, arms up high)
    var spec = ['panda', 'monkey', 'tiger', 'mantis', 'turtle', 'snake', 'duck', 'crocodile', 'goose', 'wolf', 'fox', 'rabbit', 'pig'], out = [], R = rnd(5), row, i;
    var X0 = 160, STEP = 98, n = Math.floor((2240 - X0) / STEP);
    for (row = 0; row < AR.rows.length; row++) for (i = 0; i < n; i++) {
      var x = X0 + i * STEP + (row % 2) * 49 + (R() - 0.5) * 16; if (x > 2260 || (x > AR.vip.x - 345 && x < AR.vip.x + 345 && AR.rows[row] < 360)) continue;
      var sp = spec[Math.floor(R() * spec.length)], a = KFW.makeAppearance(sp, R() < 0.5 ? 'male' : 'female'); a.name = 'Fan'; a.rank = Math.floor(R() * 8); a.accessory = ['none', 'hat', 'headband'][Math.floor(R() * 3)];
      var frames = [0, 0.13, 0.3].map(function (et, fi) {
        var cv = document.createElement('canvas'); cv.width = 170; cv.height = 190; var cx = cv.getContext('2d');
        KFW.drawCharacter(cx, a, { t: 1, facing: 1, emote: fi ? 'wave' : '', emoteT: et }, 85, 170, 0.78); return cv;
      });
      out.push({ x: x, y: AR.rows[row], frames: frames, ph: R() * 6, rate: 4 + R() * 3 });
    }
    return out;
  };
  Castle.makeArena = function () {
    var r = AR.ring, ground = null, crowd = null, gaps = AR.gapY, s;
    var exitDoor = { id: 'exit', to: 'lobby', rect: { x: AR.exit.x - 100, y: AR.exit.y - 100, w: 200, h: 100 }, stand: AR.exit.stand, spawn: AR.exit.spawn };
    s = baseScene({
      id: 'tarena', name: 'Grand Arena', W: 2400, H: 1500, spawn: AR.spawn, B: AR.B, doors: [exitDoor],
      rects: [{ x: AR.vip.x - 350, y: 120, w: 700, h: 260 }],
      extraBlock: function (sc, x, y, pad) {                                 // the cage wall (14px thick); the door gaps are open while the doors are up
        var inOuter = x > r.x1 - 14 - pad && x < r.x2 + 14 + pad && y > r.y1 - 14 - pad && y < r.y2 + 14 + pad;
        var inInner = x > r.x1 + 14 + pad && x < r.x2 - 14 - pad && y > r.y1 + 14 + pad && y < r.y2 - 14 - pad;
        if (!inOuter || inInner) return false;
        var inGap = y > gaps[0] + pad && y < gaps[1] - pad && (x < r.x1 + 14 + pad || x > r.x2 - 14 - pad);
        return !(inGap && sc.cageK > 0.5);
      }
    });
    s.cageK = 1; s.cageTarget = 1;                                           // 1 = doors open, 0 = closed
    s.setCage = function (open) { var was = s.cageTarget; s.cageTarget = open ? 1 : 0; if (was !== s.cageTarget) KFW.Sfx.play(open ? 'cage_open' : 'cage_close'); };
    s.cheer = 0;                                                             // 0..1: how loud the crowd is jumping
    s.inCage = function (x, y, pad) { return x > r.x1 + 14 + pad && x < r.x2 - 14 - pad && y > r.y1 + 14 + pad && y < r.y2 - 14 - pad; };
    function bars(c, cam, T, front) {
      var x, open = s.cageK, x1 = r.x1 - cam.x, x2 = r.x2 - cam.x, y1 = r.y1 - cam.y, y2 = r.y2 - cam.y, hh = 150, i, k;
      c.save(); c.lineCap = 'round';
      function rail(ax, ay, bx, by) { c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); c.lineWidth = 4.4; c.strokeStyle = '#8b8795'; c.stroke(); }
      function bar(x, y) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - hh); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#6d6a76'; c.stroke(); }
      if (!front) {                                                          // back (north) wall and the far halves of the end walls
        for (x = x1; x <= x2; x += 28) bar(x, y1); rail(x1, y1 - hh, x2, y1 - hh); rail(x1, y1 - hh * 0.5, x2, y1 - hh * 0.5);
        for (k = 0; k < 2; k++) { var ex = k ? x2 : x1; for (var yy = y1; yy <= (gaps[0] - cam.y); yy += 24) bar(ex, yy); for (yy = gaps[1] - cam.y; yy <= y1 + (r.y2 - r.y1) / 2; yy += 24) bar(ex, yy); rail(ex, y1 - hh, ex, (gaps[0] - cam.y) - hh); rail(ex, gaps[1] - cam.y - hh, ex, y2 - hh); }
      } else {                                                               // front (south) wall + lower halves of end walls, over the characters
        for (x = x1; x <= x2; x += 28) bar(x, y2); rail(x1, y2 - hh, x2, y2 - hh); rail(x1, y2 - hh * 0.5, x2, y2 - hh * 0.5);
        for (k = 0; k < 2; k++) { var ex2 = k ? x2 : x1; for (var y3 = gaps[1] - cam.y; y3 <= y2; y3 += 24) bar(ex2, y3); }
        // the portcullis doors: slide down when closing
        [x1, x2].forEach(function (dx) {
          var dh = hh * (1 - open), top = gaps[0] - cam.y - hh, bot = gaps[1] - cam.y;
          for (var yy2 = gaps[0] - cam.y; yy2 <= bot; yy2 += 12) { if (dh > 8) { c.beginPath(); c.moveTo(dx, yy2); c.lineTo(dx, yy2 - dh); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#c8372d'; c.stroke(); } }
          if (dh > 8) { rail(dx, gaps[0] - cam.y - dh, dx, gaps[0] - cam.y - dh); c.beginPath(); c.moveTo(dx, gaps[0] - cam.y - dh); c.lineTo(dx, bot - dh); c.lineWidth = 8; c.strokeStyle = INK; c.stroke(); }
        });
        [[x1, y2], [x2, y2], [x1, y1], [x2, y1]].forEach(function (p) { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - hh - 14); c.lineWidth = 14; c.strokeStyle = INK; c.stroke(); c.lineWidth = 9; c.strokeStyle = '#a82019'; c.stroke(); g.ell(c, p[0], p[1] - hh - 16, 9, 9, '#c9a227', 2); });
      }
      c.restore();
    }
    s.draw = function (ctx, cam, vw, vh, T, ents) {
      if (!ground) { ground = paintArena(); crowd = Castle.makeSpectators(); }
      var dt = Math.min(0.1, T - (s._lt === undefined ? T : s._lt)); s._lt = T;
      var pk = s.cageK; s.cageK = Math.max(0, Math.min(1, s.cageK + (s.cageTarget > s.cageK ? 1 : -1) * dt / 0.7 * (s.cageTarget === s.cageK ? 0 : 1))); if (Math.abs(s.cageTarget - s.cageK) < 0.001) s.cageK = s.cageTarget;
      if ((pk > 0.5) !== (s.cageK > 0.5) && s.rebuildPaths) s.rebuildPaths();
      ctx.fillStyle = '#07060d'; ctx.fillRect(0, 0, vw, vh); ctx.drawImage(ground, -cam.x, -cam.y);
      var list = ents.slice(), amp = 0.25 + 0.75 * s.cheer;
      crowd.forEach(function (p) {
        list.push({ y: p.y, draw: function (c) {
          var f = Math.floor((T * p.rate * (0.5 + amp) + p.ph) % 2), idx = s.cheer > 0.15 ? (f === 0 ? 1 : 2) : (Math.floor(T * 0.6 + p.ph) % 5 === 0 ? 1 : 0), bob = s.cheer > 0.15 ? Math.abs(Math.sin(T * p.rate + p.ph)) * 9 * amp : 0;
          c.drawImage(p.frames[idx], p.x - 85 - cam.x, p.y - 170 - bob - cam.y);
        } });
      });
      list.push({ y: AR.vip.y - 4, draw: function (c) { var x = AR.vip.x - cam.x, y = AR.vip.y - cam.y;                          // the master's throne
        c.save(); c.translate(x, y); c.save(); c.scale(1, 0.3); g.ell(c, 0, 0, 80, 80, 'rgba(0,0,0,0.4)', 0); c.restore();
        rr(c, -62, -200, 124, 190, 14); g.paint(c, '#14131a', 3.4); rr(c, -48, -186, 96, 150, 10); g.paint(c, '#7f1712', 3);
        g.poly(c, [[-70, -200], [-50, -250], [-26, -208], [0, -266], [26, -208], [50, -250], [70, -200]], '#14131a', 3); g.ell(c, 0, -226, 7, 7, '#3fa0ff', 2);
        rr(c, -70, -48, 140, 40, 8); g.paint(c, '#3a0f12', 3.2); c.restore(); } });
      list.push({ y: r.y1 - 2, draw: function (c) { bars(c, cam, T, false); } });
      list.push({ y: r.y2 + 28, draw: function (c) { bars(c, cam, T, true); } });
      (s.extras || []).forEach(function (e) { list.push({ y: e.y, draw: function (c) { e.draw(c, cam, T); } }); });
      list.sort(function (a, b) { return a.y - b.y; });
      for (var j = 0; j < list.length; j++) list[j].draw(ctx);
      // spotlights over the ring and a warm arena tint
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      [[AR.ring.x1 + 120, 0.07], [AR.ring.x2 - 120, 0.07], [(AR.ring.x1 + AR.ring.x2) / 2, 0.09]].forEach(function (L, i) {
        var lx = L[0] - cam.x, sw = Math.sin(T * 0.7 + i * 2) * 60; ctx.fillStyle = 'rgba(255,230,190,' + L[1] + ')';
        ctx.beginPath(); ctx.moveTo(lx + sw, 0 - cam.y + 80); ctx.lineTo(lx - 150 + sw * 0.4, AR.ring.y2 - cam.y); ctx.lineTo(lx + 150 + sw * 0.4, AR.ring.y2 - cam.y); ctx.closePath(); ctx.fill();
      }); ctx.restore();
      ctx.fillStyle = 'rgba(40,6,14,0.16)'; ctx.fillRect(0, 0, vw, vh);
    };
    return s;
  };
})();
