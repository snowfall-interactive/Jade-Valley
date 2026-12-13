/* MONKEY
   Real-life note: male monkeys are bigger, with a heavier brow and a
   larger muzzle; females are slimmer with a smaller face. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;

  KFW.registerSpecies({
    id: 'monkey',
    name: 'Monkey',
    blurb: 'Playful, bendy and always one step ahead.',
    colorSlots: {
      fur:     { label: 'Fur',     default: '#8a5a34', presets: ['#8a5a34', '#b07a45', '#5a3a24', '#c9a36a', '#d9d4c8', '#a65a3a'] },
      marking: { label: 'Hair',    default: '#4a2c18', presets: ['#4a2c18', '#2b1b16', '#7a4a22', '#8a2f2f', '#3a3f55'] },
      belly:   { label: 'Face',    default: '#f3d3a6', presets: ['#f3d3a6', '#e8b88a', '#f8e6cf', '#d9a0a0'] },
      eyes:    { label: 'Eyes',    default: '#3b2418', presets: ['#3b2418', '#2c6e8f', '#3f8f4a', '#b8452d', '#8a4fa0'] }
    },
    build: {
      male:   { scale: 1.04, legH: 24, legW: 14,   legGap: 9.5, torsoH: 40, shoulderW: 52, waistW: 42, hipW: 44, armW: 13, armLen: 32, headRX: 33, headRY: 28, brow: 1,   muzzle: 1.0,  shadowW: 38 },
      female: { scale: 0.95, legH: 24, legW: 12,   legGap: 8.5, torsoH: 38, shoulderW: 42, waistW: 35, hipW: 40, armW: 11, armLen: 30, headRX: 30, headRY: 26, brow: 0,   muzzle: 0.84, shadowW: 33 }
    },
    draw: {
      back: function (c) {
        var b = c.b, col = c.colors, x = -b.hipW / 2;
        var sway = Math.sin(c.t * 2.6) * 6 + (c.moving ? Math.sin(c.phase) * 5 : 0);
        g.tail(c.ctx, [x + 2, c.hipY - 2], [x - 38, c.hipY + 12], [x - 46, c.hipY - 44], [x - 20 + sway, c.hipY - 58], 10, 6, col.fur);
        // curled tip
        g.tail(c.ctx, [x - 20 + sway, c.hipY - 58], [x - 8 + sway, c.hipY - 66], [x + 2 + sway, c.hipY - 52], [x - 8 + sway, c.hipY - 48], 6, 5, col.fur);
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look, s;
        for (s = -1; s <= 1; s += 2) {
          g.ell(ctx, s * (hx + 2), 3, 12.5, 12.5, col.fur);
          g.ell(ctx, s * (hx + 2), 3, 7, 7, col.belly, 0);
        }
        g.ell(ctx, 0, 0, hx, hy, col.fur);
        // hair tuft
        g.ell(ctx, -7, -hy * 1.0, 6, 7.5, col.marking, 2.2, -0.4);
        g.ell(ctx, 0, -hy * 1.08, 6.5, 8, col.marking, 2.2);
        g.ell(ctx, 7, -hy * 1.0, 6, 7.5, col.marking, 2.2, 0.4);
        g.ell(ctx, 0, -hy * 0.95, hx * 0.7, hy * 0.28, col.fur, 0);
        // heart-shaped face mask
        var mw = hx * 0.42, mz = b.muzzle;
        g.ell(ctx, -hx * 0.3 + L * 0.6, -hy * 0.04, mw, hy * 0.4, col.belly, 2.2);
        g.ell(ctx, hx * 0.3 + L * 0.6, -hy * 0.04, mw, hy * 0.4, col.belly, 2.2);
        g.ell(ctx, L * 0.8, hy * 0.36, hx * 0.5 * mz + hx * 0.1, hy * 0.46 * mz + hy * 0.06, col.belly, 2.2);
        g.ell(ctx, -hx * 0.3 + L * 0.6, -hy * 0.04, mw - 1, hy * 0.4 - 1, col.belly, 0);
        g.ell(ctx, hx * 0.3 + L * 0.6, -hy * 0.04, mw - 1, hy * 0.4 - 1, col.belly, 0);
        g.ell(ctx, L * 0.8, hy * 0.36, hx * 0.5 * mz + hx * 0.1 - 1, hy * 0.46 * mz + hy * 0.06 - 1, col.belly, 0);
        face.eye(c, -hx * 0.3 + L, -hy * 0.02, { rx: 5.6, ry: 7.2 });
        face.eye(c, hx * 0.3 + L, -hy * 0.02, { rx: 5.6, ry: 7.2 });
        if (b.brow > 0) {                       // heavier male brow
          for (s = -1; s <= 1; s += 2) {
            ctx.beginPath(); ctx.moveTo(s * hx * 0.5 + L, -hy * 0.3); ctx.quadraticCurveTo(s * hx * 0.3 + L, -hy * 0.42, s * hx * 0.1 + L, -hy * 0.26);
            ctx.lineWidth = 3.6; ctx.lineCap = 'round'; ctx.strokeStyle = col.marking; ctx.stroke();
          }
        }
        g.ell(ctx, L - 2.8, hy * 0.27, 1.7, 1.3, KFW.INK, 0);
        g.ell(ctx, L + 2.8, hy * 0.27, 1.7, 1.3, KFW.INK, 0);
        face.smile(c, L, hy * 0.46, 8 * mz + 2, 6);
        face.blush(c, -hx * 0.62 + L * 0.5, hy * 0.28, 5);
        face.blush(c, hx * 0.62 + L * 0.5, hy * 0.28, 5);
      }
    }
  });
})();
