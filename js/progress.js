/* ==========================================================
   JADE VALLEY - XP and belt promotion
   XP needed to leave a belt doubles each time: White 100, Yellow 200, Orange 400, Green 800 ...
   data.xp = XP earned toward the NEXT belt (it resets to the leftover amount after a promotion).
   ========================================================== */
(function () {
  var KFW = window.KFW, P = KFW.Progress = {};
  function $(id) { return document.getElementById(id); }
  P.need = function (rank) { return rank >= KFW.MAX_RANK ? 0 : 100 * Math.pow(2, rank); };
  P.xp = function () { return Math.floor((KFW.Account.data().xp) || 0); };

  P.render = function () {
    var r = KFW.Ranks.current(), need = P.need(r), x = P.xp();
    var fill = $('xpFill'), txt = $('xpTxt'); if (!fill) return;
    if (!need) { fill.style.width = '100%'; txt.textContent = 'XP MAX'; }
    else { fill.style.width = Math.min(100, 100 * x / need) + '%'; txt.textContent = 'XP ' + x + ' / ' + need; }
  };

  P.addXp = function (n) {
    var d = KFW.Account.data(), r = KFW.Ranks.current(), up = 0;
    if (r >= KFW.MAX_RANK) return;
    d.xp = (d.xp || 0) + n;
    while (r < KFW.MAX_RANK && d.xp >= P.need(r)) { d.xp -= P.need(r); r++; up++; }
    if (KFW.Inventory) KFW.Inventory.toast('+' + n + ' XP');
    if (up) {
      KFW.Account.setRank(r);                              // saves, updates the sash and the rank tab
      var names = KFW.Skills ? KFW.Skills.defs.filter(function (s) { return s.rank === r; }).map(function (s) { return s.name; }) : [];
      KFW.Game.banner('Belt Up!', 'You are now ' + KFW.Ranks.get(r).name + (names.length ? ' - new skill: ' + names.join(', ') : ''));
    } else KFW.Account.save();
    P.render();
    if (KFW.Skills) KFW.Skills.refresh();
  };
  KFW.Ranks.onChange(function () { P.render(); });
})();
