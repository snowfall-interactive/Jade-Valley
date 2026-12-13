/* TURTLE
   Real-life note: female turtles usually have broader, higher-domed shells
   (they carry eggs) while males have longer, thicker tails. The builds
   below use shellW (shell width) and tail (tail length) for that. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;

  KFW.registerSpecies({
    id: 'turtle',
    name: 'Turtle',
    blurb: 'Wise, steady, and hard to knock over.',
    colorSlots: {
      fur:     { label: 'Skin',    default: '#8fc27a', presets: ['#8fc27a', '#a8c06a', '#7fb8a8', '#c9b27a', '#9cb0d0'] },
      shell:   { label: 'Shell',   default: '#6b8f3d', presets: ['#6b8f3d', '#8a6a3a', '#3f7a6a', '#7a5a8a', '#5a6a8a'] },
      marking: { label: 'Scutes',  default: '#3f5e2a', presets: ['#3f5e2a', '#4a3322', '#1f4a45', '#4a2f5a', '#2f3a55'] },
      belly:   { label: 'Chest',   default: '#f0dfa8', presets: ['#f0dfa8', '#fff4d6', '#e8c9a0', '#d8ecd0'] },
      eyes:    { label: 'Eyes',    default: '#3a3320', presets: ['#3a3320', '#2c6e8f', '#8a4a22', '#4a7a3a', '#7a3a8a'] }
    },
    build: {
      male:   { scale: 1.0,  legH: 20, legW: 16, legGap: 10, torsoH: 38, shoulderW: 50, waistW: 50, hipW: 50, armW: 14,   armLen: 26, headRX: 29, headRY: 26, shellW: 60, tail: 16, shadowW: 40 },
      female: { scale: 1.04, legH: 20, legW: 14, legGap: 9.5, torsoH: 38, shoulderW: 46, waistW: 46, hipW: 48, armW: 12.5, armLen: 25, headRX: 28, headRY: 25, shellW: 74, tail: 7,  shadowW: 42 }
    },
    draw: {
      back: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, i;
        // tail
        var tx = -b.hipW / 2;
        g.poly(ctx, [[tx + 4, c.hipY - 8], [tx - b.tail, c.hipY + 3], [tx + 4, c.hipY + 5]], col.fur, 2.4);
        // shell dome behind the body
        var cy = c.hipY - b.torsoH * 0.5, rx = b.shellW / 2 + 15, ry = b.torsoH * 0.62 + 21;
        g.ell(ctx, 0, cy, rx, ry, col.shell, 2.8);
        g.ell(ctx, 0, cy, rx - 5, ry - 5, KFW.alpha(col.marking, 0.35), 0);
        ctx.strokeStyle = col.marking; ctx.lineWidth = 2.2;
        // scutes: hexagon plates radiating around the rim
        for (i = 0; i < 6; i++) {
          var a = -Math.PI / 2 + (i - 2.5) * 0.62;
          var px = Math.cos(a) * (rx - 8), py = cy + Math.sin(a) * (ry - 8);
          ctx.beginPath(); ctx.moveTo(Math.cos(a) * (rx * 0.55), cy + Math.sin(a) * (ry * 0.55)); ctx.lineTo(px, py); ctx.stroke();
          g.ell(ctx, Math.cos(a) * (rx * 0.82), cy + Math.sin(a) * (ry * 0.82), 6, 5, KFW.alpha(col.marking, 0.5), 0, a);
        }
        // light highlight
        ctx.beginPath(); ctx.ellipse(-rx * 0.4, cy - ry * 0.45, rx * 0.22, ry * 0.12, -0.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fill();
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look, s;
        g.ell(ctx, 0, hy * 0.85, hx * 0.5, 11, col.fur);                 // neck
        g.ell(ctx, 0, 0, hx, hy, col.fur);                                // head
        g.ell(ctx, L * 0.9, hy * 0.38, hx * 0.52, hy * 0.38, col.fur, 2.4); // snout
        g.ell(ctx, L * 0.9, hy * 0.38, hx * 0.52 - 1, hy * 0.38 - 1, col.fur, 0);
        // forehead spots
        for (s = -1; s <= 1; s += 2) g.ell(ctx, s * hx * 0.28 + L * 0.5, -hy * 0.62, 3.5, 2.6, KFW.alpha(col.marking, 0.5), 0);
        g.ell(ctx, L * 0.5, -hy * 0.78, 3, 2.4, KFW.alpha(col.marking, 0.5), 0);
        // sleepy wise eyes
        for (s = -1; s <= 1; s += 2) {
          var ex = s * hx * 0.38 + L, ey = -hy * 0.1;
          face.eye(c, ex, ey, { rx: 5.2, ry: 6.4 });
          if (!c.blink) {
            ctx.beginPath(); ctx.ellipse(ex, ey, 5.8, 7, 0, Math.PI, Math.PI * 2); ctx.lineTo(ex + 5.8, ey - 2); ctx.lineTo(ex - 5.8, ey - 2); ctx.closePath();
            ctx.fillStyle = col.fur; ctx.fill();
            ctx.beginPath(); ctx.moveTo(ex - 6, ey - 2); ctx.lineTo(ex + 6, ey - 2);
            ctx.lineWidth = 2.4; ctx.strokeStyle = KFW.INK; ctx.stroke();
          }
          ctx.beginPath(); ctx.moveTo(ex - 6, ey - 11); ctx.quadraticCurveTo(ex, ey - 15 + s * -1, ex + 6, ey - 10);
          ctx.lineWidth = 2; ctx.strokeStyle = KFW.INK; ctx.stroke();
        }
        g.ell(ctx, L + 0.9 - 3, hy * 0.3, 1.5, 1.2, KFW.INK, 0);
        g.ell(ctx, L + 0.9 + 3, hy * 0.3, 1.5, 1.2, KFW.INK, 0);
        face.smile(c, L + 0.9, hy * 0.5, 8, 5);
        face.blush(c, -hx * 0.7 + L * 0.5, hy * 0.28, 5);
        face.blush(c, hx * 0.7 + L * 0.5, hy * 0.28, 5);
      }
    }
  });
})();
