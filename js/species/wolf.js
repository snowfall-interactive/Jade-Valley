/* WOLF - forest enemies (npcOnly: not offered in the character creator). Pointed ears, a long snout and a bushy tail. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;
  KFW.registerSpecies({
    id: 'wolf',
    name: 'Wolf',
    npcOnly: true,
    blurb: 'Lean, grey and always hungry.',
    colorSlots: {
      fur:     { label: 'Fur',    default: '#7c838c', presets: ['#7c838c', '#4a4f5a', '#9aa1a8'] },
      marking: { label: 'Dark fur', default: '#434850', presets: ['#434850'] },
      belly:   { label: 'Muzzle', default: '#d9dde2', presets: ['#d9dde2'] },
      eyes:    { label: 'Eyes',   default: '#f2b633', presets: ['#f2b633', '#e8453a'] }
    },
    build: {
      male:   { scale: 1.04, legH: 24, legW: 14, legGap: 10, torsoH: 41, shoulderW: 52, waistW: 44, hipW: 46, armW: 13, armLen: 28, headRX: 32, headRY: 27, shadowW: 38 },
      female: { scale: 0.97, legH: 24, legW: 12, legGap: 8.5, torsoH: 40, shoulderW: 44, waistW: 36, hipW: 40, armW: 11, armLen: 27, headRX: 30, headRY: 26, shadowW: 33 }
    },
    draw: {
      back: function (c) {                                   // bushy tail with a darker tip
        var b = c.b, col = c.colors, x = -b.hipW / 2, sway = Math.sin(c.t * 2.6) * 5 + (c.moving ? Math.sin(c.phase) * 4 : 0);
        g.tail(c.ctx, [x + 2, c.hipY - 2], [x - 30, c.hipY + 8], [x - 28, c.hipY - 30], [x - 10 + sway, c.hipY - 50], b.legW + 3, 9, col.fur, col.marking);
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look, s;
        for (s = -1; s <= 1; s += 2) {                       // tall pointed ears
          g.poly(ctx, [[s * hx * 0.28, -hy * 0.78], [s * hx * 0.62, -hy * 1.62], [s * hx * 0.98, -hy * 0.6]], col.fur, 2.4);
          g.poly(ctx, [[s * hx * 0.46, -hy * 0.82], [s * hx * 0.64, -hy * 1.34], [s * hx * 0.82, -hy * 0.7]], col.marking, 0);
        }
        g.ell(ctx, 0, 0, hx, hy, col.fur);
        g.poly(ctx, [[-hx * 0.2, -hy * 0.98], [0, -hy * 0.45], [hx * 0.2, -hy * 0.98]], col.marking, 0);           // dark brow patch
        g.ell(ctx, L * 0.7, hy * 0.38, hx * 0.62, hy * 0.5, col.belly, 2);                                          // long muzzle
        face.eye(c, -hx * 0.4 + L, -hy * 0.14, { rx: 5, ry: 5.5 });
        face.eye(c, hx * 0.4 + L, -hy * 0.14, { rx: 5, ry: 5.5 });
        g.ell(ctx, L * 0.8, hy * 0.2, 6.5, 4.4, '#1c1c22', 1.4);                                                    // nose
        ctx.beginPath(); ctx.moveTo(L * 0.8, hy * 0.26); ctx.lineTo(L * 0.8, hy * 0.46);
        ctx.moveTo(L * 0.8 - 11, hy * 0.5); ctx.quadraticCurveTo(L * 0.8 - 4, hy * 0.62, L * 0.8, hy * 0.46); ctx.quadraticCurveTo(L * 0.8 + 4, hy * 0.62, L * 0.8 + 11, hy * 0.5);
        ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = KFW.INK; ctx.stroke();
        g.poly(ctx, [[L * 0.8 - 5, hy * 0.5], [L * 0.8 - 3, hy * 0.66], [L * 0.8 - 1, hy * 0.5]], '#ffffff', 1);   // little fang
      }
    }
  });
})();
