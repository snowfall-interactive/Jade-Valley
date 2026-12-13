/* OX - the armory keeper. npcOnly: not offered in the character creator. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;
  KFW.registerSpecies({
    id: 'ox',
    name: 'Ox',
    npcOnly: true,
    blurb: 'Big, calm, and sells armor.',
    colorSlots: {
      fur:     { label: 'Fur',    default: '#2a2830', presets: ['#2a2830'] },
      marking: { label: 'Horns',  default: '#eee6cf', presets: ['#eee6cf'] },
      belly:   { label: 'Muzzle', default: '#55505c', presets: ['#55505c'] },
      eyes:    { label: 'Eyes',   default: '#f2c14e', presets: ['#f2c14e'] }
    },
    build: {
      male:   { scale: 1.1, legH: 24, legW: 17, legGap: 11, torsoH: 42, shoulderW: 60, waistW: 56, hipW: 54, armW: 15, armLen: 29, headRX: 34, headRY: 29, shadowW: 44 },
      female: { scale: 1.1, legH: 24, legW: 17, legGap: 11, torsoH: 42, shoulderW: 60, waistW: 56, hipW: 54, armW: 15, armLen: 29, headRX: 34, headRY: 29, shadowW: 44 }
    },
    draw: {
      back: function (c) {
        // swishing tail
        var sw = Math.sin(c.t * 3) * 4;
        g.limb(c.ctx, -c.b.hipW / 2, c.hipY - 6, -c.b.hipW / 2 - 12 - sw, c.hipY + 16, 5, c.colors.fur, 2.2);
        g.ell(c.ctx, -c.b.hipW / 2 - 13 - sw, c.hipY + 20, 6, 8, c.colors.belly, 2);
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look, s;
        for (s = -1; s <= 1; s += 2) {
          // horns curving up and outward
          ctx.beginPath(); ctx.moveTo(s * hx * 0.62, -hy * 0.6);
          ctx.quadraticCurveTo(s * hx * 1.35, -hy * 0.55, s * hx * 1.2, -hy * 1.35);
          ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.strokeStyle = KFW.INK; ctx.stroke();
          ctx.lineWidth = 5; ctx.strokeStyle = col.marking; ctx.stroke();
          // ears
          g.ell(ctx, s * hx * 1.0, -hy * 0.15, 13, 7, col.fur, 2.4, s * 0.3);
        }
        g.ell(ctx, 0, 0, hx, hy, col.fur);
        g.ell(ctx, L * 0.7, hy * 0.42, hx * 0.62, hy * 0.5, col.belly, 2.4);          // big muzzle
        g.ell(ctx, L * 0.7 - 7, hy * 0.4, 2.6, 3.2, KFW.INK, 0);
        g.ell(ctx, L * 0.7 + 7, hy * 0.4, 2.6, 3.2, KFW.INK, 0);
        ctx.beginPath(); ctx.arc(L * 0.7, hy * 0.62, 7, 0.1 * Math.PI, 0.9 * Math.PI);   // golden nose ring
        ctx.lineWidth = 3; ctx.strokeStyle = '#f2c14e'; ctx.stroke();
        face.eye(c, -hx * 0.42 + L, -hy * 0.18, { rx: 5, ry: 5.6 });
        face.eye(c, hx * 0.42 + L, -hy * 0.18, { rx: 5, ry: 5.6 });
        // heavy brow
        for (s = -1; s <= 1; s += 2) {
          ctx.beginPath(); ctx.moveTo(s * hx * 0.42 + L - 8, -hy * 0.44 + s * 1); ctx.lineTo(s * hx * 0.42 + L + 8, -hy * 0.44 - s * 3);
          ctx.lineWidth = 3; ctx.strokeStyle = KFW.INK; ctx.stroke();
        }
      }
    }
  });
})();
