/* ==========================================================
   JADE VALLEY - the two forest quests (Misty Hollow and Rootwood Glade) and the Shadow Fortress map visit.

   ALL BILL NO SKILL  (Bill the pig, Misty Hollow, north of Shufu's Lake)
     Talk to him a few times: he is scared and lost, then admits he bought his red belt. Start Quest and he follows you.
     He cannot fight, has 100 HP (wolves hurt him) and heals like you do (10 HP/s after 10 s without being hit).
     Walk him through every area to the Village Square. The world map cannot teleport you while you escort him.
     Dying (or Bill being beaten) cancels the run: talk to him again to restart. Reward 500 coin + 50 XP; he then walks into the bank and
     is back in Misty Hollow the next time you visit.

   MISTAKEN FOR THE ENEMY  (Clover the rabbit, Rootwood Glade, south of the lake)
     She keeps whacking a tied-up elite wolf with her staff. She does not trust you: Start Quest teleports you to a copy of the glade and you
     must fight her. At 250 of her 500 HP she yields, the wolf breaks free and attacks her. Beat the wolf before she dies (she only
     deals 5 damage per hit, tired). If she dies you are sent back and may try again. Reward 350 coin + 30 XP.
     Afterwards show her the Tournament Ticket (it is not taken) for a free Ramen Bowl - once per completed attempt.

   Every number you may want to change is in PIG and RAB below. Saved in the account: data.forest = { pigTalk, rabbitTalk, ramen }.
   ========================================================== */
