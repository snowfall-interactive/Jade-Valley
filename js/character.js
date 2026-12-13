/* ==========================================================
   JADE VALLEY - character renderer
   Draws any registered species from an "appearance" object:
     { name, species, gender:'male'|'female', colors:{...}, accessory }
   Species files only describe how they differ (head, tail, shell...)
   - the body, clothes, walking and emotes are shared from here.
   ========================================================== */
(function () {
  var KFW = window.KFW, g = KFW.g;
  var parts = KFW.parts = {};
  var face = KFW.face = {};
  function noop() {}

  /* ---- adult proportions ----
     Species files describe a compact build. Here every drawn species is
     made taller and leaner (longer legs/torso/arms) and the head is drawn
     smaller, so characters read as adults rather than chibi children. */
  var HEAD_K = KFW.HEAD_K = 0.78;
  function adult(sp, b) {
    if (b._adult) return b;
    var o = Object.assign({}, b);
    o._adult = true;
    if (!(sp.draw && sp.draw.body)) {
      o.legH = b.legH * 1.34; o.torsoH = b.torsoH * 1.14; o.armLen = b.armLen * 1.2;
      o.legW = b.legW * 0.92; o.armW = b.armW * 0.92;
    }
    return o;
  }

  /* ---------------- shared face helpers (use inside draw.head) ---------------- */
  face.eye = function (c, x, y, o) {
    o = o || {};
    var ctx = c.ctx, rx = (o.rx || 6.5) * 0.92, ry = (o.ry || 8) * 0.84;
    if (c.blink) {
      ctx.beginPath(); ctx.moveTo(x - rx, y + 1); ctx.quadraticCurveTo(x, y + ry * 0.55, x + rx, y + 1);
      ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = KFW.INK; ctx.stroke();
      return;
    }
    g.ell(ctx, x, y, rx, ry, o.white || '#fffdf5', 2.2);
    var ix = x + c.look * 0.35, iy = y + 1;
    g.ell(ctx, ix, iy, rx * 0.7, ry * 0.74, o.iris || c.colors.eyes, 0);
    if (o.slit) g.ell(ctx, ix, iy, rx * 0.2, ry * 0.7, KFW.INK, 0);
    else g.ell(ctx, ix, iy, rx * 0.4, ry * 0.43, KFW.INK, 0);
    g.ell(ctx, ix - 1.6, iy - 2.6, 1.8, 2.2, '#ffffff', 0);
    // heavy upper lid: calmer, more grown-up look
    var ly = y - ry * (o.lidK === undefined ? 0.34 : o.lidK);
    ctx.save();
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = o.lid || c.colors[c.sp.lidSlot || 'fur'] || '#000';
    ctx.fillRect(x - rx - 2, y - ry - 2, rx * 2 + 4, ly - (y - ry - 2));
    ctx.restore();
    ctx.beginPath(); ctx.moveTo(x - rx, ly); ctx.lineTo(x + rx, ly);
    ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.strokeStyle = KFW.INK; ctx.stroke();
  };

  face.smile = function (c, x, y, w, h) {
    var ctx = c.ctx;
    ctx.beginPath(); ctx.moveTo(x - w, y); ctx.quadraticCurveTo(x, y + (h === undefined ? 6 : h), x + w, y);
    ctx.lineWidth = 2.3; ctx.lineCap = 'round'; ctx.strokeStyle = KFW.INK; ctx.stroke();
  };

  face.blush = function (c, x, y, r) {
    /* blush removed on purpose: it made faces look childish */
  };

  /* ---------------- geometry ---------------- */
  function torsoPath(ctx, top, waistY, bot, sw, ww, hw) {
    ctx.beginPath();
    ctx.moveTo(-sw / 2 + 9, top);
    ctx.quadraticCurveTo(0, top - 4, sw / 2 - 9, top);
    ctx.quadraticCurveTo(sw / 2, top, sw / 2 - 1, top + 11);
    ctx.quadraticCurveTo(ww / 2 + 1, waistY, hw / 2, bot);
    ctx.quadraticCurveTo(0, bot + 5, -hw / 2, bot);
    ctx.quadraticCurveTo(-ww / 2 - 1, waistY, -sw / 2 + 1, top + 11);
    ctx.quadraticCurveTo(-sw / 2, top, -sw / 2 + 9, top);
    ctx.closePath();
  }
  parts.torsoPath = torsoPath;

  function strokeLine(ctx, x1, y1, x2, y2, w, col) {
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.lineWidth = w + 3; ctx.strokeStyle = KFW.INK; ctx.stroke();
    ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke();
  }

  /* ---------------- shared body parts ---------------- */
  parts.legs = function (c) {
    var ctx = c.ctx, b = c.b, col = c.colors, s;
    if (c.pose.sit) {                                   // cross-legged on the floor
      for (s = -1; s <= 1; s += 2) {
        var sl = c.eq.legs, sf = c.eq.feet;
        g.ell(ctx, s * b.hipW * 0.3, c.hipY + 6, b.legW * 1.55, b.legW * 0.62, sl ? sl.main : c.limbCol, 2.4);
        g.ell(ctx, -s * b.hipW * 0.08, c.hipY + 10, b.legW * 0.75, 6, sf ? sf.main : c.limbCol, 2.2);
      }
      return;
    }
    for (s = -1; s <= 1; s += 2) {
      var kk = (s > 0 && c.pose.kick) ? c.pose.kick : 0;
      if (kk > 0) {                                    // backflip kick: right leg snaps out forward
        var kx0 = s * (b.legGap + c.pose.spread), kfx = kx0 + 10 + 46 * kk, kfy = c.hipY + 6 - 10 * kk;
        g.limb(ctx, kx0, c.hipY, kfx, kfy, b.legW, c.limbCol);
        if (c.eq.legs) g.limb(ctx, kx0, c.hipY, kx0 + (kfx - kx0) * 0.7, c.hipY + (kfy - c.hipY) * 0.7, b.legW + 4, c.eq.legs.main, 2.2);
        g.ell(ctx, kfx + 3, kfy, b.legW * 0.8, 7, c.eq.feet ? c.eq.feet.main : c.limbCol, 2.2);
        if (kk > 0.25) {                               // swoosh
          ctx.beginPath(); ctx.arc(kx0, c.hipY, 62, -1.0, 0.35); ctx.lineCap = 'round';
          ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.stroke();
          ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.stroke();
        }
        continue;
      }
      var lift = c.moving ? Math.max(0, s * Math.sin(c.phase)) * 6 : 0;
      var x = s * (b.legGap + c.pose.spread);
      var footY = -4 - lift;
      g.limb(ctx, x, c.hipY, x, footY, b.legW, c.limbCol);
      var lg = c.eq.legs, ft = c.eq.feet;
      if (lg) {
        g.limb(ctx, x, c.hipY, x, c.hipY + b.legH * 0.6, b.legW + 4, lg.main, 2.2);
        ctx.beginPath(); ctx.moveTo(x - b.legW / 2 - 2, c.hipY + 3); ctx.lineTo(x + b.legW / 2 + 2, c.hipY + 3);
        ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = lg.trim; ctx.stroke();
        if (lg.style === 'reinforced') {
          var ky = c.hipY + b.legH * 0.38;
          ctx.beginPath(); ctx.moveTo(x - b.legW / 2 - 2, ky); ctx.lineTo(x + b.legW / 2 + 2, ky);
          ctx.lineWidth = 3.4; ctx.strokeStyle = lg.accent; ctx.stroke();
        }
      }
      g.ell(ctx, x + 2, footY + 1, b.legW * 0.74, 6.5, ft ? ft.main : c.limbCol, 2.2);
      if (ft) {
        ctx.beginPath(); ctx.moveTo(x + 2 - b.legW * 0.7, footY + 5); ctx.lineTo(x + 2 + b.legW * 0.7, footY + 5);
        ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.strokeStyle = ft.trim; ctx.stroke();
        if (ft.style === 'boots') g.limb(ctx, x, footY - 7, x, footY - 1, b.legW + 1, ft.main, 2);
        if (ft.style === 'boots') { ctx.beginPath(); ctx.moveTo(x - b.legW / 2, footY - 7); ctx.lineTo(x + b.legW / 2, footY - 7); ctx.lineWidth = 2.6; ctx.strokeStyle = ft.accent; ctx.stroke(); }
      } else {
        ctx.beginPath(); ctx.moveTo(x + 2 + b.legW * 0.3, footY - 1); ctx.lineTo(x + 2 + b.legW * 0.3, footY + 5);
        ctx.lineWidth = 1.5; ctx.strokeStyle = KFW.INK; ctx.stroke();
      }
    }
  };

  parts.torso = function (c) {
    var ctx = c.ctx, b = c.b, col = c.colors;
    var top = c.shoulderY, bot = c.hipY + 5;
    torsoPath(ctx, top, c.waistY, bot, b.shoulderW, b.waistW, b.hipW);
    var tn = c.eq.body;
    g.paint(ctx, tn ? tn.main : c.limbCol, 2.6);         // tunic (or bare fur)
    var k = Math.min(11, b.shoulderW * 0.22);
    if (tn) {
      // chest opening (cross collar)
      ctx.beginPath(); ctx.moveTo(-k, top + 0.5); ctx.lineTo(k * 0.9, top + 0.5); ctx.lineTo(2, top + 25); ctx.closePath();
      g.paint(ctx, c.chestCol, 2);
      strokeLine(ctx, -k - 1, top + 1, 6, top + 27, 3.2, tn.trim);
      strokeLine(ctx, k + 1, top + 1, 1, top + 22, 3.2, tn.trim);
      // hem trim
      ctx.beginPath(); ctx.moveTo(-b.hipW / 2 + 4, bot - 2); ctx.quadraticCurveTo(0, bot + 3, b.hipW / 2 - 4, bot - 2);
      ctx.lineWidth = 3; ctx.strokeStyle = tn.trim; ctx.lineCap = 'round'; ctx.stroke();
      if (tn.style === 'brocade') {
        for (var bi = -1; bi <= 1; bi++) g.poly(ctx, [[bi * 9, c.waistY + 14], [bi * 9 + 4, c.waistY + 19], [bi * 9, c.waistY + 24], [bi * 9 - 4, c.waistY + 19]], tn.accent, 1.2);
      }
    } else {
      // bare chest: soft belly patch, nothing else
      g.ell(ctx, 0, top + (c.waistY - top) * 0.75, b.waistW * 0.3, (c.waistY - top) * 0.62, c.chestCol, 0);
    }
    // sash + knot (bank staff and customers wear plain clothes: no belt)
    if (c.app.noBelt) return;
    var wy = c.waistY, ww = b.waistW;
    ctx.beginPath();
    ctx.moveTo(-ww / 2 - 1, wy - 5); ctx.quadraticCurveTo(0, wy - 1, ww / 2 + 1, wy - 5);
    ctx.lineTo(ww / 2 + 2, wy + 5); ctx.quadraticCurveTo(0, wy + 9, -ww / 2 - 2, wy + 5); ctx.closePath();
    g.paint(ctx, col.sash, 2.4);
    var kx = ww * 0.2, sway = c.moving ? Math.sin(c.phase + 1) * 3 : Math.sin(c.t * 1.7) * 1;
    g.poly(ctx, [[kx - 3, wy + 6], [kx - 9 - sway, wy + 22], [kx - 1 - sway, wy + 20], [kx + 2, wy + 7]], col.sash, 2);
    g.poly(ctx, [[kx + 1, wy + 6], [kx + 9 + sway, wy + 20], [kx + 14 + sway, wy + 16], [kx + 5, wy + 6]], col.sash, 2);
    g.ell(ctx, kx, wy + 1.5, 5.5, 5.5, col.sash, 2.2);
    if (col.sashStripe) {                                                        // Red Black belt: a black stripe down the middle
      ctx.strokeStyle = col.sashStripe; ctx.lineWidth = 3.2; ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(-ww / 2, wy - 0.5); ctx.quadraticCurveTo(0, wy + 3.5, ww / 2, wy - 0.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(kx - 1, wy + 8); ctx.lineTo(kx - 5 - sway, wy + 20); ctx.moveTo(kx + 3, wy + 8); ctx.lineTo(kx + 9 + sway, wy + 17); ctx.stroke();
      g.ell(ctx, kx, wy + 1.5, 2.6, 2.6, col.sashStripe, 0);
    }
  };

  parts.arms = function (c) {
    var ctx = c.ctx, b = c.b, col = c.colors, s;
    for (s = -1; s <= 1; s += 2) {
      var a = s < 0 ? c.pose.armL : c.pose.armR;
      var sx = s * (b.shoulderW / 2 - 4), sy = c.shoulderY + 10;
      var ex = sx + s * Math.sin(a) * b.armLen, ey = sy + Math.cos(a) * b.armLen;
      g.limb(ctx, sx, sy, ex, ey, b.armW, c.limbCol);
      if (c.sp.stripes) {
        var dx = -(ey - sy), dy = ex - sx, dl = Math.sqrt(dx * dx + dy * dy) || 1;
        dx = dx / dl * (b.armW / 2 - 1); dy = dy / dl * (b.armW / 2 - 1);
        [0.32, 0.58].forEach(function (k) {
          var px = sx + (ex - sx) * k, py = sy + (ey - sy) * k;
          ctx.beginPath(); ctx.moveTo(px - dx, py - dy); ctx.lineTo(px + dx, py + dy);
          ctx.lineWidth = 3.2; ctx.lineCap = 'butt'; ctx.strokeStyle = col.marking; ctx.stroke();
        });
      }
      var hd = c.eq.hands;
      g.ell(ctx, ex, ey, b.armW * 0.78, b.armW * 0.78, hd ? hd.main : c.limbCol, hd ? 2.2 : 2.6);
      if (hd) {
        var fx = sx + (ex - sx) * 0.66, fy = sy + (ey - sy) * 0.66;
        g.limb(ctx, fx, fy, sx + (ex - sx) * 0.9, sy + (ey - sy) * 0.9, b.armW + (hd.style === 'bracers' ? 4 : 2.5), hd.main, 1.8);
        var pdx = -(ey - sy), pdy = ex - sx, pl = Math.sqrt(pdx * pdx + pdy * pdy) || 1, hw = (b.armW + 3) / 2;
        pdx = pdx / pl * hw; pdy = pdy / pl * hw;
        ctx.beginPath(); ctx.moveTo(fx - pdx, fy - pdy); ctx.lineTo(fx + pdx, fy + pdy);
        ctx.lineWidth = 3; ctx.lineCap = 'butt'; ctx.strokeStyle = hd.trim; ctx.stroke();
        if (hd.style === 'bracers') g.ell(ctx, sx + (ex - sx) * 0.78, sy + (ey - sy) * 0.78, 2.4, 2.4, hd.accent, 1);
      }
      if (c.pose.fury && Math.abs(a) > 1) {            // fury fist: blurred after-images of the punching fist
        ctx.save(); ctx.globalAlpha = 0.28;
        [0.55, 0.78].forEach(function (k2) { g.ell(ctx, sx + (ex - sx) * k2, sy + (ey - sy) * k2, b.armW * 0.7, b.armW * 0.7, c.limbCol, 1.4); });
        ctx.restore();
      }
      if (c.eq.body) g.ell(ctx, sx, sy - 2, b.armW * 0.72, b.armW * 0.62, c.eq.body.main, 2.2);   // vest shoulder
      if (s > 0) c.hand = { x: ex, y: ey, a: a }; else c.handL = { x: ex, y: ey, a: a };
    }
  };

  /* ---------------- accessories (common to all drawn species) ---------------- */
  function drawAccessory(c) {
    var hg = c.eq.head;
    if (!hg) return;
    var id = hg.style;
    var ctx = c.ctx, hx = c.b.headRX, hy = c.b.headRY;
    var col = { outfit: hg.main, trim: hg.trim };
    var sway = Math.sin(c.t * 3) * 2 + (c.moving ? 3 : 0);
    if (id === 'headband') {
      var tail = function (dy, dx2, dy2) {
        ctx.beginPath(); ctx.moveTo(-hx * 0.9, -hy * 0.5);
        ctx.quadraticCurveTo(-hx * 1.15, -hy * 0.45 + dy, -hx * 1.35 - sway, -hy * 0.1 + dy2);
        ctx.lineWidth = 6.5; ctx.strokeStyle = KFW.INK; ctx.lineCap = 'round'; ctx.stroke();
        ctx.lineWidth = 3.6; ctx.strokeStyle = col.outfit; ctx.stroke();
      };
      tail(-4, 0, 0); tail(6, 0, 12);
      ctx.beginPath();
      ctx.moveTo(-hx * 0.95, -hy * 0.34); ctx.quadraticCurveTo(0, -hy * 0.8, hx * 0.95, -hy * 0.34);
      ctx.lineTo(hx * 0.9, -hy * 0.62); ctx.quadraticCurveTo(0, -hy * 1.06, -hx * 0.9, -hy * 0.62); ctx.closePath();
      g.paint(ctx, col.outfit, 2.4);
      g.ell(ctx, c.look * 0.5, -hy * 0.7, 5, 4, col.trim, 1.8);
    } else if (id === 'hat') {
      ctx.beginPath();
      ctx.moveTo(-hx * 1.32, -hy * 0.5);
      ctx.quadraticCurveTo(-hx * 0.5, -hy * 0.78, 0, -hy * 1.6);
      ctx.quadraticCurveTo(hx * 0.5, -hy * 0.78, hx * 1.32, -hy * 0.5);
      ctx.quadraticCurveTo(0, -hy * 0.3, -hx * 1.32, -hy * 0.5); ctx.closePath();
      g.paint(ctx, hg.main, 2.6);
      ctx.strokeStyle = 'rgba(120,80,30,0.45)'; ctx.lineWidth = 1.2;
      for (var i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(0, -hy * 1.58); ctx.lineTo(i * hx * 0.2, -hy * 0.42 + Math.abs(i) * 1.5); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-hx * 1.0, -hy * 0.58); ctx.quadraticCurveTo(0, -hy * 0.4, hx * 1.0, -hy * 0.58);
      ctx.lineWidth = 4; ctx.strokeStyle = col.trim; ctx.stroke();
    } else if (id === 'circlet') {
      ctx.beginPath();
      ctx.moveTo(-hx * 0.95, -hy * 0.34); ctx.quadraticCurveTo(0, -hy * 0.8, hx * 0.95, -hy * 0.34);
      ctx.lineTo(hx * 0.9, -hy * 0.58); ctx.quadraticCurveTo(0, -hy * 1.0, -hx * 0.9, -hy * 0.58); ctx.closePath();
      g.paint(ctx, hg.main, 2.4);
      g.poly(ctx, [[-5, -hy * 0.8], [0, -hy * 1.15], [5, -hy * 0.8]], hg.trim, 1.8);
      g.ell(ctx, c.look * 0.5, -hy * 0.62, 4.6, 5.6, hg.accent, 2);
    } else if (id === 'mask') {
      var L = c.look * 0.5;
      // ear straps
      [-1, 1].forEach(function (s) {
        ctx.beginPath(); ctx.moveTo(s * hx * 0.8 + L, hy * 0.3);
        ctx.quadraticCurveTo(s * hx * 1.12, hy * 0.08, s * hx * 0.98, -hy * 0.18);
        ctx.lineWidth = 5.4; ctx.lineCap = 'round'; ctx.strokeStyle = KFW.INK; ctx.stroke();
        ctx.lineWidth = 2.6; ctx.strokeStyle = col.trim; ctx.stroke();
      });
      // cloth covering muzzle and mouth
      ctx.beginPath();
      ctx.moveTo(-hx * 0.8 + L, hy * 0.26);
      ctx.quadraticCurveTo(L, hy * 0.5, hx * 0.8 + L, hy * 0.26);
      ctx.quadraticCurveTo(hx * 0.86 + L, hy * 0.72, L, hy * 1.06);
      ctx.quadraticCurveTo(-hx * 0.86 + L, hy * 0.72, -hx * 0.8 + L, hy * 0.26);
      ctx.closePath(); g.paint(ctx, col.outfit, 2.6);
      ctx.beginPath(); ctx.moveTo(-hx * 0.78 + L, hy * 0.28); ctx.quadraticCurveTo(L, hy * 0.52, hx * 0.78 + L, hy * 0.28);
      ctx.lineWidth = 3; ctx.strokeStyle = col.trim; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(L, hy * 0.45); ctx.lineTo(L, hy * 0.98);
      ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.stroke();
    }
  }

  /* transparent white aura (Meditate only). rem = seconds left of its 3 second life */
  function drawAura(c, rem) {
    var ctx = c.ctx, b = c.b, t = c.t, fadeIn = Math.min(1, (3 - rem) / 0.25), a = Math.min(1, rem / 1.2) * fadeIn;
    var cy = -(b.legH + b.torsoH * 0.55), rx = b.shoulderW * 0.5 + 26, ry = (b.legH + b.torsoH + b.headRY * 1.3) * 0.62 + 8;
    ctx.save(); ctx.translate(0, cy);
    var gr = ctx.createRadialGradient(0, 0, 4, 0, 0, ry * 1.05);
    gr.addColorStop(0, 'rgba(255,255,255,' + (0.55 * a) + ')'); gr.addColorStop(0.7, 'rgba(255,255,255,' + (0.3 * a) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); ctx.scale(rx / ry, 1); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, ry * 1.05, 0, 6.3); ctx.fill(); ctx.restore();
    for (var i = 0; i < 9; i++) {                    // licking flames
      var u = (i - 4) / 4, bx = u * rx * 0.9, flick = Math.sin(t * 9 + i * 1.7), h2 = ry * (0.75 + 0.22 * Math.cos(u * 1.4)) + flick * 9;
      ctx.beginPath(); ctx.moveTo(bx - 9, ry * 0.55); ctx.quadraticCurveTo(bx - 7 + flick * 3, -h2 * 0.2, bx + flick * 4, -h2);
      ctx.quadraticCurveTo(bx + 7 + flick * 3, -h2 * 0.2, bx + 9, ry * 0.55); ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.28 * a) + ')'; ctx.fill();
    }
    ctx.restore();
  }

  /* weapon in the right hand (c.hand is set by the arms; species with no arms hold it at the front) */
  function drawWeapon(c) {
    var w = c.eq.weapon, ctx = c.ctx, hnd = c.hand, x, y, rot, P = c.pose;
    if (hnd) { x = hnd.x; y = hnd.y; rot = (w.style === 'staff' ? 0.12 : 0.45) + (hnd.a - 0.22) * 0.55; }
    else if (c.sp.weaponAnchor) { var wa = c.sp.weaponAnchor(c); x = wa.x; y = wa.y; rot = wa.rot; }      // armless species (the snake bites its sword)
    else { x = c.b.shoulderW ? c.b.shoulderW / 2 : 18; y = c.shoulderY + 34; rot = w.style === 'staff' ? 0.12 : 0.35; }
    if (c.st.emote === 'wave' && hnd) rot = 1.2;
    if (P.wrot !== undefined) rot = P.wrot;
    if (P.thrust) x += 16 * P.thrust;
    if (!hnd && P.attacking) { x += Math.sin(Math.min(1, (c.st.attack ? c.st.attack.k : 0)) * Math.PI) * 10; }
    if (P.trail) {                                  // swoosh behind the swing
      ctx.save(); ctx.translate(x, y);
      var R = w.style === 'hammer' ? 76 : 68, a0 = P.trail.from - Math.PI / 2, a1 = P.trail.to - Math.PI / 2;
      ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, R, a0, a1);
      ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, R, a0 + (a1 - a0) * 0.35, a1);
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.stroke();
      ctx.restore();
    }
    var SW = w.style === 'staff' ? 0.74 : (w.style === 'hammer' ? 1.0 : 1.15);   // swords drawn big
    if (w.twin) {                                   // twin blades: one blade per hand
      var hl = c.handL || { x: x - 16, y: y + 3 };
      ctx.save(); ctx.translate(hl.x, hl.y); ctx.rotate(rot - 0.9 - (P.attacking ? 0.4 : 0)); KFW.Items.drawWeaponShape(ctx, w.style, w.rarity, SW); ctx.restore();
      g.ell(ctx, hl.x, hl.y, c.b.armW ? c.b.armW * 0.6 : 5, c.b.armW ? c.b.armW * 0.6 : 5, c.eq.hands ? c.eq.hands.main : c.limbCol, 2);
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    KFW.Items.drawWeaponShape(ctx, w.style, w.rarity, SW);
    ctx.restore();
    // fingers over the grip
    g.ell(ctx, x, y, c.b.armW ? c.b.armW * 0.6 : 5, c.b.armW ? c.b.armW * 0.6 : 5, c.eq.hands ? c.eq.hands.main : c.limbCol, 2);
  }

  /* ---------------- pose / emotes ---------------- */
  function computePose(c) {
    var st = c.st, e = st.emote, et = st.emoteT || 0;
    var p = { armL: 0.22, armR: 0.22, spread: 0, lean: 0, headTilt: 0, drop: 0 };
    if (c.moving) { p.armL = 0.32 + 0.4 * c.walk; p.armR = 0.32 - 0.4 * c.walk; }
    else { var br = Math.sin(c.t * 2.2) * 0.04; p.armL += br; p.armR += br; }
    if (e === 'wave') { p.armR = 2.55 + Math.sin(et * 11) * 0.3; p.headTilt = 0.06; }
    else if (e === 'bow') { var k = Math.sin(Math.min(1, et / 1.5) * Math.PI); p.lean = 0.62 * k; p.armL = p.armR = 0.14; if (k > 0.4) c.blink = true; }
    else if (e === 'kungfu') {
      p.spread = 9; p.drop = 4; var ph = Math.floor(et * 3) % 2;
      p.armL = ph ? 1.55 : 0.95; p.armR = ph ? 0.95 : 1.55;
    }
    if (st.sit) { p.sit = true; p.drop = c.b.legH * 0.78; p.armL = -0.5; p.armR = 0.5; }
    if (st.kneel) { p.sit = true; p.drop = c.b.legH * 0.7; p.lean = 0.62; p.armL = -0.1; p.armR = 0.1; p.headTilt = 0.35; }          // beaten: down on hands and knees
    if (st.attack) attackPose(p, st.attack, c);
    return p;
  }

  /* ---- attack animations: one per weapon type. a = { type, k (0..1 progress), alt } ---- */
  function lerp(a, b, u) { return a + (b - a) * u; }
  function easeOut(u) { return 1 - (1 - u) * (1 - u); }
  function easeIn(u) { return u * u; }
  function easeIO(u) { return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
  function attackPose(p, a, c) {
    var k = Math.max(0, Math.min(1, a.k)), u;
    p.attacking = a.type;
    if (a.type === 'sword') {                       // diagonal slash from over the shoulder
      u = easeOut(k);
      p.armR = lerp(2.7, 0.35, u); p.wrot = lerp(-0.8, 2.15, u); p.lean = 0.2 * Math.sin(k * Math.PI); p.spread = 4;
      p.trail = k > 0.12 && k < 0.85 ? { from: lerp(-0.8, 2.15, easeOut(Math.max(0, k - 0.3))), to: p.wrot } : null;
    } else if (a.type === 'hammer') {               // slow overhead wind-up, then a heavy slam
      if (k < 0.6) { u = easeIO(k / 0.6); p.armR = lerp(0.3, 3.0, u); p.wrot = lerp(0.45, -0.4, u); p.lean = -0.1 * u; p.drop = 2 * u; }
      else {
        u = easeIn((k - 0.6) / 0.4);
        p.armR = lerp(3.0, 0.7, u); p.wrot = lerp(-0.4, 2.35, u); p.lean = lerp(-0.1, 0.32, u); p.drop = lerp(2, 7, u); p.spread = 5 * u;
        p.trail = u > 0.1 ? { from: lerp(-0.4, 2.35, easeIn(Math.max(0, (k - 0.6) / 0.4 - 0.35))), to: p.wrot } : null;
        if (u > 0.85) p.impact = (u - 0.85) / 0.15;
      }
    } else if (a.type === 'staff') {                // spin the staff, then thrust it forward
      if (k < 0.62) { u = k / 0.62; p.wrot = 0.15 + u * Math.PI * 2; p.armR = 1.05 + Math.sin(u * Math.PI * 2) * 0.25; p.lean = 0.05; }
      else { u = easeOut((k - 0.62) / 0.38); p.wrot = lerp(0.15 + Math.PI * 2, 1.5 + Math.PI * 2, u); p.armR = lerp(1.05, 1.5, u); p.lean = 0.14 * u; p.spread = 4 * u; p.thrust = u; }
    } else if (a.type === 'meditate') {              // sit cross-legged with palms together
      p.noWeapon = true; p.armL = -0.62; p.armR = 0.62; p.meditate = true;
      p.sit = k < 0.9; p.drop = p.sit ? c.b.legH * 0.78 : 0; p.headTilt = 0.05;
    } else if (a.type === 'backflip') {              // crouch, flip over backwards, snap a kick out
      p.noWeapon = true;
      if (k < 0.15) { u = k / 0.15; p.drop = 9 * u; p.armL = -0.5; p.armR = 0.5; p.lean = -0.05 * u; }
      else if (k < 0.7) { u = (k - 0.15) / 0.55; p.flipAng = -Math.PI * 2 * easeIO(u); p.jump = 50 * Math.sin(Math.PI * u); p.armL = -1.3; p.armR = 1.3; p.spread = -3; }
      else { u = (k - 0.7) / 0.3; p.kick = Math.sin(Math.PI * Math.min(1, u)); p.lean = -0.14 * p.kick; p.armR = 2.1 * p.kick + 0.3; p.armL = -1.5 * p.kick - 0.2; }
    } else if (a.type === 'throw') {                 // wind up behind the head, then snap the arm forward to release a dagger
      p.noWeapon = true;
      if (k < 0.6) { u = easeIO(k / 0.6); p.armR = lerp(0.3, 2.9, u); p.lean = -0.14 * u; p.drop = 2 * u; }
      else { u = easeOut((k - 0.6) / 0.4); p.armR = lerp(2.9, 1.15, u); p.lean = lerp(-0.14, 0.2, u); p.spread = 4 * u; p.drop = 2; }
    } else if (a.type === 'sharpen') {               // sit and drag a whetstone along a blade (k loops 0..1 forever)
      p.noWeapon = true; var sw = Math.sin(k * Math.PI * 6); p.armR = 1.05 + 0.32 * sw; p.armL = -(0.85 - 0.3 * sw); p.lean = 0.08; p.sharpen = sw;
    } else if (a.type === 'slamup') {                // both arms up over the head, then down: the grand slam
      p.noWeapon = true; if (k < 0.7) { u = easeIO(k / 0.7); p.armR = lerp(0.3, 3.1, u); p.armL = -lerp(0.3, 3.1, u); p.lean = -0.18 * u; p.drop = 3 * u; } else { u = easeIn((k - 0.7) / 0.3); p.armR = lerp(3.1, 0.6, u); p.armL = -lerp(3.1, 0.6, u); p.lean = lerp(-0.18, 0.4, u); p.drop = lerp(3, 10, u); p.spread = 6 * u; if (u > 0.8) p.impact = (u - 0.8) / 0.2; }
    } else if (a.type === 'kick') {                  // a quick front kick
      p.noWeapon = true; p.kick = Math.sin(Math.PI * Math.min(1, k)); p.lean = -0.14 * p.kick; p.armR = 0.9 * p.kick + 0.3; p.armL = -1.0 * p.kick - 0.2;
    } else if (a.type === 'fury') {                  // flurry of five fast punches
      p.noWeapon = true; p.fury = true;
      var j = Math.min(4, Math.floor(k * 5)), f = k * 5 - j; u = Math.sin(Math.min(1, f) * Math.PI);
      if (j % 2) p.armL = -(0.3 + 1.35 * u); else p.armR = 0.3 + 1.35 * u;
      p.lean = 0.2; p.spread = 6; p.drop = 3;
    } else {                                        // bare hands: quick alternating punches
      u = Math.sin(k * Math.PI);
      if (a.alt) p.armL = -(0.25 + 1.45 * u); else p.armR = 0.25 + 1.45 * u;
      p.lean = 0.12 * u; p.spread = 3 * u;
    }
  }

  /* total drawn height in px at scale 1 (used for name tags, bubbles) */
  KFW.characterHeight = function (app) {
    var sp = KFW.species[app.species] || KFW.species[KFW.speciesOrder[0]];
    if (sp.art) { var a = sp.art[app.gender === 'female' ? 'female' : 'male'] || sp.art.male; return (a.height || 140) * (a.scale || 1); }
    var b = adult(sp, sp.build[app.gender === 'female' ? 'female' : 'male'] || sp.build.male);
    return (b.height || (b.legH + b.torsoH + b.headRY * HEAD_K * 1.6)) * b.scale;
  };

  /* ---------------- image-based species ---------------- */
  function drawArt(ctx, sp, app, st, x, y, scale) {
    var a = sp.art[app.gender === 'female' ? 'female' : 'male'] || sp.art.male;
    if (!a) return;
    var t = st.t || 0, moving = !!st.moving;
    var frames = (moving && a.walk && a.walk.length) ? a.walk : ((a.idle && a.idle.length) ? a.idle : [a.src]);
    var img = KFW.loadImage(frames[Math.floor(t * (a.fps || 8)) % frames.length]);
    var w = a.width || img.naturalWidth || 120, h = a.height || img.naturalHeight || 140;
    var ax = a.anchorX === undefined ? 0.5 : a.anchorX, ay = a.anchorY === undefined ? 1 : a.anchorY;
    ctx.save();
    ctx.translate(x, y);
    ctx.save(); ctx.scale(1, 0.28); g.ell(ctx, 0, 0, 36 * scale * (a.scale || 1), 36 * scale * (a.scale || 1), 'rgba(30,20,10,0.28)', 0); ctx.restore();
    var bob = moving ? -Math.abs(Math.sin(t * 9)) * 4 : Math.sin(t * 2.2) * 1.3;
    ctx.scale(scale * (a.scale || 1) * (st.facing || 1) * (a.facesLeft ? -1 : 1), scale * (a.scale || 1));
    ctx.translate(0, bob);
    if (img.complete && img.naturalWidth) ctx.drawImage(img, -w * ax, -h * ay, w, h);
    else { ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(-w * ax, -h * ay, w, h); }
    ctx.restore();
  }

  /* ---------------- main entry ---------------- */
  /*  st = { t, moving, facing (1|-1), emote, emoteT }  */
  KFW.drawCharacter = function (ctx, app, st, x, y, scale) {
    var sp = KFW.species[app.species] || KFW.species[KFW.speciesOrder[0]];
    st = st || {}; scale = scale || 1;
    if (sp.art) { drawArt(ctx, sp, app, st, x, y, scale); return; }
    var gender = app.gender === 'female' ? 'female' : 'male';
    var b = adult(sp, sp.build[gender] || sp.build.male);
    var colors = Object.assign({}, KFW.defaultColors(sp.id), app.colors || {});
    colors.sash = KFW.sashColor(app.rank); colors.sashStripe = KFW.sashStripe(app.rank);   // sash colour is set by rank, never by the player
    var t = st.t || 0, moving = !!st.moving;
    var c = {
      ctx: ctx, sp: sp, b: b, colors: colors, app: app, st: st, gender: gender, t: t,
      moving: moving, facing: st.facing || 1, phase: t * 9, look: 4
    };
    c.eq = app.equip || KFW.defaultEquip(app, colors);
    c.walk = moving ? Math.sin(c.phase) : 0;
    c.blink = ((t + g.hash(app.name || 'x') * 4) % 4.2) < 0.13;
    c.limbCol = colors[sp.limbSlot || 'fur'];
    c.chestCol = colors[sp.chestSlot || 'belly'];
    c.pose = computePose(c);
    c.hipY = -b.legH;
    c.shoulderY = c.hipY - b.torsoH;
    c.waistY = c.hipY - b.torsoH * 0.42;
    c.headY = b.headY !== undefined ? b.headY : (c.shoulderY - b.headRY * HEAD_K * 0.55);
    c.bob = moving ? -Math.abs(Math.sin(c.phase)) * 4 : Math.sin(t * 2.2) * 1.3;

    var h = sp.draw || {};
    function lean(fn) {
      ctx.save();
      ctx.translate(0, c.hipY); ctx.rotate(c.pose.lean); ctx.translate(0, -c.hipY);
      fn(); ctx.restore();
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale * b.scale * c.facing, scale * b.scale);
    // ground shadow
    ctx.save(); ctx.scale(1, 0.28); g.ell(ctx, 0, 0, b.shadowW || 36, b.shadowW || 36, 'rgba(30,20,10,0.28)', 0); ctx.restore();

    if (st.aura > 0) drawAura(c, st.aura);
    ctx.translate(0, c.bob + c.pose.drop);
    if (c.pose.flipAng !== undefined) {              // whole body somersault
      var fcy = c.hipY - b.torsoH * 0.5;
      ctx.translate(0, fcy - (c.pose.jump || 0)); ctx.rotate(c.pose.flipAng); ctx.translate(0, -fcy);
    }
    if (h.back) lean(function () { h.back(c); });
    if (h.body) {
      lean(function () { h.body(c); });
    } else {
      (h.legs || parts.legs)(c);
      lean(function () { (h.torso || parts.torso)(c); (h.arms || parts.arms)(c); });
    }
    if (c.eq.weapon && KFW.Items && !c.pose.noWeapon) lean(function () { drawWeapon(c); });
    lean(function () {
      ctx.save();
      ctx.translate(c.look * 0.3, c.headY); ctx.rotate(c.pose.headTilt); ctx.scale(HEAD_K, HEAD_K);
      (h.head || noop)(c);
      drawAccessory(c);
      ctx.restore();
      if (h.front) h.front(c);
    });
    ctx.restore();
  };
})();
