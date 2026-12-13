/* RABBIT - NPC only. Tall ears, big feet-like fluff and a round cotton tail. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;
  KFW.registerSpecies({
    id: 'rabbit', name: 'Rabbit', npcOnly: true, blurb: 'Quick, wary and tougher than she looks.',
    colorSlots: {
      fur:     { label: 'Fur',   default: '#a87a4e', presets: ['#a87a4e'] },
      marking: { label: 'Ears',  default: '#e9a9b4', presets: ['#e9a9b4'] },
      belly:   { label: 'Chest', default: '#f3e5cf', presets: ['#f3e5cf'] },
      eyes:    { label: 'Eyes',  default: '#3b2418', presets: ['#3b2418'] }
    },
    build: {
      male:   { scale: 1.0, legH: 25, legW: 13, legGap: 9, torsoH: 38, shoulderW: 42, waistW: 38, hipW: 42, armW: 11, armLen: 28, headRX: 30, headRY: 27, shadowW: 34 },
      female: { scale: 0.97, legH: 25, legW: 12, legGap: 8.5, torsoH: 38, shoulderW: 40, waistW: 34, hipW: 40, armW: 11, armLen: 28, headRX: 29, headRY: 26, shadowW: 33 }
    },
    draw: {
      back: function (c) { var b = c.b, x = -b.hipW / 2; g.ell(c.ctx, x - 6, c.hipY - 6 + Math.sin(c.t * 3) * 1.5, 11, 11, c.colors.belly, 2.4); },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look, s, tw = Math.sin(c.t * 1.7) * 0.06;
        for (s = -1; s <= 1; s += 2) {                          // tall ears, one slightly flopping
          g.ell(ctx, s * hx * 0.5, -hy * 1.55, 9.5, 29, col.fur, 2.4, s * (0.12 + (s > 0 ? tw : 0)));
          g.ell(ctx, s * hx * 0.5, -hy * 1.5, 4.4, 21, col.marking, 0, s * (0.12 + (s > 0 ? tw : 0)));
        }
        g.ell(ctx, 0, 0, hx, hy, col.fur);
        g.ell(ctx, L * 0.7, hy * 0.38, hx * 0.5, hy * 0.42, col.belly, 2);
        g.ell(ctx, L * 0.8, hy * 0.2, 4, 3, '#d9738a', 1.4);
        ctx.beginPath(); ctx.moveTo(L * 0.8, hy * 0.26); ctx.lineTo(L * 0.8, hy * 0.42); ctx.moveTo(L * 0.8 - 7, hy * 0.5); ctx.quadraticCurveTo(L * 0.8, hy * 0.6, L * 0.8, hy * 0.42); ctx.quadraticCurveTo(L * 0.8, hy * 0.6, L * 0.8 + 7, hy * 0.5);
        ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.strokeStyle = KFW.INK; ctx.stroke();
        g.poly(ctx, [[L * 0.8 - 3, hy * 0.5], [L * 0.8 - 2, hy * 0.7], [L * 0.8, hy * 0.5]], '#fff', 1); g.poly(ctx, [[L * 0.8, hy * 0.5], [L * 0.8 + 2, hy * 0.7], [L * 0.8 + 3, hy * 0.5]], '#fff', 1);
        face.eye(c, -hx * 0.4 + L, -hy * 0.14, { rx: 5, ry: 6 }); face.eye(c, hx * 0.4 + L, -hy * 0.14, { rx: 5, ry: 6 });
        for (s = -1; s <= 1; s += 2) { ctx.beginPath(); ctx.moveTo(s * hx * 0.55 + L, -hy * 0.3); ctx.lineTo(s * hx * 0.72 + L, -hy * 0.42); ctx.lineWidth = 2.4; ctx.strokeStyle = KFW.INK; ctx.stroke(); }   // eyelashes
        g.ell(ctx, hx * 0.62, -hy * 0.98, 6, 4.4, '#d9473a', 1.6, 0.5); g.ell(ctx, hx * 0.78, -hy * 0.88, 5, 3.6, '#d9473a', 1.6, -0.4); g.ell(ctx, hx * 0.7, -hy * 0.93, 2.4, 2.4, '#f2c14e', 1);   // little red bow
      }
    }
  });
})();
