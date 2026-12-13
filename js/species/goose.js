/* GOOSE - bank teller. npcOnly: not offered in the character creator. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;
  KFW.registerSpecies({
    id: 'goose',
    name: 'Gray Goose',
    npcOnly: true,
    blurb: 'Counts coins all day.',
    colorSlots: {
      fur:     { label: 'Feathers', default: '#9ea4ad', presets: ['#9ea4ad'] },
      marking: { label: 'Bill',     default: '#f2a226', presets: ['#f2a226'] },
      belly:   { label: 'Chest',    default: '#d9dce1', presets: ['#d9dce1'] },
      eyes:    { label: 'Eyes',     default: '#2b2024', presets: ['#2b2024'] }
    },
    build: {
      male:   { scale: 1.0, legH: 20, legW: 10, legGap: 9, torsoH: 38, shoulderW: 42, waistW: 44, hipW: 46, armW: 9, armLen: 25, headRX: 25, headRY: 30, shadowW: 38 },
      female: { scale: 1.0, legH: 20, legW: 10, legGap: 9, torsoH: 38, shoulderW: 42, waistW: 44, hipW: 46, armW: 9, armLen: 25, headRX: 25, headRY: 30, shadowW: 38 }
    },
    draw: {
      back: function (c) {
        var ctx = c.ctx, col = c.colors;
        g.poly(ctx, [[-c.b.hipW / 2 + 2, c.hipY - 6], [-c.b.hipW / 2 - 13, c.hipY - 14], [-c.b.hipW / 2 - 7, c.hipY + 3]], col.fur, 2.2);
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look;
        g.ell(ctx, 0, 0, hx, hy, col.fur);
        g.ell(ctx, -2, hy * 0.45, hx * 0.8, hy * 0.5, col.belly, 0);                  // pale cheeks
        // white forehead stripe + dark cap
        g.poly(ctx, [[-6, -hy * 0.95], [0, -hy * 1.3], [7, -hy * 0.9]], '#6f7680', 2);
        face.eye(c, -hx * 0.38 + L, -hy * 0.16, { rx: 4.2, ry: 5.2 });
        face.eye(c, hx * 0.38 + L, -hy * 0.16, { rx: 4.2, ry: 5.2 });
        // dark stripe through the eye (grey goose look)
        ctx.beginPath(); ctx.moveTo(-hx * 0.8 + L, -hy * 0.34); ctx.lineTo(-hx * 0.15 + L, -hy * 0.32); ctx.moveTo(hx * 0.15 + L, -hy * 0.32); ctx.lineTo(hx * 0.8 + L, -hy * 0.34);
        ctx.lineWidth = 2; ctx.strokeStyle = '#4b5058'; ctx.stroke();
        // wedge bill with a dark knob at the base
        ctx.beginPath();
        ctx.moveTo(L - 15, hy * 0.18); ctx.quadraticCurveTo(L, hy * 0.02, L + 15, hy * 0.18);
        ctx.lineTo(L + 9, hy * 0.62); ctx.quadraticCurveTo(L, hy * 0.7, L - 9, hy * 0.62); ctx.closePath(); g.paint(ctx, col.marking, 2.4);
        g.ell(ctx, L, hy * 0.16, 7, 3.2, '#3a3a40', 1.4);
        ctx.beginPath(); ctx.moveTo(L - 8, hy * 0.42); ctx.quadraticCurveTo(L, hy * 0.5, L + 8, hy * 0.42); ctx.lineWidth = 1.5; ctx.strokeStyle = KFW.INK; ctx.stroke();
      }
    }
  });
})();
