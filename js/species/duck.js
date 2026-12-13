/* DUCK - the shopkeeper. npcOnly: not offered in the character creator. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;
  KFW.registerSpecies({
    id: 'duck',
    name: 'Duck',
    npcOnly: true,
    blurb: 'Runs the village shop.',
    colorSlots: {
      fur:     { label: 'Feathers', default: '#fbfaf2', presets: ['#fbfaf2'] },
      marking: { label: 'Bill',     default: '#f2a226', presets: ['#f2a226'] },
      belly:   { label: 'Chest',    default: '#fffdf4', presets: ['#fffdf4'] },
      eyes:    { label: 'Eyes',     default: '#2b2024', presets: ['#2b2024'] }
    },
    build: {
      male:   { scale: 1.0, legH: 20, legW: 11, legGap: 9, torsoH: 38, shoulderW: 44, waistW: 46, hipW: 48, armW: 10, armLen: 25, headRX: 30, headRY: 26, shadowW: 38 },
      female: { scale: 1.0, legH: 20, legW: 11, legGap: 9, torsoH: 38, shoulderW: 44, waistW: 46, hipW: 48, armW: 10, armLen: 25, headRX: 30, headRY: 26, shadowW: 38 }
    },
    draw: {
      back: function (c) {
        var ctx = c.ctx, col = c.colors;
        // tail feathers
        g.poly(ctx, [[-c.b.hipW / 2 + 2, c.hipY - 6], [-c.b.hipW / 2 - 12, c.hipY - 16], [-c.b.hipW / 2 - 6, c.hipY + 2]], col.fur, 2.2);
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look;
        g.ell(ctx, 0, 0, hx, hy, col.fur);
        // head tuft
        g.poly(ctx, [[-4, -hy * 0.9], [2, -hy * 1.35], [8, -hy * 0.85]], col.fur, 2);
        face.eye(c, -hx * 0.36 + L, -hy * 0.14, { rx: 4.6, ry: 5.6 });
        face.eye(c, hx * 0.36 + L, -hy * 0.14, { rx: 4.6, ry: 5.6 });
        // flat bill
        ctx.beginPath();
        ctx.moveTo(L - 17, hy * 0.2); ctx.quadraticCurveTo(L, hy * 0.05, L + 17, hy * 0.2);
        ctx.quadraticCurveTo(L + 20, hy * 0.5, L, hy * 0.58); ctx.quadraticCurveTo(L - 20, hy * 0.5, L - 17, hy * 0.2);
        ctx.closePath(); g.paint(ctx, col.marking, 2.4);
        ctx.beginPath(); ctx.moveTo(L - 14, hy * 0.36); ctx.quadraticCurveTo(L, hy * 0.46, L + 14, hy * 0.36);
        ctx.lineWidth = 1.6; ctx.strokeStyle = KFW.INK; ctx.stroke();
      }
    }
  });
})();
