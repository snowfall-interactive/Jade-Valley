/* ==========================================================
   JADE VALLEY - developer console commands. Open the browser console (F12) and type  jv.help()
   Every command lives on  KFW.cmd  (and the shortcut  jv ).  The full list is also at the bottom of GUIDE_ADD_CHARACTERS.txt.
   ========================================================== */
(function () {
  var KFW = window.KFW, C = KFW.cmd = {}, I = function () { return KFW.Items; };
  function ok(m) { console.log('%c[jv] ' + m, 'color:#2f9e6b'); return m; }
  function bad(m) { console.warn('[jv] ' + m); return m; }
  function playing() { var d = KFW.Account && KFW.Account.data && KFW.Account.data(); return d && d.inventory ? d : null; }
  function giveTpl(tpl, species) {
    if (!I().defs[tpl]) return false;
    if (KFW.Inventory.give(tpl, species)) return true;
    var Q = playing().quests; Q.pending = Q.pending || []; Q.pending.push(tpl); bad('Bag full - ' + tpl + ' will arrive when you free a slot.'); return true;
  }
  function need() { if (!playing()) { bad('Log in and enter the game first.'); return false; } return true; }

  var DOC = [
    ['help()', 'show this list'],
    ['staff()', 'give the legendary Heavenpiercer Staff (999 attack)'],
    ['toadset()', 'give the full Scaled Toad armor set (5 pieces, for your class)'],
    ['featherset()', 'give the full Black Feather armor set (epic, 5 pieces)'],
    ['twinblades()', 'give the Curved Bandit Twinblades'],
    ['give(tpl, [species])', 'give any item by id, e.g. give("weapon.hammer.legendary")  (see items())'],
    ['items([filter])', 'list item ids, e.g. items("rare") or items("toad")'],
    ['coins(n)', 'add n coins (negative removes)'],
    ['xp(n)', 'add n XP (can rank you up)'],
    ['heal()', 'refill your health'],
    ['god([on])', 'toggle invincible mode (nothing can hurt you)'],
    ['kill()', 'defeat every enemy in the current area'],
    ['tp(sceneId)', 'teleport to a scene: hub, dojo, bank, darkwood, lake, forestN, forestS, forestW, shadow, lobby, tarena ...'],
    ['unlockmap()', 'unlock every place on the world map that exists in the game (Shadow Fortress)'],
    ['clearbag()', 'empty your bag (quest items too)'],
    ['quest(id, action)', 'action = "start" | "complete" | "reset": e.g. quest("tournament","reset")'],
    ['tournament(step)', 'jump the Legendary Tournament: "robbed", "pass", "boss" (fight the champion now), "reset"'],
    ['scenes()', 'list scene ids']
  ];
  C.help = function () { console.log('%cJade Valley console commands  (jv.xxx or KFW.cmd.xxx)', 'font-weight:bold;font-size:14px'); console.table(DOC.map(function (r) { return { command: r[0], does: r[1] }; })); return 'see the table above'; };
  C.staff = function () { if (!need()) return; giveTpl('weapon.staff.legendary'); return ok('Heavenpiercer Staff added (999 attack). Equip it from the inventory.'); };
  C.toadset = function () { if (!need()) return; I().TOAD_PIECES.forEach(function (t) { giveTpl(t); }); return ok('Scaled Toad set added (5 pieces).'); };
  C.featherset = function () { if (!need()) return; I().BF_PIECES.forEach(function (t) { giveTpl(t); }); return ok('Black Feather set added (5 pieces).'); };
  C.twinblades = function () { if (!need()) return; giveTpl('weapon.sword.epic.twinblades'); return ok('Curved Bandit Twinblades added.'); };
  C.give = function (tpl, species) { if (!need()) return; if (!giveTpl(tpl, species)) return bad('Unknown item "' + tpl + '". Try items().'); return ok('Added ' + tpl); };
  C.items = function (f) { var ks = Object.keys(I().defs).filter(function (k) { return !f || k.indexOf(f) >= 0 || (I().defs[k].name || '').toLowerCase().indexOf(String(f).toLowerCase()) >= 0; }); console.table(ks.map(function (k) { return { id: k, name: I().defs[k].name, rarity: I().defs[k].rarity || '-' }; })); return ks.length + ' items'; };
  C.coins = function (n) { if (!need()) return; KFW.Inventory.addCoins(+n || 0); return ok('Coins: ' + KFW.Inventory.coins()); };
  C.xp = function (n) { if (!need()) return; KFW.Progress.addXp(+n || 0); return ok('Added ' + n + ' XP'); };
  C.heal = function () { if (!need()) return; KFW.Game.heal(9999); return ok('Healed.'); };
  C.god = function (on) { if (!need()) return; var p = KFW.Game.player; p.invuln = on === undefined ? !p.invuln : !!on; return ok('God mode ' + (p.invuln ? 'ON' : 'OFF')); };
  C.kill = function () { if (!need()) return; var d = KFW.Game._dbg(), n = 0; d.scene.enemies.slice().forEach(function (e) { if (!e.dying && e.hp > 0 && !e.invuln) { KFW.Game.api.strike(d.player, e, 999999, { noCrit: true }); n++; } }); return ok('Defeated ' + n + ' enemies.'); };
  C.tp = function (id) { if (!need()) return; if (!KFW.Game.api.sceneById(id) || (id !== 'hub' && KFW.Game.api.sceneById(id) === KFW.Game.api.sceneById('hub'))) return bad('Unknown scene "' + id + '". Try scenes().'); KFW.Game.go(id); return ok('Teleporting to ' + id); };
  C.scenes = function () { return ['hub', 'dojo', 'arena', 'bank', 'duelbridge', 'dojoring', 'darkwood', 'lake', 'toadarena', 'forestN', 'forestS', 'forestW', 'rabbitquest', 'shadow', 'shadowbridge', 'lobby', 'tarena']; };
  C.unlockmap = function () { if (!need()) return; KFW.WorldMap.visit('shadow'); return ok('World map: Shadow Fortress unlocked.'); };
  C.clearbag = function () { if (!need()) return; var b = playing().inventory.bag; for (var i = 0; i < b.length; i++) b[i] = null; KFW.Inventory.changed(); return ok('Bag emptied.'); };
  C.quest = function (id, action) {
    if (!need()) return; var Q = KFW.Quests;
    if (!Q.defs[id]) return bad('Unknown quest "' + id + '": ' + Object.keys(Q.defs).join(', '));
    if (action === 'start') { Q.accept(id); return ok('Quest started.'); }
    if (action === 'complete') { if (Q.state(id) !== 'active') Q.accept(id); Q.complete(id); return ok('Quest completed.'); }
    if (action === 'reset') { delete playing().quests.log[id]; var q = playing().quests; if (q.active === id) q.active = null; KFW.Account.save(); Q.refresh(); return ok('Quest removed from the log.'); }
    return bad('action must be "start", "complete" or "reset"');
  };
  C.tournament = function (step) { if (!KFW.Tournament) return bad('Tournament not loaded'); return KFW.Tournament.debug(step); };
  window.jv = C;
})();
