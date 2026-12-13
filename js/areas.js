/* ==========================================================
   JADE VALLEY - outdoor adventure areas: Dark Forest, Shufu's Lake and the Toad Swamp, plus the gate prop.
   KFW.Areas.make(def) builds a scene with the same shape as the hub/interiors:
     def = { id, name, W, H, spawn, bounds:{x1,x2,y1,y2}, kind:'forest'|'swamp', trees:[[x,y,scale]], rocks:[[x,y,r]],
             lake:{x,y,rx,ry}, pier:{x,y,w,h}, puddles:[[x,y,rx,ry]], gates:[{ id,to,spawn,x,y,stand,label }] }
   Gates (scene.gates) are also scene.doors. A gate is locked while scene.locked is true (main.js sets this until all enemies are beaten).
   ========================================================== */
(function () {
  var KFW = window.KFW, g = KFW.g, INK = KFW.INK, Areas = KFW.Areas = {};

  function rnd(seed) { var s = seed || 1; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  /* ---------- sprites: pine tree and a mossy rock, rendered once ---------- */
  var sprites = {};
  function sprite(key, w, h, fn) {
    if (sprites[key]) return sprites[key];
    var cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; var c = cv.getContext('2d'); c.scale(2, 2); fn(c, w, h);
    return (sprites[key] = cv);
  }
  function pine(kind, v) {
    var sw = kind === 'swamp';
    return sprite('pine' + kind + v, 150, 240, function (c, w, h) {
      var bx = w / 2, by = h - 12;
      c.save(); c.scale(1, 0.26); g.ell(c, bx, by / 0.26, 46, 46, 'rgba(0,0,0,0.3)', 0); c.restore();
      c.beginPath(); c.moveTo(bx - 14, by); c.lineTo(bx - 9, by - 88); c.lineTo(bx + 9, by - 88); c.lineTo(bx + 14, by); c.closePath(); g.paint(c, '#3b2a1e', 3);
      var cols = sw ? ['#25483a', '#2d5844', '#35684e'] : v % 2 ? ['#1d3a2b', '#24473a', '#2b5444'] : ['#1a3326', '#213f30', '#284c3a'];
      [[by - 70, 62, 70], [by - 118, 52, 64], [by - 160, 40, 58]].forEach(function (t, i) {
        c.beginPath(); c.moveTo(bx - t[1], t[0]); c.quadraticCurveTo(bx - t[1] * 0.5, t[0] - t[2] * 0.55, bx, t[0] - t[2]); c.quadraticCurveTo(bx + t[1] * 0.5, t[0] - t[2] * 0.55, bx + t[1], t[0]);
        c.quadraticCurveTo(bx, t[0] + 12, bx - t[1], t[0]); c.closePath(); g.paint(c, cols[i], 3);
        c.strokeStyle = 'rgba(160,210,200,0.22)'; c.lineWidth = 3; c.beginPath(); c.moveTo(bx - t[1] * 0.55, t[0] - 6); c.quadraticCurveTo(bx - t[1] * 0.25, t[0] - t[2] * 0.5, bx - 3, t[0] - t[2] + 8); c.stroke();
      });
    });
  }
  function rock(r) {
    return sprite('rock' + r, r * 3, r * 2.4, function (c, w, h) {
      c.save(); c.scale(1, 0.3); g.ell(c, w / 2, (h - 6) / 0.3, r * 1.25, r * 1.25, 'rgba(0,0,0,0.3)', 0); c.restore();
      g.poly(c, [[w * 0.12, h - 8], [w * 0.2, h * 0.45], [w * 0.45, h * 0.12], [w * 0.75, h * 0.28], [w * 0.9, h - 8]], '#5c6670', 3);
      g.poly(c, [[w * 0.2, h * 0.45], [w * 0.45, h * 0.12], [w * 0.5, h * 0.55]], '#78848e', 0);
      g.ell(c, w * 0.42, h * 0.34, w * 0.14, h * 0.07, '#4f8a55', 0);
    });
  }

  /* ---------- the gate prop (screen coordinates, x,y = bottom centre) ---------- */
  Areas.drawGate = function (c, x, y, o) {
    o = o || {}; var T = o.t || 0, locked = !!o.locked;
    c.save(); c.translate(x, y);
    c.save(); c.scale(1, 0.22); g.ell(c, 0, 0, 96, 96, 'rgba(0,0,0,0.3)', 0); c.restore();
    if (locked) {                                                                  // red energy sealing the gap
      var a = 0.38 + Math.sin(T * 3) * 0.1; c.fillStyle = 'rgba(220,50,40,' + a + ')'; c.fillRect(-52, -128, 104, 122);
      c.strokeStyle = 'rgba(255,160,140,0.5)'; c.lineWidth = 2; for (var i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-52, -122 + i * 30 + Math.sin(T * 2 + i) * 4); c.lineTo(52, -110 + i * 30 + Math.cos(T * 2 + i) * 4); c.stroke(); }
    } else { var gl = c.createLinearGradient(0, -130, 0, 0); gl.addColorStop(0, 'rgba(255,230,140,0)'); gl.addColorStop(1, 'rgba(255,230,140,0.35)'); c.fillStyle = gl; c.fillRect(-52, -130, 104, 130); }
    [-60, 60].forEach(function (px) { c.beginPath(); c.rect(px - 11, -142, 22, 142); g.paint(c, '#4a2a1c', 3.2); c.beginPath(); c.rect(px - 15, -8, 30, 10); g.paint(c, '#6a6f78', 2.6); });
    c.beginPath(); c.rect(-76, -128, 152, 16); g.paint(c, '#2b1b16', 3.2);                                   // cross beam
    c.beginPath(); c.moveTo(-96, -142); c.quadraticCurveTo(0, -176, 96, -142); c.lineTo(88, -128); c.quadraticCurveTo(0, -158, -88, -128); c.closePath(); g.paint(c, '#bf3a2f', 3.2);   // red curved roof
    var lw = 118; c.beginPath(); c.rect(-lw / 2, -108, lw, 22); g.paint(c, '#3a2418', 2.6);
    c.font = '800 13px "Trebuchet MS","Segoe UI",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffe9a8'; c.fillText(o.label || 'Gate', 0, -96);
    [-44, 44].forEach(function (lx) { c.beginPath(); c.moveTo(lx, -128); c.lineTo(lx, -120); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); g.ell(c, lx, -108 + 14, 7, 9, locked ? '#8a2a22' : '#f2a33a', 2); });
    if (locked) { c.beginPath(); c.rect(-9, -64, 18, 14); g.paint(c, '#c9a227', 2.2); c.beginPath(); c.arc(0, -64, 6, Math.PI, 0); c.lineWidth = 3; c.strokeStyle = INK; c.stroke(); }
    c.restore();
  };

  /* ---------- painting the ground once ---------- */
  function paintGround(def) {
    var W = def.W, H = def.H, S = 1, cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
    var c = cv.getContext('2d'), R = rnd(def.seed || 7), i, x, y, sw = def.kind === 'swamp', B = def.bounds;
    var gr = c.createLinearGradient(0, 0, 0, H);
    if (sw) { gr.addColorStop(0, '#1d3a36'); gr.addColorStop(1, '#2a5046'); } else { gr.addColorStop(0, '#16291f'); gr.addColorStop(1, '#25432f'); }
    c.fillStyle = gr; c.fillRect(0, 0, W, H);
    // moss and soil patches
    for (i = 0; i < W * H / 9000; i++) { x = R() * W; y = R() * H; var rr = 30 + R() * 90; c.fillStyle = R() < 0.5 ? 'rgba(70,110,70,0.18)' : 'rgba(20,35,25,0.28)'; c.beginPath(); c.ellipse(x, y, rr, rr * 0.45, 0, 0, 6.3); c.fill(); }
    // dirt trail along the gates
    if (def.trail) { c.strokeStyle = 'rgba(92,78,56,0.8)'; c.lineWidth = 62; c.lineCap = 'round'; c.beginPath(); def.trail.forEach(function (p, k) { k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); }); c.stroke();
      c.strokeStyle = 'rgba(120,104,76,0.55)'; c.lineWidth = 40; c.stroke(); }
    // puddles (swamp)
    (def.puddles || []).forEach(function (p) {
      c.fillStyle = '#16403f'; c.beginPath(); c.ellipse(p[0], p[1], p[2] + 6, p[3] + 4, 0, 0, 6.3); c.fill();
      var pg = c.createLinearGradient(0, p[1] - p[3], 0, p[1] + p[3]); pg.addColorStop(0, '#3f8c8a'); pg.addColorStop(1, '#2a6a70'); c.fillStyle = pg; c.beginPath(); c.ellipse(p[0], p[1], p[2], p[3], 0, 0, 6.3); c.fill();
      c.strokeStyle = 'rgba(200,240,235,0.35)'; c.lineWidth = 2; c.beginPath(); c.ellipse(p[0] - p[2] * 0.2, p[1] - p[3] * 0.25, p[2] * 0.5, p[3] * 0.35, 0, 3.4, 5.6); c.stroke();
    });
    // lake with a pier
    var L = def.lake;
    if (L) {
      c.fillStyle = '#1b3a2b'; c.beginPath(); c.ellipse(L.x, L.y, L.rx + 22, L.ry + 18, 0, 0, 6.3); c.fill();                  // muddy bank
      c.fillStyle = '#3d5a3a'; c.beginPath(); c.ellipse(L.x, L.y, L.rx + 9, L.ry + 8, 0, 0, 6.3); c.fill();
      var lg = c.createRadialGradient(L.x, L.y, 20, L.x, L.y, L.rx); lg.addColorStop(0, '#4fa3a8'); lg.addColorStop(0.65, '#2f7a86'); lg.addColorStop(1, '#215a6c');
      c.fillStyle = lg; c.beginPath(); c.ellipse(L.x, L.y, L.rx, L.ry, 0, 0, 6.3); c.fill(); c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
      for (i = 0; i < 9; i++) { var a = R() * 6.28, d = 0.45 + R() * 0.4, px = L.x + Math.cos(a) * L.rx * d, py = L.y + Math.sin(a) * L.ry * d; g.ell(c, px, py, 20, 8, '#3f8a52', 1.8); g.ell(c, px + 5, py - 2, 5, 2.6, '#f6b6c8', 1); }
      for (i = 0; i < 26; i++) { var a2 = (i / 26) * 6.28 + R() * 0.2, rx2 = L.x + Math.cos(a2) * (L.rx + 14), ry2 = L.y + Math.sin(a2) * (L.ry + 10);   // reeds around the shore
        c.strokeStyle = '#4e7a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(rx2, ry2); c.lineTo(rx2 + (R() - 0.5) * 8, ry2 - 24 - R() * 14); c.stroke(); g.ell(c, rx2, ry2 - 28, 3, 7, '#7a5a34', 1.4); }
    }
    if (def.pier) {
      var P = def.pier; c.beginPath(); c.rect(P.x, P.y, P.w, P.h); g.paint(c, '#8a5a34', 3.2);
      for (y = P.y + 12; y < P.y + P.h; y += 22) { c.strokeStyle = 'rgba(50,28,12,0.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(P.x, y); c.lineTo(P.x + P.w, y); c.stroke(); }
      for (y = P.y + 8; y < P.y + P.h; y += 66) [P.x - 2, P.x + P.w + 2].forEach(function (px) { g.ell(c, px, y, 6, 6, '#4a2f1b', 2.2); });
    }
    // fallen logs, mushrooms, tufts
    for (i = 0; i < W * H / 22000; i++) {
      x = B.x1 + R() * (B.x2 - B.x1); y = B.y1 + R() * (B.y2 - B.y1); if (def.inWater && def.inWater(x, y)) continue;
      var k = R();
      if (k < 0.45) { c.strokeStyle = '#335a3a'; c.lineWidth = 2.4; c.beginPath(); for (var b = -1; b <= 1; b++) { c.moveTo(x, y); c.lineTo(x + b * 5, y - 9 - R() * 5); } c.stroke(); }
      else if (k < 0.75) { c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 7); c.stroke(); g.ell(c, x, y - 8, 5.5, 3.6, sw ? '#b6a0ff' : '#e8b88a', 1.4); if (!sw && R() < 0.5) g.ell(c, x, y - 8, 2.2, 1.6, '#fff', 0); }
      else { g.ell(c, x, y, 3, 2.2, '#cfe8ff', 0); }
    }
    // dense tree wall: dark silhouettes along the top and sides
    c.fillStyle = 'rgba(8,16,14,0.78)'; c.fillRect(0, 0, W, B.y1 - 40);
    for (i = 0; i < W / 26; i++) { var tx = i * 26 + R() * 20, th = B.y1 - 30 + R() * 40; g.poly(c, [[tx - 30, th], [tx, th - 120 - R() * 70], [tx + 30, th]], '#0f241d', 0); g.poly(c, [[tx - 22, th - 40], [tx, th - 150 - R() * 50], [tx + 22, th - 40]], '#13302a', 0); }
    var sd = c.createLinearGradient(0, 0, 70, 0); sd.addColorStop(0, 'rgba(6,12,10,0.8)'); sd.addColorStop(1, 'rgba(6,12,10,0)'); c.fillStyle = sd; c.fillRect(0, 0, 70, H);
    c.save(); c.translate(W, 0); c.scale(-1, 1); c.fillStyle = sd; c.fillRect(0, 0, 70, H); c.restore();
    var sb = c.createLinearGradient(0, H - 70, 0, H); sb.addColorStop(0, 'rgba(6,12,10,0)'); sb.addColorStop(1, 'rgba(6,12,10,0.85)'); c.fillStyle = sb; c.fillRect(0, H - 70, W, 70);
    return cv;
  }

  Areas.make = function (def) {
    var W = def.W, H = def.H, B = def.bounds, ground = null, L = def.lake, P = def.pier, R = rnd((def.seed || 7) + 3), items = [], cols = [];
    (def.trees || []).forEach(function (t, i) { items.push({ y: t[1], x: t[0], spr: pine(def.kind, i % 3), sc: t[2] || 1, ox: 75, oy: 228 }); cols.push({ x: t[0], y: t[1] - 4, r: 22 * (t[2] || 1) }); });
    (def.rocks || []).forEach(function (r) { var sp = rock(r[2]); items.push({ y: r[1], x: r[0], spr: sp, sc: 1, ox: sp.width / 4, oy: sp.height / 2 - 6 }); cols.push({ x: r[0], y: r[1] - 8, r: r[2] * 0.95 }); });
    var gates = (def.gates || []).map(function (gt) {
      cols.push({ x: gt.x - 60, y: gt.y - 4, r: 16 }); cols.push({ x: gt.x + 60, y: gt.y - 4, r: 16 });
      return { id: gt.id, to: gt.to, spawn: gt.spawn, rect: { x: gt.x - 66, y: gt.y - 140, w: 132, h: 150 }, stand: gt.stand, x: gt.x, y: gt.y, label: gt.label, gate: true, requireClear: gt.requireClear !== false };
    });
    var s = {
      id: def.id, name: def.name, W: W, H: H, spawn: def.spawn, circles: [], rects: [], dummies: [], npcs: [], enemies: [], racks: [], counters: [], hotspots: [], extras: [], signs: [],
      doors: gates, gates: gates, locked: false, def: def
    };
    function inWater(x, y, pad) {
      if (!L) return false; pad = pad || 0;
      if (P && x > P.x - pad * 0.3 && x < P.x + P.w + pad * 0.3 && y > P.y - pad * 0.3 && y < P.y + P.h + 6) return false;
      var ex = (x - L.x) / (L.rx + 8 + pad), ey = (y - L.y) / (L.ry + 8 + pad); return ex * ex + ey * ey < 1;
    }
    def.inWater = function (x, y) { return inWater(x, y, 0); };
    s.inWater = inWater;
    s.blocked = function (x, y, pad) {
      pad = pad || 0;
      if (x < B.x1 + pad || x > B.x2 - pad || y < B.y1 + pad || y > B.y2 - pad) return true;
      if (inWater(x, y, pad)) return true;
      for (var i = 0; i < cols.length; i++) { var c = cols[i], dx = x - c.x, dy = (y - c.y) * 1.2; if (dx * dx + dy * dy < (c.r + pad) * (c.r + pad)) return true; }
      return false;
    };
    var pather = KFW.Interiors.makePather(s.blocked, W, H);
    s.rebuildPaths = function () { pather.rebuild(); };
    s.findPath = function (ax, ay, bx, by) { return pather.find(ax, ay, bx, by); };
    var flies = []; for (var i = 0; i < 28; i++) flies.push({ x: B.x1 + R() * (B.x2 - B.x1), y: B.y1 + R() * (B.y2 - B.y1), p: R() * 6.28, sp: 0.3 + R() * 0.6 });
    s.draw = function (ctx, cam, vw, vh, T, ents) {
      if (!ground) ground = paintGround(def);
      ctx.fillStyle = '#0c1613'; ctx.fillRect(0, 0, vw, vh);
      ctx.drawImage(ground, -cam.x, -cam.y);
      if (L) {                                                                        // shimmering water
        ctx.save(); ctx.beginPath(); ctx.ellipse(L.x - cam.x, L.y - cam.y, L.rx - 4, L.ry - 4, 0, 0, 6.3); ctx.clip();
        ctx.strokeStyle = 'rgba(210,245,240,0.35)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        for (var k = 0; k < 24; k++) { var rx = L.x - L.rx + ((k * 97 + T * (10 + k % 5 * 3)) % (L.rx * 2)), ry = L.y - L.ry + ((k * 53) % (L.ry * 2)), w = 16 + (k % 3) * 8 + Math.sin(T * 1.3 + k) * 4;
          ctx.beginPath(); ctx.moveTo(rx - w - cam.x, ry - cam.y); ctx.quadraticCurveTo(rx - cam.x, ry - 5 - cam.y, rx + w - cam.x, ry - cam.y); ctx.stroke(); }
        ctx.restore();
      }
      var list = ents.slice();
      items.forEach(function (it) { list.push({ y: it.y, draw: function (c) { var w = it.spr.width / 2 * it.sc, h = it.spr.height / 2 * it.sc; c.drawImage(it.spr, it.x - cam.x - it.ox * it.sc, it.y - cam.y - it.oy * it.sc, w, h); } }); });
      gates.forEach(function (gt) { list.push({ y: gt.y, draw: function (c) { Areas.drawGate(c, gt.x - cam.x, gt.y - cam.y, { label: gt.label, locked: s.locked && gt.requireClear, t: T }); } }); });
      (s.extras || []).forEach(function (e) { list.push({ y: e.y, draw: function (c) { e.draw(c, cam, T); } }); });
      list.sort(function (a, b) { return a.y - b.y; });
      for (var j = 0; j < list.length; j++) list[j].draw(ctx);
      // mood: a cool tint, drifting fog and fireflies
      ctx.fillStyle = def.kind === 'swamp' ? 'rgba(20,50,50,0.22)' : 'rgba(10,22,42,0.26)'; ctx.fillRect(0, 0, vw, vh);
      for (var q = 0; q < 5; q++) { var fx = ((q * 420 + T * (6 + q * 2)) % (W + 600)) - 300 - cam.x, fy = B.y1 + 80 + q * 110 - cam.y; var fg = ctx.createRadialGradient(fx, fy, 10, fx, fy, 260); fg.addColorStop(0, 'rgba(190,215,225,0.14)'); fg.addColorStop(1, 'rgba(190,215,225,0)'); ctx.fillStyle = fg; ctx.fillRect(fx - 260, fy - 260, 520, 520); }
      flies.forEach(function (f) {
        var fx2 = f.x + Math.sin(T * f.sp + f.p) * 40 - cam.x, fy2 = f.y + Math.cos(T * f.sp * 0.8 + f.p) * 26 - cam.y, a = 0.35 + 0.65 * Math.max(0, Math.sin(T * 2 + f.p));
        var fg2 = ctx.createRadialGradient(fx2, fy2, 0, fx2, fy2, 9); fg2.addColorStop(0, 'rgba(230,255,160,' + a + ')'); fg2.addColorStop(1, 'rgba(230,255,160,0)'); ctx.fillStyle = fg2; ctx.fillRect(fx2 - 9, fy2 - 9, 18, 18);
      });
    };
    return s;
  };

  /* ---------- the three areas ---------- */
  function ringTrees(W, H, B, seed, skip) {                // trees scattered along the edges (not at the gates)
    var R = rnd(seed), t = [], x, y;
    for (x = B.x1 + 20; x < B.x2 - 20; x += 70 + R() * 50) t.push([x, B.y1 - 6 + R() * 18, 0.95 + R() * 0.35]);
    for (x = B.x1 + 30; x < B.x2 - 20; x += 190 + R() * 140) { y = B.y2 + 6 + R() * 8; t.push([x, y, 0.8 + R() * 0.15]); }
    return t.filter(function (p) { return !(skip && skip(p)); });
  }
  function gateSkip(gates, W, H) {                         // keep the tree ring clear of every gate
    return function (p) { return gates.some(function (gt) { return Math.abs(p[0] - gt.x) < 140 && Math.abs(p[1] - gt.y) < 130; }); };
  }
  Areas.defs = function () {
    var F1 = { x1: 70, x2: 1230, y1: 300, y2: 775 };
    var f1 = {
      id: 'darkwood', name: 'Dark Forest', W: 1300, H: 820, kind: 'forest', seed: 11, bounds: F1, spawn: { x: 1110, y: 600 },
      trail: [[150, 610], [650, 600], [1150, 610]],
      trees: ringTrees(1300, 820, F1, 21, function (p) { return p[1] > 600 && (p[0] < 330 || p[0] > 1000); }).concat([[330, 420, 1.1], [820, 440, 1.1], [1060, 400, 1.0]]),
      rocks: [[430, 600, 24], [840, 560, 28], [640, 380, 22], [1040, 520, 20], [250, 560, 20]],
      gates: [{ id: 'east', to: 'hub', label: 'To Village', x: 1200, y: 612, stand: { x: 1110, y: 620 }, spawn: 'hubGate' },
              { id: 'west', to: 'lake', label: 'To Shufu Lake', x: 102, y: 612, stand: { x: 192, y: 620 }, spawn: { x: 1815, y: 780 } }]
    };
    var F2 = { x1: 70, x2: 1930, y1: 330, y2: 1135 };
    var g2 = [{ id: 'east', to: 'darkwood', label: 'To Dark Forest', x: 1905, y: 790, stand: { x: 1815, y: 800 }, spawn: { x: 192, y: 620 } },
              { id: 'north', to: 'forestN', label: 'To Misty Hollow', x: 1000, y: 380, stand: { x: 1000, y: 455 }, spawn: { x: 800, y: 845 } },
              { id: 'south', to: 'forestS', label: 'To Rootwood Glade', x: 1000, y: 1125, stand: { x: 1000, y: 1095 }, spawn: { x: 800, y: 455 } },
              { id: 'west', to: 'forestW', label: 'To Gloomwood Trail', x: 102, y: 790, stand: { x: 192, y: 800 }, spawn: { x: 1615, y: 650 } }];
    var f2 = {
      id: 'lake', name: "Shufu's Lake", W: 2000, H: 1200, kind: 'forest', seed: 31, bounds: F2, spawn: { x: 1815, y: 780 },
      lake: { x: 1000, y: 740, rx: 470, ry: 240 }, pier: { x: 968, y: 850, w: 64, h: 190 },
      trail: [[150, 790], [900, 1000], [1000, 1000], [1850, 790]],
      trees: ringTrees(2000, 1200, F2, 41, function (p) { return (p[1] > 700 && p[0] > 1740) || gateSkip(g2)(p); }).concat([[300, 560, 1.15], [620, 480, 1.1], [1500, 480, 1.1], [1760, 560, 1.1], [1300, 1060, 1.1], [760, 1060, 1.0]]),
      rocks: [[560, 780, 26], [1440, 790, 30], [700, 940, 22], [1330, 900, 24], [380, 700, 22], [1650, 700, 22]],
      gates: g2
    };
    var F3 = { x1: 80, x2: 1220, y1: 300, y2: 775 };
    var f3 = {
      id: 'toadarena', name: 'Toad Swamp', W: 1300, H: 820, kind: 'swamp', seed: 51, bounds: F3, spawn: { x: 650, y: 700 }, noClear: true,
      puddles: [[250, 460, 70, 26], [420, 640, 90, 30], [640, 520, 110, 34], [900, 650, 80, 28], [1030, 470, 90, 30], [180, 690, 60, 22], [760, 360, 70, 22], [1130, 700, 56, 20], [520, 400, 54, 18]],
      trees: ringTrees(1300, 820, F3, 61), rocks: [[130, 560, 22], [1170, 560, 24]], gates: []
    };
    /* ---- the three new forest areas off Shufu's Lake ---- */
    var FN = { x1: 70, x2: 1530, y1: 320, y2: 925 }, gN = [{ id: 'south', to: 'lake', label: 'To Shufu Lake', x: 800, y: 915, stand: { x: 800, y: 870 }, spawn: { x: 1000, y: 455 } }];
    var fN = {
      id: 'forestN', name: 'Misty Hollow', W: 1600, H: 1000, kind: 'forest', seed: 71, bounds: FN, spawn: { x: 800, y: 845 },
      trail: [[800, 870], [800, 640], [1150, 560]],
      trees: ringTrees(1600, 1000, FN, 72, gateSkip(gN)).concat([[360, 520, 1.15], [520, 700, 1.0], [1060, 760, 1.1], [1340, 500, 1.15], [260, 780, 1.0], [1300, 760, 1.05]]),
      rocks: [[1230, 600, 28], [1010, 520, 22], [420, 640, 24], [1380, 700, 20], [640, 450, 22]], gates: gN
    };
    var FS = { x1: 70, x2: 1530, y1: 320, y2: 925 }, gS = [{ id: 'north', to: 'lake', label: 'To Shufu Lake', x: 800, y: 372, stand: { x: 800, y: 450 }, spawn: { x: 1000, y: 1040 } }];
    var sTrees = [[1210, 548, 1.5], [420, 560, 1.1], [560, 780, 1.0], [1060, 800, 1.1], [300, 760, 1.05], [1360, 740, 1.1], [980, 470, 1.0]];
    var fS = {
      id: 'forestS', name: 'Rootwood Glade', W: 1600, H: 1000, kind: 'forest', seed: 81, bounds: FS, spawn: { x: 800, y: 455 },
      trail: [[800, 450], [800, 640], [1040, 600]],
      trees: ringTrees(1600, 1000, FS, 82, gateSkip(gS)).concat(sTrees), rocks: [[640, 560, 24], [1280, 700, 22], [480, 440, 20], [900, 790, 26]], gates: gS,
      quest: { tree: { x: 1210, y: 548 }, wolf: { x: 1130, y: 590 }, rabbit: { x: 1052, y: 596 } }
    };
    var fQ = {                                                   // the same glade, used while the rabbit's quest runs (no gates)
      id: 'rabbitquest', name: 'Rootwood Glade', W: 1600, H: 1000, kind: 'forest', seed: 81, bounds: FS, spawn: { x: 640, y: 740 }, noClear: true,
      trail: fS.trail, trees: fS.trees, rocks: fS.rocks, gates: [], quest: fS.quest
    };
    var FW = { x1: 70, x2: 1730, y1: 320, y2: 925 };
    var gW = [{ id: 'east', to: 'lake', label: 'To Shufu Lake', x: 1698, y: 650, stand: { x: 1608, y: 655 }, spawn: { x: 192, y: 800 } },
              { id: 'west', to: 'shadow', label: 'Shadow Fortress', x: 102, y: 650, stand: { x: 192, y: 655 }, spawn: { x: 2400, y: 1010 } }];
    var fW = {
      id: 'forestW', name: 'Gloomwood Trail', W: 1800, H: 1000, kind: 'forest', seed: 91, bounds: FW, spawn: { x: 1608, y: 655 },
      trail: [[150, 655], [900, 640], [1650, 655]],
      trees: ringTrees(1800, 1000, FW, 92, gateSkip(gW)).concat([[420, 480, 1.15], [760, 760, 1.0], [1100, 470, 1.1], [1360, 780, 1.1], [600, 520, 1.0], [1500, 520, 1.1]]),
      rocks: [[520, 700, 26], [900, 520, 24], [1240, 640, 28], [330, 600, 20], [1560, 770, 22]], gates: gW
    };
    return { darkwood: f1, lake: f2, toadarena: f3, forestN: fN, forestS: fS, rabbitquest: fQ, forestW: fW };
  };
})();
