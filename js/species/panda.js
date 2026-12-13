/* PANDA
   Real-life note: male giant pandas are bigger and heavier than females,
   so the female build is a little smaller with a slimmer frame. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;

  KFW.registerSpecies({
    id: 'panda',
    name: 'Panda',
    blurb: 'Round, calm and surprisingly fast.',
    limbSlot: 'marking',          // black arms and legs
    colorSlots: {
      fur:     { label: 'Fur',      default: '#f7f4ec', presets: ['#f7f4ec', '#e9d9b8', '#d6c0a0', '#f4d6c8', '#cdd8e6'] },
      marking: { label: 'Markings', default: '#2d2a33', presets: ['#2d2a33', '#4a3426', '#5b3a6b', '#2c4a6e', '#6b2c2c'] },
      belly:   { label: 'Chest',    default: '#fffdf7', presets: ['#fffdf7', '#f4e7cf', '#ffe6e6', '#e6f2ff'] },
      eyes:    { label: 'Eyes',     default: '#4a3220', presets: ['#4a3220', '#2c6e8f', '#3f8f4a', '#8a4fa0', '#b8452d'] }
    },
    build: {
      male:   { scale: 1.05, legH: 22, legW: 16, legGap: 10, torsoH: 40, shoulderW: 54, waistW: 58, hipW: 54, armW: 14, armLen: 28, headRX: 36, headRY: 30, shadowW: 40 },
      female: { scale: 0.97, legH: 22, legW: 14, legGap: 9,  torsoH: 39, shoulderW: 45, waistW: 45, hipW: 47, armW: 12, armLen: 27, headRX: 33, headRY: 28, shadowW: 36 }
    },
    draw: {
      back: function (c) {
        g.ell(c.ctx, -c.b.hipW / 2 - 3, c.hipY - 4, 8, 8, c.colors.fur);
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look;
        g.ell(ctx, -hx * 0.7, -hy * 0.82, 11.5, 11.5, col.marking);
        g.ell(ctx, hx * 0.7, -hy * 0.82, 11.5, 11.5, col.marking);
        g.ell(ctx, 0, 0, hx, hy, col.fur);
        g.ell(ctx, -hx * 0.4 + L * 0.5, 1, 10.5, 13.5, col.marking, 2.2, 0.5);
        g.ell(ctx, hx * 0.4 + L * 0.5, 1, 10.5, 13.5, col.marking, 2.2, -0.5);
        face.eye(c, -hx * 0.4 + L, 0, { rx: 5.2, ry: 6.6, lid: col.marking });
        face.eye(c, hx * 0.4 + L, 0, { rx: 5.2, ry: 6.6, lid: col.marking });
        g.ell(ctx, L * 0.8, hy * 0.44, hx * 0.34, hy * 0.27, col.belly, 2.2);
        ctx.beginPath();
        ctx.moveTo(L - 6.5, hy * 0.22); ctx.quadraticCurveTo(L, hy * 0.12, L + 6.5, hy * 0.22);
        ctx.quadraticCurveTo(L + 4, hy * 0.4, L, hy * 0.42); ctx.quadraticCurveTo(L - 4, hy * 0.4, L - 6.5, hy * 0.22);
        g.paint(ctx, '#2a2430', 1.4);
        face.smile(c, L, hy * 0.5, 6.5, 5);
        face.blush(c, -hx * 0.72 + L * 0.5, hy * 0.34, 6);
        face.blush(c, hx * 0.72 + L * 0.5, hy * 0.34, 6);
      }
    }
  });
})();
