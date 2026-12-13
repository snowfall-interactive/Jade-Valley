/* ==========================================================
   JADE VALLEY - the village world
   - paints the static ground/sky once into an offscreen canvas
   - holds props (buildings, trees...) with collision shapes
   - click-to-move path finding (A* on a grid + line-of-sight smoothing)
   - draws everything y-sorted so characters walk behind/in front
   ========================================================== */
(function () {
  var KFW = window.KFW, g = KFW.g, Art = KFW.Art, INK = KFW.INK, P = Art.palette;
  var W = 3000, H = 1800;
  var BOUNDS = { x1: 90, x2: W - 90, y1: 540, y2: 1770 };
  var POND = { x: 480, y: 1250, rx: 210, ry: 115 };
  var PLAZA = { x: 1500, y: 1200, rx: 370, ry: 195 };
  var CELL = 30, GW = Math.ceil(W / CELL), GH = Math.ceil(H / CELL);

  var World = KFW.World = { W: W, H: H, bounds: BOUNDS, spawn: { x: 1500, y: 1420 } };
  var props = [], colliders = [], ground = null, clouds = [], petals = [], grid = null;
  var sprCache = {};

  /* ---------- sprite kinds ---------- */
  var KINDS = {
    cherry:  { w: 260, h: 330, by: 326, draw: function (c, w, h) { Art.cherry(c, w, h); }, col: { t: 'c', r: 16 } },
    pine:    { w: 180, h: 235, by: 232, draw: function (c, w, h) { Art.pine(c, w, h); }, col: { t: 'c', r: 15 } },
    bamboo:  { w: 150, h: 270, by: 266, draw: function (c, w, h) { Art.bamboo(c, w, h); }, col: { t: 'r', w: 96, h: 22 } },
    rock:    { w: 110, h: 80,  by: 66,  draw: function (c, w, h) { Art.rock(c, w, h); }, col: { t: 'c', r: 32 } },
    bench:   { w: 110, h: 70,  by: 62,  draw: function (c, w, h) { Art.bench(c, w, h); }, col: { t: 'r', w: 84, h: 18 } },
    lamp:    { w: 90,  h: 175, by: 171, draw: function (c, w, h) { Art.lampPost(c, w, h); }, col: { t: 'c', r: 9 } },
    banner:  { w: 110, h: 175, by: 171, draw: function (c, w, h) { Art.banner(c, w, h); }, col: { t: 'c', r: 9 } },
    stall:   { w: 250, h: 215, by: 208, draw: function (c, w, h) { Art.stall(c, w, h); }, col: { t: 'r', w: 190, h: 34 } },
    burner:  { w: 170, h: 135, by: 128, draw: function (c, w, h) { Art.burner(c, w, h); }, col: { t: 'c', r: 46 } },
    gate:    { w: 400, h: 240, by: 232, draw: function (c, w, h) { Art.gate(c, w, h); }, col: { t: 'gate' } },
    pagoda3: { s: 1.3, w: 220, h: 330, by: 308, draw: function (c, w, h) { Art.pagoda(c, w / 2, h - 22, 1.25, 3); }, col: { t: 'r', w: 90, h: 30 } },
    pagoda2: { s: 1.25, w: 180, h: 240, by: 218, draw: function (c, w, h) { Art.pagoda(c, w / 2, h - 22, 1.0, 2); }, col: { t: 'r', w: 74, h: 26 } },
    hall:    { s: 1.45, w: 470, h: 330, by: 262, draw: function (c, w, h) { Art.hall(c, w / 2, 262, 340); }, col: { t: 'r', w: 380, h: 40 } },
    houseA:  { s: 1.8, w: 360, h: 260, by: 230, draw: function (c, w, h) { Art.house(c, w / 2, 230, 250, 110, 92, P.JADE, P.CREAM); }, col: { t: 'r', w: 290, h: 40 } },
    houseB:  { s: 1.8, w: 330, h: 250, by: 224, draw: function (c, w, h) { Art.house(c, w / 2, 224, 220, 104, 86, P.TERRA, '#f1dcae'); }, col: { t: 'r', w: 260, h: 40 } }
  };
  // `s` scales a building up; the sprite is drawn at that size (stays sharp). Default 1.
  // `col` numbers are multiplied by `s` automatically.

  /* ---------- optional drop-in PNG artwork ----------
     Put a file at the path below and it replaces the code-drawn version.
     Image is scaled to (w * s) pixels wide; feet/base = bottom centre. */
  var ART_FILES = {
    cherry: 'assets/world/tree_cherry.png', pine: 'assets/world/tree_pine.png', bamboo: 'assets/world/bamboo.png',
    rock: 'assets/world/rock.png', bench: 'assets/world/bench.png', lamp: 'assets/world/lamp.png', banner: 'assets/world/banner.png',
    stall: 'assets/world/stall.png', burner: 'assets/world/burner.png', gate: 'assets/world/gate.png',
    pagoda3: 'assets/world/pagoda_tall.png', pagoda2: 'assets/world/pagoda_small.png', hall: 'assets/world/hall.png',
    houseA: 'assets/world/house_a.png', houseB: 'assets/world/house_b.png'
  };
  var SKY_FILE = 'assets/world/sky.png';         // 3000 x 480, may include mountains
  var artImgs = {}, skyImg = null;

  function sprite(kind) {
    if (!sprCache[kind]) {
      var k = KINDS[kind], s = k.s || 1, im = artImgs[kind];
      if (im && im.ready) {
        var tw = Math.round(k.w * s), th = Math.round(tw * im.naturalHeight / im.naturalWidth);
        sprCache[kind] = { c: Art.sprite(tw, th, function (c) { c.drawImage(im, 0, 0, tw, th); }), ox: tw / 2, oy: th - 3 };
      } else {
        var cw = Math.round(k.w * s), ch = Math.round(k.h * s);
        sprCache[kind] = { c: Art.sprite(cw, ch, function (c) { c.scale(s, s); k.draw(c, k.w, k.h); }), ox: cw / 2, oy: k.by * s };
      }
    }
    return sprCache[kind];
  }

  function addProp(kind, x, y, flip) {
    var k = KINDS[kind], s = k.s || 1, sp = sprite(kind);
    props.push({ kind: kind, x: x, y: y, flip: !!flip, spr: sp.c, ox: sp.ox, oy: sp.oy });
    var c = k.col;
    if (!c) return;
    if (c.t === 'c') colliders.push({ t: 'c', x: x, y: y - 4, r: c.r * s });
    else if (c.t === 'r') colliders.push({ t: 'r', x: x, y: y - c.h * s / 2, w: c.w * s, h: c.h * s });
    else if (c.t === 'gate') { colliders.push({ t: 'c', x: x - 130 * s, y: y - 6, r: 26 * s }); colliders.push({ t: 'c', x: x + 130 * s, y: y - 6, r: 26 * s }); }
  }

  function loadArt() {
    function load(src, done) {
      var im = new Image();
      im.onload = function () { im.ready = true; done(im); };
      im.onerror = function () { /* file not there: keep the code-drawn art */ };
      im.src = src;
    }
    Object.keys(ART_FILES).forEach(function (kind) {
      load(ART_FILES[kind], function (im) {
        artImgs[kind] = im; sprCache[kind] = null;
        props.forEach(function (p) { if (p.kind === kind) { var sp = sprite(kind); p.spr = sp.c; p.ox = sp.ox; p.oy = sp.oy; } });
      });
    });
    load(SKY_FILE, function (im) { skyImg = im; paintGround(); });
  }

  /* ---------- collision ---------- */
  World.propList = function () { return props; };
  World.blocked = function (x, y, pad) {
    pad = pad === undefined ? 14 : pad;
    if (x < BOUNDS.x1 || x > BOUNDS.x2 || y < BOUNDS.y1 || y > BOUNDS.y2) return true;
    var ex = (x - POND.x) / (POND.rx + pad), ey = (y - POND.y) / (POND.ry + pad);
    if (ex * ex + ey * ey < 1) return true;
    for (var i = 0; i < colliders.length; i++) {
      var c = colliders[i];
      if (c.t === 'c') { var dx = x - c.x, dy = (y - c.y) * 1.25; if (dx * dx + dy * dy < (c.r + pad) * (c.r + pad)) return true; }
      else if (Math.abs(x - c.x) < c.w / 2 + pad && Math.abs(y - c.y) < c.h / 2 + pad * 0.8) return true;
    }
    return false;
  };

  function los(ax, ay, bx, by) {
    var d = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)), n = Math.ceil(d / 10);
    for (var i = 1; i <= n; i++) { var t = i / n; if (World.blocked(ax + (bx - ax) * t, ay + (by - ay) * t)) return false; }
    return true;
  }

  function buildGrid() {
    grid = new Uint8Array(GW * GH);
    for (var j = 0; j < GH; j++) for (var i = 0; i < GW; i++) grid[j * GW + i] = World.blocked(i * CELL + CELL / 2, j * CELL + CELL / 2) ? 1 : 0;
  }

  World.nearestFree = function (x, y) {
    if (!World.blocked(x, y)) return { x: x, y: y };
    for (var r = 10; r < 600; r += 10) {
      for (var a = 0; a < 6.283; a += 0.3) {
        var px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
        if (!World.blocked(px, py)) return { x: px, y: py };
      }
    }
    return null;
  };

  /* returns array of waypoints [{x,y}...] (not including the start) or null */
  World.findPath = function (sx, sy, tx, ty) {
    var t = World.nearestFree(tx, ty);
    if (!t) return null;
    tx = t.x; ty = t.y;
    if (los(sx, sy, tx, ty)) return [{ x: tx, y: ty }];
    var s = World.nearestFree(sx, sy) || { x: sx, y: sy };
    var si = Math.floor(s.x / CELL), sj = Math.floor(s.y / CELL), ti = Math.floor(tx / CELL), tj = Math.floor(ty / CELL);
    var open = [], gs = {}, came = {}, closed = {};
    function key(i, j) { return j * GW + i; }
    function h(i, j) { var dx = Math.abs(i - ti), dy = Math.abs(j - tj); return (dx + dy) + (1.414 - 2) * Math.min(dx, dy); }
    gs[key(si, sj)] = 0; open.push({ i: si, j: sj, f: h(si, sj) });
    var found = false, guard = 0;
    while (open.length && guard++ < 9000) {
      var bi = 0, k;
      for (k = 1; k < open.length; k++) if (open[k].f < open[bi].f) bi = k;
      var cur = open.splice(bi, 1)[0], ck = key(cur.i, cur.j);
      if (closed[ck]) continue; closed[ck] = true;
      if (cur.i === ti && cur.j === tj) { found = true; break; }
      for (var dj = -1; dj <= 1; dj++) for (var di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        var ni = cur.i + di, nj = cur.j + dj;
        if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
        var nk = key(ni, nj);
        if (closed[nk]) continue;
        if (grid[nk] && !(ni === ti && nj === tj)) continue;
        if (di && dj && (grid[key(cur.i + di, cur.j)] || grid[key(cur.i, cur.j + dj)])) continue;
        var ng = gs[ck] + (di && dj ? 1.414 : 1);
        if (gs[nk] === undefined || ng < gs[nk]) { gs[nk] = ng; came[nk] = ck; open.push({ i: ni, j: nj, f: ng + h(ni, nj) }); }
      }
    }
    if (!found) return null;
    var cells = [], kk = key(ti, tj);
    while (kk !== undefined && kk !== key(si, sj)) { cells.push({ x: (kk % GW) * CELL + CELL / 2, y: Math.floor(kk / GW) * CELL + CELL / 2 }); kk = came[kk]; }
    cells.reverse();
    cells[cells.length - 1] = { x: tx, y: ty };
    // string-pull: skip waypoints we can see past
    var out = [], ax = sx, ay = sy, idx = 0;
    while (idx < cells.length) {
      var far = idx;
      for (var m = cells.length - 1; m > idx; m--) if (los(ax, ay, cells[m].x, cells[m].y)) { far = m; break; }
      out.push(cells[far]); ax = cells[far].x; ay = cells[far].y; idx = far + 1;
    }
    return out;
  };

  /* ---------- static ground painting ---------- */
  function paintGround() {
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d'), r = Art.rng(77), i, k;

    // sky + mountains: your assets/world/sky.png if present, else painted in code
    if (skyImg && skyImg.ready) {
      ctx.drawImage(skyImg, 0, 0, W, 480);
    } else {
      Art.drawSky(ctx, W, 480);
      for (i = 0; i < 12; i++) Art.karst(ctx, 100 + i * 260 + r() * 80, 470, 220 + r() * 140, 160 + r() * 130, '#b5d6d0', '#d6ebe0');
      Art.mist(ctx, W, 470, 120, 0.8);
      for (i = 0; i < 9; i++) Art.karst(ctx, 60 + i * 370 + r() * 120, 480, 300 + r() * 160, 190 + r() * 150, '#6fae9c', '#a9d3b4');
      for (i = 0; i < 60; i++) Art.tinyPine(ctx, r() * W, 470 + r() * 14, 0.8 + r() * 0.6, '#3f8a5c');
      Art.mist(ctx, W, 500, 90, 0.7);
    }

    // grass
    var gr = ctx.createLinearGradient(0, 440, 0, H);
    gr.addColorStop(0, '#8fc95a'); gr.addColorStop(0.5, '#7dbb4f'); gr.addColorStop(1, '#6aa845');
    ctx.beginPath(); ctx.moveTo(0, 470);
    for (i = 0; i <= 30; i++) ctx.lineTo(i * 100, 452 + Math.sin(i * 0.9) * 14 + Math.sin(i * 2.3) * 6);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fillStyle = gr; ctx.fill();
    // soft light/dark patches
    for (i = 0; i < 90; i++) {
      var px = r() * W, py = 500 + r() * (H - 500);
      g.ell(ctx, px, py, 70 + r() * 120, 24 + r() * 40, r() < 0.5 ? 'rgba(255,255,160,0.07)' : 'rgba(30,90,40,0.07)', 0);
    }
    // tufts and flowers
    var cols = ['#5e9c3c', '#4f8c34'], fl = ['#fff6a8', '#ffd0dc', '#ffffff', '#ffb36b', '#c9b6ff'];
    for (i = 0; i < 1500; i++) {
      var tx = r() * W, ty = 500 + r() * (H - 520);
      ctx.beginPath(); ctx.moveTo(tx - 5, ty); ctx.lineTo(tx - 2, ty - 8); ctx.lineTo(tx, ty - 1); ctx.lineTo(tx + 3, ty - 9); ctx.lineTo(tx + 5, ty);
      ctx.strokeStyle = cols[i % 2]; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
    }
    for (i = 0; i < 380; i++) {
      var fx = r() * W, fy = 520 + r() * (H - 540), fc = fl[Math.floor(r() * fl.length)];
      g.ell(ctx, fx, fy, 3.4, 3.4, fc, 1.1); g.ell(ctx, fx, fy, 1.1, 1.1, '#e8a428', 0);
    }

    // paths
    function path(pts, w) {
      [[w + 16, '#a98f5a'], [w + 8, '#d2bd86'], [w, '#e9dcae']].forEach(function (s) {
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
        for (var q = 1; q < pts.length; q++) ctx.lineTo(pts[q][0], pts[q][1]);
        ctx.lineWidth = s[0]; ctx.strokeStyle = s[1]; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      });
    }
    path([[1500, 1780], [1500, 1180]], 130);
    path([[1500, 1180], [1500, 640]], 130);
    path([[1500, 1000], [1120, 930], [780, 900]], 100);
    path([[1500, 1000], [1880, 930], [2220, 900]], 100);
    path([[1500, 1300], [1900, 1400], [2300, 1450]], 90);
    path([[1500, 1300], [1150, 1420], [980, 1690]], 80);
    path([[2220, 900], [2500, 760], [2700, 690]], 80);
    path([[780, 900], [520, 780], [340, 720]], 80);
    // pebbles along paths
    for (i = 0; i < 260; i++) {
      var qx = 1440 + r() * 120, qy = 700 + r() * 1060;
      g.ell(ctx, qx, qy, 3 + r() * 3, 2 + r() * 2, 'rgba(150,125,80,0.55)', 0);
    }

    // plaza
    var p = PLAZA;
    g.ell(ctx, p.x, p.y + 14, p.rx + 16, p.ry + 16, '#9c8a58', 3);
    g.ell(ctx, p.x, p.y, p.rx, p.ry, '#ddd0a8', 3.4);
    for (k = 0; k < 5; k++) { var f = 0.88 - k * 0.17; g.ell(ctx, p.x, p.y, p.rx * f, p.ry * f, null, 1.6); }
    ctx.save(); ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, 6.3); ctx.clip();
    ctx.strokeStyle = 'rgba(120,95,50,0.5)'; ctx.lineWidth = 1.6;
    for (i = 0; i < 24; i++) {
      var a = i / 24 * 6.283;
      ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * p.rx * 0.2, p.y + Math.sin(a) * p.ry * 0.2);
      ctx.lineTo(p.x + Math.cos(a) * p.rx, p.y + Math.sin(a) * p.ry); ctx.stroke();
    }
    ctx.restore();
    g.ell(ctx, p.x, p.y, p.rx * 0.22, p.ry * 0.22, '#e9c85a', 3);
    g.ell(ctx, p.x, p.y, p.rx * 0.15, p.ry * 0.15, '#bf3a2f', 2.4);
    for (i = 0; i < 8; i++) {
      var pa = i / 8 * 6.283;
      g.ell(ctx, p.x + Math.cos(pa) * p.rx * 0.88, p.y + Math.sin(pa) * p.ry * 0.88, 9, 6, P.RED, 2.2);
    }

    // pond
    var d = POND;
    g.ell(ctx, d.x, d.y + 8, d.rx + 22, d.ry + 20, '#8a7a50', 3.2);
    g.ell(ctx, d.x, d.y, d.rx + 14, d.ry + 12, '#c8bb90', 3);
    var wg = ctx.createRadialGradient(d.x - 40, d.y - 20, 10, d.x, d.y, d.rx);
    wg.addColorStop(0, '#9ee3e6'); wg.addColorStop(1, '#4fa9bf');
    ctx.beginPath(); ctx.ellipse(d.x, d.y, d.rx, d.ry, 0, 0, 6.3); ctx.fillStyle = wg; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    for (i = 0; i < 16; i++) {
      var sa = i / 16 * 6.283 + 0.2;
      g.ell(ctx, d.x + Math.cos(sa) * (d.rx + 16), d.y + Math.sin(sa) * (d.ry + 14), 15 + r() * 8, 9 + r() * 4, i % 2 ? '#a8a89c' : '#bdbdae', 2.6);
    }
    for (i = 0; i < 7; i++) {
      var lx = d.x + (r() - 0.5) * d.rx * 1.3, ly = d.y + (r() - 0.5) * d.ry * 1.2;
      g.ell(ctx, lx, ly, 17, 9, '#4f9f4a', 2.2);
      if (i % 2 === 0) { g.ell(ctx, lx, ly - 3, 6, 4, '#ffd0e0', 1.6); g.ell(ctx, lx, ly - 4, 2.4, 2, '#ffe86a', 0); }
    }
    ground = cv;
  }

  /* ---------- build ---------- */
  World.build = function () {
    props = []; colliders = []; sprCache = {};
    paintGround();
    var r = Art.rng(31), i;

    addProp('hall', 1500, 610);
    addProp('houseA', 780, 900); addProp('houseA', 2220, 900, true);
    addProp('houseB', 2300, 1450); addProp('houseB', 990, 1710, true);
    addProp('pagoda3', 2700, 700); addProp('pagoda2', 340, 730);
    addProp('gate', 1500, 1735);
    addProp('burner', 1500, 1190);
    addProp('stall', 1170, 1290); addProp('stall', 1830, 1290, true);
    addProp('banner', 1360, 700); addProp('banner', 1640, 700);
    [[1390, 900], [1610, 900], [1390, 1500], [1610, 1500], [1290, 1080], [1710, 1080]].forEach(function (p) { addProp('lamp', p[0], p[1]); });
    addProp('bench', 1250, 1030); addProp('bench', 1750, 1030); addProp('bench', 1280, 1380); addProp('bench', 1720, 1380);
    [[1000, 1060], [1930, 1000], [300, 1000], [2640, 1080], [1890, 1660], [250, 1560], [2780, 1620], [560, 650], [2450, 650], [1180, 700], [1860, 690]]
      .forEach(function (p) { addProp('cherry', p[0], p[1]); });
    [[2800, 1250], [2880, 1400], [2760, 1100], [2900, 1000], [220, 1250], [150, 1100]].forEach(function (p) { addProp('bamboo', p[0], p[1]); });
    [[1010, 1190], [1960, 1250], [760, 1100], [2500, 1700], [380, 1700], [1450, 1650], [1800, 780], [1200, 800]].forEach(function (p) { addProp('rock', p[0], p[1]); });
    for (i = 0; i < 22; i++) addProp('pine', 80 + i * 138 + r() * 40, 505 + r() * 30);
    for (i = 0; i < 6; i++) { addProp('pine', 50 + r() * 40, 620 + i * 190 + r() * 30); addProp('pine', W - 60 - r() * 40, 620 + i * 190 + r() * 30); }
    for (i = 0; i < 20; i++) {
      var bx = 60 + i * 150 + r() * 50;
      if ((bx > 1250 && bx < 1750) || bx < 430) continue;      // keep the south gate and the Dark Forest gate (far left) visible
      addProp('pine', bx, 1790 - r() * 10);
    }

    buildGrid();
    if (!World._artLoaded) { World._artLoaded = true; loadArt(); }
    clouds = [];
    for (i = 0; i < 7; i++) clouds.push({ x: r() * W, y: 40 + r() * 190, s: 0.7 + r() * 0.8, v: 5 + r() * 9 });
    var cs = Art.sprite(240, 110, function (c, w, h) { Art.cloud(c, w, h); });
    World._cloud = cs;
    petals = [];
    for (i = 0; i < 40; i++) petals.push({ x: r() * W, y: 500 + r() * 1200, p: r() * 6.3, v: 12 + r() * 20, s: 2 + r() * 2.5 });
  };

  /* ---------- draw ---------- */
  /* ents: array of { y, draw(ctx) } (characters, labels). cam: {x,y}. */
  World.draw = function (ctx, cam, vw, vh, t, ents) {
    ctx.drawImage(ground, cam.x, cam.y, vw, vh, 0, 0, vw, vh);
    // drifting clouds
    var i, cl;
    for (i = 0; i < clouds.length; i++) {
      cl = clouds[i];
      var cx = ((cl.x + t * cl.v) % (W + 400)) - 200 - cam.x * 0.97, cy = cl.y - cam.y;
      if (cx > -260 && cx < vw + 20 && cy > -120 && cy < vh) { ctx.globalAlpha = 0.92; ctx.drawImage(World._cloud, cx, cy, 240 * cl.s, 110 * cl.s); ctx.globalAlpha = 1; }
    }
    // pond shimmer
    var d = POND, px = d.x - cam.x, py = d.y - cam.y;
    if (px > -300 && px < vw + 300) {
      ctx.save(); ctx.beginPath(); ctx.ellipse(px, py, d.rx - 4, d.ry - 3, 0, 0, 6.3); ctx.clip();
      for (i = 0; i < 6; i++) {
        var ph = (t * 0.35 + i / 6) % 1;
        ctx.beginPath(); ctx.ellipse(px + Math.sin(i * 2.1) * 90, py + Math.cos(i * 1.7) * 38, 10 + ph * 46, 4 + ph * 16, 0, 0, 6.3);
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * (1 - ph)) + ')'; ctx.lineWidth = 2; ctx.stroke();
      }
      ctx.restore();
    }
    // y-sorted props + entities
    var list = [], n;
    for (i = 0; i < props.length; i++) {
      n = props[i];
      if (n.x + n.ox > cam.x && n.x - n.ox < cam.x + vw && n.y + 100 > cam.y && n.y - n.oy < cam.y + vh) list.push({ y: n.y, prop: n });
    }
    for (i = 0; i < ents.length; i++) list.push(ents[i]);
    list.sort(function (a, b) { return a.y - b.y; });
    for (i = 0; i < list.length; i++) {
      var e = list[i];
      if (e.prop) {
        n = e.prop;
        ctx.save(); ctx.translate(n.x - cam.x, n.y - cam.y);
        if (n.flip) ctx.scale(-1, 1);
        if (n.kind === 'cherry' || n.kind === 'pine' || n.kind === 'bamboo') ctx.rotate(Math.sin(t * 0.9 + n.x * 0.01) * 0.006);
        ctx.drawImage(n.spr, -n.ox, -n.oy);
        ctx.restore();
      } else e.draw(ctx);
    }
    // falling petals
    ctx.fillStyle = 'rgba(255,200,215,0.9)';
    for (i = 0; i < petals.length; i++) {
      var q = petals[i], ex = ((q.x + Math.sin(t * 0.8 + q.p) * 40 + t * 8) % W) - cam.x;
      var ey = (500 + ((q.y - 500 + t * q.v) % 1250)) - cam.y;
      if (ex > -10 && ex < vw + 10 && ey > -10 && ey < vh + 10) {
        ctx.save(); ctx.translate(ex, ey); ctx.rotate(t * 1.2 + q.p);
        ctx.beginPath(); ctx.ellipse(0, 0, q.s, q.s * 0.55, 0, 0, 6.3); ctx.fill(); ctx.restore();
      }
    }
  };

  World.init = World.build;
})();
