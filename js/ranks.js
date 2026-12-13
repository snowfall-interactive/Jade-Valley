/* ==========================================================
   JADE VALLEY - ranks (belts)
   KFW.RANKS is ordered LOWEST to HIGHEST (index 0 = White Belt).
   The rank panel shows them top-to-bottom from highest to lowest.
   To change a description or add perks, edit the list below only.
   The player's current rank lives in the account (js/account.js).
   ========================================================== */
(function () {
  var KFW = window.KFW;

  KFW.RANKS = [
    { id: 'white',  name: 'White Belt',  color: '#f4f4ee',
      desc: 'Every master began here. You have just arrived in Jade Valley and your training is about to begin.',
      perks: ['Access to the village hub', 'Chat and emotes', 'Unlocked: Meditate'] },
    { id: 'yellow', name: 'Yellow Belt', color: '#f2c94c',
      desc: 'You have learned your first stances and earned a little trust from the villagers.',
      perks: ['Unlocked: Backflip Kick'] },
    { id: 'orange', name: 'Orange Belt', color: '#f08a24',
      desc: 'Your strikes are getting sharper and your balance steadier.',
      perks: ['Unlocked: Fury Fist'] },
    { id: 'green',  name: 'Green Belt',  color: '#3f9d4a',
      desc: 'Your skills are growing like young bamboo: quick, flexible and strong.',
      perks: [] },
    { id: 'blue',   name: 'Blue Belt',   color: '#3a6fc4',
      desc: 'A calm, focused fighter who is beginning to see the bigger picture.',
      perks: [] },
    { id: 'purple', name: 'Purple Belt', color: '#7b46b0',
      desc: 'An advanced student whose technique is admired across the valley.',
      perks: [] },
    { id: 'brown',  name: 'Brown Belt',  color: '#7a4a26',
      desc: 'Nearly a master. Your training is deep and your discipline is firm.',
      perks: [] },
    { id: 'red',    name: 'Red Belt',    color: '#c8372d',
      desc: 'A seasoned warrior, trusted to guard the valley and guide younger students.',
      perks: [] },
    { id: 'redblack', name: 'Red Black Belt', color: '#c8372d', stripe: '#1a1a1f',
      desc: 'A red belt with a black stripe down the middle: one step from the summit, tested in a hundred duels.',
      perks: [] },
    { id: 'black',  name: 'Black Belt',  color: '#26262b',
      desc: 'The highest honour in Jade Valley. A true master of kung fu.',
      perks: [] }
  ];
  KFW.MAX_RANK = KFW.RANKS.length - 1;

  /* Tiers: beginner = orange belt and lower, intermediate = above orange up to (not including) red, advanced = red and above. */
  KFW.rankTier = function (r) { return r <= 2 ? 'beginner' : r < 7 ? 'intermediate' : 'advanced'; };

  var Ranks = KFW.Ranks = {
    listeners: [],
    selected: 0,
    get: function (i) { return KFW.RANKS[Math.max(0, Math.min(KFW.MAX_RANK, i || 0))]; },
    current: function () { return (KFW.Account && KFW.Account.current()) ? (KFW.Account.data().rank || 0) : 0; },
    onChange: function (fn) { Ranks.listeners.push(fn); }
  };

  var $ = function (id) { return document.getElementById(id); };

  function beltEl(color, stripe) {
    var b = document.createElement('span'); b.className = 'belt' + (stripe ? ' striped' : ''); b.style.setProperty('--c', color); if (stripe) b.style.setProperty('--s', stripe);
    b.innerHTML = '<i></i>';
    return b;
  }

  function renderDetail(i) {
    var r = Ranks.get(i), box = $('rankDetail');
    box.innerHTML = '';
    var h = document.createElement('div'); h.className = 'rd-title';
    h.appendChild(beltEl(r.color, r.stripe));
    var t = document.createElement('div');
    t.innerHTML = '<b></b><small></small>';
    t.firstChild.textContent = r.name; t.lastChild.textContent = 'Rank ' + (i + 1) + ' of ' + KFW.RANKS.length;
    h.appendChild(t); box.appendChild(h);
    var p = document.createElement('p'); p.textContent = r.desc; box.appendChild(p);
    var ph = document.createElement('div'); ph.className = 'rd-sub'; ph.textContent = 'Perks'; box.appendChild(ph);
    var ul = document.createElement('ul');
    if (r.perks && r.perks.length) r.perks.forEach(function (x) { var li = document.createElement('li'); li.textContent = x; ul.appendChild(li); });
    else { var li2 = document.createElement('li'); li2.className = 'soon'; li2.textContent = 'More perks coming soon.'; ul.appendChild(li2); }
    box.appendChild(ul);
  }

  /* rebuild the list (highest rank at the top) */
  Ranks.refresh = function () {
    var list = $('rankList'); if (!list) return;
    var cur = Ranks.current();
    if (Ranks.selected > cur) Ranks.selected = cur;
    list.innerHTML = '';
    for (var i = KFW.MAX_RANK; i >= 0; i--) {
      (function (i) {
        var r = KFW.RANKS[i], unlocked = i <= cur;
        var row = document.createElement('button');
        row.className = 'rrow' + (unlocked ? '' : ' locked') + (i === cur ? ' current' : '') + (i === Ranks.selected && unlocked ? ' sel' : '');
        row.disabled = !unlocked;
        row.title = unlocked ? r.name : 'Locked: keep training to unlock this belt';
        row.appendChild(beltEl(r.color, r.stripe));
        var nm = document.createElement('span'); nm.className = 'rname';
        nm.innerHTML = '<b></b><small></small>'; nm.firstChild.textContent = r.name;
        nm.lastChild.textContent = i === cur ? 'Your rank' : (unlocked ? 'Unlocked' : 'Locked');
        row.appendChild(nm);
        if (!unlocked) { var lk = document.createElement('span'); lk.className = 'lock'; lk.textContent = '🔒'; row.appendChild(lk); }
        row.onclick = function () { if (!unlocked) return; Ranks.selected = i; Ranks.refresh(); };
        list.appendChild(row);
      })(i);
    }
    renderDetail(Ranks.selected);
  };

  Ranks.notify = function () {
    Ranks.refresh();
    Ranks.listeners.forEach(function (fn) { try { fn(Ranks.current()); } catch (e) { console.error(e); } });
  };

  Ranks.open = function (yes) {
    var tab = $('rankTab'); if (!tab) return;
    tab.classList.toggle('open', yes);
    $('rankToggle').setAttribute('aria-expanded', yes ? 'true' : 'false');
  };

  Ranks.init = function () {
    var t = $('rankToggle'); if (!t) return;
    t.onclick = function () { Ranks.open(!$('rankTab').classList.contains('open')); };
    Ranks.selected = Ranks.current();
    Ranks.refresh();
  };
})();
