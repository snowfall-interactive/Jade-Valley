/* ==========================================================
   JADE VALLEY - THE LEGENDARY TOURNAMENT (quest)  +  the Shadow Fortress buffalo on the bench

   1. The big black buffalo sits on a bench in the Shadow Fortress, back turned, sharpening a sword. He only ever says "...".
      Show him the black ticket and he whistles: four gorillas jump you (a scripted defeat). You lose 25% of your coins, the letter (if you have it) and any
      ticket, and wake up in the fortress with the hint "My Letter and some goods were stolen, I need to get it back".
   2. The castle gate in the middle of the fortress leads to the Grand Tournament lobby. A gorilla at the ticket booth says you need a black ticket.
      Get in by: (a) Peter Pork the pig (if you finished "All Bill No Skill" he wanders the lobby and gives you his ticket), or (b) bribing the booth gorilla (5,000 coins).
      Click the arena door: it takes your ticket (or your bribe) and you walk up the stairs into the cage arena.
   3. Talk to the pig announcer in the ring: Start Fight. The cage doors close. Fights: Monkey (purple belt, epic staff), Snake (brown belt, epic sword in its mouth),
      Tiger (red belt, epic sword), then the giant Buffalo champion (twin blades, plus a dodgeable Grand Slam). Dying sends you back to the fortress and resets the quest to the moment you were robbed (a bribe is refunded).
   4. Beat the buffalo: he kneels. Right-click him, take back your ticket and gold: quest complete, 10,000 coins + 500 XP, back to the fortress. Loot: see DROP.

   Every number you may want to change is in TUNE (and the FIGHTERS table) below. Saved in the account: data.tourney = { stage, coins, letter, ticket, pass, fight }.
   Belt skills: the fighters pick skills like every belt enemy does (any skill whose rank is <= their belt), so skills you add later are used automatically.
   ========================================================== */
