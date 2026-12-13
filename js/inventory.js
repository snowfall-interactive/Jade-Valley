/* ==========================================================
   JADE VALLEY - inventory: coins, bag, equipment, drag & drop, tooltips
   Saved in the account:  data.coins, data.inventory = { bag:[24], equip:{head..weapon}, uid }
   Other files use: KFW.Inventory.{begin, coins, addCoins, spend, give, canAdd, looks, tip, toast, onChange}
   ========================================================== */
(function () {
  var KFW = window.KFW, Items = KFW.Items, Inv = KFW.Inventory = {};
  var BAG_SIZE = 24, START_COINS = 10;
  var ALL_SLOTS = ['head', 'body', 'hands', 'legs', 'feet', 'weapon'];
  var app = null, listeners = [], drag = null;
  function $(id) { return document.getElementById(id); }

  /* ---------- data ---------- */
  function data() { return KFW.Account.data(); }
  function inv() { return data().inventory; }
  function save() { KFW.Account.save(); }
  function uid() { var i = inv(); i.uid = (i.uid || 0) + 1; return i.uid; }
  function mk(tpl, species, starter) { var it = Items.make(tpl, species); if (!it) return null; it.uid = uid(); if (starter) it.starter = true; return it; }

  function starterKit(species) {
    var e = { head: null, body: null, hands: null, legs: null, feet: null, weapon: null }, bag = [];
    e.body = mk('armor.body.common.tunic', species, true);
    e.hands = mk('armor.hands.common.wraps', species, true);
    e.legs = mk('armor.legs.common.pants', species, true);
    e.feet = mk('armor.feet.common.shoes', species, true);
    ['headband', 'hat', 'mask'].forEach(function (s) { bag.push(mk('armor.head.common.' + s, species, true)); });
    while (bag.length < BAG_SIZE) bag.push(null);
    return { bag: bag, equip: e, uid: inv().uid || 0 };
  }

  /* make sure the account has a valid inventory, and retarget starter gear if the player changed animal */
  Inv.begin = function (appearance) {
    app = appearance;
    var d = data();
    if (typeof d.coins !== 'number') d.coins = START_COINS;
    if (!d.inventory || !d.inventory.bag || !d.inventory.equip) { d.inventory = { uid: 0 }; d.inventory = starterKit(app.species); }
    var I = d.inventory;
    while (I.bag.length < BAG_SIZE) I.bag.push(null);
    I.bag.length = BAG_SIZE;
    // drop anything whose template no longer exists
    ALL_SLOTS.forEach(function (s) { if (I.equip[s] && !Items.def(I.equip[s])) I.equip[s] = null; });
    I.bag = I.bag.map(function (it) { return it && Items.def(it) ? it : null; });
    // starter gear follows the player's class; other class-locked gear that is worn goes back to the bag
    function retarget(it) { if (it && it.starter && Items.def(it).kind === 'armor') it.species = app.species; }
    ALL_SLOTS.forEach(function (s) { retarget(I.equip[s]); });
    I.bag.forEach(retarget);
    ALL_SLOTS.forEach(function (s) {
      var it = I.equip[s];
      if (it && !Items.canUse(it, app).ok) { var f = I.bag.indexOf(null); if (f >= 0) { I.bag[f] = it; I.equip[s] = null; } }
    });
    save();
    Inv.refreshLook();
    renderHud();
  };

  /* numbers the combat code needs for whatever is in the weapon slot (bare hands if empty) */
  Inv.combat = function () {
    var w = inv() && inv().equip.weapon;
    if (!w) { var F = Items.WEAPON_TYPE.fist; return { type: 'fist', atk: Items.BASE_ATK, spd: 0, sp: F.sp, range: F.range, ramp: 0 }; }
    var d = Items.def(w);
    return { type: d.wtype, atk: Items.BASE_ATK + d.atk, spd: d.spd, sp: d.sp, range: d.range, ramp: d.ramp || 0 };
  };

  Inv.coins = function () { return data().coins || 0; };
  Inv.addCoins = function (n) { data().coins = Math.max(0, Inv.coins() + n); renderHud(); save(); };
  Inv.spend = function (n) { if (Inv.coins() < n) return false; Inv.addCoins(-n); return true; };
  Inv.canAdd = function () { return inv().bag.indexOf(null) >= 0; };
  Inv.give = function (tpl, species) {
    var it = mk(tpl, species || (app && app.species)); if (!it) return null;
    var f = inv().bag.indexOf(null); if (f < 0) return null;
    inv().bag[f] = it; changed(); return it;
  };
  Inv.has = function (tpl) { return inv().bag.some(function (it) { return it && it.tpl === tpl; }); };
  Inv.removeTpl = function (tpl, n) {                       // takes up to n copies of an item out of the bag (quest items being stolen or handed over)
    var left = n || 1, b = inv().bag, got = 0;
    for (var i = 0; i < b.length && left > 0; i++) if (b[i] && b[i].tpl === tpl) { b[i] = null; left--; got++; }
    if (got) changed(); return got;
  };
  KFW.Account.giveItem = function (tpl, species) { return Inv.give(tpl, species); };
  KFW.Account.addCoins = function (n) { Inv.addCoins(n); };

  /* what the character wears, as drawing recipes (null = bare) */
  Inv.looks = function () {
    var out = {}, e = inv().equip;
    ALL_SLOTS.forEach(function (s) { out[s] = e[s] ? Items.look(e[s], app) : null; });
    return out;
  };
  Inv.refreshLook = function () {
    if (!app) return;
    app.equip = Inv.looks();
    if (KFW.Game && KFW.Game.setEquip) KFW.Game.setEquip(Inv.looks());
    listeners.forEach(function (fn) { fn(); });
  };
  Inv.onChange = function (fn) { listeners.push(fn); };
  function changed() { Inv.refreshLook(); renderInv(); renderHud(); save(); }
  Inv.changed = changed;

  /* ---------- toast + tooltip (shared with the shop) ---------- */
  var toastTimer = 0;
  Inv.toast = function (text, bad) {
    var el = $('toast'); if (!el) return;
    el.textContent = text; el.className = 'show' + (bad ? ' bad' : '');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.className = ''; }, 2600);
  };

  /* Tooltip: icon, rarity word in the rarity colour, then stats in light gray. */
  Inv.tip = function (inst, opts) {
    opts = opts || {};
    var t = $('tip'); if (!inst) { t.className = ''; return; }
    var d = Items.def(inst), r = Items.rarityOf(inst);      // r is null for food (no rarity)
    t.innerHTML = '';
    var head = document.createElement('div'); head.className = 'tipHead';
    head.appendChild(Items.iconCanvas(inst, app, 56));
    var nm = document.createElement('div'); nm.className = 'tipName'; nm.textContent = Items.nameOf(inst); head.appendChild(nm);
    t.appendChild(head);
    if (r) { var rr = document.createElement('div'); rr.className = 'tipRar'; rr.textContent = r.name; rr.style.color = r.color; t.appendChild(rr); }
    Items.statLines(d).forEach(function (l) { var s = document.createElement('div'); s.className = 'tipStat'; s.textContent = l; t.appendChild(s); });
    var sl = document.createElement('div'); sl.className = 'tipMeta';
    var cls = d.kind === 'quest' ? '' : d.kind === 'food' ? 'Food - ' + Items.FOOD_SIZES[d.size] : d.kind === 'armor' ? (Items.speciesName(inst.species) + ' ' + Items.SLOT_NAMES[d.slot] + ' armor') : (Items.SLOT_NAMES.weapon + ' - ' + d.wtype);
    sl.textContent = cls; if (cls) t.appendChild(sl);
    if (d.kind === 'quest') { var qn = document.createElement('div'); qn.className = 'tipBad'; qn.textContent = 'Quest Item'; t.appendChild(qn); }
    if (opts.price !== undefined && !d.nosell) { var p = document.createElement('div'); p.className = 'tipPrice'; p.textContent = (opts.priceLabel || 'Value') + ': ' + opts.price + ' coin'; t.appendChild(p); }
    var cu = Items.canUse(inst, app);
    if (!cu.ok) { var w = document.createElement('div'); w.className = 'tipBad'; w.textContent = 'Incompatible: made for the ' + Items.speciesName(inst.species) + ' class, so you cannot equip it.'; t.appendChild(w); }
    t.className = 'show';
  };
  Inv.moveTip = function (ev) {
    var t = $('tip'); if (t.className !== 'show') return;
    var x = ev.clientX + 16, y = ev.clientY + 16, w = t.offsetWidth, h = t.offsetHeight;
    if (x + w > window.innerWidth - 8) x = ev.clientX - w - 16;
    if (y + h > window.innerHeight - 8) y = window.innerHeight - h - 8;
    t.style.left = Math.max(4, x) + 'px'; t.style.top = Math.max(4, y) + 'px';
  };
  Inv.hideTip = function () { $('tip').className = ''; };

  /* a bordered cell showing an item */
  Inv.cell = function (inst, extra) {
    var el = document.createElement('div'); el.className = 'cell' + (extra ? ' ' + extra : '');
    if (inst) {
      var rar = Items.rarityOf(inst);
      if (rar) el.style.borderColor = rar.color; else if (Items.def(inst).kind === 'quest') el.style.borderColor = '#111'; else el.classList.add('noborder');      // food: no rarity, no coloured border
      if (!Items.canUse(inst, app).ok) { el.classList.add('badcls'); el.style.borderColor = '#d63a30'; }   // wrong class: red border + red fill
      el.appendChild(Items.iconCanvas(inst, app, 46));
    }
    return el;
  };

  /* ---------- moving things around ---------- */
  function fits(inst, slot) { var d = Items.def(inst); return d.slot === slot; }

  function drop(from, to) {
    var I = inv(), item, other;
    function get(loc) { return loc.type === 'bag' ? I.bag[loc.i] : I.equip[loc.slot]; }
    function put(loc, it) { if (loc.type === 'bag') I.bag[loc.i] = it; else I.equip[loc.slot] = it; }
    item = get(from); other = get(to);
    if (!item || (from.type === to.type && from.i === to.i && from.slot === to.slot)) return;
    if (to.type === 'slot') {
      if (!fits(item, to.slot)) { Inv.toast('That does not go in the ' + Items.SLOT_NAMES[to.slot] + ' slot.', true); return; }
      var cu = Items.canUse(item, app);
      if (!cu.ok) { Inv.toast(cu.reason, true); return; }
      put(to, item); put(from, other);                      // swap (other may be null)
    } else {                                                // to a bag cell
      if (other && from.type === 'slot' && !fits(other, from.slot)) {   // occupied by something that can't go back: use any free cell instead
        var f = I.bag.indexOf(null);
        if (f < 0) { Inv.toast('Your bag is full.', true); return; }
        put(from, null); I.bag[f] = item;
      } else if (other && from.type === 'slot' && !Items.canUse(other, app).ok) {
        Inv.toast(Items.canUse(other, app).reason, true); return;
      } else { put(to, item); put(from, other); }
    }
    changed();
  }

  /* ---------- eating + the little right-click menu ---------- */
  function closeMenu() { var m = $('ctxMenu'); if (m) m.className = ''; }
  function openMenu(ev, label, fn) {
    var m = $('ctxMenu'); m.innerHTML = '';
    var b = document.createElement('button'); b.textContent = label;
    b.onclick = function () { closeMenu(); fn(); };
    m.appendChild(b); m.className = 'show';
    m.style.left = Math.min(ev.clientX, window.innerWidth - 110) + 'px'; m.style.top = Math.min(ev.clientY, window.innerHeight - 50) + 'px';
  }
  function eat(i) {
    var I = inv(), it = I.bag[i]; if (!it) return;
    var d = Items.def(it);
    if (KFW.Game.isFull && KFW.Game.isFull()) return Inv.toast('You are already at full health.', true);
    var got = KFW.Game.heal(d.heal);
    I.bag[i] = null; changed(); if (KFW.Sfx) KFW.Sfx.play('eat');
    Inv.toast('Ate ' + d.name + ': restored ' + got + ' HP.');
  }
  document.addEventListener('mousedown', function (ev) { if (!ev.target.closest || !ev.target.closest('#ctxMenu')) closeMenu(); });

  /* double-click: equip from bag / unequip from slot */
  function quick(loc) {
    var I = inv(), item = loc.type === 'bag' ? I.bag[loc.i] : I.equip[loc.slot];
    if (!item || Items.def(item).kind === 'food' || Items.def(item).kind === 'quest') return;
    if (loc.type === 'slot') { var f = I.bag.indexOf(null); if (f < 0) return Inv.toast('Your bag is full.', true); drop(loc, { type: 'bag', i: f }); }
    else drop(loc, { type: 'slot', slot: Items.def(item).slot });
  }

  function wire(el, loc) {
    var getItem = function () { return loc.type === 'bag' ? inv().bag[loc.i] : inv().equip[loc.slot]; };
    el.draggable = true;
    el.addEventListener('dragstart', function (ev) {
      if (!getItem()) { ev.preventDefault(); return; }
      drag = loc; Inv.hideTip();
      try { ev.dataTransfer.setData('text/plain', 'jv'); ev.dataTransfer.effectAllowed = 'move'; } catch (e) { }
      el.classList.add('dragging');
    });
    el.addEventListener('dragend', function () { drag = null; el.classList.remove('dragging'); clearHot(); });
    el.addEventListener('dragover', function (ev) {
      if (!drag) return; ev.preventDefault();
      el.classList.add('hot');
    });
    el.addEventListener('dragleave', function () { el.classList.remove('hot'); });
    el.addEventListener('drop', function (ev) { ev.preventDefault(); clearHot(); if (drag) { var f = drag; drag = null; if (f.type === 'trash') { trashRestoreTo(loc); } else drop(f, loc); } });
    el.addEventListener('mouseenter', function (ev) { var it = getItem(); if (it && !drag) { Inv.tip(it, { price: Items.sellPrice(it), priceLabel: 'Sells for' }); Inv.moveTip(ev); } });
    el.addEventListener('mousemove', Inv.moveTip);
    el.addEventListener('mouseleave', Inv.hideTip);
    el.addEventListener('dblclick', function () { quick(loc); });
    el.addEventListener('contextmenu', function (ev) {
      ev.preventDefault(); var it = getItem(); if (!it) return;
      Inv.hideTip(); closeMenu();
      var d = Items.def(it);
      if (d.kind === 'food') { if (loc.type === 'bag') openMenu(ev, 'Eat', function () { eat(loc.i); }); }
      else quick(loc);            // right-click: equip (swapping into the spot the item came from) or unequip
    });
  }
  /* ---------- trash slot: drag an item in, press Delete to destroy it; closing the bag puts it back ---------- */
  var trash = null;                                        // { item, from:{type,i|slot} }
  function trashReturn() {
    if (!trash) return; var I = inv(), t = trash; trash = null;
    var home = t.from.type === 'bag' ? (I.bag[t.from.i] ? null : t.from) : (I.equip[t.from.slot] ? null : t.from);
    if (home) { if (home.type === 'bag') I.bag[home.i] = t.item; else I.equip[home.slot] = t.item; }
    else { var f = I.bag.indexOf(null); if (f >= 0) I.bag[f] = t.item; else { I.bag.push(t.item); } }
    changed();
  }
  function trashPut(from) {
    var I = inv(), item = from.type === 'bag' ? I.bag[from.i] : I.equip[from.slot]; if (!item) return;
    if (Items.def(item).kind === 'quest') return Inv.toast('Quest items cannot be deleted.', true);
    trashReturn();
    if (from.type === 'bag') I.bag[from.i] = null; else I.equip[from.slot] = null;
    trash = { item: item, from: from }; changed();
  }
  function renderTrash() {
    var host = $('trashCell'); if (!host) return; host.innerHTML = '';
    $('trashSlot').classList.toggle('full', !!trash); $('trashDel').disabled = !trash;
    if (trash) {
      var c = Inv.cell(trash.item, 'bagcell'); host.appendChild(c); c.draggable = true;
      c.addEventListener('mouseenter', function (ev) { Inv.tip(trash.item, { price: Items.sellPrice(trash.item), priceLabel: 'Sells for' }); Inv.moveTip(ev); });
      c.addEventListener('mouseleave', Inv.hideTip);
      c.addEventListener('dblclick', function () { trashReturn(); });
      c.addEventListener('dragstart', function () { drag = { type: 'trash' }; Inv.hideTip(); });
      c.addEventListener('dragend', function () { drag = null; clearHot(); });
    }
  }
  function wireTrash() {
    var sl = $('trashSlot'); if (!sl || sl._w) return; sl._w = true;
    sl.addEventListener('dragover', function (ev) { if (drag && drag.type !== 'trash') { ev.preventDefault(); sl.classList.add('hot'); } });
    sl.addEventListener('dragleave', function () { sl.classList.remove('hot'); });
    sl.addEventListener('drop', function (ev) { ev.preventDefault(); clearHot(); if (drag && drag.type !== 'trash') { var f = drag; drag = null; trashPut(f); } });
    $('trashDel').onclick = function () {
      if (!trash) return; var nm = Items.nameOf(trash.item); trash = null; Inv.hideTip(); changed();
      if (KFW.Sfx) KFW.Sfx.play('trash'); Inv.toast('Deleted ' + nm + '.');
    };
  }
  Inv.trashState = function () { return trash; };
  function trashRestoreTo(loc) {
    if (!trash) return; var I = inv(), t = trash;
    if (loc.type === 'bag' && !I.bag[loc.i]) { trash = null; I.bag[loc.i] = t.item; changed(); }
    else if (loc.type === 'slot' && !I.equip[loc.slot] && Items.def(t.item).slot === loc.slot && Items.canUse(t.item, app).ok) { trash = null; I.equip[loc.slot] = t.item; changed(); }
    else trashReturn();
  }
  function clearHot() { var h = document.querySelectorAll('#invModal .hot'); for (var i = 0; i < h.length; i++) h[i].classList.remove('hot'); }

  /* ---------- rendering ---------- */
  function renderHud() { var c = $('coinAmt'); if (c) c.textContent = Inv.coins(); var m = $('shopCoins'); if (m) m.textContent = Inv.coins(); var m2 = $('invCoins'); if (m2) m2.textContent = Inv.coins(); }

  function renderDoll() {
    var cv = $('invDoll'); if (!cv || !app) return;
    var c = cv.getContext('2d'), dpr = 2; if (cv.width !== 240 * dpr) { cv.width = 240 * dpr; cv.height = 300 * dpr; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, 240, 300);
    var gr = c.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, '#cdeee8'); gr.addColorStop(0.7, '#f4f1d6'); gr.addColorStop(1, '#9ccd68');
    c.fillStyle = gr; c.fillRect(0, 0, 240, 300);
    var h = KFW.characterHeight(app), sc = Math.min(2.3, 215 / h);
    KFW.drawCharacter(c, app, { t: 0.2, facing: 1 }, 120, 268, sc);
  }
  Inv.onChange(function () { if (!$('invModal').classList.contains('hidden')) renderDoll(); });

  function renderInv() {
    var m = $('invModal'); if (!m || m.classList.contains('hidden')) return;
    var I = inv();
    ['head', 'body', 'hands', 'legs', 'feet', 'weapon'].forEach(function (s) {
      var host = $('slot_' + s); host.innerHTML = '';
      var cell = Inv.cell(I.equip[s], 'slot' + (I.equip[s] ? '' : ' empty'));
      cell.dataset.slot = s;
      var lab = document.createElement('div'); lab.className = 'slotLabel'; lab.textContent = Items.SLOT_NAMES[s];
      host.appendChild(cell); host.appendChild(lab);
      wire(cell, { type: 'slot', slot: s });
    });
    var bag = $('bagGrid'); bag.innerHTML = '';
    I.bag.forEach(function (it, i) { var c = Inv.cell(it, 'bagcell'); bag.appendChild(c); wire(c, { type: 'bag', i: i }); });
    var T = Items.totals((function () { var o = {}; ALL_SLOTS.forEach(function (s) { o[s] = I.equip[s]; }); return o; })());
    $('statDef').textContent = T.def; $('statDef').parentNode.title = 'Damage reduction: ' + (Items.reduction(T.def) * 100).toFixed(1) + '%';
    $('statAtk').textContent = T.atk;
    $('statSpd').textContent = (T.spd > 0 ? '+' : '') + T.spd + '%';
    $('statDps').textContent = T.dps.toFixed(1);
    wireTrash(); renderTrash();
    renderHud(); renderDoll();
  }

  Inv.open = function (on) {
    var m = $('invModal'); if (on === undefined) on = m.classList.contains('hidden');
    m.classList.toggle('hidden', !on);
    $('btnInv').classList.toggle('on', on);
    if (on) renderInv(); else { trashReturn(); Inv.hideTip(); }
  };

  Inv.wireUi = function () {
    $('btnInv').onclick = function () { Inv.open(); };
    $('invClose').onclick = function () { Inv.open(false); };
    document.addEventListener('mousemove', Inv.moveTip);
    window.addEventListener('keydown', function (ev) {
      var tag = (ev.target && ev.target.tagName) || '';
      if (ev.key === 'Escape') { Inv.open(false); if (KFW.Shop) KFW.Shop.closeAll(); }
    });
  };
  Inv.reset = function () { trashReturn(); Inv.open(false); app = null; };
  document.addEventListener('DOMContentLoaded', Inv.wireUi);
  if (document.readyState !== 'loading') Inv.wireUi();
})();
