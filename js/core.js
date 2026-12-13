/* ==========================================================
   JADE VALLEY - core helpers
   Species registry, colour utilities, cartoon drawing helpers.
   Loaded first. Everything lives on the global KFW object.
   ========================================================== */
(function () {
  var KFW = window.KFW = window.KFW || {};
  KFW.species = {};
  KFW.speciesOrder = [];
  KFW.INK = '#2a1a16';           // outline colour used for the whole cartoon style

  /* ---------- species registry ---------- */
  KFW.registerSpecies = function (def) {
    if (!def || !def.id) { console.error('[Jade Valley] registerSpecies needs an id', def); return; }
    if (!def.build && !def.art) { console.error('[Jade Valley] species "' + def.id + '" needs either build{} (drawn in code) or art{} (images)'); return; }
    def.name = def.name || def.id;
    KFW.species[def.id] = def;
    // npcOnly species (like the shopkeeper duck) are not offered in the character creator
    if (!def.npcOnly && KFW.speciesOrder.indexOf(def.id) < 0) KFW.speciesOrder.push(def.id);
  };

  /* colour slots every drawn species gets for free (clothes) */
  KFW.COMMON_SLOTS = {
    outfit: { label: 'Outfit',  default: '#c8372d', presets: ['#c8372d', '#2f7d6b', '#e0a42c', '#3b5fa8', '#6b3f8c', '#2b2b33', '#e8e2d0', '#d9622b'] },
    trim:   { label: 'Trim',    default: '#f2c14e', presets: ['#f2c14e', '#fff4d6', '#d9d9d9', '#e8863a', '#7fd6c2', '#2b2b33'] },
    pants:  { label: 'Pants',   default: '#3a3347', presets: ['#3a3347', '#5a3b2a', '#23405c', '#2f4a36', '#6d6a60', '#7a2e2e'] },
    wraps:  { label: 'Hand Wraps', default: '#efe4c6', presets: ['#efe4c6', '#ffffff', '#c8372d', '#2b2b33', '#7a5a3a', '#3b5fa8'] },
    shoes:  { label: 'Shoes',   default: '#4a3a2a', presets: ['#4a3a2a', '#2b2b33', '#c8372d', '#e8e2d0', '#2f4a36', '#3b5fa8'] }
  };

  /* What a character wears when no explicit gear list is given (villagers, creator preview).
     Same shape as app.equip: one "look" per slot, or null for bare.
     Common (starter) gear always takes its colours from the player's colour choices. */
  KFW.defaultEquip = function (app, colors) {
    colors = colors || Object.assign({}, KFW.defaultColors(app.species), app.colors || {});
    var head = null, a = app.accessory;
    if (a === 'headband') head = { style: 'headband', main: colors.outfit, trim: colors.trim };
    else if (a === 'hat') head = { style: 'hat', main: '#e6c37a', trim: colors.trim };
    else if (a === 'mask') head = { style: 'mask', main: colors.outfit, trim: colors.trim };
    return {
      head: head,
      body: { style: 'tunic', main: colors.outfit, trim: colors.trim },
      hands: { style: 'wraps', main: colors.wraps, trim: colors.trim },
      legs: { style: 'pants', main: colors.pants, trim: colors.trim },
      feet: { style: 'shoes', main: colors.shoes, trim: colors.trim },
      weapon: null
    };
  };

  /* The sash is NOT a colour slot: its colour comes from the player's rank
     (white at rank 0). See js/ranks.js. */
  KFW.sashColor = function (rank) {
    var r = KFW.RANKS && KFW.RANKS[rank || 0];
    return r ? r.color : '#f4f4ee';
  };

  KFW.sashStripe = function (rank) { var r = KFW.RANKS && KFW.RANKS[rank || 0]; return r && r.stripe ? r.stripe : null; };

  KFW.ACCESSORIES = [
    { id: 'none',     label: 'None' },
    { id: 'headband', label: 'Headband' },
    { id: 'hat',      label: 'Bamboo Hat' },
    { id: 'mask',     label: 'Face Mask' }
  ];

  /* species slots first, then clothes slots. Image-based species have no colour slots. */
  KFW.getSlots = function (id) {
    var sp = KFW.species[id], out = {};
    if (!sp || sp.art) return out;
    var own = sp.colorSlots || {};
    Object.keys(own).forEach(function (k) { out[k] = own[k]; });
    Object.keys(KFW.COMMON_SLOTS).forEach(function (k) { if (!out[k]) out[k] = KFW.COMMON_SLOTS[k]; });
    return out;
  };

  KFW.defaultColors = function (id) {
    var slots = KFW.getSlots(id), out = {};
    Object.keys(slots).forEach(function (k) { out[k] = slots[k].default; });
    return out;
  };

  KFW.makeAppearance = function (speciesId, gender) {
    return { name: 'Hero', species: speciesId, gender: gender || 'male', colors: KFW.defaultColors(speciesId), accessory: 'none' };
  };

  var NAME_A = ['Jade', 'Bamboo', 'Iron', 'Silent', 'Swift', 'Golden', 'Misty', 'Thunder', 'Lotus', 'Crimson', 'Moon', 'Storm'];
  var NAME_B = ['Fist', 'Paw', 'Crane', 'Blossom', 'Monk', 'Dragon', 'Wind', 'Shadow', 'Pearl', 'Blade', 'River', 'Spark'];
  KFW.randomName = function () {
    return NAME_A[Math.floor(Math.random() * NAME_A.length)] + NAME_B[Math.floor(Math.random() * NAME_B.length)];
  };

  KFW.randomAppearance = function (speciesId) {
    var id = speciesId || KFW.speciesOrder[Math.floor(Math.random() * KFW.speciesOrder.length)];
    var app = KFW.makeAppearance(id, Math.random() < 0.5 ? 'male' : 'female');
    var slots = KFW.getSlots(id);
    ['outfit', 'trim', 'pants', 'wraps', 'shoes'].forEach(function (k) {
      if (slots[k]) app.colors[k] = slots[k].presets[Math.floor(Math.random() * slots[k].presets.length)];
    });
    app.accessory = KFW.ACCESSORIES[Math.floor(Math.random() * KFW.ACCESSORIES.length)].id;
    app.name = KFW.randomName();
    return app;
  };

  /* ---------- colour utilities ---------- */
  function hexToRgb(h) {
    h = String(h).replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    return '#' + [r, g, b].map(function (v) {
      return ('0' + Math.max(0, Math.min(255, Math.round(v))).toString(16)).slice(-2);
    }).join('');
  }
  /* amt -1..0 darkens, 0..1 lightens */
  KFW.shade = function (hex, amt) {
    var c = hexToRgb(hex);
    if (amt < 0) return rgbToHex(c[0] * (1 + amt), c[1] * (1 + amt), c[2] * (1 + amt));
    return rgbToHex(c[0] + (255 - c[0]) * amt, c[1] + (255 - c[1]) * amt, c[2] + (255 - c[2]) * amt);
  };
  KFW.mix = function (a, b, t) {
    var p = hexToRgb(a), q = hexToRgb(b);
    return rgbToHex(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t);
  };
  KFW.alpha = function (hex, a) {
    var c = hexToRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  };

  /* ---------- cartoon drawing helpers ---------- */
  var g = KFW.g = {};

  g.paint = function (ctx, fill, lw) {
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (lw === undefined) lw = 2.5;
    if (lw) {
      ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.strokeStyle = KFW.INK; ctx.stroke();
    }
  };

  g.ell = function (ctx, x, y, rx, ry, fill, lw, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot || 0, 0, Math.PI * 2);
    g.paint(ctx, fill, lw);
  };

  g.poly = function (ctx, pts, fill, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    g.paint(ctx, fill, lw);
  };

  /* thick rounded line with outline (arms, legs, antennae...) */
  g.limb = function (ctx, x1, y1, x2, y2, w, fill, lw) {
    if (lw === undefined) lw = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    if (lw) { ctx.lineWidth = w + lw * 2; ctx.strokeStyle = KFW.INK; ctx.stroke(); }
    ctx.lineWidth = w; ctx.strokeStyle = fill; ctx.stroke();
  };

  g.bezPoint = function (p0, p1, p2, p3, t) {
    var u = 1 - t;
    return [
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
    ];
  };

  /* tapered tail / tentacle drawn as stamped circles along a bezier.
     stripe (optional colour) paints every 4th stamp for tiger-style bands */
  g.tail = function (ctx, p0, p1, p2, p3, w0, w1, fill, stripe) {
    var N = 30, i, t, p, r;
    for (i = 0; i <= N; i++) {
      t = i / N; p = g.bezPoint(p0, p1, p2, p3, t); r = (w0 + (w1 - w0) * t) / 2;
      ctx.beginPath(); ctx.arc(p[0], p[1], r + 2.4, 0, Math.PI * 2); ctx.fillStyle = KFW.INK; ctx.fill();
    }
    for (i = 0; i <= N; i++) {
      t = i / N; p = g.bezPoint(p0, p1, p2, p3, t); r = (w0 + (w1 - w0) * t) / 2;
      ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
      ctx.fillStyle = (stripe && (i % 6 === 4 || i % 6 === 5)) ? stripe : fill; ctx.fill();
    }
  };

  /* simple seeded random so the same name always gets the same wobble */
  g.hash = function (str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0) / 4294967295;
  };

  /* ---------- image cache (for image-based species) ---------- */
  var imgCache = {};
  KFW.loadImage = function (src) {
    if (!imgCache[src]) { var im = new Image(); im.src = src; imgCache[src] = im; }
    return imgCache[src];
  };
})();
