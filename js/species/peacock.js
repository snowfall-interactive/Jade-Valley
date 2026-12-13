/* PEACOCK - Shadow Fortress knife-throwers. NPC only. A big fanned tail with eye-spots, a sharp crest and a sneer. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;
  KFW.registerSpecies({
    id: 'peacock', name: 'Peacock', npcOnly: true, blurb: 'Vain, sharp and quick with a blade.',
    colorSlots: {
      fur:     { label: 'Feathers', default: '#1f6fb5', presets: ['#1f6fb5'] },
      marking: { label: 'Tail',     default: '#1f9a78', presets: ['#1f9a78'] },
      belly:   { label: 'Chest',    default: '#2b8fd0', presets: ['#2b8fd0'] },
      eyes:    { label: 'Eyes',     default: '#f2c14e', presets: ['#f2c14e'] }
    },
    build: {
      male:   { scale: 1.08, legH: 26, legW: 10, legGap: 9, torsoH: 38, shoulderW: 42, waistW: 36, hipW: 38, armW: 10, armLen: 28, headRX: 24, headRY: 26, shadowW: 34 },
      female: { scale: 1.02, legH: 26, legW: 9.5, legGap: 8.5, torsoH: 37, shoulderW: 38, waistW: 33, hipW: 36, armW: 9.5, armLen: 27, headRX: 23, headRY: 25, shadowW: 32 }
    },
    draw: {
      back: function (c) {                                   // fanned tail
        var ctx = c.ctx, col = c.colors, b = c.b, cx = -4, cy = c.hipY - 18, n = 9, i;
        var sway = Math.sin(c.t * 1.8) * 0.04;
        for (i = 0; i < n; i++) {
          var a = -Math.PI * 0.95 + i * (Math.PI * 0.9 / (n - 1)) + sway, len = 68 + (i % 2) * 6, x2 = cx + Math.cos(a) * len, y2 = cy + Math.sin(a) * len * 0.95;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x2, y2); ctx.lineWidth = 3; ctx.strokeStyle = KFW.INK; ctx.stroke();
          g.ell(ctx, x2, y2, 11, 14, col.marking, 2.2, a + Math.PI / 2);
          g.ell(ctx, x2, y2, 6.4, 8.4, '#2a6fd0', 1.2, a + Math.PI / 2); g.ell(ctx, x2, y2, 3, 4, '#f2c14e', 0, a + Math.PI / 2);
        }
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look, i;
        for (i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 4, -hy * 0.85); ctx.lineTo(i * 12, -hy * 1.6); ctx.lineWidth = 2.6; ctx.strokeStyle = KFW.INK; ctx.stroke(); g.ell(ctx, i * 12, -hy * 1.68, 5.4, 5.4, '#1f9a78', 2); g.ell(ctx, i * 12, -hy * 1.68, 2, 2, '#f2c14e', 0); }   // crest
        g.ell(ctx, 0, 0, hx, hy, col.fur);
        g.ell(ctx, L * 0.4, hy * 0.1, hx * 0.62, hy * 0.7, '#f4f1e6', 2);                      // white face patch
        face.eye(c, -hx * 0.36 + L, -hy * 0.1, { rx: 4.4, ry: 4.2 }); face.eye(c, hx * 0.36 + L, -hy * 0.1, { rx: 4.4, ry: 4.2 });
        for (i = -1; i <= 1; i += 2) { ctx.beginPath(); ctx.moveTo(i * hx * 0.08 + L, -hy * 0.16); ctx.lineTo(i * hx * 0.6 + L, -hy * 0.36); ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.strokeStyle = KFW.INK; ctx.stroke(); }   // narrowed, mean brow
        g.poly(ctx, [[L - 8, hy * 0.25], [L + 14, hy * 0.42], [L - 8, hy * 0.6]], '#e8b028', 2.4);   // sharp beak
        ctx.beginPath(); ctx.moveTo(L - 7, hy * 0.42); ctx.lineTo(L + 10, hy * 0.43); ctx.lineWidth = 1.6; ctx.strokeStyle = KFW.INK; ctx.stroke();
      }
    }
  });
})();