(function () {
  var KFW = window.KFW;
  var PIG = { HP: 100, TALKS_FOR_QUEST: 2 };
  var RAB = { HP: 500, YIELD_AT: 250, DMG: 6, INTERVAL: 1.4, TIRED_DMG: 5, TIRED_INTERVAL: 1.25, WOLF_VS_RABBIT: 10, WOLF_INTERVAL: 1.4, FREE_AFTER: 2.6, FIGHT_AFTER: 2.4 };
  var QUEST = { pig: 'bill', rabbit: 'mistaken' };

  function G() { return KFW.Game; }
  function A() { return KFW.Game.api; }
  function F() { var d = KFW.Account.data(); if (!d.forest) d.forest = { pigTalk: 0, rabbitTalk: 0, ramen: 0 }; return d.forest; }
  function save() { KFW.Account.save(); }
  function Q() { return KFW.Quests; }
  function say(npc, who, text, choices) { KFW.Dialog.open({ who: who, app: npc.app, text: text, choices: choices }); }
  function hasTicket() { return KFW.Account.data().inventory.bag.some(function (it) { return it && it.tpl === 'quest.ticket'; }); }

  /* ---------- quest log entries ---------- */
  function defs() {
    KFW.Quests.defs.bill = {
      id: 'bill', name: 'All Bill No Skill', brief: 'Talk to Peter Pork the pig in Misty Hollow.', custom: true, giver: 'pig', giverName: 'Bill, Red Belt',
      desc: 'Peter Pork the pig is lost and terrified in the forest north of Shufu\'s Lake. He has a red belt, but he never earned it. Walk him safely back to the Village Square - he cannot fight, and you cannot teleport while he follows you.',
      reward: { xp: 50, coins: 500 }
    };
    KFW.Quests.defs.mistaken = {
      id: 'mistaken', name: 'Mistaken For The Enemy', brief: 'Talk to Clover the rabbit in Rootwood Glade.', custom: true, giver: 'rabbit', giverName: 'Clover, Brown Belt',
      desc: 'A suspicious rabbit is guarding a tied-up wolf in the forest south of Shufu\'s Lake. She thinks you are one of THEM. Fight her until she believes you, then help her beat the wolf before it gets her.',
      reward: { xp: 30, coins: 350 }
    };
  }
  function brief(id, text) { var d = KFW.Quests.defs[id]; if (d) d.brief = text; KFW.Quests.refresh(); }

  /* ---------- the NPCs ---------- */
  function free(sc, x, y) { for (var r = 0; r < 160; r += 20) for (var a = 0; a < 6.3; a += 0.8) { var px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (!sc.blocked(px, py, 22)) return { x: px, y: py }; } return { x: x, y: y }; }

  function makePig(sc) {
    var app = KFW.makeAppearance('pig', 'male'); app.name = 'Peter Pork'; app.rank = 7; app.accessory = 'none';
    Object.assign(app.colors, { outfit: '#8a4a2e', trim: '#f2c14e', pants: '#4a3a30', wraps: '#caa05a', shoes: '#3a2a22' });
    var p = free(sc, 1110, 620), n = A().makeActor(app, p.x, p.y);
    n.isNpc = true; n.isStatic = true; n.noWander = true; n.talkId = 'pig'; n.talkStand = { x: p.x, y: p.y + 78 }; n.facing = -1;
    n.lines = ['I want to go home...', 'Was that a howl?!', 'Please do not leave me here!', 'I think I am lost...', '*sniff*'];
    sc.npcs.push(n); sc.pig = n; return n;
  }
  function weaponLook(app, tpl) { return KFW.Items.look(KFW.Items.make(tpl), app); }
  function makeRabbitApp() {
    var app = KFW.makeAppearance('rabbit', 'female'); app.name = 'Clover'; app.rank = 6; app.accessory = 'none';
    Object.assign(app.colors, { outfit: '#4a6a3a', trim: '#e8c46a', pants: '#3a3028', wraps: '#8a6a3a', shoes: '#3a2a1e' });
    app.equip = Object.assign(KFW.defaultEquip(app), { weapon: weaponLook(app, 'weapon.staff.rare') });
    return app;
  }
  function tiedWolfApp() { var a = A().wolfApp(true, 'Elite Wolf'); return a; }
  function ropeExtra(sc, wolf, tree, state) {                         // rope round the wolf and tied to the tree
    sc.extras.push({ y: wolf.y + 2, draw: function (c, cam) {
      if (state.freed) return;
      var x = wolf.x - cam.x, y = wolf.y - cam.y;
      c.save(); c.lineCap = 'round';
      [-52, -40, -28].forEach(function (oy, i) { c.beginPath(); c.ellipse(x, y + oy, 30, 7, 0, 0, 6.3); c.lineWidth = 6; c.strokeStyle = KFW.INK; c.stroke(); c.lineWidth = 3.4; c.strokeStyle = i % 2 ? '#c9a05a' : '#b58a45'; c.stroke(); });
      c.beginPath(); c.moveTo(x + 24, y - 40); c.quadraticCurveTo((x + tree.x - cam.x) / 2, y - 18, tree.x - cam.x - 6, tree.y - cam.y - 26); c.lineWidth = 6; c.strokeStyle = KFW.INK; c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#c9a05a'; c.stroke();
      c.restore();
    } });
  }

  /* ---------- Clover's cooking pot on a campfire, middle of the glade ---------- */
  var POT = { x: 800, y: 700, r: 44 };
  function addPot(sc) {
    potExtra(sc);
    if (sc._pot) return; sc._pot = true;
    var ob = sc.blocked;
    sc.blocked = function (x, y, pad) { pad = pad || 0; var dx = x - POT.x, dy = (y - POT.y) * 1.25; if (dx * dx + dy * dy < (POT.r + pad) * (POT.r + pad)) return true; return ob(x, y, pad); };
    var pa = KFW.Interiors.makePather(sc.blocked, sc.W, sc.H); sc.rebuildPaths = function () { pa.rebuild(); }; sc.findPath = function (a, b, c2, d) { return pa.find(a, b, c2, d); };
  }
  function potExtra(sc) {
    sc.extras.push({ y: POT.y + 6, draw: function (c, cam, t) {
      var x = POT.x - cam.x, y = POT.y - cam.y, g = KFW.G || null, i;
      c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
      var gl = c.createRadialGradient(x, y - 8, 4, x, y - 8, 120); gl.addColorStop(0, 'rgba(255,170,60,0.32)'); gl.addColorStop(1, 'rgba(255,120,30,0)');
      c.fillStyle = gl; c.beginPath(); c.arc(x, y - 8, 120, 0, 6.3); c.fill();
      c.beginPath(); c.ellipse(x, y + 12, 42, 13, 0, 0, 6.3); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fill();
      for (i = 0; i < 7; i++) { var a = i / 7 * 6.28; c.beginPath(); c.ellipse(x + Math.cos(a) * 36, y + 10 + Math.sin(a) * 10, 9, 6, 0, 0, 6.3); c.fillStyle = i % 2 ? '#8a8479' : '#6f6a60'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#1a1410'; c.stroke(); }
      [-0.5, 0.5].forEach(function (rt) { c.save(); c.translate(x, y + 6); c.rotate(rt); c.fillStyle = '#6b4424'; c.fillRect(-32, -5, 64, 10); c.lineWidth = 3; c.strokeStyle = '#1a1410'; c.strokeRect(-32, -5, 64, 10); c.restore(); });
      for (i = 0; i < 4; i++) { var fl = Math.sin(t * 9 + i * 1.7) * 0.5 + 0.5, fx = x + (i - 1.5) * 20, fh = 26 + fl * 16 + (i === 1 || i === 2 ? 6 : 0);
        c.beginPath(); c.moveTo(fx - 8, y + 4); c.quadraticCurveTo(fx - 6, y - fh * 0.6, fx + (fl - 0.5) * 6, y - fh); c.quadraticCurveTo(fx + 7, y - fh * 0.5, fx + 8, y + 4); c.closePath();
        c.fillStyle = i % 2 ? '#ff8a1e' : '#ff5a1a'; c.fill();
        c.beginPath(); c.moveTo(fx - 4, y + 3); c.quadraticCurveTo(fx - 3, y - fh * 0.35, fx, y - fh * 0.55); c.quadraticCurveTo(fx + 4, y - fh * 0.25, fx + 4, y + 3); c.closePath(); c.fillStyle = '#ffd34d'; c.fill(); }
      // iron pot on top
      c.beginPath(); c.moveTo(x - 30, y - 34); c.quadraticCurveTo(x - 36, y - 2, x - 18, y + 2); c.lineTo(x + 18, y + 2); c.quadraticCurveTo(x + 36, y - 2, x + 30, y - 34); c.closePath();
      c.fillStyle = '#3b3b42'; c.fill(); c.lineWidth = 3.4; c.strokeStyle = '#14100e'; c.stroke();
      c.beginPath(); c.ellipse(x, y - 34, 30, 8, 0, 0, 6.3); c.fillStyle = '#c98a3a'; c.fill(); c.stroke();
      c.beginPath(); c.ellipse(x - 6, y - 35, 12, 3, 0, 0, 6.3); c.fillStyle = '#e8c27a'; c.fill();
      c.beginPath(); c.arc(x, y - 36, 33, Math.PI * 1.1, Math.PI * 1.9); c.lineWidth = 3; c.strokeStyle = '#14100e'; c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.22)';
      for (i = 0; i < 3; i++) { var ph = (t * 0.6 + i / 3) % 1; c.globalAlpha = 0.35 * (1 - ph); c.beginPath(); c.ellipse(x - 10 + i * 10 + Math.sin(t * 2 + i) * 4, y - 44 - ph * 46, 7 + ph * 8, 5 + ph * 5, 0, 0, 6.3); c.fill(); }
      c.restore();
    } });
  }

  function areaInit(id, sc) {
    if (id === 'forestN') { if (!G().escortActive()) makePig(sc); }
    else if (id === 'forestS') { initGlade(sc); addPot(sc); }
    else if (id === 'rabbitquest') { initQuestGlade(sc); addPot(sc); }
  }

  /* ---------- Rootwood Glade (before the quest): Clover beats the tied wolf over the head, forever ---------- */
  function initGlade(sc) {
    var q = sc.def.quest, api = A();
    var w = api.makeActor(tiedWolfApp(), q.wolf.x, q.wolf.y); w.isNpc = true; w.isStatic = true; w.noWander = true; w.sit = true; w.facing = -1; w.scale = 1.2;
    w.lines = ['*whimper*', 'Grrr...', '*yelp*', 'Let me go...', '*growl*'];
    var r = api.makeActor(makeRabbitApp(), q.rabbit.x, q.rabbit.y);
    r.isNpc = true; r.isStatic = true; r.noWander = true; r.talkId = 'rabbit'; r.talkStand = { x: q.rabbit.x - 30, y: q.rabbit.y + 72 }; r.facing = 1;
    r.train = w; r.trainT = Math.random(); r.trainType = 'staff'; r.trainPer = 1.1; r.trainSnd = ['swing_staff', 'hit_staff', 'yelp'];
    sc.npcs.push(w, r); sc.rabbit = r; sc.tiedWolf = w; ropeExtra(sc, w, q.tree, {});
  }

  /* ---------- Rootwood Glade (the quest): fight Clover, then the wolf ---------- */
  var run = null;
  function initQuestGlade(sc) {
    var q = sc.def.quest, api = A(), st = { freed: false };
    var app = makeRabbitApp(), r = api.makeActor(app, 900, 650);
    r.isEnemy = true; r.kind = 'rabbit'; r.hp = r.max = RAB.HP; r.mode = 'wait'; r.invuln = true; r.rank = -1; r.cd = 1; r.skT = 1e9; r.facing = -1;
    r.weaponTpl = 'weapon.staff.rare'; r.wtype = 'staff'; r.reach = KFW.Items.WEAPON_TYPE.staff.range * 0.8; r.swingInt = RAB.INTERVAL; r.swingDur = 0.6; r.dmgVal = RAB.DMG;
    r.onHit = rabbitHit; r.onDown = rabbitDown; sc.enemies.push(r);
    var w = api.spawnWolf(sc, { elite: true, weapon: 'weapon.sword.rare', home: { x: q.wolf.x, y: q.wolf.y } });
    w.area = false; w.passive = false; w.aggro = false; w.mode = 'wait'; w.sit = true; w.facing = -1; w.invuln = true; w.noClick = true; w.onDown = wolfDown; w.swingInt = RAB.WOLF_INTERVAL;
    sc.extras.length = 0; ropeExtra(sc, w, q.tree, st); potExtra(sc);
    run = { sc: sc, rabbit: r, wolf: w, st: st, phase: 'intro', t: 0, over: false };
    setTimeout(function () { if (run && run.sc === sc && !run.over) { api.say(r, 'Another one of THEM! Fight me!', 4); G().banner('Mistaken For The Enemy', 'Bring Clover down to half health'); } }, 700);
    setTimeout(function () { if (run && run.rabbit === r && !run.over) { r.invuln = false; r.mode = 'fight'; run.phase = 'fight'; } }, RAB.FIGHT_AFTER * 1000 + 700);
  }
  function rabbitHit(r, att) {
    if (!run || run.rabbit !== r || run.yielded) return;
    if (att === A().player() && r.hp <= RAB.YIELD_AT) {
      r.hp = RAB.YIELD_AT; run.yielded = true; r.noPlayerHit = true; r.swing = null; r.attackAnim = null; r.path = []; r.cd = 1; r.stepFn = rabbitIdle;
      A().say(r, "Ok, that's enough. You aren't one of them.", 5); KFW.Sfx.play('win');
      setTimeout(function () { if (run && run.rabbit === r && !run.over) freeWolf(); }, RAB.FREE_AFTER * 1000);
    }
  }
  function rabbitIdle(e, dt) { e.moving = false; if (run && run.wolf && run.wolf.freed) return; }
  function freeWolf() {
    var w = run.wolf, r = run.rabbit; run.st.freed = true; w.freed = true; w.sit = false; w.invuln = false; w.noClick = false; w.aggro = true; w.mode = 'fight'; w.cd = 1.0; w.swing = null;
    w.stepFn = wolfStep; r.stepFn = rabbitStep; r.cd = 0.8; run.phase = 'wolf';
    KFW.Sfx.play('tongue'); setTimeout(function () { KFW.Sfx.play('yelp'); }, 150);
    A().say(w, 'GRRAAAH!', 3); A().say(r, 'It broke free! Help me!', 4); G().banner('The wolf broke free!', 'Defeat it before it gets Clover');
  }
  /* the freed wolf fights the rabbit (and you, if you hit it) */
  function wolfStep(e, dt) {
    if (!run || run.over) return;
    var api = A(), p = api.player(), r = run.rabbit, T = api.time(), tg = r.hp > 0 && !r.dying ? r : p;
    if (!p.dead && T - (e.lastPlayerHit || -99) < 3 && api.dist(e, p) < 220) tg = p;
    if (tg === r && (r.dying || r.hp <= 0)) tg = p; if (p.dead && tg === p) { e.moving = false; return; }
    var d = api.dist(e, tg), reach = e.reach || 70;
    if (e.swing) {
      e.swing.t += dt; e.attackAnim = { type: e.wtype, k: Math.min(1, e.swing.t / e.swing.dur), alt: e.swing.alt };
      if (!e.swing.hit && e.swing.t >= e.swing.dur * (api.hitFx[e.wtype] || 0.45)) { e.swing.hit = true; if (api.dist(e, tg) < reach + 26) api.strike(e, tg, tg === r ? RAB.WOLF_VS_RABBIT : e.dmgVal); }
      if (e.swing.t >= e.swing.dur) { e.swing = null; e.attackAnim = null; }
      return;
    }
    e.moving = false;
    if (d > reach) { api.enemyMove(e, tg.x, tg.y, 118, dt, false); return; }
    e.facing = tg.x >= e.x ? 1 : -1; e.cd -= dt;
    if (e.cd <= 0) { e.cd = e.swingInt; e.swing = { t: 0, dur: e.swingDur || 0.5, hit: false, alt: Math.random() < 0.5 }; api.sfxAt('swing_' + e.wtype, e); }
  }
  /* the tired rabbit hits the wolf back: 5 damage per hit */
  function rabbitStep(e, dt) {
    if (!run || run.over) return;
    var api = A(), w = run.wolf; e.moving = false;
    if (!w || w.dying || w.hp <= 0) { e.attackAnim = null; return; }
    var d = api.dist(e, w), reach = 82;
    if (e.swing) {
      e.swing.t += dt; e.attackAnim = { type: 'staff', k: Math.min(1, e.swing.t / e.swing.dur), alt: false };
      if (!e.swing.hit && e.swing.t >= e.swing.dur * 0.5) { e.swing.hit = true; if (api.dist(e, w) < reach + 30) api.strike(e, w, RAB.TIRED_DMG, { snd: 'staff', noDodge: true }); }
      if (e.swing.t >= e.swing.dur) { e.swing = null; e.attackAnim = null; }
      return;
    }
    if (d > reach) { api.enemyMove(e, w.x, w.y, 105, dt, false); return; }
    e.facing = w.x >= e.x ? 1 : -1; e.cd -= dt;
    if (e.cd <= 0) { e.cd = RAB.TIRED_INTERVAL; e.swing = { t: 0, dur: 0.6, hit: false }; api.sfxAt('swing_staff', e); if (Math.random() < 0.3) api.say(e, ['Hnngh...', 'So... tired...', 'Take... that!'][Math.floor(Math.random() * 3)], 2); }
  }
  function rabbitDown(r) {                                              // the wolf got her: quest failed, back to the glade
    if (!run || run.rabbit !== r || run.over) return; run.over = true;
    G().banner('Quest Failed', 'Clover was defeated... talk to her to try again'); KFW.Sfx.play('ko');
    brief('mistaken', 'Talk to Clover to try again.');
    setTimeout(function () { if (A().scene().id === 'rabbitquest') G().go('forestS', { x: 980, y: 660 }); }, 2800);
  }
  function wolfDown(w) {                                                // you beat the wolf in time
    if (!run || run.wolf !== w || run.over) return; run.over = true;
    var r = run.rabbit; r.hp = Math.max(1, r.hp); A().say(r, 'You did it! I am so sorry I doubted you.', 5);
    Q().complete('mistaken'); brief('mistaken', 'Talk to Clover. Show her the black ticket for a free ramen.');
    setTimeout(function () { if (A().scene().id === 'rabbitquest') G().go('forestS', { x: 980, y: 660 }); }, 3800);
  }

  /* ---------- Clover's dialogue ---------- */
  var RAB_PAGES = [
    'Hmph. Another stranger poking around my forest. Do not touch that wolf - he is staying right where he is. *whack*',
    'The wolves have been howling for days, and folk in black keep showing up from the fortress to free this one. You are not one of them, are you? ...No, I do not believe a word you say.',
    'If you want to leave here in one piece, you will have to prove it. Fight me. Right now!'
  ];
  function talkRabbit(npc) {
    var f = F(), q = Q(), who = 'Clover, Brown Belt', done = (q.times('mistaken') || 0) > 0, heard = f.rabbitTalk >= RAB_PAGES.length, ch = [];
    if (done) {
      if (hasTicket()) ch.push({ label: 'Show her the Tournament Ticket', stay: true, fn: function () { ticket(npc); } });
      ch.push({ label: 'Start Quest', fn: startRabbit }); ch.push({ label: 'Leave' });
      return say(npc, who, 'You again! Thanks for the help with that wolf. I owe you one.', ch);
    }
    if (heard) return say(npc, who, 'You again. Ready to prove yourself?', [{ label: 'Start Quest', fn: startRabbit }, { label: 'Leave' }]);
    say(npc, who, 'Hold it right there, stranger.', [{ label: 'Talk', stay: true, fn: function () { rabbitPage(npc, 0); } }, { label: 'Leave' }]);
  }
  function rabbitPage(npc, i) {
    var last = i >= RAB_PAGES.length - 1;
    say(npc, 'Clover, Brown Belt', RAB_PAGES[i], [last ? { label: 'Start Quest', fn: function () { F().rabbitTalk = RAB_PAGES.length; save(); startRabbit(); } } : { label: 'Next ▶', stay: true, fn: function () { rabbitPage(npc, i + 1); } }, { label: 'Leave', fn: function () { if (last) { F().rabbitTalk = RAB_PAGES.length; save(); } } }]);
  }
  function startRabbit() {
    var q = Q(); if (q.state('mistaken') !== 'active') { if (!q.accept('mistaken')) return; }
    G().banner('Quest Accepted', q.defs.mistaken.name); brief('mistaken', 'Fight Clover until she yields, then defeat the wolf before it gets her.');
    G().go('rabbitquest');
  }
  function ticket(npc) {
    var f = F();
    var done = Q().times('mistaken') || 0;
    if (f.ramenGiven === undefined) f.ramenGiven = Math.max(0, done - (f.ramen || 0));      // migrate old saves
    if (f.ramenGiven >= done) return say(npc, 'Clover, Brown Belt', 'I already gave you a bowl for that one.', [{ label: 'Leave' }]);
    f.ramenGiven++; f.ramen = 0; save();
    var ok = KFW.Inventory.give('food.ramen');
    if (!ok) { var pq = KFW.Account.data().quests; pq.pending = pq.pending || []; pq.pending.push('food.ramen'); }
    say(npc, 'Clover, Brown Belt', 'WHAT?! A black Tournament Ticket?! You... you are the real deal! Congratulations! Here, a free bowl of my best ramen!', [{ label: 'Thank you!', fn: function () { KFW.Inventory.toast('Received: Ramen Bowl'); } }]);
  }

  /* ---------- Bill's dialogue ---------- */
  var PIG_PAGES = [
    'Eek! A person! Oh thank goodness. I... I am lost. I came into these woods and now everything looks the same and there are WOLVES. Did you hear that howling?! Please do not leave me here.',
    'I am a red belt, you know. RED. I am supposed to be fearless. But my knees will not stop shaking. *sniff* I cannot even look at a wolf without wanting to hide behind a tree.',
    'Okay... okay, I will tell you the truth. I did not earn this belt. There was a master, and I paid him SO many coins. A whole sack. He tied it on me and said, "Now you are a red belt." I never finished a single lesson.',
    'Everyone expects a red belt to fight. I cannot. But if you take me back to the Village Square I will stay right behind you, I promise. I cannot help in a fight, but I can... scream. I am VERY good at screaming.'
  ];
  function talkPig(npc) {
    var f = F(), who = 'Peter Pork, Red Belt', heard = f.pigTalk, ch = [];
    if (G().escortActive()) { return A().say(npc, ['Keep going! The square is that way!', 'Is it safe? Is it safe?!', 'Eek! Please watch out for the wolves!'][Math.floor(Math.random() * 3)], 4); }
    if (heard < PIG_PAGES.length) ch.push({ label: 'Talk', stay: true, fn: function () { pigPage(npc); } });
    if (heard >= PIG.TALKS_FOR_QUEST) ch.push({ label: 'Start Quest', fn: function () { startPig(npc); } });
    ch.push({ label: 'Leave' });
    say(npc, who, heard === 0 ? 'Eek! Who is there?!' : heard >= PIG_PAGES.length ? 'Please... will you take me home?' : 'Oh, it is you... can we talk a little more?', ch);
  }
  function pigPage(npc) {
    var f = F(), i = Math.min(f.pigTalk, PIG_PAGES.length - 1); f.pigTalk = Math.min(PIG_PAGES.length, f.pigTalk + 1); save();
    var ch = [];
    if (f.pigTalk < PIG_PAGES.length) ch.push({ label: 'Go on...', stay: true, fn: function () { pigPage(npc); } });
    if (f.pigTalk >= PIG.TALKS_FOR_QUEST) ch.push({ label: 'Start Quest', fn: function () { startPig(npc); } });
    ch.push({ label: 'Leave' });
    say(npc, 'Peter Pork, Red Belt', PIG_PAGES[i], ch);
  }
  function startPig(npc) {
    var q = Q(); if (q.state('bill') !== 'active') { if (!q.accept('bill')) return; }
    G().banner('Quest Accepted', q.defs.bill.name); brief('bill', 'Walk Peter Pork back to the Village Square (no teleporting). Do not let the wolves get him!');
    G().escortStart(npc); A().say(npc, 'Please do not leave me!', 4);
  }
  function arrived() {                                                   // the player and Bill reached the village square
    var q = Q(); if (q.state('bill') !== 'active' || !G().escortActive()) return;
    var pig = G().escortNpc();
    setTimeout(function () {
      if (!G().escortActive() || A().scene().id !== 'hub') return;
      A().say(pig, 'We made it! Thank you, thank you! I will never wander off again!', 6); KFW.Sfx.play('win');
      Q().complete('bill'); brief('bill', 'Talk to Peter Pork in Misty Hollow.');
      setTimeout(function () {
        if (!G().escortActive() || A().scene().id !== 'hub') return;
        A().say(pig, 'I am going to go sit in the bank where it is safe...', 4);
        G().escortWalkAway([{ x: 2220, y: 950 }, { x: 2220, y: 868, direct: true }], function () { /* he is gone; Misty Hollow brings him back the next time you visit */ });
      }, 3600);
    }, 1300);
  }

  /* ---------- hooks ---------- */
  function install() {
    defs();
    var H = KFW.Game.hooks, prevTalk = H.onTalk, prevScene = H.onScene;
    H.onTalk = function (n) { if (n.talkId === 'pig') talkPig(n); else if (n.talkId === 'rabbit') talkRabbit(n); else if (prevTalk) prevTalk(n); };
    H.areaInit = areaInit;
    H.onScene = function (id) {
      if (prevScene) prevScene(id);
      if (id === 'shadow' && KFW.WorldMap) KFW.WorldMap.visit('shadow');
      if (id === 'hub') arrived();
      if (id !== 'rabbitquest') run = null;
    };
    H.onDeath = function () {
      if (G().escortActive()) { G().escortStop(); brief('bill', 'Talk to Peter Pork in Misty Hollow to start again.'); G().banner('You fell...', 'Bill is lost again. Talk to him to try again'); }
      if (run && !run.over) { run.over = true; brief('mistaken', 'Talk to Clover to try again.'); }
    };
    H.onEscortFail = function () { brief('bill', 'Talk to Peter Pork in Misty Hollow to start again.'); };
  }
  document.addEventListener('DOMContentLoaded', function () { setTimeout(install, 0); });
  if (document.readyState !== 'loading') setTimeout(install, 0);
})();
