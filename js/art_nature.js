/* ==========================================================
   JADE VALLEY - painted-style nature art
   Loaded AFTER art.js: replaces the simple tree, bamboo, cloud, mountain
   and sky drawings with shaded, textured versions (gradients, bark,
   needles, blossom clusters, god-rays, birds).
   Everything is still drawn with code. To use your own PNG artwork
   instead, see the assets/world section of GUIDE_ADD_CHARACTERS.txt.
   ========================================================== */
(function () {
  var KFW = window.KFW, Art = KFW.Art, g = KFW.g;
  var TAU = Math.PI * 2;

  function lin(ctx, x0, y0, x1, y1, stops) {
    var gr = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    return gr;
  }
  function rad(ctx, x, y, r0, r1, stops) {
    var gr = ctx.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    return gr;
  }

  /* thick curved stroke with a lit side and a dark side (trunks, branches) */
  function bough(ctx, pts, w, dark, mid, light) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function pass(width, col, ox) {
      ctx.beginPath(); ctx.moveTo(pts[0][0] + ox, pts[0][1]);
      for (var i = 1; i < pts.length; i++) ctx.quadraticCurveTo(pts[i][0] + ox, pts[i][1], pts[i][2] + ox, pts[i][3]);
      ctx.lineWidth = width; ctx.strokeStyle = col; ctx.stroke();
    }
    pass(w + 4, '#2c1d16', 0); pass(w, dark, 0); pass(w * 0.72, mid, -w * 0.06); pass(w * 0.3, light, -w * 0.2);
  }

  /* ---------------- cherry blossom tree ---------------- */
  Art.cherry = function (ctx, w, h) {
    var cx = w / 2, r = Art.rng(5), i, k;
    // ground shadow
    ctx.save(); ctx.scale(1, 0.25); g.ell(ctx, cx, (h - 6) * 4, 96, 70, 'rgba(30,50,20,0.28)', 0); ctx.restore();
    // roots
    [-1, 1].forEach(function (s) {
      ctx.beginPath(); ctx.moveTo(cx - 4 + s * 8, h - 40); ctx.quadraticCurveTo(cx + s * 26, h - 10, cx + s * 42, h - 4);
      ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.strokeStyle = '#2c1d16'; ctx.stroke();
      ctx.lineWidth = 8; ctx.strokeStyle = '#6a4632'; ctx.stroke();
    });
    // trunk and limbs
    bough(ctx, [[cx - 4, h - 4], [cx + 20, h - 70, cx - 8, h - 135]], 34, '#4a3023', '#6e4a36', '#9a7050');
    bough(ctx, [[cx - 8, h - 118], [cx - 50, h - 150, cx - 74, h - 196]], 17, '#4a3023', '#6e4a36', '#9a7050');
    bough(ctx, [[cx - 6, h - 108], [cx + 42, h - 150, cx + 68, h - 200]], 17, '#4a3023', '#6e4a36', '#9a7050');
    bough(ctx, [[cx - 8, h - 130], [cx - 6, h - 170, cx + 2, h - 206]], 13, '#4a3023', '#6e4a36', '#9a7050');
    // bark texture
    ctx.strokeStyle = 'rgba(30,18,12,0.5)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for (i = 0; i < 16; i++) {
      var by = h - 12 - i * 7.5, bx = cx - 4 + Math.sin(i * 0.7) * 6 + (i > 8 ? -(i - 8) * 1.2 : 0);
      ctx.beginPath(); ctx.moveTo(bx - 7 + r() * 4, by); ctx.lineTo(bx - 3 + r() * 8, by - 6); ctx.stroke();
    }
    // blossom canopy: back-to-front lobes, each shaded with a radial gradient
    var top = h - 205;
    var lobes = [[cx - 92, top - 4, 30], [cx + 92, top, 30], [cx - 70, top + 26, 40], [cx + 68, top + 28, 40], [cx - 32, top - 18, 46],
      [cx + 34, top - 14, 46], [cx, top - 48, 42], [cx - 4, top + 24, 48], [cx - 56, top - 30, 32], [cx + 58, top - 32, 32], [cx - 2, top - 2, 44]];
    lobes.forEach(function (b, idx) {
      var shade = idx < 5 ? 0 : 1;
      ctx.beginPath(); ctx.arc(b[0], b[1], b[2] + 2, 0, TAU); ctx.fillStyle = '#b25a76'; ctx.fill();
      ctx.beginPath(); ctx.arc(b[0], b[1], b[2], 0, TAU);
      ctx.fillStyle = rad(ctx, b[0] - b[2] * 0.35, b[1] - b[2] * 0.4, 2, b[2] * 1.15,
        shade ? [[0, '#ffe3ea'], [0.55, '#f6aec1'], [1, '#e07f9d']] : [[0, '#f9c5d3'], [0.6, '#e997ae'], [1, '#c96584']]);
      ctx.fill();
    });
    // blossom clusters
    var cols = ['#fff1f5', '#ffd3df', '#f8b3c6', '#ffe6ee', '#ef94ae'];
    for (i = 0; i < 170; i++) {
      var lb = lobes[Math.floor(r() * lobes.length)], a = r() * TAU, d = Math.sqrt(r()) * lb[2] * 0.92;
      var px = lb[0] + Math.cos(a) * d, py = lb[1] + Math.sin(a) * d, rr = 2.2 + r() * 3.6;
      ctx.beginPath(); ctx.arc(px, py, rr, 0, TAU); ctx.fillStyle = cols[Math.floor(r() * cols.length)]; ctx.fill();
      if (r() < 0.35) { ctx.beginPath(); ctx.arc(px, py, rr * 0.35, 0, TAU); ctx.fillStyle = '#f4c34d'; ctx.fill(); }
    }
    // soft sun highlight
    ctx.beginPath(); ctx.ellipse(cx - 30, top - 30, 56, 26, -0.4, 0, TAU);
    ctx.fillStyle = rad(ctx, cx - 30, top - 30, 2, 60, [[0, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]); ctx.fill();
    // loose petals drifting
    for (i = 0; i < 9; i++) g.ell(ctx, cx - 100 + r() * 200, top + 30 + r() * 120, 3.2, 2, '#ffe0e8', 0, r() * 3);
  };

  /* ---------------- pine ---------------- */
  Art.pine = function (ctx, w, h) {
    var cx = w / 2, i, j;
    ctx.save(); ctx.scale(1, 0.25); g.ell(ctx, cx, (h - 4) * 4, 78, 40, 'rgba(20,50,25,0.3)', 0); ctx.restore();
    bough(ctx, [[cx, h - 2], [cx - 12, h - 60, cx + 4, h - 130]], 24, '#4a3023', '#6e4a36', '#9a7050');
    function tier(y, rw, th, c1, c2, c3) {
      var sc = 5, n = sc * 2;
      ctx.beginPath(); ctx.moveTo(cx, y - th);
      ctx.quadraticCurveTo(cx + rw * 0.4, y - th * 0.5, cx + rw, y);
      for (j = 0; j < n; j++) {                                   // scalloped lower edge
        var x1 = cx + rw - (j + 1) * (rw * 2 / n), xm = cx + rw - (j + 0.5) * (rw * 2 / n);
        ctx.quadraticCurveTo(xm, y + th * 0.34, x1, y);
      }
      ctx.quadraticCurveTo(cx - rw * 0.4, y - th * 0.5, cx, y - th);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, cx - rw, y, cx + rw, y, [[0, c1], [0.5, c2], [1, c3]]); ctx.fill();
      ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.strokeStyle = '#173d28'; ctx.stroke();
      ctx.save(); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (j = 0; j < 22; j++) {
        var nx = cx - rw + (j / 22) * rw * 2, ny = y - th * (0.15 + ((j * 37) % 10) / 14);
        ctx.beginPath(); ctx.moveTo(nx, ny); ctx.lineTo(nx - 6, ny + 9); ctx.stroke();
      }
      ctx.restore();
    }
    var tiers = [[h - 66, 84, 54], [h - 108, 70, 50], [h - 148, 57, 46], [h - 184, 42, 42], [h - 214, 28, 34]];
    tiers.forEach(function (t, idx) {
      tier(t[0], t[1], t[2], idx % 2 ? '#4aa862' : '#3f9a58', '#2f8048', '#1f5f38');
    });
  };

  /* ---------------- bamboo grove ---------------- */
  Art.bamboo = function (ctx, w, h) {
    var r = Art.rng(11), i, k;
    ctx.save(); ctx.scale(1, 0.22); g.ell(ctx, w / 2, (h - 6) * 4.5, w * 0.42, 40, 'rgba(25,60,25,0.3)', 0); ctx.restore();
    var stalks = [[w * 0.2, -10], [w * 0.38, 6], [w * 0.52, -4], [w * 0.68, 10], [w * 0.82, -6]];
    stalks.forEach(function (s, idx) {
      var bx = s[0], tx = bx + s[1] * 2, top = 20 + idx * 14, nodes = 7;
      for (i = 0; i < nodes; i++) {
        var y1 = h - 4 - i * (h - top) / nodes, y2 = h - 4 - (i + 1) * (h - top) / nodes;
        var x1 = bx + (tx - bx) * i / nodes, x2 = bx + (tx - bx) * (i + 1) / nodes, hw = 6.5;
        ctx.beginPath(); ctx.moveTo(x1 - hw, y1); ctx.lineTo(x2 - hw, y2 + 2); ctx.lineTo(x2 + hw, y2 + 2); ctx.lineTo(x1 + hw, y1); ctx.closePath();
        ctx.fillStyle = lin(ctx, x1 - hw, 0, x1 + hw, 0, [[0, '#4f9a45'], [0.4, '#a6d86e'], [1, '#5ea84a']]); ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#2d6a30'; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(x2, y2 + 2, hw + 1.5, 3, 0, 0, TAU); ctx.fillStyle = '#3f8a3c'; ctx.fill(); ctx.stroke();
      }
      for (k = 0; k < 6; k++) {
        var ly = top + 8 + k * 21, lx = bx + (tx - bx) * (1 - (ly - top) / (h - top)), dir = k % 2 ? 1 : -1;
        var len = 30 + r() * 12;
        ctx.beginPath(); ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx + dir * len * 0.6, ly - 14 - r() * 6, lx + dir * len, ly + 2 + r() * 8);
        ctx.quadraticCurveTo(lx + dir * len * 0.55, ly + 3, lx, ly); ctx.closePath();
        ctx.fillStyle = lin(ctx, lx, ly - 10, lx + dir * len, ly + 6, [[0, '#8fd06a'], [1, '#3f9a45']]); ctx.fill();
        ctx.lineWidth = 1.6; ctx.strokeStyle = '#2d6a30'; ctx.stroke();
      }
    });
  };

  /* ---------------- painterly cloud (no hard outline) ---------------- */
  Art.cloud = function (ctx, w, h) {
    var puffs = [[w * 0.2, h * 0.64, h * 0.3], [w * 0.38, h * 0.5, h * 0.4], [w * 0.58, h * 0.46, h * 0.44], [w * 0.78, h * 0.62, h * 0.32], [w * 0.5, h * 0.66, h * 0.36]];
    puffs.forEach(function (p) {
      ctx.beginPath(); ctx.arc(p[0], p[1], p[2], 0, TAU);
      ctx.fillStyle = rad(ctx, p[0] - p[2] * 0.3, p[1] - p[2] * 0.4, 2, p[2] * 1.05, [[0, '#ffffff'], [0.7, '#f6fbfb'], [1, 'rgba(205,228,236,0.9)']]); ctx.fill();
    });
    ctx.beginPath(); ctx.ellipse(w * 0.5, h * 0.88, w * 0.42, h * 0.1, 0, 0, TAU);
    ctx.fillStyle = 'rgba(176,206,222,0.55)'; ctx.fill();
  };

  /* ---------------- ink-wash karst mountains ---------------- */
  Art.karst = function (ctx, x, baseY, w, h, c1, c2) {
    var i;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, baseY);
    ctx.quadraticCurveTo(x - w * 0.36, baseY - h * 0.5, x - w * 0.14, baseY - h * 0.9);
    ctx.quadraticCurveTo(x, baseY - h * 1.06, x + w * 0.14, baseY - h * 0.88);
    ctx.quadraticCurveTo(x + w * 0.38, baseY - h * 0.5, x + w / 2, baseY);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, x - w / 2, 0, x + w / 2, 0, [[0, KFW.mix(c1, '#ffffff', 0.25)], [0.55, c1], [1, KFW.mix(c1, c2, 0.5)]]); ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = lin(ctx, 0, baseY - h, 0, baseY, [[0, 'rgba(255,255,255,0)'], [1, KFW.alpha(c2, 0.9)]]); ctx.fillRect(x - w, baseY - h * 1.1, w * 2, h * 1.2);
    ctx.strokeStyle = 'rgba(30,70,70,0.2)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (i = 0; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(x + w * (0.04 + i * 0.04), baseY - h * (0.9 - i * 0.14));
      ctx.quadraticCurveTo(x + w * (0.16 + i * 0.04), baseY - h * (0.6 - i * 0.1), x + w * (0.26 + i * 0.03), baseY - h * (0.28 - i * 0.04)); ctx.stroke();
    }
    ctx.restore();
    // clinging pines on ledges
    var r = Art.rng(Math.floor(x));
    for (i = 0; i < 5; i++) Art.tinyPine(ctx, x + (r() - 0.5) * w * 0.4, baseY - h * (0.3 + r() * 0.55), 0.9 + r() * 0.5, 'rgba(40,100,70,0.75)');
    return baseY - h * 1.0;
  };

  /* ---------------- sky: gradient, sun, god-rays, birds ---------------- */
  Art.drawSky = function (ctx, W, H) {
    var i, r = Art.rng(9);
    ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, '#6fc1e0'], [0.45, '#a9e0ea'], [0.8, '#e1f4e4'], [1, '#fbf6d8']]); ctx.fillRect(0, 0, W, H);
    // sun and rays
    var sx = 2250, sy = 140;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < 9; i++) {
      var a = -0.2 + i * 0.32;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a) * 900, sy + Math.sin(a) * 900); ctx.lineTo(sx + Math.cos(a + 0.09) * 900, sy + Math.sin(a + 0.09) * 900); ctx.closePath();
      ctx.fillStyle = 'rgba(255,244,190,0.09)'; ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = rad(ctx, sx, sy, 6, 300, [[0, 'rgba(255,252,220,1)'], [0.18, 'rgba(255,240,170,0.8)'], [1, 'rgba(255,240,170,0)']]); ctx.fillRect(sx - 320, 0, 640, H);
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, TAU); ctx.fillStyle = '#fffbe0'; ctx.fill();
    // high thin streaks
    for (i = 0; i < 16; i++) {
      var yy = 40 + r() * 280, xx = r() * W;
      ctx.beginPath(); ctx.ellipse(xx, yy, 120 + r() * 220, 5 + r() * 9, 0, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,' + (0.18 + r() * 0.2) + ')'; ctx.fill();
    }
    // distant birds
    ctx.strokeStyle = 'rgba(50,70,80,0.75)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (i = 0; i < 9; i++) {
      var bx = 300 + r() * 2200, by = 70 + r() * 150, s = 7 + r() * 6;
      ctx.beginPath(); ctx.moveTo(bx - s, by); ctx.quadraticCurveTo(bx - s * 0.4, by - s * 0.7, bx, by); ctx.quadraticCurveTo(bx + s * 0.4, by - s * 0.7, bx + s, by); ctx.stroke();
    }
  };
})();
