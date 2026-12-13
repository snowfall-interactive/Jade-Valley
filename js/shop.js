/* ==========================================================
   JADE VALLEY - Duck's Shop: dialogue (Buy / Sell / Goodbye), buy menu, sell menu
   Opened from main.js through KFW.Game.hooks.onShop.
   ========================================================== */
(function () {
  var KFW = window.KFW, Items = KFW.Items, Inv = KFW.Inventory, Shop = KFW.Shop = {};
  var tab = 'gear', cur = null;      // cur = the shop being used: { id, kind: 'gear'|'food', tier: 'hub'|'fortress', title, name, actor }
  function $(id) { return document.getElementById(id); }
  function player() { return KFW.Game.player.app; }

  Shop.closeAll = function () { KFW.Dialog.close(); $('shopModal').classList.add('hidden'); $('sellModal').classList.add('hidden'); if (KFW.Bank) KFW.Bank.close(); Inv.hideTip(); };

  /* ---------- dialogue ---------- */
  Shop.talk = function (shop) {
    Shop.closeAll();
    Inv.open(false);
    cur = shop;
    var kitchen = shop.kind === 'food';
    var ch = [{ label: 'Buy', fn: Shop.openBuy }];
    if (!kitchen) ch.push({ label: 'Sell', fn: Shop.openSell });
    ch.push({ label: 'Goodbye' });
    KFW.Dialog.open({
      who: shop.name + ' the ' + (kitchen ? 'Cook' : 'Armorer'),
      app: shop.actor && shop.actor.app,
      text: kitchen ? 'Quack! Hungry? Fresh dumplings, noodles and more!' : 'Hmph. Armor and weapons. Buying or selling?',
      choices: ch
    });
  };

  /* ---------- buy ---------- */
  function entries() {
    var list = cur.kind === 'food' ? Items.shopFood(cur.tier) : tab === 'gear' ? Items.shopGear(cur.tier) : Items.shopWeapons(cur.tier);
    var mine = player().species;
    if (cur.kind === 'food') return list.map(function (e) { return Items.make(e.tpl); });
    // the player's own class first, then the others in the usual order
    return list.map(function (e) { var it = Items.make(e.tpl, e.species); it.__e = e; return it; })
      .sort(function (a, b) {
        var am = a.species === mine ? 0 : 1, bm = b.species === mine ? 0 : 1;
        if (am !== bm) return am - bm;
        if (a.species !== b.species) return KFW.speciesOrder.indexOf(a.species) - KFW.speciesOrder.indexOf(b.species);
        var da = Items.def(a), db = Items.def(b);
        return (Items.RARITIES[da.rarity].order - Items.RARITIES[db.rarity].order) || (Items.SLOTS.indexOf(da.slot) - Items.SLOTS.indexOf(db.slot));
      });
  }

  var buyMulti = false, buyPicked = {}, sellMulti = false, sellPicked = {};
  function keyOf(it) { return it.tpl + '|' + (it.species || ''); }
  function pickedList(map) { return Object.keys(map); }

  function renderBuy() {
    $('shopCoins').textContent = Inv.coins();
    $('shopTitle').textContent = cur.title;
    $('shopTabs').style.display = cur.kind === 'food' ? 'none' : '';
    $('tabGear').classList.toggle('on', tab === 'gear');
    $('tabWeap').classList.toggle('on', tab === 'weapons');
    $('buyMulti').textContent = 'Multi Buy: ' + (buyMulti ? 'On' : 'Off'); $('buyMulti').classList.toggle('on', buyMulti);
    var host = $('shopGrid'); host.innerHTML = '';
    var lastGroup = null, all = {};
    entries().forEach(function (it) {
      var d = Items.def(it), k = keyOf(it); all[k] = it;
      var group = cur.kind === 'food' ? Items.FOOD_SIZES[d.size] : tab === 'gear' ? Items.speciesName(it.species) + (it.species === player().species ? ' (your class)' : '') : 'Weapons';
      if (group !== lastGroup) {
        var h = document.createElement('div'); h.className = 'shopGroup'; h.textContent = group; host.appendChild(h); lastGroup = group;
      }
      var cu = Items.canUse(it, player());
      var row = document.createElement('div'); row.className = 'shopItem' + (cu.ok ? '' : ' locked') + (buyPicked[k] ? ' picked' : '');
      var cell = Inv.cell(it, 'shopcell' + (cu.ok ? '' : ' badcls')); if (!cu.ok) cell.style.borderColor = '#d63a30';   // red border AND red fill
      row.appendChild(cell);
      var nm = document.createElement('div'); nm.className = 'shopName'; nm.textContent = d.name; row.appendChild(nm);
      var pr = document.createElement('div'); pr.className = 'shopPrice'; pr.textContent = d.buy + ' coin'; row.appendChild(pr);
      row.addEventListener('mouseenter', function (ev) {
        Inv.tip(it, { price: d.buy, priceLabel: 'Price' }); Inv.moveTip(ev);
      });
      row.addEventListener('mousemove', Inv.moveTip);
      row.addEventListener('mouseleave', Inv.hideTip);
      row.addEventListener('click', function () {
        if (buyMulti) { if (buyPicked[k]) delete buyPicked[k]; else buyPicked[k] = it; }
        else { var had = !!buyPicked[k]; buyPicked = {}; if (!had) buyPicked[k] = it; }   // single mode: one pick at a time
        renderBuy();
      });
      host.appendChild(row);
    });
    var ks = pickedList(buyPicked), total = 0;
    ks.forEach(function (k) { total += Items.def(buyPicked[k]).buy; });
    $('buyDo').disabled = !ks.length;
    $('buyMsg').textContent = ks.length ? ('Selected ' + ks.length + ' item' + (ks.length > 1 ? 's' : '') + ' - total ' + total + ' coin') : 'Click an item to select it.';
  }

  function doBuy() {
    var ks = pickedList(buyPicked), total = 0, I = KFW.Account.data().inventory;
    if (!ks.length) return;
    ks.forEach(function (k) { total += Items.def(buyPicked[k]).buy; });
    var free = I.bag.filter(function (x) { return !x; }).length;
    if (Inv.coins() < total) return Inv.toast('Not enough coin (need ' + total + ').', true);
    if (free < ks.length) return Inv.toast('Not enough bag space.', true);
    Inv.spend(total);
    ks.forEach(function (k) { var it = buyPicked[k]; Inv.give(Items.def(it).id, it.species); });
    if (KFW.Sfx) KFW.Sfx.play('buy');
    Inv.toast('Bought ' + ks.length + ' item' + (ks.length > 1 ? 's' : '') + ' for ' + total + ' coin.');
    buyPicked = {}; renderBuy();
  }

  Shop.openBuy = function () {
    $('dlgModal').classList.add('hidden'); $('sellModal').classList.add('hidden');
    buyPicked = {}; $('shopModal').classList.remove('hidden'); renderBuy();
  };

  /* ---------- sell ---------- */
  function renderSell() {
    $('sellCoins').textContent = Inv.coins();
    $('sellMulti').textContent = 'Multi Sell: ' + (sellMulti ? 'On' : 'Off'); $('sellMulti').classList.toggle('on', sellMulti);
    var host = $('sellGrid'); host.innerHTML = '';
    var bag = KFW.Account.data().inventory.bag, any = false;
    bag.forEach(function (it, i) {
      if (!it || Items.def(it).nosell) return; any = true;       // quest items cannot be sold
      var c = Inv.cell(it, 'bagcell' + (sellPicked[i] ? ' picked' : ''));
      c.addEventListener('mouseenter', function (ev) { Inv.tip(it, { price: Items.sellPrice(it), priceLabel: 'Sells for' }); Inv.moveTip(ev); });
      c.addEventListener('mousemove', Inv.moveTip); c.addEventListener('mouseleave', Inv.hideTip);
      c.addEventListener('click', function () {
        if (sellMulti) { if (sellPicked[i]) delete sellPicked[i]; else sellPicked[i] = true; }
        else { var had = !!sellPicked[i]; sellPicked = {}; if (!had) sellPicked[i] = true; }
        renderSell();
      });
      host.appendChild(c);
    });
    $('sellEmpty').style.display = any ? 'none' : 'block';
    var ks = pickedList(sellPicked), total = 0;
    ks.forEach(function (i) { if (bag[i] && !Items.def(bag[i]).nosell) total += Items.sellPrice(bag[i]); });
    $('sellDo').disabled = !ks.length;
    $('sellMsg').textContent = ks.length ? ('Selected ' + ks.length + ' item' + (ks.length > 1 ? 's' : '') + ' - you get ' + total + ' coin') : 'Click an item to select it.';
  }

  function doSell() {
    var I = KFW.Account.data().inventory, ks = pickedList(sellPicked), total = 0, n = 0;
    ks.forEach(function (i) { var it = I.bag[i]; if (it && !Items.def(it).nosell) { total += Items.sellPrice(it); n++; I.bag[i] = null; } });
    if (!n) return;
    sellPicked = {}; Inv.hideTip();
    Inv.addCoins(total); Inv.changed();
    if (KFW.Sfx) KFW.Sfx.play('sell');
    Inv.toast('Sold ' + n + ' item' + (n > 1 ? 's' : '') + ' for ' + total + ' coin.');
    renderSell();
  }

  Shop.openSell = function () {
    $('dlgModal').classList.add('hidden'); $('shopModal').classList.add('hidden');
    sellPicked = {}; $('sellModal').classList.remove('hidden'); renderSell();
  };

  /* ---------- wiring ---------- */
  function wire() {
    $('tabGear').onclick = function () { tab = 'gear'; buyPicked = {}; renderBuy(); };
    $('tabWeap').onclick = function () { tab = 'weapons'; buyPicked = {}; renderBuy(); };
    $('shopClose').onclick = Shop.closeAll;
    $('sellClose').onclick = Shop.closeAll;
    $('sellDo').onclick = doSell;
    $('buyDo').onclick = doBuy;
    $('buyMulti').onclick = function () { buyMulti = !buyMulti; buyPicked = {}; renderBuy(); };
    $('sellMulti').onclick = function () { sellMulti = !sellMulti; sellPicked = {}; renderSell(); };
    KFW.Game.hooks.onShop = function (shop) { Shop.talk(shop); };
  }
  document.addEventListener('DOMContentLoaded', wire);
  Inv.onChange(function () { if (!$('shopModal').classList.contains('hidden')) $('shopCoins').textContent = Inv.coins(); });
})();
