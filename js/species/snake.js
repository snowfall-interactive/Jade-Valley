/* SNAKE
   No arms or legs: the body is a coil with a rising upper body.
   Real-life note: female snakes are usually longer-bodied and thicker,
   while males are slimmer with proportionally longer tails.
   (coil = width of each stacked coil ring, tail = tail-tip length) */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;

  function seg(ctx, p0, p1, p2, p3, w0, w1, t0, t1, fill) {
    var N = 24, i, t, p, r;
    for (i = 0; i <= N; i++) {
      t = t0 + (t1 - t0) * i / N; p = g.bezPoint(p0, p1, p2, p3, t); r = (w0 + (w1 - w0) * t) / 2;
      ctx.beginPath(); ctx.arc(p[0], p[1], r + 2.4, 0, Math.PI * 2); ctx.fillStyle = KFW.INK; ctx.fill();
    }
    for (i = 0; i <= N; i++) {
      t = t0 + (t1 - t0) * i / N; p = g.bezPoint(p0, p1, p2, p3, t); r = (w0 + (w1 - w0) * t) / 2;
      ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
    }
  }

  KFW.registerSpecies({
    id: 'snake',
    name: 'Snake',
    blurb: 'Smooth, silent and impossible to pin down.',
    colorSlots: {
      fur:     { label: 'Scales',  default: '#6fbf73', presets: ['#6fbf73', '#e0b84a', '#6aa8d9', '#d9626a', '#9a7ad9', '#cfd6c8'] },
      marking: { label: 'Pattern', default: '#2b5d3a', presets: ['#2b5d3a', '#6b4a1a', '#24477a', '#7a2433', '#4a3a7a', '#3a3a44'] },
      belly:   { label: 'Belly',   default: '#f2e6a6', presets: ['#f2e6a6', '#fff4d6', '#ffe0c2', '#e6f2ff'] },
      eyes:    { label: 'Eyes',    default: '#f2c14e', presets: ['#f2c14e', '#e8663a', '#6bd9e8', '#d98cf0', '#7ed36b'] }
    },
    build: {
      male:   { scale: 1.0,  legH: 14, torsoH: 40, headRX: 27, headRY: 22, headY: -92, coil: [40, 34, 28], tail: 58, neckW: 32, height: 118, shadowW: 44 },
      female: { scale: 1.04, legH: 14, torsoH: 40, headRX: 28, headRY: 23, headY: -90, coil: [50, 43, 36], tail: 38, neckW: 40, height: 116, shadowW: 52 }
    },
    weaponAnchor: function (c) {                    // no hands: a held weapon is gripped in the mouth, blade pointing forward
      var K = KFW.HEAD_K || 0.78; return { x: c.look * 0.3 + K * ((c.headX || 0) + c.look * 0.9) - 3, y: c.headY + K * c.b.headRY * 0.52, rot: 1.38 };
    },
    draw: {
      body: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, t = c.t, i, k;
        var amp = c.moving ? 1 : 0.3;
        function wob(n) { return Math.sin(c.phase * 0.9 - n * 1.1) * 3.5 * amp + Math.sin(t * 1.5 - n) * 0.8; }
        var e = c.st.emote, et = c.st.emoteT || 0;

        // tail tip curling out to the side
        var tl = b.tail, c0 = b.coil[0];
        var tipY = -34 + Math.sin(t * 3) * 5, tipX = -c0 - tl;
        if (e === 'wave') { tipY = -86 + Math.sin(et * 11) * 8; tipX = -c0 - tl * 0.55; }
        g.tail(ctx, [-c0 * 0.6, -9], [-c0 - tl * 0.35, 0], [-c0 - tl * 0.75, -24 + Math.sin(t * 2) * 4], [tipX, tipY], 15, 3, col.fur, col.marking);

        // stacked coils (bottom to top)
        for (i = 0; i < 3; i++) {
          var y = -11 - i * 12, rx = b.coil[i], ox = wob(i);
          g.ell(ctx, ox, y, rx, 12.5, col.fur, 2.8);
          ctx.beginPath(); ctx.ellipse(ox, y + 2, rx * 0.82, 7, 0, 0.12 * Math.PI, 0.88 * Math.PI);
          ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = col.belly; ctx.stroke();
          for (k = -1; k <= 1; k++) {
            var dx = ox + k * rx * 0.5, dy = y - 6;
            g.poly(ctx, [[dx, dy - 5], [dx + 5, dy], [dx, dy + 5], [dx - 5, dy]], col.marking, 0);
          }
        }

        // upper body rising to the head, wearing the tunic + sash
        var x0 = wob(3), x1 = wob(5) * 1.4;
        var hb = c.headY + b.headRY * 0.45;
        var P0 = [x0, -34], P1 = [x0, -50], P2 = [x1, hb + 18], P3 = [x1, hb];
        var w0 = b.neckW + 6, w1 = b.neckW - 4;
        seg(ctx, P0, P1, P2, P3, w0, w1, 0, 1, col.fur);
        if (c.eq.body) seg(ctx, P0, P1, P2, P3, w0, w1, 0.0, 0.68, c.eq.body.main);
        var pc = g.bezPoint(P0, P1, P2, P3, 0.34), pw = w0 + (w1 - w0) * 0.34;
        g.ell(ctx, pc[0], pc[1], pw / 2 + 1.5, 6.5, col.sash, 2.4);
        g.ell(ctx, pc[0] + pw * 0.22, pc[1] + 1, 5.5, 5.5, col.sash, 2.2);
        var pt = g.bezPoint(P0, P1, P2, P3, 0.66), ptw = w0 + (w1 - w0) * 0.66;
        if (c.eq.body) {
          ctx.beginPath(); ctx.ellipse(pt[0], pt[1], ptw / 2 + 0.5, 5, 0, 0, Math.PI * 2);
          ctx.lineWidth = 3; ctx.strokeStyle = c.eq.body.trim; ctx.stroke();
        }
        // belly stripe on the neck above the collar
        var pn = g.bezPoint(P0, P1, P2, P3, 0.86);
        g.ell(ctx, pn[0] + c.look * 0.4, pn[1], (w0 + (w1 - w0) * 0.86) * 0.28, 8, col.belly, 0);
        c.headX = x1;
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look, s;
        ctx.translate(c.headX || 0, 0);
        g.ell(ctx, 0, 0, hx, hy, col.fur);
        g.ell(ctx, L * 0.9, hy * 0.34, hx * 0.62, hy * 0.62, col.fur, 2.4);
        g.ell(ctx, L * 0.9, hy * 0.34, hx * 0.62 - 1, hy * 0.62 - 1, col.fur, 0);
        g.ell(ctx, L * 0.9, hy * 0.72, hx * 0.42, hy * 0.2, col.belly, 0);
        // diamond pattern on the forehead
        g.poly(ctx, [[L * 0.5, -hy * 0.95], [L * 0.5 + 6, -hy * 0.65], [L * 0.5, -hy * 0.35], [L * 0.5 - 6, -hy * 0.65]], col.marking, 0);
        for (s = -1; s <= 1; s += 2) {
          g.poly(ctx, [[s * hx * 0.55, -hy * 0.85], [s * hx * 0.8, -hy * 0.6], [s * hx * 0.6, -hy * 0.4]], col.marking, 0);
          face.eye(c, s * hx * 0.4 + L, -hy * 0.12, { rx: 6.2, ry: 7.2, slit: true });
          ctx.beginPath(); ctx.moveTo(s * hx * 0.4 + L - 7, -hy * 0.5); ctx.quadraticCurveTo(s * hx * 0.4 + L, -hy * 0.66, s * hx * 0.4 + L + 7, -hy * 0.46);
          ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.strokeStyle = KFW.INK; ctx.stroke();
        }
        g.ell(ctx, L * 0.9 - 3, hy * 0.28, 1.4, 1.1, KFW.INK, 0);
        g.ell(ctx, L * 0.9 + 3, hy * 0.28, 1.4, 1.1, KFW.INK, 0);
        face.smile(c, L * 0.9, hy * 0.5, 9, 5);
        // forked tongue flicks now and then
        var tp = (c.t % 3.4);
        if (tp < 0.5) {
          var len = Math.sin(tp / 0.5 * Math.PI) * 13;
          ctx.beginPath(); ctx.moveTo(L * 0.9, hy * 0.62); ctx.lineTo(L * 0.9 + 1, hy * 0.62 + len);
          ctx.lineTo(L * 0.9 - 3, hy * 0.62 + len + 4); ctx.moveTo(L * 0.9 + 1, hy * 0.62 + len); ctx.lineTo(L * 0.9 + 5, hy * 0.62 + len + 4);
          ctx.lineWidth = 2.2; ctx.strokeStyle = '#e0455a'; ctx.stroke();
        }
        face.blush(c, -hx * 0.7 + L * 0.5, hy * 0.3, 4.5);
        face.blush(c, hx * 0.7 + L * 0.5, hy * 0.3, 4.5);
      }
    }
  });
})();