(function () {
  var KFW = window.KFW;
  var TUNE = {
    COIN_LOSS: 0.25,                      // share of your coins stolen at the scripted defeat
    BRIBE: 5000,
    AMBUSH: { GORILLAS: 4, DMG: 30, SPEED: 178, KILL_AFTER: 7 },        // seconds before the scripted defeat is forced even if you run
    BENCH: { x: 880, y: 676, scale: 1.5 },
    SLAM: { WIND: 1.8, WIN: 0.5, DMG: 50, EVERY: [8, 12] },              // the buffalo's Grand Slam: dodge window (s), damage, seconds between slams
    DROP: { first: { sword: 0.25, armor: 1.0 }, repeat: { sword: 0.15, armor: 0.25 } }
  };
  /* opponents wear real armor: the first two the rare Steelguard set, the last two the epic Black Feather set (their defense cuts your damage: def/(def+200)) */
  var ARMOR_SETS = {
    steel: { head: 'armor.head.rare.steelcirclet', body: 'armor.body.rare.steelbrocade', hands: 'armor.hands.rare.steelbracers', legs: 'armor.legs.rare.steelgreaves', feet: 'armor.feet.rare.steelboots' },
    bf:    { head: 'armor.head.epic.bfmask', body: 'armor.body.epic.bfvest', hands: 'armor.hands.epic.bfbracers', legs: 'armor.legs.epic.bfleggings', feet: 'armor.feet.epic.bfboots' }
  };
  var FIGHTERS = [
    { id: 'monkey',  species: 'monkey',  gender: 'male',   name: 'Banyan Bao',    rank: 5, belt: 'Purple Belt',    weapon: 'weapon.staff.epic', wtype: 'staff', armor: 'steel', hp: 530, interval: 1.0,  dur: 0.5,  reach: 94 },
    { id: 'snake',   species: 'snake',   gender: 'female', name: 'Silent Sissa',  rank: 6, belt: 'Brown Belt',     weapon: 'weapon.sword.epic', wtype: 'sword', armor: 'steel', hp: 590, interval: 1.1,  dur: 0.48, reach: 86 },
    { id: 'tiger',   species: 'tiger',   gender: 'male',   name: 'Ironclaw Zhao', rank: 7, belt: 'Red Belt',       weapon: 'weapon.sword.epic', wtype: 'sword', armor: 'bf', hp: 650, interval: 1.1,  dur: 0.48, reach: 86 },
    { id: 'buffalo', species: 'buffalo', gender: 'male',   name: 'The Dark Beast',   rank: 8, belt: 'Red-Black Belt', weapon: 'weapon.sword.epic.twinblades', wtype: 'sword', armor: 'bf', hp: 1150, interval: 0.95, dur: 0.5, reach: 104, scale: 1.5 }
  ];
  var BRIEF = {
    ambush: 'Show the black ticket to the buffalo in the Shadow Fortress.',
    robbed: 'My Letter and some goods were stolen, I need to get it back.',
    booth: 'I need a black ticket to enter the Grand Arena. Find a way in: ask around the lobby, or bribe the guard.',
    pass: 'Walk through the arena door in the castle lobby.',
    arena: 'Win the tournament and take back what is mine. Talk to the announcer in the ring.',
    beaten: 'Right-click the beaten buffalo and take back your ticket and gold.'
  };
  var DESC = 'A great black buffalo on a bench in the Shadow Fortress did not like my black ticket. He robbed me and took everything I came with, ticket included. The only way to get it back is through the Grand National Fighting Tournament - and the champion who is holding it.';

  var rt = { q: [], ambush: null, fight: null, deathAt: null, hint: false, cheerCd: 0, lastEnemyHp: 0, lastPlayerHp: 100, shock: [], sharpT: 0 };
  function G() { return KFW.Game; }
  function A() { return KFW.Game.api; }
  function Q() { return KFW.Quests; }
  function inv() { return KFW.Inventory; }
  function S() { var d = KFW.Account.data(); if (!d.tourney) d.tourney = { stage: 'none', coins: 0, letter: false, ticket: false, pass: false, fight: 0 }; return d.tourney; }
  function save() { KFW.Account.save(); }
  function active() { return Q().state('tournament') === 'active'; }
  function sid() { return A().scene().id; }
  function later(sec, fn) { rt.q.push({ t: sec, fn: fn, sc: sid() }); }
  function brief(k) { var d = Q().defs.tournament; if (d) d.brief = BRIEF[k]; Q().refresh(); }
  function say(npc, who, text, choices) { KFW.Dialog.open({ who: who, app: npc.app, text: text, choices: choices }); }
  function hasTpl(t) { return inv().has(t); }
  function giveOrPend(tpl) {
    if (inv().give(tpl)) return true;
    var P = KFW.Account.data().quests; P.pending = P.pending || []; P.pending.push(tpl); inv().toast('Bag full - ' + KFW.Items.defs[tpl].name + ' will arrive when you free a slot.', true); return false;
  }
  function look(app, tpl) { return KFW.Items.look(KFW.Items.make(tpl), app); }
  function dark(app, o) { Object.assign(app.colors, { outfit: '#1d1c22', trim: '#c8372d', pants: '#16151a', wraps: '#2a2830', shoes: '#101014' }, o || {}); }
  function ent(sc, fn) { rt.shock.length = 0; return fn; }

  /* ================== the quest log ================== */
  function defs() {
    Q().defs.tournament = { id: 'tournament', name: 'The Legendary Tournament', brief: BRIEF.ambush, custom: true, giver: 'buffalo', giverName: 'The Buffalo', desc: DESC, reward: { xp: 500, coins: 10000 } };
  }

  /* ================== the buffalo on the bench (Shadow Fortress) ================== */
  function benchExtra(sc) {
    if (sc.benchDone) return; sc.benchDone = true; var b = TUNE.BENCH;
    sc.rects.push({ x: b.x - 150, y: b.y - 34, w: 300, h: 56 }); sc.rebuildPaths();
    sc.extras.push({ y: b.y - 6, draw: function (c, cam) {
      var x = b.x - cam.x, y = b.y - cam.y, G2 = KFW.g;
      c.save(); c.translate(x, y); c.save(); c.scale(1, 0.22); G2.ell(c, 0, 12, 170, 170, 'rgba(0,0,0,0.4)', 0); c.restore();
      [-128, 128].forEach(function (lx) { c.fillStyle = '#2a1812'; c.fillRect(lx - 9, -4, 18, 28); c.strokeStyle = KFW.INK; c.lineWidth = 2.4; c.strokeRect(lx - 9, -4, 18, 28); });
      c.beginPath(); c.moveTo(-150, -22); c.lineTo(150, -22); c.lineTo(156, 4); c.lineTo(-156, 4); c.closePath(); G2.paint(c, '#5a3524', 3);
      c.fillStyle = '#6d4430'; c.fillRect(-146, -20, 292, 6); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 2; [-60, 20, 90].forEach(function (px) { c.beginPath(); c.moveTo(px, -20); c.lineTo(px + 4, 3); c.stroke(); });
      c.restore();
    } });
  }
  function ensureBuffalo(sc) {
    benchExtra(sc);
    var ix = sc.npcs.indexOf(sc.buffalo); if (ix >= 0) sc.npcs.splice(ix, 1); sc.buffalo = null;
    sc.enemies = sc.enemies.filter(function (e) { return !e.tAmbush; }); rt.ambush = null;
    if (active() || S().stage !== 'none') return;                                // he is in the arena while the quest runs
    var b = TUNE.BENCH, app = KFW.makeAppearance('buffalo', 'male'); app.name = 'The Dark Beast'; app.rank = 8; app.accessory = 'none';
    Object.assign(app.colors, { outfit: '#1a0f12', trim: '#c9a227', pants: '#16151a', wraps: '#3a2a22', shoes: '#101014' });
    app.equip = Object.assign(KFW.defaultEquip(app), { weapon: look(app, 'weapon.sword.epic.twinblades') });
    var n = A().makeActor(app, b.x, b.y + 2); n.isNpc = true; n.isStatic = true; n.noWander = true; n.sit = true; n.backView = true; n.facing = 1; n.scale = b.scale;
    n.talkId = 'buffalo'; n.talkStand = { x: b.x, y: b.y + 92 }; n.sharpening = true; n.lines = ['...'];
    sc.npcs.push(n); sc.buffalo = n;
  }
  function talkBuffalo(n) {
    var ch = [{ label: 'Hey, I need help figuring out where to go', stay: true, fn: function () { say(n, 'The Buffalo', '...', [{ label: 'Leave' }]); } }];
    if (hasTpl('quest.ticket')) ch.push({ label: 'Show black ticket', fn: function () { startAmbush(n); } });
    ch.push({ label: 'Leave' });
    say(n, 'The Buffalo', '*scrrrrape... scrrrrape...*', ch);
  }

  /* ----- the scripted defeat ----- */
  function startAmbush(n) {
    var sc = A().scene(), p = A().player();
    if (!Q().accept('tournament')) { return; }
    S().stage = 'ambush'; S().fight = 0; S().pass = false; save(); brief('ambush');
    G().banner('Quest Accepted', 'The Legendary Tournament');
    n.sharpening = false; n.backView = false; n.sit = false; n.attackAnim = null; n.facing = p.x >= n.x ? 1 : -1; n.y -= 0;
    rt.ambush = { t: 0, gor: [], spawned: false };
    KFW.Sfx.play('whistle'); A().say(n, '*WHEEEEET*', 3);
    later(0.7, function () { spawnGorillas(sc, n); });
  }
  function spawnGorillas(sc, n) {
    if (!rt.ambush) return; rt.ambush.spawned = true;
    var spots = [[n.x - 190, 640], [n.x + 190, 640], [n.x - 320, 700], [n.x + 320, 700]];
    for (var i = 0; i < TUNE.AMBUSH.GORILLAS; i++) {
      var a = KFW.makeAppearance('gorilla', 'male'); a.name = 'Fortress Brute'; a.rank = 7; a.accessory = 'none'; dark(a);
      var e = A().makeActor(a, spots[i][0], spots[i][1]); e.isEnemy = true; e.scale = 1.25; e.tAmbush = true; e.noBar = true; e.noPlayerHit = true; e.kind = 'tgorilla'; e.hp = e.max = 999; e.mode = 'fight'; e.rank = 7; e.cd = 0.4 + i * 0.25; e.facing = 1;
      e.stepFn = ambushStep; sc.enemies.push(e); rt.ambush.gor.push(e);
    }
    KFW.Sfx.play('warn'); G().banner('Ambush!', 'The buffalo whistled for his gorillas');
  }
  function ambushStep(e, dt) {
    var p = A().player(); e.moving = false; if (p.dead) { e.attackAnim = null; return; }
    if (e.swing) {
      e.swing.t += dt; e.attackAnim = { type: 'fist', k: Math.min(1, e.swing.t / e.swing.dur), alt: e.swing.alt };
      if (!e.swing.hit && e.swing.t >= e.swing.dur * 0.4) { e.swing.hit = true; if (A().dist(e, p) < 100) A().strike(e, p, TUNE.AMBUSH.DMG, { snd: 'fist', big: true }); }
      if (e.swing.t >= e.swing.dur) { e.swing = null; e.attackAnim = null; }
      return;
    }
    var d = A().dist(e, p);
    if (d > 82) { A().enemyMove(e, p.x, p.y, TUNE.AMBUSH.SPEED, dt, false); return; }
    e.facing = p.x >= e.x ? 1 : -1; e.cd -= dt;
    if (e.cd <= 0) { e.cd = 0.8; e.swing = { t: 0, dur: 0.45, hit: false, alt: Math.random() < 0.5 }; A().sfxAt('swing_fist', e); }
  }

  /* ----- theft on death ----- */
  function resetToRobbed() {                                                        // beaten in the arena: back to the moment you were robbed
    var s = S();
    if (s.paidUsed > 0) { inv().addCoins(s.paidUsed); inv().toast('Your ' + s.paidUsed.toLocaleString() + ' coin bribe was returned'); }       // a bribe is refunded; Bill will hand over a ticket again
    s.paidUsed = 0; s.paid = 0; s.pass = false; s.fight = 0; s.stage = 'robbed'; save(); brief('robbed'); rt.hint = true;
  }
  function robbed() {
    var s = S(), lose = Math.floor(inv().coins() * TUNE.COIN_LOSS);
    if (lose > 0) { inv().addCoins(-lose); s.coins = (s.coins || 0) + lose; }
    if (inv().removeTpl('quest.letter', 9)) s.letter = true;
    if (inv().removeTpl('quest.ticket', 9)) s.ticket = true;
    s.stage = 'robbed'; s.pass = false; save(); brief('robbed'); rt.hint = true;
  }

  /* ================== the castle lobby ================== */
  var NAMES = ['Master Lian', 'Iron Fei', 'Madam Qiu', 'Ox Brother Dan', 'Swift Mei', 'Granite Bo', 'Sister Hua', 'Tiger Wen', 'Old Crane', 'Jade Rong', 'Storm Kai', 'Little Zhu'];
  var LINES = ['I trained ten years for this tournament.', 'The champion is twice my size... and twice as mean.', 'No ticket, no arena. Simple as that.', 'Fighters like us do not talk to strangers.', 'Watch your back in the fortress.',
    'I saw a newcomer get dragged out of here last week.', 'Hmph.', 'The master sits above it all, watching. Never cheers.', 'Strong hands, quiet mouth.', 'The cage doors lock once the fight starts.', 'Do not stare at the gorillas.'];
  function setupLobby(sc) {
    if (!sc.built) {
      sc.built = true; var L = KFW.Castle.LB, species = ['panda', 'monkey', 'tiger', 'mantis', 'turtle', 'snake', 'crocodile', 'goose', 'wolf', 'fox', 'duck', 'ox', 'gorilla', 'peacock', 'rabbit', 'wolf'];
      var bt = L.booth, a = KFW.makeAppearance('gorilla', 'male'); a.name = 'Ticket Gorilla'; a.rank = 7; a.accessory = 'none'; dark(a, { trim: '#c9a227' });
      var g0 = A().makeActor(a, bt.x, bt.y - 36); g0.scale = 1.25; g0.isNpc = true; g0.isStatic = true; g0.noWander = true; g0.talkId = 'tbooth'; g0.talkStand = { x: bt.x, y: bt.y + 80 }; g0.facing = -1; sc.npcs.push(g0); sc.booth = g0;
      L.roam.forEach(function (p, i) {
        var sp = species[i % species.length], ap = KFW.makeAppearance(sp, Math.random() < 0.5 ? 'male' : 'female'); ap.name = NAMES[i % NAMES.length]; ap.rank = 5 + Math.floor(Math.random() * 4); ap.accessory = 'none';
        dark(ap, { outfit: ['#1d1c22', '#2a1218', '#12202c', '#2c2412'][i % 4], trim: ['#c8372d', '#c9a227', '#9aa3ad'][i % 3] });
        var n = A().makeActor(ap, p[0], p[1]); n.isNpc = true; n.home = { x: p[0], y: p[1] }; n.roam = { w: 260, h: 160 }; n.wait = 1 + Math.random() * 5; n.lines = LINES; n.facing = Math.random() < 0.5 ? 1 : -1; sc.npcs.push(n);
      });
      sc.rebuildPaths();
    }
    var pg = sc.npcs.indexOf(sc.pig); if (pg >= 0) sc.npcs.splice(pg, 1); sc.pig = null;
    if (Q().times('bill') > 0) {                                                    // Peter Pork is only here if you walked him home
      var pa = KFW.makeAppearance('pig', 'male'); pa.name = 'Peter Pork'; pa.rank = 7; pa.accessory = 'none';
      Object.assign(pa.colors, { outfit: '#8a4a2e', trim: '#f2c14e', pants: '#4a3a30', wraps: '#caa05a', shoes: '#3a2a22' });
      var pn = A().makeActor(pa, 1250, 1000); pn.isNpc = true; pn.talkId = 'lobbypig'; pn.home = { x: 1250, y: 1000 }; pn.roam = { w: 360, h: 220 }; pn.wait = 2; pn.facing = -1;
      pn.lines = ['I am NEVER entering a tournament.', 'So many strong people... my knees...', 'I bought a belt once. Do not tell.']; sc.npcs.push(pn); sc.pig = pn;
    }
    sc.doors[0].check = arenaDoorCheck;
  }
  function boothText() { return 'Welcome to the Grand National Fighting Tournament - the most popular fighting event in the whole country! The greatest fighters on the map step into that cage. And you? ...You need a black ticket to enter. No ticket, no arena.'; }
  function talkBooth(n) {
    var s = S(), ch = [];
    ch.push({ label: 'Talk', stay: true, fn: function () {
      if (active() && s.stage === 'robbed') { s.stage = 'booth'; save(); brief('booth'); G().banner('Quest Updated', 'Find a way into the arena'); }
      say(n, 'Ticket Gorilla', boothText(), pageTwo(n));
    } });
    if (active() && (s.stage === 'booth' || s.stage === 'pass')) ch.push({ label: 'Bribe him (' + TUNE.BRIBE.toLocaleString() + ' coins)', stay: true, fn: function () { bribe(n); } });
    if (active() && (s.stage === 'booth' || s.stage === 'pass') && hasTpl('quest.ticket') && !s.pass) ch.push({ label: 'Hand over the black ticket', stay: true, fn: function () { handTicket(n); } });
    ch.push({ label: 'Leave' });
    say(n, 'Ticket Gorilla', 'Tickets. Black ones only.', ch);
  }
  function handTicket(n) {
    var s = S(); if (!inv().removeTpl('quest.ticket', 1)) return;
    s.pass = true; s.paid = 0; s.stage = 'pass'; save(); brief('pass'); KFW.Sfx.play('coin');
    say(n, 'Ticket Gorilla', '...A black one. Real. *tears the stub, keeps the ticket* Go on in. The arena door is on the right.', [{ label: 'Leave' }]);
  }
  function pageTwo(n) {
    var s = S(), ch = [];
    if (active() && (s.stage === 'booth' || s.stage === 'pass')) ch.push({ label: 'Bribe him (' + TUNE.BRIBE.toLocaleString() + ' coins)', stay: true, fn: function () { bribe(n); } });
    if (active() && (s.stage === 'booth' || s.stage === 'pass') && hasTpl('quest.ticket') && !s.pass) ch.push({ label: 'Hand over the black ticket', stay: true, fn: function () { handTicket(n); } });
    ch.push({ label: 'Leave' }); return ch;
  }
  function bribe(n) {
    var s = S();
    if (s.pass || hasTpl('quest.ticket')) return say(n, 'Ticket Gorilla', 'You already have what you need. Go through the arena door.', [{ label: 'Leave' }]);
    if (inv().coins() < TUNE.BRIBE) return say(n, 'Ticket Gorilla', 'That is not ' + TUNE.BRIBE.toLocaleString() + ' coins. Do not waste my time.', [{ label: 'Leave' }]);
    inv().spend(TUNE.BRIBE); KFW.Sfx.play('coin'); s.pass = true; s.paid = TUNE.BRIBE; s.stage = 'pass'; save(); brief('pass');
    say(n, 'Ticket Gorilla', '...*pockets the coins*... I never saw you. The arena door is on the right. Go.', [{ label: 'Leave' }]);
  }
  function talkLobbyPig(n) {
    var s = S(), who = 'Peter Pork, Red Belt', ch = [];
    if (!active()) return say(n, who, 'Oh, hello again! Honestly, I just stand around here where it is safe. Nobody asks a pig to fight... Thank you again for the walk home!', [{ label: 'Leave' }]);
    if (hasTpl('quest.ticket') || s.pass) return say(n, who, 'You have a way in now? Good luck in there! Please be careful!', [{ label: 'Leave' }]);
    ch.push({ label: 'I was robbed. I need a ticket.', stay: true, fn: function () {
      say(n, who, 'Robbed?! Oh no, oh no... and after you walked me all the way home. Listen - I do not plan on fighting anyone, ever. Take my black ticket. Please. Go get your things back!', [{ label: 'Thank you, Peter Pork', fn: function () {
        giveOrPend('quest.ticket'); KFW.Sfx.play('win'); inv().toast('Received: Tournament Ticket (quest item)'); s.stage = 'pass'; save(); brief('pass'); A().say(n, 'Good luck!', 3);
      } }]);
    } });
    ch.push({ label: 'Leave' });
    say(n, who, 'Oh! It is you! Are you entering the tournament? Rather you than me!', ch);
  }
  function arenaDoorCheck() {
    var s = S(), sc = A().scene();
    if (!active()) { A().toast('The arena is closed to you.', true); return false; }
    if (hasTpl('quest.ticket')) { inv().removeTpl('quest.ticket', 1); }
    else if (s.pass) { s.pass = false; s.paidUsed = s.paid || 0; s.paid = 0; }
    else { A().toast('No ticket, no arena!', true); A().say(sc.booth, 'TICKET! NO TICKET, NO ENTRY!', 3); KFW.Sfx.play('warn'); return false; }
    s.stage = 'arena'; save(); brief('arena'); KFW.Sfx.play('coin'); return true;
  }

  /* ================== the cage arena ================== */
  function setupArena(sc) {
    var AR = KFW.Castle.AR;
    if (!sc.built) {
      sc.built = true;
      var ma = KFW.makeAppearance('peacock', 'male'); ma.name = 'Master Pale Plume'; ma.rank = 8; ma.accessory = 'none'; dark(ma, { outfit: '#14131a', trim: '#c9a227' });
      Object.assign(ma.colors, { fur: '#f6f6fb', marking: '#ffffff', belly: '#ffffff', eyes: '#3fa0ff' });
      var m = A().makeActor(ma, AR.vip.x, AR.vip.y + 4); m.isNpc = true; m.isStatic = true; m.noWander = true; m.sit = true; m.facing = 1; m.lines = ['...']; sc.npcs.push(m); sc.master = m;
      [[-150, 1], [-82, 1], [82, -1], [150, -1]].forEach(function (g2, i) {
        var a = KFW.makeAppearance('gorilla', i % 2 ? 'male' : 'female'); a.name = 'Master\'s Guard'; a.rank = 7; a.accessory = 'none'; dark(a, { trim: '#c9a227' });
        var gn = A().makeActor(a, AR.vip.x + g2[0], AR.vip.y + 24); gn.scale = 1.25; gn.isNpc = true; gn.isStatic = true; gn.noWander = true; gn.facing = g2[1]; gn.lines = ['...', '*stares*']; sc.npcs.push(gn);
      });
      var pa = KFW.makeAppearance('pig', 'male'); pa.name = 'Hoggart'; pa.rank = 6; pa.accessory = 'hat'; Object.assign(pa.colors, { outfit: '#8a1f2c', trim: '#f2c14e', pants: '#14131a', wraps: '#efe4c6', shoes: '#101014' });
      var an = A().makeActor(pa, 1200, 980); an.isNpc = true; an.isStatic = true; an.noWander = true; an.talkId = 'announcer'; an.talkStand = { x: 1200, y: 1060 }; an.facing = 1; sc.announcer = an; sc.npcs.push(an);
      sc.rebuildPaths();
    }
    // fresh state every visit
    sc.enemies.length = 0; sc.npcs = sc.npcs.filter(function (n) { return n.talkId !== 'bossKneel'; }); A().resetNpcList && 0;
    G().npcs = sc.npcs; sc.announcer.hidden = false; sc.announcer.x = 1200; sc.announcer.y = 980; sc.announcer.path = []; sc.announcer.walkAway = false;
    sc.setCage(true); sc.cageK = 1; sc.cageTarget = 1; sc.cheer = 0; sc.extras.length = 0; rt.fight = { phase: 'idle', e: null, hp: 0 };
    if (S().stage === 'beaten') { /* the champion was beaten already: bring him back kneeling so the quest can be finished */ spawnKneeling(sc); sc.setCage(false); sc.cageK = 0; sc.cageTarget = 0; sc.announcer.hidden = true; }
    G().banner('Grand National Tournament', S().stage === 'beaten' ? 'Take back what is yours' : 'Speak with the announcer to begin');
  }
  function fighterSpec() { return FIGHTERS[Math.min(S().fight, FIGHTERS.length - 1)]; }
  function talkAnnouncer(n) {
    var s = S(), sp = fighterSpec(), who = 'Hoggart, the Announcer', F = rt.fight;
    if (!active()) return say(n, who, 'The cage is closed to outsiders. Out you go!', [{ label: 'Leave' }]);
    if (F && F.phase !== 'idle') return say(n, who, 'Focus on the fight!', [{ label: 'Leave' }]);
    var txt = s.fight === 0 ? 'LADIES AND GENTLEMEN! A brave newcomer steps into the cage! The first challenger is ' + sp.name + ', ' + sp.belt + ' - the quick-handed monkey! Are you ready?!' :
      s.fight < 3 ? 'WHAT A FIGHT! The crowd is on its feet! Next up: ' + sp.name + ', ' + sp.belt + '! Are you ready for round ' + (s.fight + 1) + '?!' :
      'THE FINAL BOUT! The reigning champion, the giant THE DARK BEAST, enters the cage! Nobody has ever beaten him. Are you ready?!';
    say(n, who, txt, [{ label: 'Start Fight', fn: function () { startFight(n); } }, { label: 'Wait' }]);
  }
  function startFight(an) {
    var sc = A().scene(), sp = fighterSpec(), p = A().player(), AR = KFW.Castle.AR; if (rt.fight.phase !== 'idle') return;
    rt.fight = { phase: 'intro', e: null, hp: 0, spec: sp }; A().say(an, 'LET THE FIGHT BEGIN!', 4); KFW.Sfx.play('gong'); sc.cheer = 1;
    G().banner('Round ' + (S().fight + 1) + ' of 4', sp.name + ' - ' + sp.belt);
    // the announcer leaves through the east door
    an.isStatic = false; an.walkAway = true; an.path = [{ x: 1700, y: 980 }, { x: 1860, y: 980 }];
    later(2.6, function () { an.hidden = true; an.walkAway = false; an.path = []; });
    // the fighter walks in from the east
    later(1.2, function () { spawnFighter(sc, sp); });
  }
  function spawnFighter(sc, sp) {
    var app = KFW.makeAppearance(sp.species, sp.gender); app.name = sp.name; app.rank = sp.rank; app.accessory = 'none';
    dark(app, sp.id === 'monkey' ? { outfit: '#4a2a6e', trim: '#d9d9d9' } : sp.id === 'snake' ? { outfit: '#4a2a14', trim: '#f2c14e' } : sp.id === 'tiger' ? { outfit: '#8a1f1a', trim: '#2b1b16' } : { outfit: '#1a0f12', trim: '#c9a227', pants: '#16151a' });
    var eq = { weapon: look(app, sp.weapon) }, defSum = 0, set = ARMOR_SETS[sp.armor];
    Object.keys(set).forEach(function (sl) { eq[sl] = look(app, set[sl]); defSum += KFW.Items.defs[set[sl]].def; });
    app.equip = Object.assign(KFW.defaultEquip(app), eq);
    var e = A().makeActor(app, 1960, 980); e.defVal = defSum; e.isEnemy = true; e.tFighter = true; e.kind = 'tfighter'; e.hp = e.max = sp.hp; e.mode = 'wait'; e.invuln = true; e.rank = sp.rank; e.cd = 1; e.skT = 3 + Math.random() * 2; e.facing = -1;
    e.weaponTpl = sp.weapon; e.wtype = sp.wtype; e.reach = sp.reach; e.swingInt = sp.interval; e.swingDur = sp.dur; e.dmgVal = KFW.Items.BASE_ATK + KFW.Items.defs[sp.weapon].atk; if (sp.scale) e.scale = sp.scale;
    e.stepFn = function (en, dt) { A().enemyMove(en, 1400, 980, 150, dt, true); en.moving = true; if (Math.hypot(1400 - en.x, 980 - en.y) < 4) { en.moving = false; en.stepFn = null; arrived(sc, en, sp); } };
    e.onDown = sp.id === 'buffalo' ? bossDown : fighterDown; if (sp.id === 'buffalo') { e.preFn = bossPre; e.gsNext = 1e9; }
    sc.enemies.push(e); rt.fight.e = e; rt.fight.hp = e.hp; KFW.Sfx.play(sp.id === 'buffalo' ? 'grand_slam' : 'warn'); if (sp.id === 'buffalo') G().banner('THE DARK BEAST', 'The reigning champion');
  }
  function arrived(sc, e, sp) {
    if (!rt.fight || rt.fight.e !== e) return;
    var p = A().player();
    if (!sc.inCage(p.x, p.y, 20)) { p.x = 1000; p.y = 980; p.path = []; }               // you cannot be locked out of your own fight
    sc.setCage(false); rt.fight.phase = 'count'; A().stopAttack();
    later(0.8, function () { A().countdown('3'); KFW.Sfx.play('warn'); });
    later(1.65, function () { A().countdown('2'); KFW.Sfx.play('warn'); });
    later(2.5, function () { A().countdown('1'); KFW.Sfx.play('warn'); });
    later(3.35, function () { A().countdown('FIGHT!'); KFW.Sfx.play('gong'); sc.cheer = 1; if (rt.fight && rt.fight.e === e) { e.invuln = false; e.mode = 'fight'; e.facing = p.x >= e.x ? 1 : -1; rt.fight.phase = 'fight'; if (sp.id === 'buffalo') e.gsNext = A().time() + 5; } });
  }
  function endFightOpen(sc) { sc.setCage(true); sc.announcer.hidden = false; sc.announcer.x = 1860; sc.announcer.y = 980; sc.announcer.isStatic = false; sc.announcer.walkAway = true; sc.announcer.path = [{ x: 1600, y: 980 }, { x: 1200, y: 990 }]; later(3.5, function () { sc.announcer.walkAway = false; sc.announcer.isStatic = true; sc.announcer.path = []; }); }
  function fighterDown(e) {                                                     // enemyDown has already set e.dying: the main loop fades him out
    var sc = A().scene(); if (!rt.fight || rt.fight.e !== e) return;
    rt.fight.phase = 'idle'; var s = S(); s.fight++; save(); sc.cheer = 1; KFW.Sfx.play('cheer'); KFW.Sfx.play('win');
    G().banner('Opponent Defeated!', 'Round ' + s.fight + ' of 4'); A().say(sc.announcer, 'WHAT A VICTORY!', 3);
    later(2.4, function () { endFightOpen(sc); });
  }
  function spawnKneeling(sc) {
    var sp = FIGHTERS[3], app = KFW.makeAppearance('buffalo', 'male'); app.name = 'The Dark Beast'; app.rank = 8; app.accessory = 'none';
    Object.assign(app.colors, { outfit: '#1a0f12', trim: '#c9a227', pants: '#16151a', wraps: '#3a2a22', shoes: '#101014' });
    var keq = { weapon: null }; Object.keys(ARMOR_SETS.bf).forEach(function (sl) { keq[sl] = look(app, ARMOR_SETS.bf[sl]); });
    app.equip = Object.assign(KFW.defaultEquip(app), keq);
    var n = A().makeActor(app, 1400, 980); makeKneel(sc, n); return n;
  }
  function makeKneel(sc, n) {
    n.kneel = true; n.isNpc = true; n.isEnemy = false; n.isStatic = true; n.noWander = true; n.scale = 1.5; n.hp = 1; n.talkId = 'bossKneel'; n.talkStand = { x: n.x, y: n.y + 96 }; n.path = []; n.attackAnim = null; n.tell = false; n.showHp = false;
    n.lines = ['...']; if (sc.npcs.indexOf(n) < 0) sc.npcs.push(n);
  }
  function bossPre(e, dt) {                                                     // the Grand Slam: a long, loud wind-up and a 1 second dodge window
    var sc = A().scene(), p = A().player(), T = A().time(), SL = TUNE.SLAM;
    if (e.mode !== 'fight' || p.dead) return false;
    var G1 = e.gs;
    if (G1) {
      G1.t += dt; var t = G1.t, wk = SL.WIND * 0.82;
      var k = t < wk ? 0.7 * (t / wk) : Math.min(1, 0.7 + 0.3 * ((t - wk) / (SL.WIND - wk)));
      e.attackAnim = { type: 'slamup', k: k, alt: false }; e.facing = p.x >= e.x ? 1 : -1; e.moving = false; e.lift = t < wk ? 14 * (t / wk) : 14 * Math.max(0, 1 - (t - wk) / 0.2);
      if (!G1.hit && t >= SL.WIND) {
        G1.hit = true; e.lift = 0; e.tell = false; KFW.Sfx.play('grand_slam'); sc.cheer = 1; KFW.Sfx.play('gasp'); A().resolveIncoming();
        rt.shock.push({ x: e.x, y: e.y, t0: T, sc: sc });
        sc.extras.push({ y: e.y + 5, born: T, draw: function (c, cam, TT) { var u = (TT - this.born) / 0.7; if (u > 1) return; c.save(); c.globalAlpha = 1 - u; c.scale(1, 0.35); c.beginPath(); c.arc((e.x - cam.x), (e.y - cam.y) / 0.35, 40 + u * 330, 0, 6.3); c.lineWidth = 12 * (1 - u) + 2; c.strokeStyle = '#ffd34d'; c.stroke(); c.restore(); } });
      }
      if (t >= SL.WIND + 0.55) { e.gs = null; e.attackAnim = null; e.lift = 0; e.cd = 1.1; e.swing = null; e.gsNext = T + SL.EVERY[0] + Math.random() * (SL.EVERY[1] - SL.EVERY[0]); }
      return true;
    }
    if (T >= e.gsNext && !e.swing && !e.skill) {
      e.gs = { t: 0, hit: false }; e.tell = true; e.path = []; A().say(e, 'GRAND SLAM!', 2.4); KFW.Sfx.play('slam_warn');
      A().armIncoming(e, 'gslam', SL.WIND, SL.WIN, SL.DMG); return true;
    }
    return false;
  }
  function bossDown(e) {                                                        // the champion kneels instead of fading away
    var sc = A().scene(); if (!rt.fight || rt.fight.e !== e) return;
    var ix = sc.enemies.indexOf(e); if (ix >= 0) sc.enemies.splice(ix, 1);
    e.dying = false; e.dyingT = 0; e.invuln = false; e.stepFn = null; e.preFn = null; e.swing = null; e.skill = null; e.gs = null; e.lift = 0; e.mode = 'wait';
    e.app.equip = Object.assign({}, e.app.equip, { weapon: null }); makeKneel(sc, e); rt.fight.phase = 'idle'; var s = S(); s.fight = 4; s.stage = 'beaten'; save(); brief('beaten'); sc.cheer = 1;
    KFW.Sfx.play('cheer'); KFW.Sfx.play('gong'); KFW.Sfx.play('win'); G().banner('THE CHAMPION HAS FALLEN!', 'Take back what is yours'); A().say(e, '...no...', 4);
  }
  function talkKneel(n) {
    var s = S();
    say(n, 'The Dark Beast', '*pant... pant...* ...Take it. Take it and go. Just... leave me.', [{ label: 'Take back my ticket and gold', fn: function () { finish(n); } }, { label: 'Leave' }]);
  }
  function finish(n) {
    var s = S(), first = Q().times('tournament') === 0, D = first ? TUNE.DROP.first : TUNE.DROP.repeat, sc = A().scene(), loot = [];
    if (s.coins > 0) { inv().addCoins(s.coins); KFW.Sfx.play('coin'); }
    if (!hasTpl('quest.ticket')) giveOrPend('quest.ticket');
    if (s.letter && !hasTpl('quest.letter')) giveOrPend('quest.letter');
    var gotCoins = s.coins || 0;
    if (Math.random() < D.sword) { giveOrPend('weapon.sword.epic.twinblades'); loot.push('Curved Bandit Twinblades'); }
    if (Math.random() < D.armor) { var pc = KFW.Items.BF_PIECES[Math.floor(Math.random() * KFW.Items.BF_PIECES.length)]; giveOrPend(pc); loot.push(KFW.Items.defs[pc].name); }
    s.stage = 'none'; s.coins = 0; s.letter = false; s.ticket = false; s.pass = false; s.fight = 0; save();
    Q().complete('tournament'); brief('ambush');
    inv().toast('Took back ' + gotCoins.toLocaleString() + ' coins, your ticket' + (loot.length ? ' - Loot: ' + loot.join(', ') : ''));
    A().busy(true); later(0.01, function () { /* keep the scene running for the banner */ });
    setTimeout(function () { A().busy(false); G().go('shadow', { x: 1300, y: 700 }); }, 3800);
  }
  function talkAnnouncerHook(n) { return talkAnnouncer(n); }


  /* ================== the lobby door guard: the castle stays locked until you have spoken to The Dark Beast ================== */
  var GUARD = { HOME: { x: 1160, y: 662 }, DMG: 10, SPEED: 270, PUSH: 150, SAY: 'Get out of here!' };
  function lobbyLocked() { return !(active() || (Q().times('tournament') || 0) > 0); }
  function setupGuard(sc) {
    sc.npcs = sc.npcs.filter(function (n) { return !n.tGuard; }); sc.guard = null; rt.shove = null;
    var door = sc.doors.filter(function (d) { return d.id === 'castle'; })[0];
    if (door) door.check = function () { if (!lobbyLocked()) return true; startShove(sc); return false; };
    if (!lobbyLocked()) return;
    var a = KFW.makeAppearance('gorilla', 'male'); a.name = 'Door Guard'; a.rank = 8; a.accessory = 'none'; dark(a, { trim: '#c9a227' });
    var g0 = A().makeActor(a, GUARD.HOME.x, GUARD.HOME.y); g0.scale = 1.25; g0.isNpc = true; g0.isStatic = true; g0.noWander = true; g0.tGuard = true; g0.noClick = true; g0.facing = 1; g0.lines = ['...'];
    sc.npcs.push(g0); sc.guard = g0;
  }
  function startShove(sc) {
    var g0 = sc.guard, p = A().player(); if (!g0 || rt.shove || p.dead) return;
    p.path = []; rt.shove = { ph: 'walk', t: 0, hit: false, px: p.x, py: p.y }; g0.isStatic = false; g0.path = [];
    KFW.Sfx.play('warn');
  }
  function shoveStep(sc, dt, p) {
    var S2 = rt.shove, g0 = sc.guard; if (!S2 || !g0) return;
    S2.t += dt; g0.moving = false;
    if (S2.ph === 'walk') {
      var d = A().dist(g0, p); g0.facing = p.x >= g0.x ? 1 : -1;
      if (d > 74 && S2.t < 3.5) { A().enemyMove(g0, p.x, p.y, GUARD.SPEED, dt, false); g0.moving = true; }
      else { S2.ph = 'shove'; S2.t = 0; A().say(g0, GUARD.SAY, 2.6); KFW.Sfx.play('shove_wind'); }
    } else if (S2.ph === 'shove') {
      g0.attackAnim = { type: 'fist', k: Math.min(1, S2.t / 0.4), alt: false };
      if (!S2.hit && S2.t >= 0.18) {
        S2.hit = true; S2.fx = p.x; S2.fy = p.y; KFW.Sfx.play('shove'); A().sfxAt('hit_fist', p);
        if (!p.dead) { p.hp = Math.max(1, p.hp - GUARD.DMG); A().addFloat(p, String(GUARD.DMG), { big: true, color: '#ff6a5a' }); p.lastHit = A().time(); p.shake = 0.4; KFW.Sfx.play('hurt_player'); A().setBars && A().setBars(); }
        p.path = []; A().stopAttack();
      }
      if (S2.hit) {                                              // fly backwards, away from the gate (south), never into a wall
        var k = Math.min(1, (S2.t - 0.18) / 0.35), e = 1 - Math.pow(1 - k, 2), ny = S2.fy + GUARD.PUSH * e, nx = S2.fx + (S2.fx < g0.x ? -1 : 1) * 30 * e;
        if (!sc.blocked(nx, ny, 12)) { p.x = nx; p.y = ny; }
        p.path = [];
      }
      if (S2.t >= 0.4) g0.attackAnim = null;
      if (S2.t >= 0.9) { S2.ph = 'back'; S2.t = 0; }
    } else {
      A().enemyMove(g0, GUARD.HOME.x, GUARD.HOME.y, 150, dt, false); g0.moving = true;
      if (Math.hypot(g0.x - GUARD.HOME.x, g0.y - GUARD.HOME.y) < 6 || S2.t > 5) { g0.x = GUARD.HOME.x; g0.y = GUARD.HOME.y; g0.moving = false; g0.isStatic = true; g0.path = []; g0.facing = 1; rt.shove = null; }
    }
  }

  /* ================== per-frame work ================== */
  function tick(dt, p) {
    var i, sc = A().scene(), id = sc.id;
    for (i = rt.q.length - 1; i >= 0; i--) { var j = rt.q[i]; j.t -= dt; if (j.t <= 0) { rt.q.splice(i, 1); if (j.sc === id) { try { j.fn(); } catch (e) { console.error(e); } } } }
    if (id === 'shadow') {
      if (sc.guard) shoveStep(sc, dt, p);
      var b = sc.buffalo;
      if (b && b.sharpening) { b.attackAnim = { type: 'sharpen', k: (A().time() * 0.22) % 1 }; rt.sharpT -= dt; if (rt.sharpT <= 0) { rt.sharpT = 0.55 + Math.random() * 0.2; A().sfxAt('shing', b); } }
      if (rt.ambush && rt.ambush.spawned && !p.dead) { rt.ambush.t += dt; if (rt.ambush.t > TUNE.AMBUSH.KILL_AFTER && rt.ambush.gor[0]) A().strike(rt.ambush.gor[0], p, 99999, { noCrit: true, big: true }); }
    }
    if (id === 'tarena') {
      if (sc.cheer > 0) sc.cheer = Math.max(0, sc.cheer - dt * 0.35);
      var F = rt.fight; if (sc.cageTarget === 0 && sc.cageK < 0.5 && !sc.inCage(p.x, p.y, 4) && !p.dead) { p.x = Math.max(660, Math.min(1740, p.x)); p.y = Math.max(730, Math.min(1240, p.y)); p.path = []; }
      if (F && F.e && F.phase === 'fight') {                                       // the crowd reacts to big hits
        var e = F.e; rt.cheerCd -= dt;
        if (e.hp < F.hp - Math.max(10, e.max * 0.05) && rt.cheerCd <= 0) { rt.cheerCd = 1.4; sc.cheer = Math.min(1, sc.cheer + 0.7); KFW.Sfx.play('cheer', 0.8); F.hp = e.hp; }
        if (p.hp < rt.lastPlayerHp - 18 && rt.cheerCd <= 0) { rt.cheerCd = 1.4; sc.cheer = Math.min(1, sc.cheer + 0.5); KFW.Sfx.play('gasp', 0.8); }
        F.hp = Math.min(F.hp, e.hp);
      }
      rt.lastPlayerHp = p.hp;
    }
  }

  /* ================== hooks ================== */
  function install() {
    defs();
    var H = KFW.Game.hooks, prevTalk = H.onTalk, prevScene = H.onScene, prevDeath = H.onDeath, prevTick = H.onTick, prevTravel = null, lastScene = 'hub';
    H.onTalk = function (n) {
      if (n.talkId === 'buffalo') talkBuffalo(n); else if (n.talkId === 'tbooth') talkBooth(n); else if (n.talkId === 'lobbypig') talkLobbyPig(n);
      else if (n.talkId === 'announcer') talkAnnouncerHook(n); else if (n.talkId === 'bossKneel') talkKneel(n); else if (prevTalk) prevTalk(n);
    };
    H.onTick = function (dt, p, npcs) { tick(dt, p); if (prevTick) prevTick(dt, p, npcs); };
    H.onScene = function (id) {
      if (prevScene) prevScene(id);
      var sc = A().sceneById(id), s = S();
      if (id === 'shadow') {
        ensureBuffalo(sc); setupGuard(sc);
        if (rt.hint) { rt.hint = false; setTimeout(function () { G().banner('The Legendary Tournament', 'My Letter and some goods were stolen, I need to get it back'); }, 700); }
        if (lastScene === 'lobby' && active() && s.stage === 'arena') { s.stage = 'pass'; s.pass = true; save(); brief('pass'); }    // you walked out: the doorman keeps your place
      } else if (id === 'lobby') {
        setupLobby(sc);
        if (lastScene === 'tarena' && active() && s.stage === 'arena' && s.fight < 4 && !rt.diedNow) { s.pass = true; s.paid = s.paidUsed || 0; s.paidUsed = 0; s.stage = 'pass'; save(); brief('pass'); }       // left the arena on your own: the pass is given back
      } else if (id === 'tarena') setupArena(sc);
      rt.diedNow = false; lastScene = id; rt.q = rt.q.filter(function (j) { return j.sc === id; });
    };
    H.onDeath = function () {
      var id = sid(), s = S();
      if (id === 'shadow' && rt.ambush && rt.ambush.spawned) { rt.deathAt = 'shadow'; robbed(); G().banner('You were beaten down...', 'Everything you came with is gone'); }
      else if (id === 'lobby' || id === 'tarena') { rt.deathAt = id; rt.diedNow = true; if (id === 'tarena' && s.stage === 'arena') { /* ticket was used up at the door: progress stays, get in again */ } }
      if (rt.fight) { rt.fight.phase = 'idle'; }
      if (prevDeath) prevDeath();
    };
    H.respawnTarget = function () {
      var d = rt.deathAt; rt.deathAt = null;
      if (d === 'shadow' || d === 'lobby' || d === 'tarena') { var s = S(); if (d === 'tarena') { resetToRobbed(); } return { id: 'shadow', spawn: { x: 1300, y: 700 } }; }
      return null;
    };
    var Gm = KFW.Game, prevLock = Gm.travelLocked;
    Gm.travelLocked = function () { return (prevLock ? prevLock() : false) || (sid() === 'tarena' && (rt.fight && rt.fight.phase !== 'idle' || S().stage === 'beaten')); };
  }
  KFW.Tournament = {
    tune: TUNE, fighters: FIGHTERS,
    debug: function (step) {
      var s = S();
      if (step === 'reset') { s.stage = 'none'; s.coins = 0; s.letter = false; s.ticket = false; s.pass = false; s.fight = 0; delete KFW.Account.data().quests.log.tournament; var q = KFW.Account.data().quests; if (q.active === 'tournament') q.active = null; save(); Q().refresh(); return 'Tournament reset.'; }
      if (!active()) Q().accept('tournament');
      if (step === 'robbed') { s.stage = 'robbed'; save(); brief('robbed'); return 'You are "robbed" - go to the castle lobby.'; }
      if (step === 'pass') { s.stage = 'pass'; s.pass = true; save(); brief('pass'); return 'You have a pass: use the arena door in the lobby.'; }
      if (step === 'boss') { s.stage = 'pass'; s.pass = true; s.fight = 3; save(); brief('pass'); KFW.Game.go('lobby'); return 'Jumped to the final fight: click the arena door, then talk to the announcer.'; }
      return 'steps: robbed | pass | boss | reset';
    }
  };
  document.addEventListener('DOMContentLoaded', function () { setTimeout(install, 0); });
  if (document.readyState !== 'loading') setTimeout(install, 0);
})();
