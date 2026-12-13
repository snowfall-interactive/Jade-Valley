/* ==========================================================
   JADE VALLEY - the giant toad: drawing + animation (code-drawn, no images)
   KFW.Frog.draw(ctx, x, y, f)   x,y = where it sits (bottom centre).  f = animation state:
     t        running time (seconds)         facing   1 = looks right, -1 = left
     hop      0..1 while hopping             croak    0..1 throat sac inflation
     hand     0..1 hand slap swing           foot     0..1 hind-leg stomp
     tongue   0..1 length of the tongue      tx, ty   world point the tongue shoots at (relative to x,y)
     windup   0..1 tongue wind-up (mouth open, glowing)
     hurt     0..1 white flash               dead     0..1 flip over + fade
     sub      true = sitting in the lake (lower half hidden, ripples)
   ========================================================== */
(function () {
  var KFW = window.KFW, g = KFW.g, Frog = KFW.Frog = {};
  var BODY = '#3f7d3a', BODY_D = '#2a5a2a', BELLY = '#c9d98a', SPOT = '#2b4a24', GOLD = '#e8c23a';

  Frog.draw = function (c, x, y, f) {
    var t = f.t || 0, face = f.facing || 1, breathe = Math.sin(t * 2.2) * 2.2, hopY = f.hop ? -Math.sin(f.hop * Math.PI) * 46 : 0;
    var dead = f.dead || 0, S = 1.9;
    c.save(); c.translate(x, y);
    if (f.sub) {                                         // sitting in the lake: ripples + hide the bottom
      c.save(); c.scale(1, 0.34); g.ell(c, 0, 0, 120, 120, 'rgba(255,255,255,0.18)', 0); c.restore();
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2.4;
      [0, 1].forEach(function (i) { var r = 80 + ((t * 18 + i * 22) % 44); c.globalAlpha = 1 - (r - 80) / 44; c.beginPath(); c.ellipse(0, 6, r, r * 0.3, 0, 0, 6.3); c.stroke(); }); c.globalAlpha = 1;
      c.beginPath(); c.rect(-200, -300, 400, 300 - 22); c.clip();
    } else {
      c.save(); c.scale(1, 0.28); g.ell(c, 0, 0, 96 * (1 - (f.hop ? Math.sin(f.hop * Math.PI) * 0.25 : 0)), 96, 'rgba(20,30,15,0.34)', 0); c.restore();
    }
    c.translate(0, hopY);
    c.globalAlpha = 1 - dead * 0.85;
    c.save();
    c.scale(face * S, S);
    if (dead) { c.rotate(dead * Math.PI * 0.9 * 1); c.translate(0, dead * 6); }
    var squash = f.foot ? 1 - Math.sin(f.foot * Math.PI) * 0.12 : 1, ycrouch = f.windup ? f.windup * 5 : 0;

    // hind legs (big folded thighs + webbed feet); the stomp kicks one forward
    var kick = f.foot ? Math.sin(f.foot * Math.PI) : 0;
    [[-30, 0], [26, 1]].forEach(function (L, i) {
      var lx = L[0] + (i ? kick * 34 : 0), ly = -2 - (i ? kick * 12 : 0);
      c.beginPath(); c.ellipse(lx, -22, 22, 17, i ? -0.3 : 0.3, 0, 6.3); g.paint(c, BODY, 2.6);
      c.beginPath(); c.ellipse(lx + (i ? 8 : -8), -8 - (i ? kick * 6 : 0), 15, 7, 0, 0, 6.3); g.paint(c, BODY_D, 2.2);
      [-12, 0, 12].forEach(function (o) { c.beginPath(); c.ellipse(lx + (i ? 24 : -4) + o * 0.4 + (i ? kick * 14 : 0), ly, 9, 5, 0, 0, 6.3); g.paint(c, '#4f9548', 1.8); });
    });
    // body
    c.beginPath(); c.ellipse(0, -48 + breathe * 0.3 + ycrouch, 54, 40 * squash + breathe * 0.4, 0, 0, 6.3); g.paint(c, BODY, 3);
    c.beginPath(); c.ellipse(4, -38 + ycrouch, 36, 24, 0, 0, 6.3); g.paint(c, BELLY, 0);
    [[-28, -58, 8], [-10, -72, 6], [22, -66, 9], [34, -50, 6], [-36, -42, 6], [8, -80, 5]].forEach(function (s) { g.ell(c, s[0], s[1] + ycrouch, s[2], s[2] * 0.72, SPOT, 0); });
    // front arms: one rests, one swings for the slap
    var sw = f.hand ? Math.sin(f.hand * Math.PI) : 0;
    c.beginPath(); c.moveTo(-26, -40); c.quadraticCurveTo(-46, -22, -44, -4); c.lineWidth = 15; c.lineCap = 'round'; c.strokeStyle = KFW.INK; c.stroke();
    c.lineWidth = 10.6; c.strokeStyle = BODY; c.stroke();
    [-14, -4, 6].forEach(function (o) { g.ell(c, -44 + o * 0.6, -2, 5, 4, '#4f9548', 1.6); });
    var ax = 24 + sw * 56, ay = -38 + sw * 6 - (f.hand ? Math.sin(f.hand * 3.14) * 10 : 0);
    c.beginPath(); c.moveTo(22, -42); c.quadraticCurveTo(ax + 14, ay - 20, ax + 10, ay + 8); c.lineWidth = 15; c.strokeStyle = KFW.INK; c.stroke();
    c.lineWidth = 10.6; c.strokeStyle = BODY; c.stroke();
    [-8, 0, 8].forEach(function (o) { g.ell(c, ax + 10 + o * 0.5, ay + 10 + Math.abs(o) * 0.2, 6.2, 5, '#4f9548', 1.8); });
    // head (merged with the body): wide mouth, bulging eyes, throat sac
    var hy = -78 + ycrouch + breathe * 0.5, mouth = f.windup ? f.windup * 11 : (f.tongue ? 11 : 0) + (f.croak ? f.croak * 6 : 0);
    c.beginPath(); c.ellipse(12, hy, 44, 26, 0, 0, 6.3); g.paint(c, BODY, 3);
    var sac = f.croak ? f.croak : 0.15 + Math.sin(t * 2.2) * 0.1;
    c.beginPath(); c.ellipse(20, hy + 22, 18 + sac * 12, 10 + sac * 14, 0, 0, 6.3); g.paint(c, '#d9e8a0', 2);
    if (mouth > 0) {                                                                     // open mouth
      c.beginPath(); c.ellipse(26, hy + 10, 30, mouth * 0.9 + 3, 0, 0, 6.3); g.paint(c, '#8f2a3a', 2.4);
      if (f.windup) { g.ell(c, 36, hy + 10, 12 * f.windup, 5 * f.windup, 'rgba(255,170,190,0.9)', 0); }
    } else { c.beginPath(); c.moveTo(-8, hy + 10); c.quadraticCurveTo(24, hy + 20, 54, hy + 8); c.lineWidth = 2.8; c.strokeStyle = KFW.INK; c.stroke(); }
    [-8, 28].forEach(function (ex, i) {                                                  // eyes on top
      var blink = Math.sin(t * 0.9 + i) > 0.985 ? 0.15 : 1;
      c.beginPath(); c.ellipse(ex + 2, hy - 20, 15, 14, 0, 0, 6.3); g.paint(c, BODY, 2.8);
      c.beginPath(); c.ellipse(ex + 4, hy - 20, 10, 11 * blink, 0, 0, 6.3); g.paint(c, GOLD, 1.8);
      if (blink > 0.5) { c.fillStyle = '#17171d'; c.beginPath(); c.ellipse(ex + 5, hy - 20, 3.2, 9, 0, 0, 6.3); c.fill(); }
    });
    g.ell(c, 48, hy - 4, 2, 1.6, '#1c3a22', 0); g.ell(c, 41, hy - 5, 2, 1.6, '#1c3a22', 0);                // nostrils
    if (f.hurt > 0) { c.globalAlpha = f.hurt * 0.55; c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, -52, 60, 52, 0, 0, 6.3); c.fill(); c.globalAlpha = 1; }
    c.restore();

    // tongue (drawn in world orientation, from the mouth to the target)
    if (f.tongue > 0 && !dead) {
      var mx = 28 * S * face, my = (-78 + 10) * S + hopY, ex2 = (f.tx || 0), ey2 = (f.ty || 0);
      var len = f.tongue, px = mx + (ex2 - mx) * len, py = my + (ey2 - my) * len;
      c.beginPath(); c.moveTo(mx, my); c.lineTo(px, py); c.lineWidth = 15; c.lineCap = 'round'; c.strokeStyle = KFW.INK; c.stroke();
      c.lineWidth = 10; c.strokeStyle = '#e46a86'; c.stroke();
      g.ell(c, px, py, 11, 11, '#f08aa0', 2.4);
    }
    c.restore();
  };
  Frog.height = 190;
})();
