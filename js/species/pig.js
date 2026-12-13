/* PIG - NPC only. Round pink snout, floppy ears and a curly tail. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;
  KFW.registerSpecies({
    id: 'pig', name: 'Pig', npcOnly: true, blurb: 'Round, pink and a little too trusting.',
    colorSlots: {
      fur:     { label: 'Skin',  default: '#f1a3b3', presets: ['#f1a3b3'] },
      marking: { label: 'Ears',  default: '#e4809a', presets: ['#e4809a'] },
      belly:   { label: 'Snout', default: '#f7c1cb', presets: ['#f7c1cb'] },
      eyes:    { label: 'Eyes',  default: '#2b2024', presets: ['#2b2024'] }
    },
    build: {
      male:   { scale: 1.0, legH: 22, legW: 15, legGap: 10, torsoH: 42, shoulderW: 50, waistW: 56, hipW: 54, armW: 13, armLen: 27, headRX: 33, headRY: 28, shadowW: 42 },
      female: { scale: 0.96, legH: 22, legW: 13, legGap: 9, torsoH: 40, shoulderW: 44, waistW: 48, hipW: 48, armW: 12, armLen: 26, headRX: 31, headRY: 27, shadowW: 38 }
    },
    draw: {
      back: function (c) {                                   // curly tail
        var b = c.b, x = -b.hipW / 2, sw = Math.sin(c.t * 4) * 2, ctx = c.ctx;
        ctx.beginPath(); ctx.moveTo(x + 2, c.hipY - 4); ctx.bezierCurveTo(x - 12, c.hipY - 8 + sw, x - 16, c.hipY - 24, x - 6, c.hipY - 24 + sw);
        ctx.bezierCurveTo(x + 2, c.hipY - 24, x - 4, c.hipY - 14, x - 10, c.hipY - 16);
        ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.strokeStyle = KFW.INK; ctx.stroke(); ctx.lineWidth = 3.6; ctx.strokeStyle = c.colors.marking; ctx.stroke();
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look, s;
        for (s = -1; s <= 1; s += 2) g.poly(ctx, [[s * hx * 0.3, -hy * 0.7], [s * hx * 1.0, -hy * 1.0], [s * hx * 0.98, -hy * 0.1]], col.marking, 2.4);   // floppy ears
        g.ell(ctx, 0, 0, hx, hy, col.fur);
        g.ell(ctx, L * 0.8, hy * 0.3, hx * 0.5, hy * 0.38, col.belly, 2.4);                     // round snout
        g.ell(ctx, L * 0.8 - 6, hy * 0.3, 2.8, 4, KFW.INK, 0); g.ell(ctx, L * 0.8 + 6, hy * 0.3, 2.8, 4, KFW.INK, 0);
        face.eye(c, -hx * 0.4 + L, -hy * 0.2, { rx: 4.8, ry: 5.6 }); face.eye(c, hx * 0.4 + L, -hy * 0.2, { rx: 4.8, ry: 5.6 });
        face.blush(c, -hx * 0.68 + L * 0.5, hy * 0.18, 5); face.blush(c, hx * 0.68 + L * 0.5, hy * 0.18, 5);
      }
    }
  });
})();
