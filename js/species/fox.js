/* FOX - Shufu the fisherman. npcOnly: not offered in the character creator. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;
  KFW.registerSpecies({
    id: 'fox',
    name: 'Red Fox',
    npcOnly: true,
    blurb: 'Clever, quick and a little grumpy.',
    colorSlots: {
      fur:     { label: 'Fur',    default: '#d9602a', presets: ['#d9602a'] },
      marking: { label: 'Socks',  default: '#2b1b16', presets: ['#2b1b16'] },
      belly:   { label: 'Cheeks', default: '#fff4e6', presets: ['#fff4e6'] },
      eyes:    { label: 'Eyes',   default: '#d9a21b', presets: ['#d9a21b'] }
    },
    build: {
      male:   { scale: 1.0, legH: 24, legW: 12.5, legGap: 9, torsoH: 40, shoulderW: 46, waistW: 38, hipW: 42, armW: 11.5, armLen: 28, headRX: 30, headRY: 25, shadowW: 34 },
      female: { scale: 0.96, legH: 24, legW: 11.5, legGap: 8.5, torsoH: 39, shoulderW: 42, waistW: 35, hipW: 39, armW: 10.5, armLen: 27, headRX: 29, headRY: 24, shadowW: 32 }
    },
    draw: {
      back: function (c) {                                   // big bushy tail, white tip
        var b = c.b, col = c.colors, x = -b.hipW / 2, sway = Math.sin(c.t * 2.2) * 6 + (c.moving ? Math.sin(c.phase) * 4 : 0);
        g.tail(c.ctx, [x + 2, c.hipY - 2], [x - 36, c.hipY + 6], [x - 34, c.hipY - 40], [x - 12 + sway, c.hipY - 62], b.legW + 5, 11, col.fur, '#fff4e6');
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look, s;
        for (s = -1; s <= 1; s += 2) {
          g.poly(ctx, [[s * hx * 0.25, -hy * 0.8], [s * hx * 0.66, -hy * 1.7], [s * hx * 1.0, -hy * 0.55]], col.fur, 2.4);
          g.poly(ctx, [[s * hx * 0.46, -hy * 0.85], [s * hx * 0.66, -hy * 1.38], [s * hx * 0.84, -hy * 0.66]], col.marking, 0);
        }
        g.ell(ctx, 0, 0, hx, hy, col.fur);
        g.poly(ctx, [[-hx * 1.0, hy * 0.1], [-hx * 0.2, hy * 0.5], [-hx * 0.55, hy * 0.92]], col.belly, 0);       // white cheek ruffs
        g.poly(ctx, [[hx * 1.0, hy * 0.1], [hx * 0.2, hy * 0.5], [hx * 0.55, hy * 0.92]], col.belly, 0);
        g.ell(ctx, L * 0.7, hy * 0.42, hx * 0.5, hy * 0.42, col.belly, 1.6);
        face.eye(c, -hx * 0.4 + L, -hy * 0.1, { rx: 5, ry: 5.8 });
        face.eye(c, hx * 0.4 + L, -hy * 0.1, { rx: 5, ry: 5.8 });
        ctx.beginPath(); ctx.moveTo(-hx * 0.62 + L, -hy * 0.38); ctx.lineTo(-hx * 0.16 + L, -hy * 0.26); ctx.moveTo(hx * 0.62 + L, -hy * 0.38); ctx.lineTo(hx * 0.16 + L, -hy * 0.26);
        ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.strokeStyle = KFW.INK; ctx.stroke();                          // permanently annoyed brows
        g.ell(ctx, L * 0.8, hy * 0.26, 5, 3.6, '#1c1c22', 1.3);
        ctx.beginPath(); ctx.moveTo(L * 0.8 - 9, hy * 0.56); ctx.quadraticCurveTo(L * 0.8, hy * 0.5, L * 0.8 + 9, hy * 0.56);
        ctx.lineWidth = 2; ctx.stroke();
      }
    }
  });
})();
