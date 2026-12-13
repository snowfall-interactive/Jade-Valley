/* ==========================================================
   JADE VALLEY - scenery art (all drawn with code, no image files)
   Houses, roofs, trees, lanterns, mountains... in the same
   thick-ink cartoon style as the characters.
   ========================================================== */
(function () {
  var KFW = window.KFW, g = KFW.g, INK = KFW.INK;
  var Art = KFW.Art = {};

  var RED = '#bf3a2f', GOLD = '#f2c14e', CREAM = '#f6e7c1', STONE = '#d3c7a4', JADE = '#2f7f6f', TERRA = '#c0562f';
  Art.palette = { RED: RED, GOLD: GOLD, CREAM: CREAM, STONE: STONE, JADE: JADE, TERRA: TERRA };

  Art.rng = function (seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };

  Art.sprite = function (w, h, fn) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    fn(cv.getContext('2d'), w, h); return cv;
  };

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  Art.rr = rr;

  /* cluster of outlined blobs that merge into one silhouette */
  Art.blobs = function (ctx, list, fill, hi) {
    list.forEach(function (b) { ctx.beginPath(); ctx.arc(b[0], b[1], b[2] + 3, 0, 6.3); ctx.fillStyle = INK; ctx.fill(); });
    list.forEach(function (b) { ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, 6.3); ctx.fillStyle = fill; ctx.fill(); });
    if (hi) list.forEach(function (b, i) {
      if (i % 2) return;
      ctx.beginPath(); ctx.arc(b[0] - b[2] * 0.25, b[1] - b[2] * 0.3, b[2] * 0.55, 0, 6.3); ctx.fillStyle = hi; ctx.fill();
    });
  };

  /* ---------- lanterns ---------- */
  Art.lantern = function (ctx, x, y, r, glow) {
    if (glow) {
      var gr = ctx.createRadialGradient(x, y, 2, x, y, r * 3.4);
      gr.addColorStop(0, 'rgba(255,200,90,0.45)'); gr.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r * 3.4, 0, 6.3); ctx.fill();
    }
    ctx.beginPath(); ctx.moveTo(x, y - r * 1.7); ctx.lineTo(x, y - r * 1.1); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
    rr(ctx, x - r * 0.5, y - r * 1.2, r, r * 0.3, 2); g.paint(ctx, GOLD, 2);
    g.ell(ctx, x, y, r * 0.92, r * 1.02, '#d63a2f', 2.4);
    ctx.strokeStyle = 'rgba(90,10,10,0.35)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.4, r * 1.0, 0, 0, 6.3); ctx.stroke();
    rr(ctx, x - r * 0.45, y + r * 0.9, r * 0.9, r * 0.28, 2); g.paint(ctx, GOLD, 2);
    ctx.beginPath(); ctx.moveTo(x, y + r * 1.2); ctx.lineTo(x, y + r * 1.8); ctx.lineWidth = 2.4; ctx.strokeStyle = GOLD; ctx.stroke();
  };

  /* ---------- roofs and buildings ---------- */
  Art.roof = function (ctx, cx, by, w, h, col) {
    var hw = w / 2;
    ctx.beginPath();
    ctx.moveTo(cx - hw - 16, by - 6);
    ctx.quadraticCurveTo(cx - hw - 4, by + 9, cx - hw + 8, by + 9);
    ctx.quadraticCurveTo(cx, by + 17, cx + hw - 8, by + 9);
    ctx.quadraticCurveTo(cx + hw + 4, by + 9, cx + hw + 16, by - 6);
    ctx.quadraticCurveTo(cx + hw - 8, by - h * 0.12, cx + w * 0.27, by - h * 0.5);
    ctx.quadraticCurveTo(cx + w * 0.1, by - h * 0.96, cx, by - h);
    ctx.quadraticCurveTo(cx - w * 0.1, by - h * 0.96, cx - w * 0.27, by - h * 0.5);
    ctx.quadraticCurveTo(cx - hw + 8, by - h * 0.12, cx - hw - 16, by - 6);
    ctx.closePath(); g.paint(ctx, col, 3.2);
    ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.6;
    for (var i = -5; i <= 5; i++) {
      ctx.beginPath(); ctx.moveTo(cx + i * w * 0.018, by - h * 0.93 + Math.abs(i) * 3); ctx.lineTo(cx + i * w * 0.095, by + 8); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(cx - hw + 6, by + 9); ctx.quadraticCurveTo(cx, by + 16, cx + hw - 6, by + 9);
    ctx.lineWidth = 4; ctx.strokeStyle = GOLD; ctx.stroke();
    g.ell(ctx, cx, by - h - 3, 6, 5, GOLD, 2.4);
  };

  /* one-storey building. baseY = ground line, returns nothing */
  Art.house = function (ctx, cx, baseY, w, wallH, roofH, roofCol, wallCol) {
    var hw = w / 2, i;
    rr(ctx, cx - hw - 12, baseY - 12, w + 24, 22, 4); g.paint(ctx, STONE, 3);
    rr(ctx, cx - hw, baseY - 12 - wallH, w, wallH, 2); g.paint(ctx, wallCol || CREAM, 3);
    // windows
    [-1, 1].forEach(function (s) {
      var wx = cx + s * w * 0.28 - 22, wy = baseY - 12 - wallH * 0.78;
      rr(ctx, wx, wy, 44, wallH * 0.5, 3); g.paint(ctx, '#7a4a2e', 2.6);
      ctx.strokeStyle = '#e9d29a'; ctx.lineWidth = 2;
      for (var k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(wx + k * 11, wy + 3); ctx.lineTo(wx + k * 11, wy + wallH * 0.5 - 3); ctx.stroke(); }
      for (k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(wx + 3, wy + k * wallH * 0.166); ctx.lineTo(wx + 41, wy + k * wallH * 0.166); ctx.stroke(); }
    });
    // door
    rr(ctx, cx - 22, baseY - 12 - wallH * 0.7, 44, wallH * 0.7, 3); g.paint(ctx, '#8f2a22', 2.8);
    ctx.beginPath(); ctx.moveTo(cx, baseY - 12 - wallH * 0.7); ctx.lineTo(cx, baseY - 12); ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke();
    g.ell(ctx, cx - 8, baseY - 12 - wallH * 0.34, 3, 3, GOLD, 1.5); g.ell(ctx, cx + 8, baseY - 12 - wallH * 0.34, 3, 3, GOLD, 1.5);
    // red pillars and beam
    for (i = 0; i < 4; i++) {
      var px = cx - hw + 4 + i * (w - 20) / 3;
      rr(ctx, px, baseY - 12 - wallH, 12, wallH, 2); g.paint(ctx, RED, 2.6);
    }
    rr(ctx, cx - hw - 4, baseY - 12 - wallH - 2, w + 8, 14, 3); g.paint(ctx, RED, 2.8);
    for (i = 0; i < 7; i++) g.ell(ctx, cx - hw + 10 + i * (w - 20) / 6, baseY - 12 - wallH + 5, 3, 3, GOLD, 1.4);
    Art.roof(ctx, cx, baseY - 12 - wallH - 2, w + 34, roofH, roofCol || JADE);
    Art.lantern(ctx, cx - hw - 4, baseY - wallH + 4, 11, true);
    Art.lantern(ctx, cx + hw + 4, baseY - wallH + 4, 11, true);
  };

  /* two-tier grand hall with steps */
  Art.hall = function (ctx, cx, baseY, w) {
    var i;
    for (i = 0; i < 5; i++) {                       // stairs
      rr(ctx, cx - 70 - i * 6, baseY + 6 + i * 11, 140 + i * 12, 12, 2); g.paint(ctx, i % 2 ? '#c9bd9a' : STONE, 2.4);
    }
    Art.house(ctx, cx, baseY, w, 92, 78, JADE, CREAM);
    var top = baseY - 12 - 92 - 2 - 24;
    rr(ctx, cx - w * 0.3, top - 40, w * 0.6, 44, 2); g.paint(ctx, CREAM, 3);
    for (i = 0; i < 3; i++) { rr(ctx, cx - w * 0.3 + 8 + i * (w * 0.6 - 24) / 2, top - 40, 10, 44, 2); g.paint(ctx, RED, 2.4); }
    g.ell(ctx, cx, top - 18, 15, 15, '#f9e7a8', 2.6);
    ctx.beginPath(); ctx.arc(cx, top - 18, 7, 0, 6.3); ctx.moveTo(cx - 7, top - 18); ctx.lineTo(cx + 7, top - 18);
    ctx.lineWidth = 2; ctx.strokeStyle = RED; ctx.stroke();
    Art.roof(ctx, cx, top - 40, w * 0.78, 58, JADE);
  };

  Art.pagoda = function (ctx, cx, by, s, floors) {
    for (var i = 0; i < floors; i++) {
      var w = (60 - i * 8) * s, y = by - i * 46 * s;
      rr(ctx, cx - w / 2, y - 26 * s, w, 26 * s, 2); g.paint(ctx, CREAM, 2.4);
      rr(ctx, cx - w / 2 + 3, y - 26 * s, 6 * s, 26 * s, 1); g.paint(ctx, RED, 1.6);
      rr(ctx, cx + w / 2 - 9 * s, y - 26 * s, 6 * s, 26 * s, 1); g.paint(ctx, RED, 1.6);
      Art.roof(ctx, cx, y - 26 * s, w + 14 * s, 22 * s, i % 2 ? TERRA : JADE);
    }
  };

  /* ---------- trees and plants ---------- */
  Art.cherry = function (ctx, w, h) {
    var cx = w / 2;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 4, h - 4); ctx.quadraticCurveTo(cx + 18, h - 70, cx - 8, h - 130);
    ctx.lineWidth = 30; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 24; ctx.strokeStyle = '#7a4a2e'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 8, h - 120); ctx.quadraticCurveTo(cx - 50, h - 150, cx - 70, h - 190);
    ctx.moveTo(cx - 8, h - 110); ctx.quadraticCurveTo(cx + 40, h - 150, cx + 64, h - 195);
    ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 10; ctx.strokeStyle = '#7a4a2e'; ctx.stroke();
    var top = h - 205;
    Art.blobs(ctx, [[cx - 70, top + 20, 38], [cx + 66, top + 24, 38], [cx - 30, top - 14, 46], [cx + 32, top - 10, 46],
      [cx, top - 44, 40], [cx - 4, top + 26, 44], [cx - 88, top - 6, 28], [cx + 90, top - 2, 28]], '#f4a7b9', '#fbd0da');
    var r = Art.rng(5);
    for (var i = 0; i < 26; i++) g.ell(ctx, cx - 100 + r() * 200, top - 50 + r() * 100, 3.2, 2.2, '#fff0f4', 0, r() * 3);
  };

  Art.pine = function (ctx, w, h) {
    var cx = w / 2;
    ctx.beginPath(); ctx.moveTo(cx, h - 2); ctx.quadraticCurveTo(cx - 12, h - 60, cx + 6, h - 120);
    ctx.lineCap = 'round'; ctx.lineWidth = 26; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 20; ctx.strokeStyle = '#6e4630'; ctx.stroke();
    var tiers = [[h - 78, 82, 28, '#2f7a4a'], [h - 120, 68, 26, '#37894f'], [h - 160, 54, 23, '#3f9657'], [h - 196, 38, 19, '#4aa361']];
    tiers.forEach(function (t, i) {
      g.ell(ctx, cx + (i % 2 ? 6 : -4), t[0], t[1], t[2], t[3], 3);
      g.ell(ctx, cx + (i % 2 ? 6 : -4) - t[1] * 0.2, t[0] - t[2] * 0.35, t[1] * 0.5, t[2] * 0.4, 'rgba(255,255,255,0.14)', 0);
    });
  };

  Art.bamboo = function (ctx, w, h) {
    var r = Art.rng(11), i, k;
    var stalks = [[w * 0.2, -10], [w * 0.38, 6], [w * 0.52, -4], [w * 0.68, 10], [w * 0.82, -6]];
    stalks.forEach(function (s, idx) {
      var bx = s[0], tx = bx + s[1] * 2, top = 20 + idx * 14, nodes = 7;
      for (i = 0; i < nodes; i++) {
        var y1 = h - 4 - i * (h - top) / nodes, y2 = h - 4 - (i + 1) * (h - top) / nodes;
        var x1 = bx + (tx - bx) * i / nodes, x2 = bx + (tx - bx) * (i + 1) / nodes;
        g.limb(ctx, x1, y1, x2, y2 + 2, 11, idx % 2 ? '#78b85f' : '#8cc86e', 2.2);
        g.ell(ctx, x2, y2 + 2, 7.4, 2.6, '#4f8f3c', 1.4);
      }
      for (k = 0; k < 5; k++) {
        var ly = top + 10 + k * 22, lx = bx + (tx - bx) * (1 - (ly - top) / (h - top));
        var dir = k % 2 ? 1 : -1;
        g.poly(ctx, [[lx, ly], [lx + dir * 34, ly - 10 + r() * 6], [lx + dir * 16, ly + 8]], '#5fae4a', 1.8);
      }
    });
  };

  Art.rock = function (ctx, w, h) {
    g.ell(ctx, w * 0.5, h * 0.62, w * 0.42, h * 0.34, '#a8a89c', 3);
    g.ell(ctx, w * 0.34, h * 0.5, w * 0.24, h * 0.24, '#b9b9ac', 3);
    g.ell(ctx, w * 0.62, h * 0.46, w * 0.2, h * 0.2, '#c6c6b8', 3);
    g.ell(ctx, w * 0.3, h * 0.42, w * 0.08, h * 0.06, 'rgba(255,255,255,0.4)', 0);
    g.ell(ctx, w * 0.5, h * 0.8, w * 0.3, 5, '#6fae4a', 0);
  };

  Art.bench = function (ctx, w, h) {
    rr(ctx, 8, h * 0.4, w - 16, 14, 4); g.paint(ctx, '#9a6a3a', 2.6);
    rr(ctx, 12, h * 0.1, w - 24, 12, 4); g.paint(ctx, '#b07a44', 2.6);
    rr(ctx, 16, h * 0.4 + 12, 10, h * 0.45, 2); g.paint(ctx, '#7a4a2e', 2.4);
    rr(ctx, w - 26, h * 0.4 + 12, 10, h * 0.45, 2); g.paint(ctx, '#7a4a2e', 2.4);
    ctx.beginPath(); ctx.moveTo(20, h * 0.1 + 12); ctx.lineTo(20, h * 0.4); ctx.moveTo(w - 20, h * 0.1 + 12); ctx.lineTo(w - 20, h * 0.4);
    ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  };

  Art.lampPost = function (ctx, w, h) {
    var cx = w / 2;
    rr(ctx, cx - 6, 24, 12, h - 28, 3); g.paint(ctx, '#7a4a2e', 2.6);
    ctx.beginPath(); ctx.moveTo(cx, 30); ctx.quadraticCurveTo(cx + 22, 8, cx + 24, 40);
    ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = '#7a4a2e'; ctx.stroke();
    Art.lantern(ctx, cx + 24, 62, 14, true);
    g.ell(ctx, cx, h - 4, 15, 6, STONE, 2.4);
  };

  Art.banner = function (ctx, w, h) {
    var cx = w / 2;
    rr(ctx, cx - 4, 6, 8, h - 10, 2); g.paint(ctx, '#7a4a2e', 2.4);
    g.ell(ctx, cx, 6, 6, 6, GOLD, 2);
    ctx.beginPath(); ctx.moveTo(cx + 4, 16); ctx.lineTo(cx + 46, 16); ctx.lineTo(cx + 46, 100); ctx.lineTo(cx + 25, 88); ctx.lineTo(cx + 4, 100); ctx.closePath();
    g.paint(ctx, RED, 2.8);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.strokeRect(cx + 9, 22, 32, 62);
    g.ell(ctx, cx + 25, 50, 10, 10, GOLD, 1.8);
    for (var i = 0; i < 6; i++) g.ell(ctx, cx + 25 + Math.cos(i * 1.047) * 14, 50 + Math.sin(i * 1.047) * 14, 3, 3, GOLD, 0);
    g.ell(ctx, cx, h - 4, 14, 6, STONE, 2.4);
  };

  Art.stall = function (ctx, w, h) {
    var cx = w / 2, i;
    rr(ctx, 24, h - 96, w - 48, 90, 4); g.paint(ctx, '#a8693a', 3);
    rr(ctx, 24, h - 100, w - 48, 16, 3); g.paint(ctx, '#c88a52', 2.6);
    for (i = 0; i < 3; i++) {
      g.ell(ctx, cx - 54 + i * 54, h - 116, 22, 11, '#d9b878', 2.6);
      g.ell(ctx, cx - 54 + i * 54, h - 124, 20, 8, '#e8cf94', 2.4);
    }
    rr(ctx, 26, 40, 8, h - 46, 2); g.paint(ctx, '#7a4a2e', 2.4);
    rr(ctx, w - 34, 40, 8, h - 46, 2); g.paint(ctx, '#7a4a2e', 2.4);
    for (i = 0; i < 6; i++) {
      var ax = 12 + i * (w - 24) / 6;
      ctx.beginPath(); ctx.moveTo(ax, 30); ctx.lineTo(ax + (w - 24) / 6, 30); ctx.lineTo(ax + (w - 24) / 6, 66);
      ctx.quadraticCurveTo(ax + (w - 24) / 12, 80, ax, 66); ctx.closePath();
      g.paint(ctx, i % 2 ? CREAM : RED, 2.6);
    }
    ctx.beginPath(); ctx.moveTo(8, 34); ctx.quadraticCurveTo(cx, 0, w - 8, 34); ctx.lineTo(w - 12, 34); ctx.quadraticCurveTo(cx, 8, 12, 34); ctx.closePath();
    g.paint(ctx, RED, 3);
    g.ell(ctx, cx, h - 160 + 40, 16, 16, GOLD, 2.4);
    g.ell(ctx, cx, h - 160 + 40, 7, 7, RED, 1.6);
  };

  Art.burner = function (ctx, w, h) {
    var cx = w / 2;
    [-1, 1].forEach(function (s) { g.limb(ctx, cx + s * 30, h - 56, cx + s * 40, h - 8, 12, '#7a5524', 2.6); });
    g.limb(ctx, cx, h - 50, cx, h - 8, 12, '#7a5524', 2.6);
    g.ell(ctx, cx, h - 72, 52, 34, '#a8742f', 3);
    g.ell(ctx, cx, h - 96, 54, 14, '#c58f3f', 3);
    g.ell(ctx, cx, h - 96, 44, 9, '#3a2a1a', 2);
    g.ell(ctx, cx - 6, h - 97, 16, 4, '#e8663a', 0);
    [-1, 1].forEach(function (s) { g.ell(ctx, cx + s * 58, h - 92, 10, 12, null, 3.2); });
    g.ell(ctx, cx - 18, h - 74, 14, 8, 'rgba(255,255,255,0.22)', 0, -0.5);
  };

  /* paifang gate: two pillars + crossbeam. hit-tested as two small colliders */
  Art.gate = function (ctx, w, h) {
    var cx = w / 2, s;
    for (s = -1; s <= 1; s += 2) {
      g.ell(ctx, cx + s * 130, h - 8, 28, 10, STONE, 2.8);
      rr(ctx, cx + s * 130 - 14, 90, 28, h - 98, 3); g.paint(ctx, RED, 3);
      rr(ctx, cx + s * 130 - 19, h - 38, 38, 30, 4); g.paint(ctx, STONE, 2.8);
    }
    rr(ctx, cx - 150, 96, 300, 26, 4); g.paint(ctx, RED, 3);
    rr(ctx, cx - 56, 70, 112, 48, 3); g.paint(ctx, '#f6dd8a', 3);
    g.ell(ctx, cx, 94, 14, 14, RED, 2.4); g.ell(ctx, cx, 94, 6, 6, GOLD, 1.6);
    Art.roof(ctx, cx, 70, 330, 46, JADE);
    Art.roof(ctx, cx, 40, 150, 30, TERRA);
    Art.lantern(ctx, cx - 100, 142, 11, true); Art.lantern(ctx, cx + 100, 142, 11, true);
  };

  /* ---------- sky and mountains ---------- */
  Art.cloud = function (ctx, w, h) {
    ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = 'rgba(120,165,175,0.7)'; ctx.lineWidth = 3;
    var parts = [[w * 0.2, h * 0.64, h * 0.26], [w * 0.38, h * 0.5, h * 0.34], [w * 0.58, h * 0.46, h * 0.38], [w * 0.78, h * 0.62, h * 0.28]];
    parts.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], p[2], 0, 6.3); ctx.stroke(); });
    parts.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], p[2] - 1, 0, 6.3); ctx.fill(); });
    ctx.fillRect(w * 0.18, h * 0.62, w * 0.62, h * 0.3);
    ctx.beginPath(); ctx.moveTo(w * 0.1, h * 0.92); ctx.lineTo(w * 0.9, h * 0.92); ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(w * 0.1, h * 0.8, h * 0.12, Math.PI * 0.5, Math.PI * 2.1); ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(w * 0.9, h * 0.8, h * 0.12, Math.PI * 0.9, Math.PI * 2.5); ctx.stroke();
  };

  /* tall rounded karst peak. returns the y of the summit */
  Art.karst = function (ctx, x, baseY, w, h, c1, c2) {
    var gr = ctx.createLinearGradient(0, baseY - h, 0, baseY);
    gr.addColorStop(0, c1); gr.addColorStop(1, c2);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, baseY);
    ctx.quadraticCurveTo(x - w * 0.36, baseY - h * 0.5, x - w * 0.14, baseY - h * 0.9);
    ctx.quadraticCurveTo(x, baseY - h * 1.06, x + w * 0.14, baseY - h * 0.88);
    ctx.quadraticCurveTo(x + w * 0.38, baseY - h * 0.5, x + w / 2, baseY);
    ctx.closePath(); ctx.fillStyle = gr; ctx.fill();
    ctx.strokeStyle = 'rgba(40,70,70,0.18)'; ctx.lineWidth = 3;
    for (var i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(x + w * (0.08 + i * 0.05), baseY - h * (0.85 - i * 0.18));
      ctx.quadraticCurveTo(x + w * (0.2 + i * 0.04), baseY - h * (0.6 - i * 0.14), x + w * (0.28 + i * 0.03), baseY - h * (0.3 - i * 0.07)); ctx.stroke();
    }
    return baseY - h * 1.0;
  };

  Art.mist = function (ctx, w, y, h, a) {
    var gr = ctx.createLinearGradient(0, y - h, 0, y);
    gr.addColorStop(0, 'rgba(255,248,228,0)'); gr.addColorStop(1, 'rgba(255,248,228,' + a + ')');
    ctx.fillStyle = gr; ctx.fillRect(0, y - h, w, h);
  };

  Art.tinyPine = function (ctx, x, y, s, col) {
    ctx.fillStyle = col;
    for (var i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(x - (12 - i * 3) * s, y - i * 9 * s); ctx.lineTo(x, y - (i * 9 + 14) * s); ctx.lineTo(x + (12 - i * 3) * s, y - i * 9 * s); ctx.closePath(); ctx.fill();
    }
  };
})();
