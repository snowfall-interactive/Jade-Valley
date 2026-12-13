/* ==========================================================
   JADE VALLEY - indoor scenes (the Dojo and the Arena)
   Each scene has the same shape as the village:
     { id, name, W, H, spawn, doors:[{rect, stand, id}], blocked(x,y,pad), findPath(...), draw(...) }
   main.js switches between scenes. Characters, dummies and props are y-sorted together.
   ========================================================== */
(function () {
  var KFW = window.KFW, g = KFW.g, INK = KFW.INK;
  var Interiors = KFW.Interiors = {};
  var W = 1300, H = 820, WALL = 232;

  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  /* ---------- painting the room once into an offscreen canvas (2x for sharpness) ---------- */
  function paintRoom(kind) {
    var cv = document.createElement('canvas'), S = 2; cv.width = W * S; cv.height = H * S;
    var c = cv.getContext('2d'); c.scale(S, S);
    var i, x, y, q, AR = (kind === 'arena' || kind === 'ring');
    c.fillStyle = '#2a1a12'; c.fillRect(0, 0, W, H);
    // --- back wall: wooden panels
    var wg = c.createLinearGradient(0, 0, 0, WALL); wg.addColorStop(0, '#7a4a2a'); wg.addColorStop(1, '#a06a3c');
    c.fillStyle = wg; c.fillRect(0, 0, W, WALL);
    c.strokeStyle = 'rgba(40,20,10,0.45)'; c.lineWidth = 3;
    for (x = 0; x <= W; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, WALL); c.stroke(); }
    c.fillStyle = '#4a2c18'; c.fillRect(0, 0, W, 26); c.fillRect(0, WALL - 40, W, 40);                    // top beam + lower band
    c.fillStyle = '#6a4024'; c.fillRect(0, WALL - 40, W, 8);
    c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(0, WALL); c.lineTo(W, WALL); c.stroke();
    // --- paper-screen windows
    var winX = AR ? [90, 1060] : kind === 'bank' ? [120, 1040] : [110, 360, 840, 1090];
    winX.forEach(function (wx) {
      rr(c, wx, 52, 140, 110, 6); g.paint(c, '#fbe8b8', 3.4);
      c.strokeStyle = '#6a4024'; c.lineWidth = 3;
      for (i = 1; i < 4; i++) { c.beginPath(); c.moveTo(wx + i * 35, 52); c.lineTo(wx + i * 35, 162); c.stroke(); }
      for (i = 1; i < 3; i++) { c.beginPath(); c.moveTo(wx, 52 + i * 36.6); c.lineTo(wx + 140, 52 + i * 36.6); c.stroke(); }
    });
    // --- hanging banners + plaque
    function banner(bx) {
      c.beginPath(); c.moveTo(bx - 28, 26); c.lineTo(bx + 28, 26); c.lineTo(bx + 28, 168); c.lineTo(bx, 150); c.lineTo(bx - 28, 168); c.closePath(); g.paint(c, '#bf3a2f', 3);
      c.strokeStyle = '#f2c14e'; c.lineWidth = 3; c.strokeRect(bx - 20, 36, 40, 90);
      g.ell(c, bx, 80, 13, 13, '#f2c14e', 2); g.ell(c, bx, 80, 5.5, 5.5, '#bf3a2f', 1.4);
    }
    if (AR) { banner(280); banner(1020); } else if (kind === 'bank') { banner(70); banner(1230); } else { banner(250); banner(1050); }
    rr(c, W / 2 - 140, 40, 280, 62, 10); g.paint(c, '#5a3418', 3.6);
    rr(c, W / 2 - 128, 48, 256, 46, 7); g.paint(c, '#7a4a2e', 2);
    c.font = '900 30px "Trebuchet MS", "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ffe9a8'; c.fillText(kind === 'ring' ? 'DUEL RING' : kind === 'arena' ? 'JADE ARENA' : kind === 'bank' ? 'JADE BANK' : 'JADE DOJO', W / 2, 72);

    // --- floor: planks (the bank has pale stone tiles instead)
    if (kind === 'bank') {
      for (y = WALL, i = 0; y < H; y += 60, i++) for (x = 0, q = 0; x < W; x += 60, q++) {
        c.fillStyle = (i + q) % 2 ? '#d8d2bd' : '#cdc6ae'; c.fillRect(x, y, 60, 60);
        c.strokeStyle = 'rgba(90,80,60,0.35)'; c.lineWidth = 2; c.strokeRect(x, y, 60, 60);
      }
      // long red carpet down the middle + wall plaques for the three booths
      rr(c, 560, 380, 180, H - 380, 4); g.paint(c, '#a8362b', 3); c.strokeStyle = '#f2c14e'; c.lineWidth = 3; c.strokeRect(572, 392, 156, H - 404);
      [330, 650, 970].forEach(function (bx, k) {
        rr(c, bx - 70, 108, 140, 36, 7); g.paint(c, '#5a3418', 3);
        c.font = '800 20px "Trebuchet MS", "Segoe UI", sans-serif'; c.fillStyle = '#ffe9a8'; c.fillText('TELLER ' + (k + 1), bx, 127);
      });
    } else
    for (y = WALL, i = 0; y < H; y += 38, i++) {
      c.fillStyle = i % 2 ? '#c8985a' : '#bf8f52'; c.fillRect(0, y, W, 38);
      c.strokeStyle = 'rgba(80,45,20,0.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
      for (x = (i % 2) * 90; x < W; x += 180) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 38); c.stroke(); }
    }
    // --- tatami / ring
    function tatami(x0, y0, cols, rows, mw, mh) {
      for (var r = 0; r < rows; r++) for (var q = 0; q < cols; q++) {
        rr(c, x0 + q * mw, y0 + r * mh, mw, mh, 3); g.paint(c, (r + q) % 2 ? '#d9c98a' : '#cfbf80', 2.4);
        c.strokeStyle = '#4f6a3a'; c.lineWidth = 3; c.strokeRect(x0 + q * mw + 3, y0 + r * mh + 3, mw - 6, mh - 6);
      }
    }
    if (AR) {
      tatami(300, 410, 7, 4, 100, 85);
      c.lineWidth = 8; c.strokeStyle = '#bf3a2f'; c.strokeRect(296, 406, 708, 348);
      c.lineWidth = 3; c.strokeStyle = '#f2c14e'; c.strokeRect(306, 416, 688, 328);
      c.beginPath(); c.arc(650, 580, 70, 0, 6.3); c.lineWidth = 5; c.strokeStyle = 'rgba(191,58,47,0.85)'; c.stroke();
      // audience carpet
      rr(c, 300, 250, 700, 130, 10); g.paint(c, '#8f2a22', 3.4); rr(c, 312, 262, 676, 106, 8); g.paint(c, '#a8362b', 2);
    } else if (kind === 'bank') {
      // (floor and carpet were painted above)
    } else {
      tatami(250, 420, 8, 3, 100, 90);
      c.lineWidth = 6; c.strokeStyle = '#7a2e22'; c.strokeRect(246, 416, 808, 278);
      // master's dais
      rr(c, 520, 250, 260, 100, 8); g.paint(c, '#7a4a2e', 3.4); rr(c, 530, 258, 240, 78, 6); g.paint(c, '#a8693a', 2.4);
      g.ell(c, 650, 316, 34, 12, '#8f2a22', 2.4);                                    // cushion
    }
    // --- door mat + door at the bottom (the duel ring has no door)
    if (kind !== 'ring') {
    rr(c, W / 2 - 90, H - 70, 180, 56, 8); g.paint(c, '#8f2a22', 3);
    c.font = '900 16px "Trebuchet MS", "Segoe UI", sans-serif'; c.fillStyle = '#ffe9a8'; c.fillText('EXIT  (right-click the door)', W / 2, H - 40);
    rr(c, W / 2 - 70, H - 14, 140, 14, 3); g.paint(c, '#2a1a12', 3);
    }
    // --- side shading
    var sh = c.createLinearGradient(0, 0, 60, 0); sh.addColorStop(0, 'rgba(0,0,0,0.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sh; c.fillRect(0, WALL, 60, H); c.save(); c.translate(W, 0); c.scale(-1, 1); c.fillStyle = sh; c.fillRect(0, WALL, 60, H); c.restore();
    return cv;
  }

  /* ---------- weapon rack prop ---------- */
  function drawRack(c, x, y) {
    c.save(); c.translate(x, y);
    c.save(); c.scale(1, 0.28); g.ell(c, 0, 0, 56, 56, 'rgba(30,20,10,0.28)', 0); c.restore();
    g.limb(c, -46, -4, -46, -92, 8, '#6a4024', 2.4); g.limb(c, 46, -4, 46, -92, 8, '#6a4024', 2.4);
    g.limb(c, -50, -78, 50, -78, 7, '#7a4a2e', 2.4); g.limb(c, -50, -36, 50, -36, 7, '#7a4a2e', 2.4);
    [-30, -10, 12, 32].forEach(function (sx, i) { g.limb(c, sx, -2, sx + (i % 2 ? 4 : -4), -104, 5, i % 2 ? '#a06a36' : '#c8935a', 2); });
    c.restore();
  }

  /* ---------- bank counter: (x, y) = bottom centre ---------- */
  function drawCounter(c, x, y) {
    c.save(); c.translate(x, y);
    c.save(); c.scale(1, 0.18); g.ell(c, 0, 4, 118, 118, 'rgba(30,20,10,0.3)', 0); c.restore();
    rr(c, -108, -50, 216, 50, 5); g.paint(c, '#7a4a2e', 3.2);                          // front
    rr(c, -96, -40, 192, 30, 4); g.paint(c, '#8f5a36', 2.2);
    g.ell(c, 0, -25, 12, 12, '#f2c14e', 2.4); g.ell(c, 0, -25, 5, 5, '#8f5a36', 1.4);   // coin emblem
    rr(c, -116, -62, 232, 16, 5); g.paint(c, '#c8935a', 3);                            // counter top
    c.beginPath(); c.moveTo(-104, -54); c.lineTo(104, -54); c.lineWidth = 2; c.strokeStyle = '#f2c14e'; c.stroke();
    c.restore();
  }

  /* ---------- grid path finder (A*) ---------- */
  function makePather(blocked, PW, PH) {
    var CELL = 20, GW = Math.ceil((PW || W) / CELL), GH = Math.ceil((PH || H) / CELL), grid = null;
    function build() { grid = new Uint8Array(GW * GH); for (var j = 0; j < GH; j++) for (var i = 0; i < GW; i++) grid[j * GW + i] = blocked(i * CELL + CELL / 2, j * CELL + CELL / 2, 10) ? 1 : 0; }
    function free(i, j) { return i >= 0 && j >= 0 && i < GW && j < GH && !grid[j * GW + i]; }
    function los(ax, ay, bx, by) {
      var n = Math.ceil(Math.hypot(bx - ax, by - ay) / 10);
      for (var k = 1; k <= n; k++) if (blocked(ax + (bx - ax) * k / n, ay + (by - ay) * k / n, 8)) return false;
      return true;
    }
    return {
      rebuild: build,
      find: function (ax, ay, bx, by) {
        if (!grid) build();
        var si = Math.floor(ax / CELL), sj = Math.floor(ay / CELL), ti = Math.floor(bx / CELL), tj = Math.floor(by / CELL), r, a, b;
        if (!free(ti, tj)) {                                          // snap an unreachable click to the nearest free cell
          var best = null;
          for (r = 1; r < 8 && !best; r++) for (a = -r; a <= r; a++) for (b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && free(ti + a, tj + b)) { if (!best || Math.hypot(a, b) < Math.hypot(best[0], best[1])) best = [a, b]; }
          if (!best) return null; ti += best[0]; tj += best[1]; bx = ti * CELL + CELL / 2; by = tj * CELL + CELL / 2;
        }
        if (los(ax, ay, bx, by)) return [{ x: bx, y: by }];
        var open = [[si, sj]], came = {}, gs = {}, key = function (i, j) { return j * GW + i; }; gs[key(si, sj)] = 0;
        var seen = {}, found = false;
        while (open.length) {
          var bi = 0, bf = 1e9;
          for (var q = 0; q < open.length; q++) { var f = gs[key(open[q][0], open[q][1])] + Math.hypot(open[q][0] - ti, open[q][1] - tj); if (f < bf) { bf = f; bi = q; } }
          var cur = open.splice(bi, 1)[0], ck = key(cur[0], cur[1]);
          if (seen[ck]) continue; seen[ck] = 1;
          if (cur[0] === ti && cur[1] === tj) { found = true; break; }
          for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
            if (!di && !dj) continue;
            var ni = cur[0] + di, nj = cur[1] + dj;
            if (!free(ni, nj) || (di && dj && (!free(cur[0] + di, cur[1]) || !free(cur[0], cur[1] + dj)))) continue;
            var ng = gs[ck] + (di && dj ? 1.414 : 1), nk = key(ni, nj);
            if (gs[nk] === undefined || ng < gs[nk]) { gs[nk] = ng; came[nk] = ck; open.push([ni, nj]); }
          }
        }
        if (!found) return null;
        var pts = [], k = key(ti, tj);
        while (k !== key(si, sj)) { pts.unshift({ x: (k % GW) * CELL + CELL / 2, y: Math.floor(k / GW) * CELL + CELL / 2 }); k = came[k]; }
        pts[pts.length - 1] = { x: bx, y: by };
        var out = [], px = ax, py = ay, idx = 0;                      // string-pull smoothing
        while (idx < pts.length) {
          var far = idx;
          for (var m = pts.length - 1; m > idx; m--) if (los(px, py, pts[m].x, pts[m].y)) { far = m; break; }
          out.push(pts[far]); px = pts[far].x; py = pts[far].y; idx = far + 1;
        }
        return out;
      }
    };
  }

  /* ---------- scene factory ---------- */
  function makeScene(id, name, kind, spawn, extra) {
    var floor = null, scene = {
      id: id, name: name, W: W, H: H, spawn: spawn, circles: [], rects: [], dummies: [], npcs: [], enemies: [], racks: extra.racks || [], counters: extra.counters || [], hotspots: [],
      doors: [{ id: 'exit', rect: { x: W / 2 - 80, y: H - 130, w: 160, h: 130 }, stand: { x: W / 2, y: H - 100 } }]
    };
    if (extra.audienceBlock) scene.rects.push(extra.audienceBlock);
    scene.blocked = function (x, y, pad) {
      pad = pad || 0;
      if (x < 50 + pad || x > W - 50 - pad || y < WALL + 28 + pad || y > H - 30) return true;
      var i, c, r;
      for (i = 0; i < scene.rects.length; i++) { r = scene.rects[i]; if (x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad) return true; }
      for (i = 0; i < scene.circles.length; i++) { c = scene.circles[i]; if (Math.hypot(x - c.x, y - c.y) < c.r + pad) return true; }
      for (i = 0; i < scene.racks.length; i++) { c = scene.racks[i]; if (Math.abs(x - c.x) < 56 + pad && y > c.y - 22 - pad && y < c.y + 8 + pad) return true; }
      return false;
    };
    var pather = makePather(scene.blocked);
    scene.rebuildPaths = function () { pather.rebuild(); };
    scene.findPath = function (ax, ay, bx, by) { return pather.find(ax, ay, bx, by); };
    scene.draw = function (ctx, cam, vw, vh, T, ents) {
      if (!floor) floor = paintRoom(kind);
      ctx.fillStyle = '#1c120c'; ctx.fillRect(0, 0, vw, vh);
      ctx.drawImage(floor, -cam.x, -cam.y, W, H);
      var list = ents.slice(), i;
      scene.racks.forEach(function (r) { list.push({ y: r.y, draw: function (c) { drawRack(c, r.x - cam.x, r.y - cam.y); } }); });
      scene.counters.forEach(function (r) { list.push({ y: r.y, draw: function (c) { drawCounter(c, r.x - cam.x, r.y - cam.y); } }); });
      list.sort(function (a, b) { return a.y - b.y; });
      for (i = 0; i < list.length; i++) list[i].draw(ctx);
    };
    return scene;
  }

  /* training hall: master on the dais, dummies and a few racks */
  Interiors.dojo = function () {
    var s = makeScene('dojo', 'Jade Dojo', 'dojo', { x: W / 2, y: 690 }, { racks: [{ x: 110, y: 330 }, { x: 1190, y: 330 }] });
    s.dummySpots = [[300, 560], [470, 640], [830, 640], [1000, 560]];
    s.masterSpot = { x: 650, y: 305 };
    s.outSpawn = { x: 780, y: 955 };
    s.circles.push({ x: 650, y: 308, r: 34 });
    s.rects.push({ x: 520, y: 240, w: 260, h: 50 });                    // the back of the dais
    return s;
  };

  /* arena: students sit along the back, the fight happens on the mat */
  Interiors.arena = function () {
    var s = makeScene('arena', 'Jade Arena', 'arena', { x: 790, y: 640 }, { audienceBlock: { x: 300, y: 240, w: 700, h: 150 } });
    s.masterSpot = { x: 650, y: 318 };
    s.seatSpots = [[360, 292], [440, 292], [520, 292], [780, 292], [860, 292], [940, 292], [380, 346], [470, 346], [560, 346], [740, 346], [830, 346], [920, 346]];
    s.fightSpot = { x: 560, y: 600 };
    s.entryY = 600;
    return s;
  };

  /* dojo duel ring: same hall as the arena, but nobody sits on the master's mat and there is no exit */
  Interiors.ring = function () {
    var s = makeScene('dojoring', 'Dojo Duel Ring', 'ring', { x: 500, y: 620 }, { audienceBlock: { x: 300, y: 240, w: 700, h: 150 } });
    s.doors = [];
    s.seatSpots = [[360, 292], [440, 292], [520, 292], [780, 292], [860, 292], [940, 292], [380, 346], [470, 346], [560, 346], [740, 346], [830, 346], [920, 346]];
    s.duelSpots = { p: { x: 480, y: 620 }, e: { x: 820, y: 620 } };
    return s;
  };

  /* duel bridge: a wooden bridge over open water, the village far away in the background */
  var BR = { y0: 480, y1: 640 };
  function paintBridge() {
    var cv = document.createElement('canvas'), S = 2; cv.width = W * S; cv.height = H * S;
    var c = cv.getContext('2d'); c.scale(S, S);
    var i, x, y, gr;
    gr = c.createLinearGradient(0, 0, 0, 330); gr.addColorStop(0, '#9fd8ee'); gr.addColorStop(1, '#fbf0cc'); c.fillStyle = gr; c.fillRect(0, 0, W, 420);
    g.ell(c, 1010, 92, 46, 46, '#fff6c8', 0); g.ell(c, 1010, 92, 66, 66, 'rgba(255,246,200,0.35)', 0);
    [[90, 80, 0.8], [330, 140, 0.6], [640, 70, 0.7], [820, 150, 0.55]].forEach(function (cl) {                 // clouds
      c.fillStyle = 'rgba(255,255,255,0.85)'; [[0, 0, 44], [34, 8, 34], [-34, 10, 30], [8, -14, 30]].forEach(function (b) { c.beginPath(); c.arc(cl[0] + b[0] * cl[2], cl[1] + b[1] * cl[2], b[2] * cl[2], 0, 6.3); c.fill(); });
    });
    // far mountains
    c.fillStyle = '#9db8cf'; c.beginPath(); c.moveTo(0, 330); [[120, 210], [260, 290], [420, 170], [580, 280], [760, 190], [940, 290], [1100, 200], [1300, 300]].forEach(function (p) { c.lineTo(p[0], p[1]); }); c.lineTo(W, 340); c.lineTo(0, 340); c.fill();
    c.fillStyle = '#7fa98a'; c.beginPath(); c.moveTo(0, 340); [[150, 270], [330, 320], [520, 262], [700, 322], [900, 270], [1100, 320], [1300, 276]].forEach(function (p) { c.lineTo(p[0], p[1]); }); c.lineTo(W, 360); c.lineTo(0, 360); c.fill();
    // the village shore (a small hub): grass, houses, pagoda, trees
    c.fillStyle = '#7fbf68'; c.beginPath(); c.moveTo(0, 372); c.quadraticCurveTo(200, 340, 420, 366); c.quadraticCurveTo(650, 340, 880, 366); c.quadraticCurveTo(1100, 340, W, 370); c.lineTo(W, 410); c.lineTo(0, 410); c.fill();
    function house(hx, hy, w, roof) {
      rr(c, hx, hy - 24, w, 26, 2); g.paint(c, '#fbeccb', 2);
      c.beginPath(); c.moveTo(hx - 8, hy - 22); c.lineTo(hx + w / 2, hy - 48); c.lineTo(hx + w + 8, hy - 22); c.closePath(); g.paint(c, roof, 2);
      rr(c, hx + w / 2 - 5, hy - 14, 10, 16, 1); g.paint(c, '#a8362b', 1.6);
    }
    house(120, 392, 54, '#bf3a2f'); house(200, 396, 44, '#2d8a8a'); house(980, 394, 52, '#2d8a8a'); house(1070, 392, 58, '#bf3a2f'); house(1180, 398, 44, '#bf3a2f');
    // central hall with a teal roof + three-tier pagoda
    rr(c, 520, 356, 200, 42, 2); g.paint(c, '#fbeccb', 2.2);
    c.beginPath(); c.moveTo(500, 358); c.lineTo(620, 316); c.lineTo(740, 358); c.closePath(); g.paint(c, '#2d8a8a', 2.4);
    rr(c, 596, 372, 48, 26, 2); g.paint(c, '#a8362b', 1.8);
    [[800, 398, 44, 0], [800, 372, 36, 1], [800, 348, 28, 2]].forEach(function (t, k) {
      rr(c, t[0] - t[2] / 2 + 4, t[1] - 22, t[2] - 8, 22, 1); g.paint(c, '#fbeccb', 1.8);
      c.beginPath(); c.moveTo(t[0] - t[2] / 2 - 10, t[1] - 20); c.lineTo(t[0], t[1] - 40); c.lineTo(t[0] + t[2] / 2 + 10, t[1] - 20); c.closePath(); g.paint(c, k === 1 ? '#bf3a2f' : '#d9822b', 2);
    });
    [[60, 396], [330, 400], [440, 398], [900, 400], [1140, 400], [1260, 396]].forEach(function (t) {              // cherry trees
      g.limb ? g.limb(c, t[0], t[1], t[0], t[1] - 22, 7, '#6b4a34', 1.8) : 0;
      [[0, -34, 22], [-14, -26, 17], [14, -26, 17]].forEach(function (b) { g.ell(c, t[0] + b[0], t[1] + b[1], b[2], b[2] * 0.85, '#f6b6c8', 1.8); });
    });
    // water
    gr = c.createLinearGradient(0, 410, 0, H); gr.addColorStop(0, '#6ccad8'); gr.addColorStop(0.5, '#3a9bbf'); gr.addColorStop(1, '#25709a'); c.fillStyle = gr; c.fillRect(0, 410, W, H - 410);
    c.save(); c.globalAlpha = 0.22; c.translate(0, 410 * 2 - 6); c.scale(1, -1); c.drawImage(cv, 0, 300 * S, W * S, 112 * S, 0, 300, W, 112); c.restore();   // faint reflection of the shore
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 410); c.lineTo(W, 410); c.stroke();
    [[130, 720], [420, 760], [760, 740], [1100, 770], [250, 690], [1000, 700]].forEach(function (l) { g.ell(c, l[0], l[1], 26, 9, '#4fa66a', 1.8); g.ell(c, l[0] + 6, l[1] - 2, 6, 3, '#f6b6c8', 1.2); });   // lily pads
    // bridge supports sticking into the water
    for (x = 90; x < W; x += 220) { rr(c, x - 12, BR.y1 - 6, 24, 70, 3); g.paint(c, '#6a4024', 2.6); g.ell(c, x, BR.y1 + 64, 26, 7, 'rgba(255,255,255,0.55)', 0); }
    // the deck
    rr(c, 0, BR.y0 - 12, W, BR.y1 - BR.y0 + 26, 4); g.paint(c, '#a8693a', 3.4);
    for (x = 0; x < W; x += 54) { c.strokeStyle = 'rgba(60,30,12,0.5)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, BR.y0 - 12); c.lineTo(x, BR.y1 + 14); c.stroke(); }
    for (y = BR.y0 + 20; y < BR.y1; y += 40) { c.strokeStyle = 'rgba(60,30,12,0.28)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    c.fillStyle = '#7a4a2e'; c.fillRect(0, BR.y1 + 8, W, 10); c.strokeStyle = INK; c.lineWidth = 2.6; c.strokeRect(0, BR.y1 + 8, W, 10);
    // back rail (posts + bar)
    c.fillStyle = '#bf3a2f'; for (x = 40; x < W; x += 120) { rr(c, x - 7, BR.y0 - 64, 14, 62, 3); g.paint(c, '#bf3a2f', 2.4); g.ell(c, x, BR.y0 - 66, 11, 8, '#f2c14e', 2); }
    rr(c, 0, BR.y0 - 50, W, 11, 3); g.paint(c, '#bf3a2f', 2.6); rr(c, 0, BR.y0 - 26, W, 8, 3); g.paint(c, '#9c2d24', 2.2);
    // lanterns on every other back post
    for (x = 160; x < W; x += 240) { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x, BR.y0 - 40); c.lineTo(x, BR.y0 - 20); c.stroke(); g.ell(c, x, BR.y0 - 6, 11, 14, '#e8553a', 2.2); g.ell(c, x, BR.y0 - 6, 4, 6, '#ffe08a', 1); }
    return cv;
  }
  function drawBridgeFront(ctx, cam) {
    var x, ox = -cam.x, oy = -cam.y;
    for (x = 40; x < W; x += 120) { rr(ctx, x - 7 + ox, BR.y1 + 14 - 46 + oy, 14, 52, 3); g.paint(ctx, '#bf3a2f', 2.4); g.ell(ctx, x + ox, BR.y1 + 14 - 48 + oy, 11, 8, '#f2c14e', 2); }
    rr(ctx, ox, BR.y1 - 18 + oy, W, 11, 3); g.paint(ctx, '#bf3a2f', 2.6);
  }
  Interiors.bridge = function (o) {                                   // o = { id, name, tint } - the Shadow Fortress uses a blood-red copy
    o = o || {};
    var s = makeScene(o.id || 'duelbridge', o.name || 'Duel Bridge', 'bridge', { x: 360, y: 560 }, {});
    var floor = null;
    s.doors = [];
    s.duelSpots = { p: { x: 380, y: 560 }, e: { x: 920, y: 560 } };
    s.blocked = function (x, y, pad) { pad = pad || 0; return x < 70 + pad || x > W - 70 - pad || y < BR.y0 + 18 + pad || y > BR.y1 - 14 - pad; };
    var pather = makePather(s.blocked);
    s.rebuildPaths = function () { pather.rebuild(); };
    s.findPath = function (ax, ay, bx, by) { return pather.find(ax, ay, bx, by); };
    s.draw = function (ctx, cam, vw, vh, T, ents) {
      if (!floor) floor = paintBridge();
      ctx.fillStyle = '#25709a'; ctx.fillRect(0, 0, vw, vh);
      ctx.drawImage(floor, -cam.x, -cam.y, W, H);
      var i, k;
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';           // drifting ripples
      for (i = 0; i < 26; i++) {
        var rx = (i * 211 + T * (8 + (i % 4) * 3)) % W, ry = 430 + ((i * 97) % 380); if (ry > BR.y0 - 20 && ry < BR.y1 + 20) ry += 130;
        var w = 14 + (i % 3) * 8 + Math.sin(T * 1.6 + i) * 4;
        ctx.beginPath(); ctx.moveTo(rx - w + -cam.x, ry - cam.y); ctx.quadraticCurveTo(rx - cam.x, ry - 5 - cam.y, rx + w - cam.x, ry - cam.y); ctx.stroke();
      }
      ctx.restore();
      var list = ents.slice();
      list.push({ y: BR.y1 + 20, draw: function (c) { drawBridgeFront(c, cam); } });
      list.sort(function (a, b) { return a.y - b.y; });
      for (k = 0; k < list.length; k++) list[k].draw(ctx);
      if (o.tint) { ctx.fillStyle = o.tint; ctx.fillRect(0, 0, vw, vh); }
    };
    return s;
  };
  /* bank: three teller booths along the back wall (geese stand behind the counters) */
  Interiors.bank = function () {
    var s = makeScene('bank', 'Jade Bank', 'bank', { x: W / 2, y: 690 }, { counters: [{ x: 330, y: 380 }, { x: 650, y: 380 }, { x: 970, y: 380 }] });
    s.rects.push({ x: 50, y: 200, w: W - 100, h: 130 });                   // keeps everyone out from behind the counters
    s.booths = [330, 650, 970].map(function (bx) { return { x: bx, counterY: 380, tellerY: 344, stand: { x: bx, y: 450 } }; });
    s.booths.forEach(function (b) { s.rects.push({ x: b.x - 116, y: 322, w: 232, h: 58 }); s.hotspots.push({ rect: { x: b.x - 116, y: 322, w: 232, h: 62 } }); });
    s.outSpawn = { x: 2220, y: 955 };
    s.roamSpots = [[430, 560], [880, 560], [330, 700], [1000, 700]];
    return s;
  };
  Interiors.makePather = makePather;
  Interiors.SIZE = { W: W, H: H };
})();
