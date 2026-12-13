/* ==========================================================
   JADE VALLEY - the Jade Bank: gray goose tellers, a one-time opening fee and 5 pages of 30 slots
   Saved in the account:  data.bank = { open:bool, pages:n (unlocked), slots:[150] }
   Opening the account costs 100 coin and unlocks the first 10 slots (data.bank.unlocked). Remaining slots are bought one at a time (in order)
   or as the rest of the page at a discount. Full page prices: p1 10k, p2 25k, p3 50k, p4 75k, p5 100k.
   ========================================================== */
(function () {
  var KFW = window.KFW, Items = KFW.Items, Inv = KFW.Inventory, Bank = KFW.Bank = {};
  var FEE = 100, PAGE = 30, PAGES = 5, FREE = 10, page = 0, drag = null;
  function $(id) { return document.getElementById(id); }
  function bag() { return KFW.Account.data().inventory.bag; }
  function B() {
    var d = KFW.Account.data();
    if (!d.bank) d.bank = { open: false, unlocked: 0, slots: [] };
    if (d.bank.unlocked == null) d.bank.unlocked = d.bank.open ? Math.max(FREE, (d.bank.pages || 1) * PAGE) : 0;   // old saves keep what they bought
    while (d.bank.slots.length < PAGE * PAGES) d.bank.slots.push(null);
    return d.bank;
  }
  function save() { KFW.Account.save(); }

  /* prices: PAGE_COST = price of buying everything left on a page; SLOT_COST = price of one slot (about 8% more than the bundle rate) */
  Bank.PAGE_COST = [10000, 25000, 50000, 75000, 100000];
  Bank.SLOT_COST = [500, 900, 1800, 2700, 3600];
  function pageOf(i) { return Math.floor(i / PAGE); }
  function buyable(p) { return p === 0 ? PAGE - FREE : PAGE; }        // page 1 has 10 free slots
  Bank.slotCost = function (i) { return Bank.SLOT_COST[pageOf(i)]; };
  Bank.restCost = function (n, p) {                                    // cost to buy all remaining slots of page p when n are unlocked
    var left = Math.min((p + 1) * PAGE, PAGES * PAGE) - Math.max(n, p * PAGE);
    return left <= 0 ? 0 : Math.round(Bank.PAGE_COST[p] * left / buyable(p));
  };
  Bank.isOpen = function () { return B().open; };

  /* ---------- teller dialogue ---------- */
  Bank.talk = function (npc) {
    var who = npc.app.name + ', Bank Teller', b = B();
    function msg(text, choices) { KFW.Dialog.open({ who: who, app: npc.app, text: text, choices: choices }); }
    var openIt = { label: 'Open Bank', fn: function () { Bank.open(); } };
    if (b.open) return msg('Honk! Welcome back to the Jade Bank. Your belongings are safe with us. How may I help?', [openIt, { label: 'Leave' }]);
    msg('Honk! Welcome to the Jade Bank. For a one-time opening fee of ' + FEE + ' coin we will keep your belongings safe in our vault. Shall I open an account for you?', [
      { label: 'Open Account (' + FEE + ' coin)', fn: function () {
        if (Inv.coins() < FEE) return msg('Honk... you only have ' + Inv.coins() + ' coin. Come back when you have ' + FEE + '.', [{ label: 'Leave' }]);
        Inv.spend(FEE); b.open = true; b.unlocked = FREE; save();
        msg('Wonderful! Your account is open with ' + FREE + ' free slots. More slots can be bought inside the vault, one at a time or by the page.', [openIt, { label: 'Leave' }]);
      } },
      { label: 'Leave' }
    ]);
  };

  /* ---------- moving items ---------- */
  function unlockedSlots() { return B().unlocked; }
  function get(loc) { return loc.t === 'bag' ? bag()[loc.i] : B().slots[loc.i]; }
  function put(loc, it) { if (loc.t === 'bag') bag()[loc.i] = it; else B().slots[loc.i] = it; }
  function changed() { Inv.changed(); render(); }

  function move(from, to) {
    if (!from || !to || (from.t === to.t && from.i === to.i)) return;
    if (to.t === 'bank' && to.i >= unlockedSlots()) return Inv.toast('That slot is locked.', true);
    var it = get(from), other = get(to); if (!it) return;
    put(to, it); put(from, other); changed();
  }
  function deposit(i) {
    var it = bag()[i]; if (!it) return;
    var b = B(), lo = page * PAGE, j = -1, k;
    for (k = lo; k < Math.min(lo + PAGE, unlockedSlots()) && j < 0; k++) if (!b.slots[k]) j = k;     // current page first
    for (k = 0; k < unlockedSlots() && j < 0; k++) if (!b.slots[k]) j = k;
    if (j < 0) return Inv.toast('Your bank is full. Buy more slots!', true);
    move({ t: 'bag', i: i }, { t: 'bank', i: j });
  }
  function withdraw(j) {
    var f = bag().indexOf(null);
    if (f < 0) return Inv.toast('Your bag is full.', true);
    move({ t: 'bank', i: j }, { t: 'bag', i: f });
  }

  /* ---------- UI ---------- */
  function wire(el, loc) {
    el.draggable = true;
    el.addEventListener('dragstart', function (ev) {
      if (!get(loc)) { ev.preventDefault(); return; }
      drag = loc; Inv.hideTip(); try { ev.dataTransfer.setData('text/plain', 'jv'); ev.dataTransfer.effectAllowed = 'move'; } catch (e) { }
      el.classList.add('dragging');
    });
    el.addEventListener('dragend', function () { drag = null; el.classList.remove('dragging'); });
    el.addEventListener('dragover', function (ev) { if (drag) { ev.preventDefault(); el.classList.add('hot'); } });
    el.addEventListener('dragleave', function () { el.classList.remove('hot'); });
    el.addEventListener('drop', function (ev) { ev.preventDefault(); el.classList.remove('hot'); if (drag) { var f = drag; drag = null; move(f, loc); } });
    el.addEventListener('mouseenter', function (ev) { var it = get(loc); if (it && !drag) { Inv.tip(it, {}); Inv.moveTip(ev); } });
    el.addEventListener('mousemove', Inv.moveTip);
    el.addEventListener('mouseleave', Inv.hideTip);
    el.addEventListener('contextmenu', function (ev) {          // right-click: send across
      ev.preventDefault(); if (!get(loc)) return; Inv.hideTip();
      if (loc.t === 'bag') deposit(loc.i); else withdraw(loc.i);
    });
    el.addEventListener('dblclick', function () { if (!get(loc)) return; Inv.hideTip(); if (loc.t === 'bag') deposit(loc.i); else withdraw(loc.i); });
  }

  function render() {
    var m = $('bankModal'); if (m.classList.contains('hidden')) return;
    var b = B(), host = $('bankBagGrid'), i;
    $('bankCoins').textContent = Inv.coins();
    host.innerHTML = '';
    bag().forEach(function (it, k) { var c = Inv.cell(it, 'bagcell'); host.appendChild(c); wire(c, { t: 'bag', i: k }); });
    var grid = $('bankGrid'); grid.innerHTML = '';
    var n = b.unlocked;
    for (i = page * PAGE; i < (page + 1) * PAGE; i++) {
      var isLocked = i >= n;
      var c2 = Inv.cell(isLocked ? null : b.slots[i], 'bagcell' + (isLocked ? ' lockedcell' : ''));
      grid.appendChild(c2); if (!isLocked) wire(c2, { t: 'bank', i: i });
      else { c2.title = i === n ? 'Next slot - ' + Bank.slotCost(i) + ' coin' : 'Unlock earlier slots first'; c2.onclick = function () { }; }
    }
    $('bankLock').style.display = 'none';
    var used = 0; for (i = 0; i < n; i++) if (b.slots[i]) used++;
    $('bankPageLbl').textContent = 'Vault - Page ' + (page + 1) + ' / ' + PAGES + '   (' + used + ' / ' + n + ' slots used)';
    $('bankPrev').disabled = page <= 0; $('bankNext').disabled = page >= PAGES - 1;
    var buy = $('bankBuy'), rest = $('bankBuyRest'), cur = Math.floor(n / PAGE);   // page currently being filled
    if (n >= PAGE * PAGES) { buy.textContent = 'All slots unlocked'; buy.disabled = true; rest.style.display = 'none'; }
    else {
      var cost = Bank.slotCost(n), rc = Bank.restCost(n, cur), left = (cur + 1) * PAGE - n;
      buy.textContent = 'Buy slot ' + (n + 1) + ' - ' + cost.toLocaleString() + ' coin'; buy.disabled = Inv.coins() < cost;
      rest.style.display = left > 1 ? '' : 'none';
      rest.textContent = (n % PAGE === 0 || (cur === 0 && n === FREE) ? 'Unlock page ' + (cur + 1) : 'Unlock rest of page ' + (cur + 1)) + ' - ' + rc.toLocaleString() + ' coin';
      rest.disabled = Inv.coins() < rc;
    }
  }

  function buySlot() {
    var b = B(), n = b.unlocked; if (n >= PAGE * PAGES) return;
    var cost = Bank.slotCost(n);
    if (!Inv.spend(cost)) return Inv.toast('Not enough coin (need ' + cost + ').', true);
    b.unlocked++; page = pageOf(n); save(); Inv.toast('Slot ' + b.unlocked + ' unlocked!'); render();
  }
  function buyRest() {
    var b = B(), n = b.unlocked; if (n >= PAGE * PAGES) return;
    var cur = Math.floor(n / PAGE), cost = Bank.restCost(n, cur);
    if (!Inv.spend(cost)) return Inv.toast('Not enough coin (need ' + cost + ').', true);
    b.unlocked = (cur + 1) * PAGE; page = cur; save(); Inv.toast('Bank page ' + (cur + 1) + ' fully unlocked!'); render();
  }

  Bank.open = function () {
    if (!B().open) return;
    Inv.open(false); if (KFW.Shop) KFW.Shop.closeAll();
    page = Math.max(0, Math.min(page, PAGES - 1));
    var d = KFW.Account.data(); B().slots = B().slots.map(function (it) { return it && Items.def(it) ? it : null; });
    $('bankModal').classList.remove('hidden'); render();
  };
  Bank.close = function () { var m = $('bankModal'); if (m) m.classList.add('hidden'); Inv.hideTip(); drag = null; };
  Inv.onChange(function () { var m = $('bankModal'); if (m && !m.classList.contains('hidden')) render(); });

  function init() {
    $('bankClose').onclick = Bank.close;
    $('bankPrev').onclick = function () { if (page > 0) { page--; render(); } };
    $('bankNext').onclick = function () { if (page < PAGES - 1) { page++; render(); } };
    $('bankBuy').onclick = buySlot; $('bankBuyRest').onclick = buyRest;
  }
  document.addEventListener('DOMContentLoaded', init);
  if (document.readyState !== 'loading') init();
})();
