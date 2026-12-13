/* TIGER
   Real-life note: tigresses are noticeably smaller and slimmer than tigers,
   and male tigers grow a fuller cheek ruff. Both show up in the builds below. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;

  KFW.registerSpecies({
    id: 'tiger',
    name: 'Tiger',
    blurb: 'Fierce, proud and quick on her feet.',
    stripes: true,
    colorSlots: {
      fur:     { label: 'Fur',     default: '#f09a2e', presets: ['#f09a2e', '#f5f0e6', '#d9c27a', '#e8682c', '#8fb7d9'] },
      marking: { label: 'Stripes', default: '#2b1b16', presets: ['#2b1b16', '#4a2a1a', '#1f2a4a', '#5a1f2a', '#3b3b44'] },
      belly:   { label: 'Cheeks',  default: '#fff4dc', presets: ['#fff4dc', '#ffffff', '#ffe0c2', '#e6f2ff'] },
      eyes:    { label: 'Eyes',    default: '#7ed36b', presets: ['#7ed36b', '#f2c14e', '#6bb8e8', '#d9622b', '#b48cf0'] }
    },
    build: {
      male:   { scale: 1.07, legH: 24, legW: 15,   legGap: 10,  torsoH: 42, shoulderW: 58, waistW: 46, hipW: 48, armW: 14, armLen: 29, headRX: 35, headRY: 28, ruff: 9, shadowW: 40 },
      female: { scale: 0.97, legH: 25, legW: 12.5, legGap: 8.5, torsoH: 41, shoulderW: 45, waistW: 36, hipW: 40, armW: 11, armLen: 28, headRX: 31, headRY: 26, ruff: 0, shadowW: 34 }
    },
    draw: {
      back: function (c) {
        var b = c.b, col = c.colors, x = -b.hipW / 2;
        var sway = Math.sin(c.t * 3) * 5 + (c.moving ? Math.sin(c.phase) * 4 : 0);
        g.tail(c.ctx, [x + 2, c.hipY - 2], [x - 32, c.hipY + 6], [x - 30, c.hipY - 46], [x - 8 + sway, c.hipY - 64], b.legW + 1, 8, col.fur, col.marking);
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look, s;
        // cheek ruff (males only)
        if (b.ruff > 0) {
          for (s = -1; s <= 1; s += 2) {
            g.poly(ctx, [[s * hx * 0.7, -hy * 0.1], [s * (hx + b.ruff), hy * 0.02], [s * (hx + b.ruff * 0.35), hy * 0.28],
              [s * (hx + b.ruff), hy * 0.5], [s * (hx + b.ruff * 0.3), hy * 0.68], [s * hx * 0.6, hy * 0.7]], col.fur, 2.4);
          }
        }
        // ears
        for (s = -1; s <= 1; s += 2) {
          g.ell(ctx, s * hx * 0.68, -hy * 0.84, 11, 10.5, col.fur);
          g.ell(ctx, s * hx * 0.68, -hy * 0.82, 6, 5.5, '#f4b8a8', 0);
        }
        // head with clipped stripes
        ctx.beginPath(); ctx.ellipse(0, 0, hx, hy, 0, 0, Math.PI * 2); g.paint(ctx, col.fur, 2.6);
        ctx.save();
        ctx.beginPath(); ctx.ellipse(0, 0, hx, hy, 0, 0, Math.PI * 2); ctx.clip();
        g.poly(ctx, [[-3.5, -hy * 1.05], [3.5, -hy * 1.05], [1.5, -hy * 0.5], [-1.5, -hy * 0.5]], col.marking, 0);
        for (s = -1; s <= 1; s += 2) {
          g.poly(ctx, [[s * hx * 0.3, -hy * 1.05], [s * hx * 0.46, -hy * 0.98], [s * hx * 0.36, -hy * 0.5], [s * hx * 0.26, -hy * 0.62]], col.marking, 0);
          g.poly(ctx, [[s * hx * 1.05, -hy * 0.08], [s * hx * 0.6, hy * 0.06], [s * hx * 1.05, hy * 0.2]], col.marking, 0);
          g.poly(ctx, [[s * hx * 1.05, hy * 0.34], [s * hx * 0.68, hy * 0.38], [s * hx * 1.05, hy * 0.58]], col.marking, 0);
        }
        // pale cheeks
        g.ell(ctx, -hx * 0.26, hy * 0.42, hx * 0.3, hy * 0.28, col.belly, 0);
        g.ell(ctx, hx * 0.26 + L * 0.6, hy * 0.42, hx * 0.3, hy * 0.28, col.belly, 0);
        g.ell(ctx, L * 0.5, hy * 0.82, hx * 0.3, hy * 0.2, col.belly, 0);
        ctx.restore();
        ctx.beginPath(); ctx.ellipse(0, 0, hx, hy, 0, 0, Math.PI * 2); g.paint(ctx, null, 2.6);
        // face
        face.eye(c, -hx * 0.38 + L, -hy * 0.06, { rx: 6, ry: 7.6 });
        face.eye(c, hx * 0.38 + L, -hy * 0.06, { rx: 6, ry: 7.6 });
        ctx.beginPath();
        ctx.moveTo(L - 5.5, hy * 0.2); ctx.quadraticCurveTo(L, hy * 0.14, L + 5.5, hy * 0.2);
        ctx.quadraticCurveTo(L + 2, hy * 0.38, L, hy * 0.38); ctx.quadraticCurveTo(L - 2, hy * 0.38, L - 5.5, hy * 0.2);
        g.paint(ctx, '#e87a86', 1.6);
        ctx.beginPath(); ctx.moveTo(L, hy * 0.38); ctx.lineTo(L, hy * 0.46);
        ctx.moveTo(L - 7.5, hy * 0.5); ctx.quadraticCurveTo(L - 3, hy * 0.58, L, hy * 0.46);
        ctx.quadraticCurveTo(L + 3, hy * 0.58, L + 7.5, hy * 0.5);
        ctx.lineWidth = 2.1; ctx.lineCap = 'round'; ctx.strokeStyle = KFW.INK; ctx.stroke();
        ctx.lineWidth = 1.1;
        for (s = -1; s <= 1; s += 2) {
          for (var i = 0; i < 3; i++) {
            ctx.beginPath(); ctx.moveTo(s * hx * 0.3 + L, hy * 0.42 + i * 3);
            ctx.lineTo(s * (hx * 0.78 + b.ruff * 0.5) + L, hy * (0.32 + i * 0.12)); ctx.stroke();
          }
        }
        face.blush(c, -hx * 0.62 + L * 0.5, hy * 0.3, 5);
        face.blush(c, hx * 0.62 + L * 0.5, hy * 0.3, 5);
      }
    }
  });
})();
