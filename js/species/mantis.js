/* MANTIS
   Real-life note: this one flips the usual pattern. Female praying mantises
   are LARGER and heavier than males (bigger abdomen), while males are
   slender with lighter bodies. The builds below follow that. */
(function () {
  var KFW = window.KFW, g = KFW.g, face = KFW.face;

  KFW.registerSpecies({
    id: 'mantis',
    name: 'Mantis',
    blurb: 'Precise, patient, and very sharp.',
    colorSlots: {
      fur:     { label: 'Body',   default: '#7cc242', presets: ['#7cc242', '#a8d65a', '#c9a35a', '#e08ab0', '#5fb8a0', '#d9d4c0'] },
      marking: { label: 'Spikes', default: '#3e7d25', presets: ['#3e7d25', '#6b4a22', '#8a2f55', '#2b6b5a', '#5a5a64'] },
      belly:   { label: 'Wings',  default: '#d9f08c', presets: ['#d9f08c', '#fff4c2', '#ffd6e8', '#c8f0f0', '#ffffff'] },
      eyes:    { label: 'Eyes',   default: '#f2c14e', presets: ['#f2c14e', '#e8663a', '#6bb8e8', '#7ed36b', '#d98cf0'] }
    },
    build: {
      male:   { scale: 1.0,  legH: 28, legW: 8,   legGap: 8, torsoH: 38, shoulderW: 36, waistW: 29, hipW: 30, armW: 7,   armLen: 24, headRX: 28, headRY: 24, abdomen: 12, shadowW: 32 },
      female: { scale: 1.07, legH: 28, legW: 9.5, legGap: 9, torsoH: 40, shoulderW: 40, waistW: 36, hipW: 38, armW: 8.5, armLen: 25, headRX: 29, headRY: 25, abdomen: 25, shadowW: 38 }
    },
    draw: {
      back: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, s, i;
        // abdomen (bigger on females)
        var ax = -b.hipW / 2 - 6, ay = c.hipY - 6, r = b.abdomen;
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(-0.55);
        g.ell(ctx, 0, 0, r * 1.5 + 10, r * 0.75 + 8, col.fur, 2.6);
        ctx.strokeStyle = col.marking; ctx.lineWidth = 2; ctx.lineCap = 'round';
        for (i = -2; i <= 2; i++) {
          ctx.beginPath(); ctx.ellipse(i * (r * 0.5 + 3), 0, 3, r * 0.6 + 6, 0, -1.2, 1.2); ctx.stroke();
        }
        ctx.restore();
        // wings
        var flap = c.moving ? Math.sin(c.t * 26) * 0.07 : Math.sin(c.t * 1.5) * 0.02;
        for (s = -1; s <= 1; s += 2) {
          ctx.save(); ctx.translate(s * 7, c.shoulderY + 14); ctx.rotate(s * (0.5 + flap));
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 16, -26, s * 4, -58); ctx.quadraticCurveTo(-s * 12, -30, 0, 0);
          ctx.fillStyle = KFW.alpha(col.belly, 0.72); ctx.fill();
          ctx.lineWidth = 2.2; ctx.strokeStyle = KFW.INK; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(s * 1, -48);
          ctx.lineWidth = 1.2; ctx.strokeStyle = KFW.alpha(col.marking, 0.7); ctx.stroke();
          ctx.restore();
        }
      },
      arms: function (c) {
        // folded scythe arms
        var ctx = c.ctx, b = c.b, col = c.colors, s;
        var et = c.st.emoteT || 0, e = c.st.emote;
        for (s = -1; s <= 1; s += 2) {
          var sx = s * (b.shoulderW / 2 - 3), sy = c.shoulderY + 11;
          var ex = sx + s * 9, ey = sy - 14 + Math.sin(c.t * 2 + s) * 1;
          var hx2 = s * 5 + (c.moving ? s * c.walk * 3 : 0), hy2 = sy + 9;
          if (e === 'wave' && s > 0) { ex = sx + 12; ey = sy - 10; hx2 = sx + 16; hy2 = sy - 36 + Math.sin(et * 11) * 6; }
          if (e === 'kungfu') { var ph = Math.floor(et * 3) % 2; var ext = (ph === (s > 0 ? 1 : 0)); ex = sx + s * 12; ey = sy - 4; hx2 = sx + s * (ext ? 38 : 22); hy2 = sy + (ext ? -4 : 6); }
          g.limb(ctx, sx, sy, ex, ey, b.armW, col.fur);
          g.limb(ctx, ex, ey, hx2, hy2, b.armW * 1.25, col.fur);
          // saw-tooth spikes on the forearm
          var dx = hx2 - ex, dy = hy2 - ey, len = Math.sqrt(dx * dx + dy * dy) || 1;
          var nx = -dy / len * -s, ny = dx / len * -s;
          for (var k = 0.2; k < 0.9; k += 0.2) {
            var px = ex + dx * k, py = ey + dy * k;
            g.poly(ctx, [[px - dx / len * 3, py - dy / len * 3], [px + nx * 8, py + ny * 8], [px + dx / len * 3, py + dy / len * 3]], col.marking, 1.4);
          }
          g.poly(ctx, [[hx2 - 4, hy2 - 3], [hx2 + s * 3, hy2 + 9], [hx2 + 4, hy2 - 3]], col.marking, 1.8);
          if (c.eq.body) g.ell(ctx, sx, sy - 2, b.armW * 0.7, b.armW * 0.6, c.eq.body.main, 2.2);
          if (s > 0) c.hand = { x: hx2, y: hy2 + 2, a: 0.5 };
        }
      },
      head: function (c) {
        var ctx = c.ctx, b = c.b, col = c.colors, hx = b.headRX, hy = b.headRY, L = c.look, s;
        var sway = Math.sin(c.t * 2.4) * 3;
        // antennae
        for (s = -1; s <= 1; s += 2) {
          ctx.beginPath(); ctx.moveTo(s * 6, -hy * 0.8);
          ctx.quadraticCurveTo(s * hx * 0.5, -hy * 1.7, s * hx * 0.95 + sway * s, -hy * 1.75);
          ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.strokeStyle = KFW.INK; ctx.stroke();
          g.ell(ctx, s * hx * 0.95 + sway * s, -hy * 1.75, 3, 3, col.marking, 1.8);
        }
        // heart / inverted-triangle head
        ctx.beginPath();
        ctx.moveTo(-hx * 1.0, -hy * 0.55); ctx.quadraticCurveTo(0, -hy * 1.3, hx * 1.0, -hy * 0.55);
        ctx.quadraticCurveTo(hx * 0.9, hy * 0.4, 0, hy * 1.0); ctx.quadraticCurveTo(-hx * 0.9, hy * 0.4, -hx * 1.0, -hy * 0.55);
        ctx.closePath(); g.paint(ctx, col.fur, 2.6);
        // pale forehead ocelli
        g.ell(ctx, L * 0.5, -hy * 0.72, 3, 2.4, col.belly, 1.2);
        // big compound eyes
        for (s = -1; s <= 1; s += 2) {
          var ex = s * hx * 0.55 + L, ey = -hy * 0.2;
          if (c.blink) {
            ctx.beginPath(); ctx.moveTo(ex - 9, ey + 2); ctx.quadraticCurveTo(ex, ey + 8, ex + 9, ey + 2);
            ctx.lineWidth = 3; ctx.strokeStyle = KFW.INK; ctx.stroke();
          } else {
            g.ell(ctx, ex, ey, hx * 0.3, hy * 0.46, col.eyes, 2.4, s * 0.3);
            g.ell(ctx, ex + L * 0.4, ey + 2, hx * 0.15, hy * 0.28, KFW.INK, 0, s * 0.3);
            g.ell(ctx, ex - 3, ey - 5, 2.4, 3.2, '#fff', 0);
          }
        }
        // mouth
        ctx.beginPath(); ctx.moveTo(L - 6, hy * 0.5); ctx.quadraticCurveTo(L, hy * 0.7, L + 6, hy * 0.5);
        ctx.lineWidth = 2.2; ctx.strokeStyle = KFW.INK; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(L - 3, hy * 0.62); ctx.lineTo(L - 4, hy * 0.82); ctx.moveTo(L + 3, hy * 0.62); ctx.lineTo(L + 4, hy * 0.82);
        ctx.lineWidth = 1.6; ctx.stroke();
        face.blush(c, -hx * 0.45 + L * 0.5, hy * 0.38, 4.5);
        face.blush(c, hx * 0.45 + L * 0.5, hy * 0.38, 4.5);
      }
    }
  });
})();
