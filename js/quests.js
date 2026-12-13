/* ==========================================================
   JADE VALLEY - quests: log, active quest tracker, and quest-giver dialogue
   Saved in the account:  data.quests = { log:{ id:{state:'active'|'completed', times:n} }, active:id|null, talked:{questId:true}, pending:[tpl] }
   A quest appears ONCE in the log. Finishing it again just raises "times". You cannot re-accept an active quest.

   HOW EVERY QUEST WORKS (the defaults - add a quest by adding an entry to Quests.defs):
     1. Talk to the giver (npc.talkId === def.giver). "Talk" plays the 3 dialogue pages in def.talk (click Next, Next, Close).
     2. Only after that does "Start Quest" appear. While the quest is active it says def.goLabel instead (so you can retry after dying).
     3. Starting a quest teleports you to def.area (a scene id) when it has one.
     4. First completion: def.reward (xp, coins, firstItems = guaranteed items, drops = pool: one random item is guaranteed).
        Every later completion: Quests.REPEAT - 20% of the xp and coins, and a 25% chance of one item from the drops pool.
   ========================================================== */
(function () {
  var KFW = window.KFW, Quests = KFW.Quests = {};
  function $(id) { return document.getElementById(id); }

  Quests.REPEAT = { mult: 0.2, drop: 0.25 };                    // default for every quest completed again

  Quests.defs = {
    toad: {
      id: 'toad', name: 'The Corrupted Toad', brief: 'Talk to Shufu at the lake.',
      desc: 'Shufu the fisherman will only listen if you beat the wolves around his lake and then the corrupted giant toad. The toad may drop pieces of the Scaled Toad Set, and its head is your proof.',
      giver: 'shufu', giverName: 'Shufu, Fisherman', custom: true,
      reward: {
        xp: 100, coins: 500,
        drops: KFW.Items.TOAD_PIECES,                                             // one random Scaled Toad piece: guaranteed the first time, 25% after
        always: ['quest.toadhead'], noDupe: true                                  // the Corrupted Toad Head is guaranteed every time (one at a time)
      }
    },
    dojo_trial: {
      id: 'dojo_trial', name: 'The Tournament', brief: 'Defeat the 3 students in the Dojo Arena.',
      desc: 'Master Snapjaw thinks you are weak. Prove him wrong by beating three of his students (White, Yellow and Orange Belt) in the arena. Win and he will give you a ticket to a major tournament.',
      giver: 'master', giverName: 'Master Snapjaw, Dojo Master', area: 'arena', goLabel: 'Go to the Arena',
      greeting: 'Well? Will you take the challenge, newcomer?',
      talk: [
        'Hmph. So you are the newcomer everyone is whispering about. I have been watching you stumble around my valley, and I must say... you look weak. Soft arms, a loose stance, and a belly full of dumplings.',
        'Strength is not handed out. It is proven. My students have trained under me for years, and if you want to be taken seriously here, you will prove yourself against them in the arena. One bout at a time.',
        'Win, and I will make it worth your while. Beat all three of my students and I will give you a ticket to enter the Grand Tournament, where the greatest fighters in the land compete. So tell me... are you brave enough?'
      ],
      reward: {
        xp: 80, coins: 250,
        firstItems: ['quest.ticket'],                                          // given the first time only
        drops: ['weapon.staff.uncommon', 'weapon.sword.uncommon', 'weapon.hammer.uncommon']   // one random: guaranteed the first time, 25% after
      }
    }
  };

  function q() {
    var d = KFW.Account.data();
    if (!d.quests) d.quests = { log: {}, active: null, talked: {} };
    if (!d.quests.log) d.quests.log = {}; if (!d.quests.talked) d.quests.talked = {}; if (!d.quests.pending) d.quests.pending = [];
    return d.quests;
  }
  Quests.state = function (id) { var e = q().log[id]; return e ? e.state : null; };
  Quests.times = function (id) { var e = q().log[id]; return e ? e.times : 0; };
  Quests.hasTalked = function (id) { var T = q().talked, d = Quests.defs[id]; return !!(T[id] || (d && T[d.giver])); };
  Quests.markTalked = function (id) { q().talked[id] = true; KFW.Account.save(); };

  Quests.accept = function (id) {
    var Q = q(), e = Q.log[id];
    if (e && e.state === 'active') return false;                     // cannot accept it twice
    Q.log[id] = { state: 'active', times: e ? e.times : 0 };         // same single log entry, whether new or repeated
    Q.active = id;                                                    // the newest accepted quest becomes the active one
    KFW.Account.save(); Quests.refresh(); return true;
  };
  /* accept + teleport to the quest area */
  Quests.start = function (id) {
    var d = Quests.defs[id];
    if (!Quests.accept(id)) return false;
    KFW.Game.banner('Quest Accepted', d.name);
    if (d.area) KFW.Game.go(d.area);
    return true;
  };

  /* items that did not fit in the bag wait here until there is room */
  var delivering = false;
  Quests.deliver = function () {
    if (delivering || !KFW.Account.data()) return;
    var P = q().pending; if (!P.length) return;
    delivering = true;
    while (P.length && KFW.Inventory.canAdd()) { var tpl = P.shift(); KFW.Inventory.give(tpl); KFW.Inventory.toast('Reward added to your bag: ' + KFW.Items.defs[tpl].name); }
    KFW.Account.save(); delivering = false;
  };

  Quests.complete = function (id) {
    var Q = q(), e = Q.log[id], d = Quests.defs[id]; if (!e || e.state !== 'active') return;
    var first = e.times === 0, R = d.reward, m = first ? 1 : Quests.REPEAT.mult;
    var xp = Math.round(R.xp * m), coins = Math.round(R.coins * m), items = [];
    if (first && !(Q.given && Q.given[id])) { (R.firstItems || []).forEach(function (t) { items.push(t); }); Q.given = Q.given || {}; Q.given[id] = true; }   // one-time items (the ticket) never drop again
    if (R.drops && R.drops.length && (first || Math.random() < Quests.REPEAT.drop)) items.push(R.drops[Math.floor(Math.random() * R.drops.length)]);
    (R.always || []).forEach(function (t) { var has = KFW.Account.data().inventory.bag.some(function (it) { return it && it.tpl === t; }); if (!(R.noDupe && has)) items.push(t); });
    e.state = 'completed'; e.times++;
    if (Q.active === id) { Q.active = null; Object.keys(Q.log).forEach(function (k) { if (!Q.active && Q.log[k].state === 'active') Q.active = k; }); }
    if (coins) KFW.Inventory.addCoins(coins);
    items.forEach(function (t) { if (!KFW.Inventory.give(t)) { Q.pending.push(t); KFW.Inventory.toast('Bag full - ' + KFW.Items.defs[t].name + ' will arrive when you free a slot.', true); } });
    KFW.Account.save(); Quests.refresh();
    var names = items.map(function (t) { return KFW.Items.defs[t].name; });
    KFW.Game.banner('Quest Complete!', '+' + xp + ' XP  +' + coins + ' coin' + (names.length ? '  +' + names.join(', ') : ''));
    if (xp) setTimeout(function () { KFW.Progress.addXp(xp); }, 900);
  };
  Quests.setActive = function (id) { var Q = q(); if (Q.log[id] && Q.log[id].state === 'active') { Q.active = id; KFW.Account.save(); Quests.refresh(); } };
  Quests.activeId = function () { var Q = q(); return Q.active && Q.log[Q.active] && Q.log[Q.active].state === 'active' ? Q.active : null; };

  /* ---------- tracker (top right, next to the Ranks tab) + log window ---------- */
  Quests.refresh = function () {
    var id = Quests.activeId(), t = $('questTrack');
    if (!id) { t.classList.add('hidden'); } else { t.classList.remove('hidden'); $('qtName').textContent = Quests.defs[id].name; $('qtBrief').textContent = Quests.defs[id].brief; }
    renderLog(); Quests.deliver();
  };

  function renderLog() {
    var host = $('questList'); if (!host || $('questModal').classList.contains('hidden')) return;
    host.innerHTML = '';
    var Q = q(), ids = Object.keys(Q.log);
    if (!ids.length) { var n = document.createElement('div'); n.className = 'note'; n.textContent = 'No quests yet. Talk to the Dojo Master in the left-most house.'; host.appendChild(n); return; }
    ids.forEach(function (id) {
      var e = Q.log[id], d = Quests.defs[id], isActive = Q.active === id && e.state === 'active';
      var el = document.createElement('div'); el.className = 'qEntry' + (isActive ? ' active' : '');
      var h = document.createElement('h3'); var nm = document.createElement('span'); nm.textContent = d.name; h.appendChild(nm);
      var st = document.createElement('span'); st.className = 'qState ' + (e.state === 'active' ? 'ongoing' : 'done');
      st.textContent = e.state === 'active' ? 'Ongoing' : 'Completed' + (e.times > 1 ? ' x' + e.times : ''); h.appendChild(st);
      el.appendChild(h);
      var p = document.createElement('p'); p.textContent = d.desc; el.appendChild(p);
      if (e.state === 'active') {
        var b = document.createElement('button'); b.className = 'pill'; b.textContent = isActive ? 'Active quest' : 'Set Active'; b.disabled = isActive;
        b.onclick = function () { Quests.setActive(id); }; el.appendChild(b);
      }
      host.appendChild(el);
    });
  }
  Quests.openLog = function (on) {
    var m = $('questModal'); if (on === undefined) on = m.classList.contains('hidden');
    m.classList.toggle('hidden', !on); $('btnQuest').classList.toggle('on', on); renderLog();
  };

  /* ---------- quest givers: Talk (3 pages) -> Start Quest / Leave ---------- */
  function giverMenu(npc, text) {
    var mine = Object.keys(Quests.defs).map(function (k) { return Quests.defs[k]; }).filter(function (d) { return d.giver === npc.talkId; });
    if (!mine.length) return;
    var d0 = mine[0];
    var ch = [{ label: 'Talk', stay: true, fn: function () { talkPage(npc, d0, 0); } }];
    mine.forEach(function (d) {
      if (!Quests.hasTalked(d.id)) return;                                   // "Start Quest" only appears after the first Talk
      if (Quests.state(d.id) === 'active') ch.push({ label: d.goLabel || 'Continue Quest', fn: function () { if (d.area) KFW.Game.go(d.area); } });
      else ch.push({ label: 'Start Quest', fn: function () { Quests.start(d.id); } });
    });
    ch.push({ label: 'Leave' });
    KFW.Dialog.open({ who: d0.giverName, app: npc.app, text: text || 'Welcome to my dojo, young one. What brings you here?', choices: ch });
  }
  function talkPage(npc, d, i) {
    var last = i >= d.talk.length - 1;
    KFW.Dialog.open({
      who: d.giverName, app: npc.app, text: d.talk[i],
      choices: [last
        ? { label: 'Close', fn: function () { Quests.markTalked(d.id); giverMenu(npc, d.greeting); } }
        : { label: 'Next \u25B6', stay: true, fn: function () { talkPage(npc, d, i + 1); } }]
    });
  }

  function arena(npc) {
    var A = KFW.Game.arenaInfo(), ch = [];
    var text = 'Ready when you are.';
    if (A.state === 'complete') { text = 'Three opponents down. You have done well. Go and rest.'; ch.push({ label: 'Return to the Dojo', fn: function () { KFW.Game.go('dojo'); } }); }
    else if (A.state === 'idle') {
      text = A.round === 0 ? 'Your first opponent is a White Belt. Show me what you can do.' : A.round === 1 ? 'One down. The next is a Yellow Belt, and a little trickier.' : 'Last bout. An Orange Belt. Do not underestimate them.';
      ch.push({ label: 'Wait' }); ch.push({ label: 'Bring out the Next Opponent', fn: function () { KFW.Game.arenaNext(); } });
    } else { text = 'Focus on the fight!'; ch.push({ label: 'Wait' }); }
    KFW.Dialog.open({ who: 'Master Snapjaw, Dojo Master', app: npc.app, text: text, choices: ch });
  }

  function install() {
    KFW.Game.hooks.onTalk = function (npc) {
      if (npc.talkId === 'arenaMaster') arena(npc);
      else if (npc.talkId === 'bankTeller') KFW.Bank.talk(npc);
      else giverMenu(npc);
    };
    $('btnQuest').onclick = function () { Quests.openLog(); };
    $('questClose').onclick = function () { Quests.openLog(false); };
    KFW.Inventory.onChange(Quests.deliver);
    $('btnChat').onclick = function () { KFW.UI.chat(); };
  }
  document.addEventListener('DOMContentLoaded', install);
  if (document.readyState !== 'loading') install();
})();
