/* GORILLA - Shadow Fortress guards. NPC only. Huge shoulders, long arms, a heavy scowling brow. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;
  KFW.registerSpecies({
    id: 'gorilla', name: 'Gorilla', npcOnly: true, blurb: 'Huge, silent and always scowling.',
    colorSlots: {
      fur:     { label: 'Fur',   default: '#33333b', presets: ['#33333b'] },
      marking: { label: 'Crest', default: '#1f1f26', presets: ['#1f1f26'] },
      belly:   { label: 'Face',  default: '#5c4f4b', presets: ['#5c4f4b'] },
      eyes:    { label: 'Eyes',  default: '#e0452f', presets: ['#e0452f'] }
    },
    build: {
      male:   { scale: 1.2, legH: 22, legW: 18, legGap: 12, torsoH: 44, shoulderW: 74, waistW: 54, hipW: 52, armW: 19, armLen: 36, headRX: 31, headRY: 26, shadowW: 50 },
      female: { scale: 1.12, legH: 22, legW: 16, legGap: 11, torsoH: 42, shoulderW: 66, waistW: 48, hipW: 48, armW: 17, armLen: 34, headRX: 29, headRY: 25, shadowW: 46 }
    },
    draw: {
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look, s;
        g.poly(ctx, [[-hx * 0.55, -hy * 0.7], [0, -hy * 1.5], [hx * 0.55, -hy * 0.7]], col.marking, 2.4);      // sagittal crest
        for (s = -1; s <= 1; s += 2) g.ell(ctx, s * (hx + 1), 2, 8, 10, col.fur, 2.2);
        g.ell(ctx, 0, 0, hx, hy, col.fur);
        g.ell(ctx, L * 0.7, hy * 0.2, hx * 0.78, hy * 0.7, col.belly, 2.4);                                      // bare face
        g.ell(ctx, L * 0.8 - 6, hy * 0.2, 3.4, 2.4, KFW.INK, 0); g.ell(ctx, L * 0.8 + 6, hy * 0.2, 3.4, 2.4, KFW.INK, 0);
        face.eye(c, -hx * 0.34 + L, -hy * 0.08, { rx: 4.4, ry: 4 }); face.eye(c, hx * 0.34 + L, -hy * 0.08, { rx: 4.4, ry: 4 });
        for (s = -1; s <= 1; s += 2) { ctx.beginPath(); ctx.moveTo(s * hx * 0.12 + L, -hy * 0.18); ctx.lineTo(s * hx * 0.62 + L, -hy * 0.42); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = col.marking; ctx.stroke(); }   // angry brows
        ctx.beginPath(); ctx.moveTo(L - 11, hy * 0.58); ctx.quadraticCurveTo(L, hy * 0.4, L + 11, hy * 0.58); ctx.lineWidth = 3; ctx.strokeStyle = KFW.INK; ctx.stroke();                                // scowl
        g.poly(ctx, [[L - 7, hy * 0.5], [L - 5, hy * 0.66], [L - 3, hy * 0.49]], '#f4efe0', 1); g.poly(ctx, [[L + 3, hy * 0.49], [L + 5, hy * 0.66], [L + 7, hy * 0.5]], '#f4efe0', 1);              // tusks
        ctx.beginPath(); ctx.moveTo(-hx * 0.5 + L, -hy * 0.4); ctx.lineTo(-hx * 0.3 + L, -hy * 0.05); ctx.lineWidth = 2; ctx.strokeStyle = '#a02a22'; ctx.stroke();                                    // scar
      }
    }
  });
})();
