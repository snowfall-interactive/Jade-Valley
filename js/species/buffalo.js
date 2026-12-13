/* BUFFALO - the Tournament Champion (Shadow Fortress). NPC only. Huge, jet black, wide curved horns and a golden nose ring.
   Special states read from the drawing state (st): st.back = seen from behind (no face), st.attack.type === 'sharpen' = whetstone animation. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;
  KFW.registerSpecies({
    id: 'buffalo', name: 'Buffalo', npcOnly: true, blurb: 'Enormous, black as night and not in a good mood.',
    chestSlot: 'fur', limbSlot: 'fur',
    colorSlots: {
      fur:     { label: 'Fur',    default: '#17161b', presets: ['#17161b'] },
      marking: { label: 'Horns',  default: '#2a2630', presets: ['#2a2630'] },
      belly:   { label: 'Muzzle', default: '#2b2830', presets: ['#2b2830'] },
      eyes:    { label: 'Eyes',   default: '#e8332a', presets: ['#e8332a'] }
    },
    build: {
      male:   { scale: 1.2, legH: 24, legW: 19, legGap: 12, torsoH: 46, shoulderW: 72, waistW: 58, hipW: 56, armW: 19, armLen: 34, headRX: 36, headRY: 29, shadowW: 50 },
      female: { scale: 1.2, legH: 24, legW: 19, legGap: 12, torsoH: 46, shoulderW: 72, waistW: 58, hipW: 56, armW: 19, armLen: 34, headRX: 36, headRY: 29, shadowW: 50 }
    },
    draw: {
      back: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, a = c.st.attack, sw = Math.sin(c.t * 2.4) * 3;
        g.limb(ctx, -b.hipW / 2, c.hipY - 6, -b.hipW / 2 - 13 - sw, c.hipY + 18, 6, col.fur, 2.2);                      // tail
        g.ell(ctx, -b.hipW / 2 - 14 - sw, c.hipY + 24, 7, 10, '#0c0b0f', 2);
        if (a && a.type === 'sharpen') {                                                                                // the sword rests across his lap: only the ends stick out behind his arms
          var y = c.hipY - 14 + (c.pose.sit ? 0 : 0), push = Math.sin(a.k * Math.PI * 6) * 6;
          ctx.save(); ctx.translate(0, y);
          g.poly(ctx, [[-86, -3], [60, -6], [92, 0], [60, 5], [-86, 4]], '#cfd6df', 2.4);                                // curved blade
          ctx.beginPath(); ctx.moveTo(-82, 0); ctx.lineTo(80, -2); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.stroke();
          g.poly(ctx, [[-96, -7], [-86, -7], [-86, 8], [-96, 8]], '#8a1f2c', 2);
          ctx.restore();
          ctx.save(); ctx.translate(push, 0); g.ell(ctx, 40 + push, y - 2, 11, 6, '#6d6a72', 2); ctx.restore();                // whetstone
        }
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look, s, back = c.st.back, mean = true;
        for (s = -1; s <= 1; s += 2) {                                                                                  // wide curved horns, sweeping out and up to a point
          ctx.beginPath(); ctx.moveTo(s * hx * 0.55, -hy * 0.55);
          ctx.bezierCurveTo(s * hx * 1.5, -hy * 0.35, s * hx * 1.95, -hy * 0.7, s * hx * 1.8, -hy * 1.75);
          ctx.lineCap = 'round'; ctx.lineWidth = 17; ctx.strokeStyle = KFW.INK; ctx.stroke();
          ctx.lineWidth = 11; ctx.strokeStyle = col.marking; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(s * hx * 1.77, -hy * 1.45); ctx.lineTo(s * hx * 1.8, -hy * 1.8);
          ctx.lineWidth = 6; ctx.strokeStyle = '#d9d2bd'; ctx.stroke();                                                 // pale horn tips
          g.ell(ctx, s * hx * 0.98, -hy * 0.08, 14, 7.5, col.fur, 2.4, s * 0.35);                                       // ears
        }
        g.ell(ctx, 0, 0, hx, hy, col.fur);
        g.poly(ctx, [[-hx * 0.5, -hy * 0.78], [0, -hy * 1.12], [hx * 0.5, -hy * 0.78]], '#0e0d11', 0);                // shaggy forelock
        if (back) { ctx.beginPath(); ctx.moveTo(0, -hy * 0.9); ctx.lineTo(0, hy * 0.5); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.stroke(); return; }
        g.ell(ctx, L * 0.7, hy * 0.45, hx * 0.66, hy * 0.52, col.belly, 2.4);                                           // broad muzzle
        g.ell(ctx, L * 0.7 - 8, hy * 0.38, 3, 3.6, KFW.INK, 0); g.ell(ctx, L * 0.7 + 8, hy * 0.38, 3, 3.6, KFW.INK, 0);
        ctx.beginPath(); ctx.arc(L * 0.7, hy * 0.58, 11, 0.05 * Math.PI, 0.95 * Math.PI);                                // GOLDEN NOSE RING
        ctx.lineWidth = 6.5; ctx.strokeStyle = KFW.INK; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#f2c14e'; ctx.stroke();
        ctx.beginPath(); ctx.arc(L * 0.7, hy * 0.58, 11, 0.2 * Math.PI, 0.5 * Math.PI); ctx.lineWidth = 1.6; ctx.strokeStyle = '#fff3b0'; ctx.stroke();
        face.eye(c, -hx * 0.42 + L, -hy * 0.16, { rx: 5.2, ry: 5 }); face.eye(c, hx * 0.42 + L, -hy * 0.16, { rx: 5.2, ry: 5 });
        for (s = -1; s <= 1; s += 2) { ctx.beginPath(); ctx.moveTo(s * hx * 0.12 + L, -hy * 0.2); ctx.lineTo(s * hx * 0.7 + L, -hy * 0.5); ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.strokeStyle = '#0a090c'; ctx.stroke(); }   // angry brows
        ctx.beginPath(); ctx.moveTo(L * 0.7 - 15, hy * 0.78); ctx.quadraticCurveTo(L * 0.7, hy * 0.66, L * 0.7 + 15, hy * 0.78); ctx.lineWidth = 3; ctx.strokeStyle = KFW.INK; ctx.stroke();   // scowl
        ctx.beginPath(); ctx.moveTo(-hx * 0.2 + L, -hy * 0.62); ctx.lineTo(-hx * 0.02 + L, -hy * 0.05); ctx.lineWidth = 2.4; ctx.strokeStyle = '#a02a22'; ctx.stroke();                          // scar
      },
      front: function (c) {
        var a = c.st.attack, ctx = c.ctx;
        if (a && a.type === 'sharpen') {                                                                                // sparks fly off the blade
          var y = c.hipY - 22;
          for (var i = 0; i < 6; i++) { var ph = (c.t * 3.4 + i * 0.37) % 1, sx = 36 + Math.sin(i * 2.7) * 22 + ph * 8, sy = y - ph * 26 + ph * ph * 16;
            ctx.globalAlpha = 1 - ph; g.ell(ctx, sx, sy, 2.2, 2.2, i % 2 ? '#ffd34d' : '#fff3b0', 0); } ctx.globalAlpha = 1;
        }
      }
    }
  });
})();
