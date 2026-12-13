/* ==========================================================
   JADE VALLEY - Shufu the fisherman (the red fox at the lake) and the "Corrupted Toad" quest
   Saved in the account:  data.shufu = { step:0-3, run:'none'|'hunt'|'hunted'|'frog', letter:bool }
     step   0 = first talk, 1 = asked about the next city, 2/3 = told to beat the wolves and the toad -> "Start Quest" unlocked
     run    where you are in the CURRENT attempt of the quest:  hunt = beat the wolves, hunted = talk to Shufu, frog = fight the toad
     letter true once the Letter of Endorsement was handed out (it can only ever be obtained once)
   Rewards come from the normal quest framework (js/quests.js): first time 100 xp + 500 coin + one random Scaled Toad piece,
   repeats 20% xp/coin + 25% chance of a piece. The Corrupted Toad Head is guaranteed every time.
   ========================================================== */
(function () {
  var KFW = window.KFW, TITLE = 'Dragon Warlord';          // <- the title you ask Shufu for; change it here
  var WHO = 'Shufu, Fisherman';

  function S() { var d = KFW.Account.data(); if (!d.shufu) d.shufu = { step: 0, run: 'none', letter: false }; return d.shufu; }
  function save() { KFW.Account.save(); }
  function hasHead() { return KFW.Account.data().inventory.bag.some(function (it) { return it && it.tpl === 'quest.toadhead'; }); }
  function takeHead() { var b = KFW.Account.data().inventory.bag, i = b.findIndex(function (it) { return it && it.tpl === 'quest.toadhead'; }); if (i >= 0) { b[i] = null; KFW.Inventory.changed(); } }
  var BRIEF = { hunt: 'Defeat every wolf around the lake (the toad does not count).', hunted: 'Talk to Shufu.', frog: 'Defeat the Corrupted Toad in the swamp.' };
  function setRun(r) { var s = S(); s.run = r; save(); var d = KFW.Quests.defs.toad; if (BRIEF[r]) d.brief = BRIEF[r]; KFW.Quests.refresh(); }

  function say(npc, text, choices) { KFW.Dialog.open({ who: WHO, app: npc.app, text: text, choices: choices }); }
  function leave() { return { label: 'Leave' }; }

  function talk(npc) {
    var s = S(), Q = KFW.Quests, active = Q.state('toad') === 'active';
    if (s.step < 3) return early(npc);
    if (active && s.run === 'hunt') return say(npc, 'The wolves are still out there. Why are you bothering me? GO.', [leave()]);
    if (active && (s.run === 'hunted' || s.wolves)) return what(npc);      // wolves are done: the only way forward is the toad
    if (active && s.run === 'frog') return say(npc, 'Back already? The toad is still sulking in its swamp. Well?', [
      { label: "I'm ready to fight the toad", fn: function () { fightToad(npc); } }, leave()]);
    var ch = [];
    if (hasHead()) ch.push({ label: 'Hand over the Corrupted Toad Head', stay: true, fn: function () { turnIn(npc); } });
    ch.push({ label: 'Start Quest', fn: function () { startQuest(npc); } });
    ch.push(leave());
    say(npc, s.letter ? '...What now? The fish are not going to catch themselves.' : '...What do you want?', ch);
  }

  /* first conversations: annoyed -> yelling -> yelling more -> unlocks the quest */
  function early(npc) {
    var s = S();
    if (s.step === 0) return say(npc, 'Hmph. Can you not see I am fishing? Leave me alone.', [
      { label: 'Where is the next city?', stay: true, fn: function () { s.step = 1; save(); yellNext(npc); } }, leave()]);
    return yellNext(npc, 'YOU AGAIN?! I told you, you are too weak! Go and train more!');
  }
  function yellNext(npc, text) {
    say(npc, text || 'WHERE IS THE NEXT CITY?! Look at you! You are far too weak to go anywhere. Go and TRAIN MORE!', [
      { label: "I'm strong enough!", stay: true, fn: function () {
        say(npc, 'ENOUGH! If you can defeat the wolves AND the giant toad in this lake, THEN I will listen to what you have to say! Now GO AWAY!', [
          { label: 'Close', fn: function () { var s = S(); s.step = 3; save(); KFW.Game.banner('Quest Unlocked', 'Talk to Shufu again to start his quest'); } }]);
      } }, leave()]);
  }

  function startQuest(npc) {
    var Q = KFW.Quests;
    if (Q.state('toad') !== 'active' && !Q.accept('toad')) return;
    S().wolves = false; save();
    KFW.Game.banner('Quest Accepted', Q.defs.toad.name);
    setRun('hunt'); KFW.Game.armHunt();
  }
  function what(npc) {
    say(npc, 'WHAT NOW?!', [{ label: 'I defeated the wolves', stay: true, fn: function () {
      say(npc, '...Oh. I see.  Well. Go defeat the toad.', [{ label: 'How do I fight it?', fn: function () { fightToad(npc); } }, leave()]);
    } }]);
  }
  function fightToad(npc) {
    setRun('frog');
    KFW.Game.tornado(function () { KFW.Game.go('toadarena'); });
  }
  function turnIn(npc) {
    takeHead();
    if (S().letter) {                                                      // already endorsed: a repeat head earns a bowl of noodles instead
      var ok = KFW.Inventory.give('food.noodles');
      if (!ok) { var Q2 = KFW.Account.data().quests; Q2.pending = Q2.pending || []; Q2.pending.push('food.noodles'); }
      return say(npc, '...Another one. Hmph. You keep my lake clean, at least. Eat.', [{ label: 'Take the noodles', fn: function () { KFW.Inventory.toast('Received: Bowl of Noodles'); } }]);
    }
    say(npc, '...', [{ label: 'Next ▶', stay: true, fn: function () {
      say(npc, 'What do you seek?', [{ label: 'I want to become the ' + TITLE + '.', fn: function () {
        say(npc, '...Hmph. You might have a chance. Take this.', [{ label: 'Take the letter', fn: function () {
          var s = S(); s.letter = true; save();
          if (!KFW.Inventory.give('quest.letter')) { var Q = KFW.Account.data().quests; Q.pending = Q.pending || []; Q.pending.push('quest.letter'); }
          KFW.Game.banner('Letter of Endorsement', 'Quest item received');
        } }]);
      } }]);
    } }]);
  }

  function install() {
    var H = KFW.Game.hooks, prevTalk = H.onTalk;
    H.onTalk = function (n) { if (n.talkId === 'shufu') talk(n); else if (prevTalk) prevTalk(n); };
    H.onHuntDone = function () {
      if (S().run === 'hunt') { S().wolves = true; setRun('hunted'); KFW.Game.banner('All Enemies Defeated!', 'Go and talk to Shufu'); }
    };
    H.areaEnter = function (id) { if (id === 'lake' && S().run === 'hunt' && KFW.Quests.state('toad') === 'active') KFW.Game.armHunt(); };
    H.onFrogDefeated = function () {
      S().wolves = false; save();
      if (KFW.Quests.state('toad') === 'active') { KFW.Quests.complete('toad'); }
      setRun('none');
    };
  }
  document.addEventListener('DOMContentLoaded', install);
  if (document.readyState !== 'loading') install();
})();
