/* CROCODILE - the dojo master. npcOnly: not offered in the character creator. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;
  KFW.registerSpecies({
    id: 'crocodile',
    name: 'Crocodile',
    npcOnly: true,
    blurb: 'Old, scarred and very patient.',
    colorSlots: {
      fur:     { label: 'Scales', default: '#4f8447', presets: ['#4f8447'] },
      marking: { label: 'Ridges', default: '#2e5a2c', presets: ['#2e5a2c'] },
      belly:   { label: 'Belly',  default: '#e4d9a2', presets: ['#e4d9a2'] },
      eyes:    { label: 'Eyes',   default: '#f2c14e', presets: ['#f2c14e'] }
    },
    build: {
      male:   { scale: 1.12, legH: 24, legW: 16, legGap: 11, torsoH: 42, shoulderW: 56, waistW: 50, hipW: 52, armW: 14, armLen: 29, headRX: 31, headRY: 25, shadowW: 46 },
      female: { scale: 1.12, legH: 24, legW: 16, legGap: 11, torsoH: 42, shoulderW: 56, waistW: 50, hipW: 52, armW: 14, armLen: 29, headRX: 31, headRY: 25, shadowW: 46 }
    },
    draw: {
      back: function (c) {
        // thick tail with ridges
        var ctx = c.ctx, col = c.colors, sw = Math.sin(c.t * 2.6) * 5, bx = -c.b.hipW / 2 + 2, by = c.hipY - 4;
        g.tail(ctx, [bx, by], [bx - 22, by + 6], [bx - 40, by + 12 + sw * 0.3], [bx - 58 - sw, by + 16 + sw], 17, 3, col.fur, col.marking);
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look, s;
        g.ell(ctx, -2, -1, hx, hy, col.fur);                                           // skull
        // long snout
        ctx.beginPath(); ctx.moveTo(L * 0.4 - 4, -hy * 0.2);
        ctx.quadraticCurveTo(hx * 1.2 + L, -hy * 0.22, hx * 1.55 + L, hy * 0.05);
        ctx.lineTo(hx * 1.55 + L, hy * 0.5); ctx.quadraticCurveTo(hx * 1.1 + L, hy * 0.75, L * 0.4 - 4, hy * 0.72); ctx.closePath();
        g.paint(ctx, col.fur, 2.6);
        // mouth line + teeth
        ctx.beginPath(); ctx.moveTo(L * 0.4, hy * 0.42); ctx.quadraticCurveTo(hx * 1.0 + L, hy * 0.5, hx * 1.52 + L, hy * 0.36);
        ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.strokeStyle = KFW.INK; ctx.stroke();
        for (var i = 0; i < 4; i++) { var tx = hx * 0.5 + i * hx * 0.26 + L; g.poly(ctx, [[tx, hy * 0.42 + i * -0.5], [tx + 3, hy * 0.58], [tx + 6, hy * 0.42 + i * -0.5]], '#fffdf4', 1); }
        g.ell(ctx, hx * 1.36 + L, hy * 0.02, 2, 2, KFW.INK, 0);                         // nostril
        // eyes on top ridges
        for (s = 0; s < 2; s++) {
          var ex = -hx * 0.05 + s * hx * 0.42 + L * 0.5, ey = -hy * 0.52;
          g.ell(ctx, ex, ey, 8, 7.5, col.marking, 2.2);
          if (c.blink) { ctx.beginPath(); ctx.moveTo(ex - 5, ey); ctx.lineTo(ex + 5, ey); ctx.lineWidth = 2.4; ctx.strokeStyle = KFW.INK; ctx.stroke(); }
          else { g.ell(ctx, ex, ey, 5, 5, col.eyes, 1.8); g.ell(ctx, ex + 1, ey, 1.6, 4.2, KFW.INK, 0); }
        }
        // scar over one eye (old master)
        ctx.beginPath(); ctx.moveTo(hx * 0.42 + L * 0.5 - 6, -hy * 0.9); ctx.lineTo(hx * 0.42 + L * 0.5 + 4, -hy * 0.1);
        ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.stroke();
      }
    }
  });
})();
