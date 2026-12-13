/* ==========================================================
   JADE VALLEY - game loop (v8)
   Scenes: the village (hub), the Jade Dojo and the Jade Arena. Each scene has its own npcs, dummies and enemies.
   Combat: auto attacks, skills (js/skills.js), evasion, enemy AI, regen, death and respawn.
   ========================================================== */
(function () {
  var KFW = window.KFW, World = KFW.World, g = KFW.g;
  var canvas, ctx, vw = 0, vh = 0, dpr = 1;
  var running = false, last = 0, T = 0;
  var cam = { x: 0, y: 0 };
  var player = null, marker = null, pending = null, busy = false;
  var SPEED = 215, NPC_SPEED = 62, CHAR_SCALE = 1.15;
  var EMOTE_LEN = { wave: 2.2, bow: 1.7, kungfu: 2.6 };
  var MAX_HP = 100, MAX_SP = 100, SP_REGEN = 10, DUMMY_RESET = 5;
  var HP_REGEN = 10, REGEN_DELAY = 10;                        // 10 HP per second after 10 s without combat
  var SKILL_RANGE = { backflip: 130, fury: 105 };
  var ENEMY_DMG = [2, 2, 3], ENEMY_XP = [0, 0, 0];   // opponents give no XP: the quest reward is the only XP
  var scene = null, hubScene = null, dojoScene = null, arenaScene = null, bankScene = null, bridgeScene = null, ringScene = null, woodScene = null, lakeScene = null, toadScene = null, forestNScene = null, forestSScene = null, forestWScene = null, rabbitScene = null, shadowScene = null, shadowBridge = null, lobbyScene = null, tarenaScene = null, students = null, masterApp = null;
  function sceneById(id) { return id === 'dojo' ? dojoScene : id === 'arena' ? arenaScene : id === 'bank' ? bankScene : id === 'duelbridge' ? bridgeScene : id === 'dojoring' ? ringScene : id === 'darkwood' ? woodScene : id === 'lake' ? lakeScene : id === 'toadarena' ? toadScene : id === 'forestN' ? forestNScene : id === 'forestS' ? forestSScene : id === 'forestW' ? forestWScene : id === 'rabbitquest' ? rabbitScene : id === 'shadow' ? shadowScene : id === 'shadowbridge' ? shadowBridge : id === 'lobby' ? lobbyScene : id === 'tarena' ? tarenaScene : hubScene; }
  var arena = { state: 'idle', round: 0, t: 0, enemy: null, step: 0 };
  var floats = [];

  var Game = KFW.Game = { player: null, npcs: [], hooks: {} };
  function $(id) { return document.getElementById(id); }
  function toast(m, bad) { if (KFW.Inventory && KFW.Inventory.toast) KFW.Inventory.toast(m, bad); }

  /* ---------- helpers ---------- */
  function makeActor(app, x, y) {
    return { hp: 100, max: 100, sp: 100, app: app, x: x, y: y, path: [], moving: false, facing: 1, emote: '', emoteT: 0, t: Math.random() * 10, say: '', sayT: 0, cdAt: {}, aura: 0 };
  }
  function stepActor(a, dt, speed) {
    a.t += dt;
    if (a.emote) { a.emoteT += dt; if (a.emoteT > (EMOTE_LEN[a.emote] || 2)) { a.emote = ''; a.emoteT = 0; } }
    if (a.sayT > 0) a.sayT -= dt;
    if (a.aura > 0) a.aura = Math.max(0, a.aura - dt);
    a.moving = false;
    if (a.path.length) {
      var p = a.path[0], dx = p.x - a.x, dy = p.y - a.y, d = Math.sqrt(dx * dx + dy * dy), s = speed * dt;
      if (d <= s) { a.x = p.x; a.y = p.y; a.path.shift(); }
      else { a.x += dx / d * s; a.y += dy / d * s; }
      if (Math.abs(dx) > 1) a.facing = dx > 0 ? 1 : -1;
      a.moving = true;
      a.emote = ''; a.emoteT = 0;
    }
  }
  function say(a, text, secs) { a.say = text; a.sayT = secs || 5; }
  function emote(a, name) { if (a.moving) return; a.emote = name; a.emoteT = 0; }
  function charH(a) { return a.h || KFW.characterHeight(a.app) * CHAR_SCALE * (a.scale || 1); }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  /* ---------- the village ---------- */
  var IDLE_LINES = ['Lovely morning for training!', 'Have you tried the dumplings?', 'The cherry trees are in bloom.', 'Mind the pond, it is deeper than it looks.',
    'I am practising my stance.', 'Peace and quiet at last.', 'Did you see that cloud? Shaped like a bun!', 'Hi-yah! ...oh, hello.'];
  var SHOPS = [
    { id: 'gear', kind: 'gear', tier: 'hub', species: 'ox', name: 'Brawn', title: "Ox's Armory", x: 1170, y: 1326, stallX: 1170, stallY: 1290, stand: { x: 1255, y: 1380 } },
    { id: 'food', kind: 'food', tier: 'hub', species: 'duck', name: 'Quackers', title: "Duck's Kitchen", x: 1830, y: 1326, stallX: 1830, stallY: 1290, stand: { x: 1745, y: 1380 } }
  ];

  function makeHub() {
    return {
      id: 'hub', name: 'Village Square', W: World.W, H: World.H, spawn: World.spawn, npcs: [], dummies: [], enemies: [],
      doors: [{ id: 'dojo', to: 'dojo', rect: { x: 730, y: 735, w: 100, h: 140 }, stand: { x: 780, y: 945 } },
              { id: 'bank', to: 'bank', rect: { x: 2170, y: 735, w: 100, h: 140 }, stand: { x: 2220, y: 945 } },
              { id: 'forest', to: 'darkwood', gate: true, rect: { x: 104, y: 1520, w: 132, h: 160 }, stand: { x: 265, y: 1676 }, spawn: null }],
      gates: [{ x: 170, y: 1670, label: 'Dark Forest' }],
      signs: [{ x: 780, y: 905, title: 'Jade Dojo', w: 120 }, { x: 2220, y: 905, title: 'Jade Bank', w: 120 }],
      findPath: function (a, b, c, d) { return World.findPath(a, b, c, d); },
      blocked: function (x, y, pad) { pad = pad || 0; if (Math.hypot(x - 110, (y - 1666) * 1.2) < 18 + pad || Math.hypot(x - 230, (y - 1666) * 1.2) < 18 + pad) return true; return World.blocked(x, y, pad); },
      draw: function (c, cm, w, h, t, ents) { World.draw(c, cm, w, h, t, ents); }
    };
  }

  /* ---------- NPC fighters: weapon by belt tier, personality ----------
     beginner (orange and lower): common + uncommon weapons.  intermediate (above orange, below red): rare + epic.  advanced (red and up): legendary.
     Rare, epic and legendary weapons do not exist yet, so those tiers fight with their fists for now. Some NPCs always use fists. */
  function weaponPool(tier) {
    var rar = tier === 'beginner' ? ['common', 'uncommon'] : tier === 'intermediate' ? ['rare', 'epic'] : ['legendary'], D = KFW.Items.defs;
    return Object.keys(D).filter(function (id) { return D[id].kind === 'weapon' && !D[id].noPool && rar.indexOf(D[id].rarity) >= 0; });
  }
  function giveLoadout(n, forceFists) {
    var pool = weaponPool(KFW.rankTier(n.app.rank));
    n.fists = forceFists || !pool.length || Math.random() < 0.3;
    if (!n.fists) {
      n.weaponTpl = pool[Math.floor(Math.random() * pool.length)];
      n.app.equip = Object.assign(KFW.defaultEquip(n.app), { weapon: KFW.Items.look(KFW.Items.make(n.weaponTpl), n.app) });
    }
    var r = Math.random(); n.personality = r < 0.3 ? 'snarky' : r < 0.65 ? 'friendly' : 'neutral';
  }

  function spawnVillagers() {
    var list = hubScene.npcs; list.length = 0;
    var spots = [[1300, 1180], [1700, 1200], [1500, 900], [1050, 1000], [2000, 1010], [1500, 1550], [800, 1060], [2250, 1130]];
    var used = {};
    spots.forEach(function (s, i) {
      var app = KFW.randomAppearance();
      if (used[app.species] > 1) app = KFW.randomAppearance();
      used[app.species] = (used[app.species] || 0) + 1;
      var n = makeActor(app, s[0], s[1]);
      n.isNpc = true; n.duelable = true; n.app.rank = Math.floor(Math.random() * 3);      // white, yellow or orange only (beginner belts)
      n.wait = 1 + Math.random() * 5; n.home = { x: s[0], y: s[1] };
      giveLoadout(n);
      list.push(n);
    });
    SHOPS.forEach(function (sh) {                                      // shopkeepers: static, orange belt
      var a = KFW.makeAppearance(sh.species, 'male');
      a.name = sh.name; a.accessory = sh.species === 'duck' ? 'hat' : 'headband'; a.rank = 2;
      if (sh.species === 'ox') { a.colors.outfit = '#2f5d8a'; a.colors.trim = '#f2c14e'; } else { a.colors.outfit = '#d9622b'; }
      var n = makeActor(a, sh.x, sh.y);
      n.isNpc = true; n.isShopkeeper = true; n.isStatic = true; n.shop = sh; sh.actor = n;
      list.push(n);
    });
  }

  /* ---------- the dojo and the arena ---------- */
  function newDummy(x, y) { return { isDummy: true, x: x, y: y, hp: 100, max: 100, lastHit: -99, shake: 0, name: 'Training Dummy' }; }

  function setupDojoWorld() {
    // master: black belt crocodile
    var m = KFW.makeAppearance('crocodile', 'male');
    m.name = 'Master Snapjaw'; m.rank = KFW.MAX_RANK; m.accessory = 'none';
    masterApp = m;
    // students: green belt or lower, exactly one green
    students = [];
    var greenIdx = Math.floor(Math.random() * 8);
    for (var i = 0; i < 8; i++) {
      var a = KFW.randomAppearance(); a.rank = i === greenIdx ? 3 : Math.floor(Math.random() * 3); students.push(a);
    }
    dojoScene = KFW.Interiors.dojo(); arenaScene = KFW.Interiors.arena();
    var list = dojoScene.npcs; list.length = 0; dojoScene.dummies.length = 0;
    dojoScene.dummySpots.forEach(function (p, i) {
      var d = newDummy(p[0], p[1]); dojoScene.dummies.push(d); dojoScene.circles.push({ x: p[0], y: p[1], r: 24 });
      var s = makeActor(students[i], p[0] + (p[0] < 650 ? -64 : 64), p[1] + 2);
      if (students[i].rank >= 3) { s.duelable = true; giveLoadout(s, true); }      // the dojo's green belt duels with fists + skills only
      s.isNpc = true; s.isStatic = true; s.train = d; s.trainT = i * 0.37; s.facing = p[0] < 650 ? 1 : -1; s.studentLine = true;
      list.push(s);
    });
    [[180, 470], [1120, 470], [430, 760], [870, 760]].forEach(function (p, i) {
      var s = makeActor(students[4 + i], p[0], p[1]);
      if (students[4 + i].rank >= 3) { s.duelable = true; giveLoadout(s, true); }
      s.isNpc = true; s.isStatic = true; s.noWander = true; s.studentLine = true; s.facing = p[0] < 650 ? 1 : -1; s.wait = 2 + i;
      list.push(s);
    });
    var mm = makeActor(masterApp, dojoScene.masterSpot.x, dojoScene.masterSpot.y);
    mm.isNpc = true; mm.isStatic = true; mm.talkId = 'master'; mm.talkStand = { x: 650, y: 395 }; mm.facing = 1;
    list.push(mm);
    dojoScene.rebuildPaths();
    setupBankWorld();
  }

  /* the bank: three gray goose tellers behind booths, plus a few customers in plain clothes (no belts) */
  var BANK_LINES = ['Mind the queue, please.', 'Coins are safest in the bank.', 'I just need to check my balance.', 'Thirty slots per page, can you believe it?', 'Such a lovely lobby.',
    'I keep all my dumplings money here.', 'The geese here are very polite.', 'Do not push!'];
  function setupBankWorld() {
    bankScene = KFW.Interiors.bank();
    var list = bankScene.npcs; list.length = 0; bankScene.hotspots.length = 0;
    bankScene.booths.forEach(function (b, i) {
      var a = KFW.makeAppearance('goose', i === 1 ? 'female' : 'male');
      a.name = ['Gertie', 'Gander', 'Gilda'][i]; a.noBelt = true; a.accessory = i === 1 ? 'none' : 'hat';
      a.colors.outfit = ['#2f5d8a', '#8a2433', '#2f7d6b'][i]; a.colors.trim = '#f2c14e';
      var n = makeActor(a, b.x, b.tellerY);
      n.isNpc = true; n.isStatic = true; n.talkId = 'bankTeller'; n.talkStand = b.stand; n.facing = 1; n.bankLines = true; n.teller = true;
      list.push(n);
      bankScene.hotspots.push({ rect: { x: b.x - 116, y: 322, w: 232, h: 62 }, npc: n });
    });
    bankScene.hotspots = bankScene.hotspots.slice(-3);
    bankScene.roamSpots.forEach(function (p, i) {                      // customers: normal Chinese clothes, no belt
      var a = KFW.randomAppearance(); a.noBelt = true; a.accessory = Math.random() < 0.5 ? 'hat' : 'none';
      var n = makeActor(a, p[0], p[1]);
      n.isNpc = true; n.noBelt = true; n.bankLines = true; n.wait = 1 + i; n.home = { x: p[0], y: p[1] }; n.roam = { w: 300, h: 140 };
      list.push(n);
    });
    bankScene.rebuildPaths();
  }

  function setupArena() {
    var list = arenaScene.npcs; list.length = 0; arenaScene.enemies.length = 0; arenaScene.dummies.length = 0;
    var seats = arenaScene.seatSpots.slice();
    students.forEach(function (a, i) {
      var p = seats[i], s = makeActor(a, p[0], p[1]);
      s.isNpc = true; s.isStatic = true; s.sit = true; s.studentLine = true; s.cheer = true; s.facing = p[0] < 650 ? 1 : -1;
      list.push(s);
    });
    var mm = makeActor(masterApp, arenaScene.masterSpot.x, arenaScene.masterSpot.y);
    mm.isNpc = true; mm.isStatic = true; mm.sit = true; mm.talkId = 'arenaMaster'; mm.talkStand = { x: 650, y: 445 }; mm.facing = 1;
    list.push(mm);
    arena.state = 'idle'; arena.round = 0; arena.enemy = null; arena.t = 0; arena.step = 0;
  }

  function setupRing(fighterApp) {                       // everyone in the dojo watches the duel (the master is not there)
    var list = ringScene.npcs; list.length = 0; ringScene.enemies.length = 0;
    var seats = ringScene.seatSpots, k = 0;
    students.forEach(function (a) {
      if (a === fighterApp || k >= seats.length) return;
      var p = seats[k++], sp = makeActor(a, p[0], p[1]);
      sp.isNpc = true; sp.isStatic = true; sp.sit = true; sp.studentLine = true; sp.cheer = true; sp.facing = p[0] < 650 ? 1 : -1;
      list.push(sp);
    });
  }

  /* ==========================================================
     ADVENTURE AREAS: Dark Forest (darkwood), Shufu's Lake (lake) and the Toad Swamp (toadarena)
     All numbers you may want to tune are in AREA. Enemies here wander until you hit one; hitting one wakes the whole group (no deaggro).
     Gates stay sealed (scene.locked) until every enemy that is alive in the area has been beaten once (the lake frog does not count).
     ========================================================== */
  var AREA = {
    WOLF_HP: 150, ELITE_HP: 200, FROG_HP: 500, RESPAWN: 60, DROP: 0.10,
    WOLF_XP: 5, WOLF_GOLD: 10, ELITE_XP: 10, ELITE_GOLD: 20,           // elite = normal + 5 xp / + 10 gold
    // wolf damage = bare-hand attack + weapon attack (same as the player), at the weapon's own swing speed
    HAND_DMG: 10, FOOT_DMG: 15, TONGUE_DMG: 30, TONGUE_WINDOW: 2.0      // giant toad
  };
  var hubGateSpawn = { x: 265, y: 1676 }, frogWarn = null, tornado = null, dodgeEl = null;
  var ESCORT_DMG_MULT = 0.4;                                 // the pig takes 40% of what a hit would normally deal
  /* Shadow Fortress duelists (all numbers here): peacock = throwing dagger 50% / hand + kick 50%, gorilla = fist slam 25% / hammer 75%.
     Only the dagger and the fist slam can be dodged (press Dodge / SPACE inside the window that ends the moment the hit lands). */
  var FORT = { KNIFE_DMG: 40, PEA_MELEE: 25, KNIFE_WIN: 0.25, KNIFE_RELEASE: 0.5, KNIFE_FLIGHT: 0.4, KNIFE_CHANCE: 0.5, KNIFE_RANGE: 460,
               GOR_FIST_DMG: 50, GOR_FIST_WIN: 0.5, GOR_FIST_WIND: 1.0, GOR_FIST_CHANCE: 0.25, DODGE_CD: 0.9, DODGE_ANIM: 0.5 };
  var incoming = null, projectiles = [], escort = null;

  function defReduction() { var d = KFW.Account.data(); return d && d.inventory ? KFW.Items.reduction(KFW.Items.totals(d.inventory.equip).def) : 0; }
  function bfBonusNow() { var d = KFW.Account.data(); return d && d.inventory ? KFW.Items.bfAtkBonus(d.inventory.equip) : 0; }
  function critNow() { var d = KFW.Account.data(); return d && d.inventory ? KFW.Items.critChance(d.inventory.equip) : 0; }
  function toadBonusNow() { var d = KFW.Account.data(); return d && d.inventory ? KFW.Items.toadBonus(d.inventory.equip) : 0; }
  function weaponsOf(rar) { var D = KFW.Items.defs; return Object.keys(D).filter(function (k) { return D[k].kind === 'weapon' && !D[k].noPool && D[k].rarity === rar; }); }
  function aliveCount() { return scene.enemies.filter(function (e) { return e.area && !e.frogLake && !e.dying && e.hp > 0; }).length; }

  function wolfApp(elite, name) {
    var a = KFW.makeAppearance('wolf', Math.random() < 0.5 ? 'male' : 'female');
    a.name = name; a.noBelt = true; a.accessory = 'none';
    Object.assign(a.colors, { outfit: '#3a3f46', trim: '#6b7078', pants: '#2c2f36', wraps: '#4a4f58', shoes: '#2a2a2e' });
    if (elite) Object.assign(a.colors, { fur: '#4a4f5a', marking: '#2a2d34', eyes: '#e8453a', outfit: '#5a2a2a', pants: '#2a1c1c' });
    return a;
  }
  function randomSpot(sc, minD, others) {
    var B = sc.def.bounds, i, x, y;
    for (i = 0; i < 80; i++) {
      x = B.x1 + 60 + Math.random() * (B.x2 - B.x1 - 120); y = B.y1 + 50 + Math.random() * (B.y2 - B.y1 - 90);
      if (sc.blocked(x, y, 26) || Math.hypot(x - sc.spawn.x, y - sc.spawn.y) < minD) continue;
      if (others.some(function (o) { return Math.hypot(o.x - x, o.y - y) < 130; })) continue;
      return { x: x, y: y };
    }
    return { x: sc.spawn.x - 300, y: sc.spawn.y };
  }
  function newWolfSpec(sc, elite, rar) {
    var pool = weaponsOf(rar), taken = sc.enemies.map(function (e) { return e.home || e; });
    return { elite: elite, weapon: pool[Math.floor(Math.random() * pool.length)], home: randomSpot(sc, 320, taken) };
  }
  function spawnWolf(sc, spec) {
    var D = KFW.Items.defs, wd = D[spec.weapon], WT = KFW.Items.WEAPON_TYPE[wd.wtype];
    var e = makeActor(wolfApp(spec.elite, spec.elite ? 'Elite Wolf' : 'Bandit Wolf'), spec.home.x, spec.home.y);
    e.isEnemy = true; e.area = true; e.kind = 'wolf'; e.passive = true; e.aggro = false; e.group = sc.id; e.mode = 'wander'; e.spec = spec; e.home = spec.home;
    e.hp = e.max = spec.elite ? AREA.ELITE_HP : AREA.WOLF_HP; e.rank = -1; e.cd = 1; e.skT = 99; e.elite = !!spec.elite; e.scale = spec.elite ? 1.2 : 1;
    e.weaponTpl = spec.weapon; e.wtype = wd.wtype; e.reach = Math.max(62, WT.range * 0.8 * e.scale);
    e.swingInt = KFW.Items.interval(wd.spd); e.swingDur = Math.min(0.62, e.swingInt * 0.92);
    e.dmgVal = KFW.Items.BASE_ATK + wd.atk;
    e.app.equip = Object.assign(KFW.defaultEquip(e.app), { weapon: KFW.Items.look(KFW.Items.make(spec.weapon), e.app) });
    e.wt = Math.random() * 3; e.facing = Math.random() < 0.5 ? 1 : -1;
    sc.enemies.push(e); return e;
  }
  function wolfWander(e, dt) {
    if (escort && !escort.walk && scene.npcs.indexOf(escort.npc) >= 0 && dist(e, escort.npc) < 170) { aggroGroup(e); return; }   // wolves hunt the pig you are escorting
    e.wt -= dt;
    if (e.wt <= 0) {
      e.wt = 2 + Math.random() * 4; e.tgt = null;
      if (Math.random() < 0.6) { var tx = e.home.x + (Math.random() - 0.5) * 360, ty = e.home.y + (Math.random() - 0.5) * 220; if (!scene.blocked(tx, ty, 26)) e.tgt = { x: tx, y: ty }; }
    }
    if (e.tgt) { enemyMove(e, e.tgt.x, e.tgt.y, 52, dt, false); if (Math.hypot(e.tgt.x - e.x, e.tgt.y - e.y) < 8) e.tgt = null; }
  }
  function aggroGroup(e) {                                                   // only the wolves you actually hit fight you (one hit wolf = one attacker); they never calm down
    if (e.aggro) return; e.aggro = true; e.mode = 'fight'; e.cd = 0.6 + Math.random() * 0.8; e.tgt = null;
  }
  function areaKill(e) {
    var sc = scene, Inv = KFW.Inventory;
    if (e.kind === 'frog') { frogDown(e); return; }
    var xp = e.elite ? AREA.ELITE_XP : AREA.WOLF_XP, gold = e.elite ? AREA.ELITE_GOLD : AREA.WOLF_GOLD;
    Inv.addCoins(gold); KFW.Progress.addXp(xp);
    addFloat(e, '+' + xp + ' XP', { color: '#9ad0ff' }); setTimeout(function () { addFloat(e, '+' + gold + ' coin', { color: '#ffd34d' }); }, 250);
    if (Math.random() < AREA.DROP) {
      if (Inv.give(e.weaponTpl)) Inv.toast('The wolf dropped: ' + KFW.Items.defs[e.weaponTpl].name + '!');
      else Inv.toast('Bag full - the wolf dropped a ' + KFW.Items.defs[e.weaponTpl].name + ' but you could not carry it.', true);
    }
    sc.respawns = sc.respawns || []; sc.respawns.push({ at: T + AREA.RESPAWN, spec: e.spec });
  }

  function resetArea(sc) { sc.npcs.length = 0; sc.enemies.length = 0; sc.extras.length = 0; sc.respawns = []; sc.cleared = false; sc.locked = true; sc.hunt = false; }
  function initWood() {
    var sc = woodScene; resetArea(sc);
    var n = 3 + (Math.random() < 0.5 ? 1 : 0);
    for (var i = 0; i < n; i++) spawnWolf(sc, newWolfSpec(sc, false, 'rare'));
    sc.rebuildPaths(); setTimeout(function () { Game.banner('Dark Forest', 'Defeat every wolf to open the gates'); }, 500);
  }
  function initLake() {
    var sc = lakeScene, i; resetArea(sc);
    for (var i = 0; i < 2; i++) spawnWolf(sc, newWolfSpec(sc, false, 'rare'));
    for (i = 0; i < 3; i++) spawnWolf(sc, newWolfSpec(sc, true, 'uncommon'));
    // the giant toad sits in the lake: visible HP bar, cannot be clicked or reached
    var f = makeActor({ name: 'Giant Toad', species: 'wolf', colors: {}, accessory: 'none' }, 1000, 720);
    f.isEnemy = true; f.area = true; f.kind = 'frog'; f.frogLake = true; f.sub = true; f.invuln = true; f.noClick = true; f.mode = 'wait'; f.hp = f.max = AREA.FROG_HP;
    f.h = 210; f.facing = -1; f.croakCd = 3; f.drawFn = drawFrog; sc.enemies.push(f); sc.frog = f;
    // Shufu, fishing at the end of the pier
    var a = KFW.makeAppearance('fox', 'male'); a.name = 'Shufu'; a.rank = KFW.MAX_RANK; a.accessory = 'hat';
    Object.assign(a.colors, { outfit: '#6a2a1e', trim: '#2b1b16', pants: '#2a2420', wraps: '#8a5a34', shoes: '#2a1a12' });
    var n = makeActor(a, 1000, 872); n.isNpc = true; n.isStatic = true; n.noWander = true; n.talkId = 'shufu'; n.talkStand = { x: 1000, y: 952 }; n.facing = 1; n.fishing = true;
    sc.npcs.push(n); sc.shufu = n;
    sc.extras.push({ y: 873, draw: function (c, cam, t) {                                // fishing rod, line and bobber
      var hx = n.x + 24 - cam.x, hy = n.y - 66 - cam.y, tx = hx + 120, ty = hy - 46, bx = n.x + 90 - cam.x, by = n.y - 78 - cam.y + Math.sin(t * 2) * 2.4;
      if (tornado) return;
      c.strokeStyle = '#6b4a2a'; c.lineWidth = 4.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(hx, hy + 22); c.quadraticCurveTo(hx + 60, hy - 30, tx, ty); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + 14, (ty + by) / 2 + 20, bx, by); c.stroke();
      g.ell(c, bx, by, 4.8, 4.8, '#e8453a', 1.6); g.ell(c, bx, by - 2, 3, 2, '#ffffff', 0);
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(bx, by + 4, 9 + (t * 8 % 12), 3 + (t * 3 % 4), 0, 0, 6.3); c.stroke();
    } });
    sc.rebuildPaths(); setTimeout(function () { Game.banner("Shufu's Lake", 'Defeat the wolves to open the gates'); }, 500);
    if (Game.hooks.areaEnter) Game.hooks.areaEnter('lake');
  }
  function forestInit(sc, id, wolves, banner) {
    resetArea(sc);
    for (var i = 0; i < wolves; i++) spawnWolf(sc, newWolfSpec(sc, false, 'rare'));
    sc.rebuildPaths();
    if (Game.hooks.areaInit) Game.hooks.areaInit(id, sc);
    if (banner) setTimeout(function () { if (scene === sc) Game.banner(sc.name, banner); }, 500);
  }
  function initForestN() { forestInit(forestNScene, 'forestN', 2 + (Math.random() < 0.5 ? 1 : 0), 'Defeat every wolf to open the gates'); }
  function initForestS() { forestInit(forestSScene, 'forestS', 2 + (Math.random() < 0.5 ? 1 : 0), 'Defeat every wolf to open the gates'); }
  function initForestW() { forestInit(forestWScene, 'forestW', 2 + (Math.random() < 0.5 ? 1 : 0), 'Defeat every wolf to open the gates'); }
  function initRabbit() { var sc = rabbitScene; resetArea(sc); sc.locked = false; sc.cleared = true; sc.rebuildPaths(); if (Game.hooks.areaInit) Game.hooks.areaInit('rabbitquest', sc); }
  function initToad() {
    var sc = toadScene; resetArea(sc); sc.locked = false;
    var f = makeActor({ name: 'Giant Toad', species: 'wolf', colors: {}, accessory: 'none' }, 650, 400);
    f.isEnemy = true; f.area = true; f.kind = 'frog'; f.mode = 'frog'; f.hp = f.max = AREA.FROG_HP; f.h = 210; f.hitW = 92; f.drawFn = drawFrog;
    f.fs = 'idle'; f.fsT = 1.2; f.tongueCd = 5 + Math.random() * 2; f.facing = 1;
    sc.enemies.push(f); sc.frog = f; frogWarn = null; sc.rebuildPaths();
    setTimeout(function () { KFW.Sfx.play('croak'); Game.banner('The Corrupted Toad', 'Press SPACE to dodge its tongue!'); f.croakK = 1; }, 700);
  }

  /* ---------- the giant toad ---------- */
  function drawFrog(c, a, x, y, al) {
    if (al !== undefined) c.globalAlpha = al;
    var f = { t: a.t, facing: a.facing, hop: a.hopK, croak: a.croakK, hand: a.handK, foot: a.footK, tongue: a.tongueK, windup: a.windK, hurt: a.hurtK, dead: a.dying ? Math.min(1, a.dyingT / 0.8) : 0, sub: a.sub };
    if (a.tongueK > 0) { f.tx = a.ttx - a.x; f.ty = a.tty - a.y; }
    KFW.Frog.draw(c, x, y, f);
    if (al !== undefined) c.globalAlpha = 1;
  }
  function frogDown(e) {
    KFW.Sfx.play('ribbit'); frogWarn = null; hideDodge();
    Game.banner('Giant Toad Defeated!', 'It shrinks away with a sad little ribbit...');
    setTimeout(function () { KFW.Sfx.play('win'); }, 600);
    if (Game.hooks.onFrogDefeated) Game.hooks.onFrogDefeated();
    setTimeout(function () { if (running && scene === toadScene) Game.go('lake', { x: 1000, y: 850 }); }, 3800);
  }
  function frogStep(e, dt) {
    e.hurtK = Math.max(0, (e.hurtK || 0) - dt * 3); e.croakK = Math.max(0, (e.croakK || 0) - dt * 1.6);
    if (player.dead) { e.hopK = 0; return; }
    var B = toadScene.def.bounds, d = dist(e, player);
    if (e.fs !== 'tongue') e.tongueCd -= dt;
    if (e.fs === 'idle' || e.fs === 'hopwait') {
      e.facing = player.x >= e.x ? 1 : -1; e.fsT -= dt; e.hopK = 0;
      if (e.fsT > 0) return;
      if (e.tongueCd <= 0) { e.fs = 'tongue'; e.fsT = 0; frogWarn = { t: 0, dur: AREA.TONGUE_WINDOW, braced: false }; KFW.Sfx.play('warn'); setTimeout(function () { KFW.Sfx.play('croak'); }, 250); e.croakK = 1; return; }
      if (d <= 170) { e.fs = Math.random() < 0.6 ? 'hand' : 'foot'; e.fsT = 0; e.hit = false; if (e.fs === 'foot') KFW.Sfx.play('croak'); return; }
      e.fs = 'hop'; e.fsT = 0; e.hopDur = 0.75;
      var k = Math.max(0, d - 120), m = Math.min(k, 260); e.hx0 = e.x; e.hy0 = e.y; e.hx1 = e.x + (player.x - e.x) / d * m; e.hy1 = e.y + (player.y - e.y) / d * m;
      e.hx1 = Math.max(B.x1 + 70, Math.min(B.x2 - 70, e.hx1)); e.hy1 = Math.max(B.y1 + 40, Math.min(B.y2 - 10, e.hy1)); KFW.Sfx.play('hop'); return;
    }
    if (e.fs === 'hop') {
      e.fsT += dt; var k2 = Math.min(1, e.fsT / e.hopDur); e.hopK = k2; e.x = e.hx0 + (e.hx1 - e.hx0) * k2; e.y = e.hy0 + (e.hy1 - e.hy0) * k2; e.facing = player.x >= e.x ? 1 : -1;
      if (k2 >= 1) { e.hopK = 0; e.fs = 'idle'; e.fsT = 0.35; KFW.Sfx.play('thud'); }
      return;
    }
    if (e.fs === 'hand' || e.fs === 'foot') {
      var dur = e.fs === 'hand' ? 0.9 : 1.15; e.fsT += dt; var kk = Math.min(1, e.fsT / dur);
      if (e.fs === 'hand') e.handK = kk; else e.footK = kk;
      if (!e.hit && kk >= 0.5) {
        e.hit = true; KFW.Sfx.play('thud');
        if (dist(e, player) < (e.fs === 'hand' ? 175 : 150)) strike(e, player, e.fs === 'hand' ? AREA.HAND_DMG : AREA.FOOT_DMG, { noDodge: true, big: true });
        else addFloat(player, 'Miss', { color: '#ffffff' });
        if (e.fs === 'foot') KFW.Sfx.play('splash');
      }
      if (kk >= 1) { e.handK = 0; e.footK = 0; e.fs = 'idle'; e.fsT = 0.8; }
      return;
    }
    if (e.fs === 'tongue') {
      e.fsT += dt; e.facing = player.x >= e.x ? 1 : -1;
      if (e.fsT < AREA.TONGUE_WINDOW) { e.windK = e.fsT / AREA.TONGUE_WINDOW; if (frogWarn) frogWarn.t = e.fsT; e.ttx = player.x; e.tty = player.y - 40; return; }
      if (!e.fired) {                                                   // the window is over: shoot the tongue
        e.fired = true; e.windK = 1; e.ft = 0; KFW.Sfx.play('tongue'); e.ttx = player.x; e.tty = player.y - 40;
        if (frogWarn && frogWarn.braced) { player.dodgeAnim = { t: 0, dur: 0.55, dir: player.x < e.x ? -1 : 1 }; KFW.Sfx.play('dodge'); addFloat(player, 'Dodged!', { color: '#9ad0ff', big: true }); e.landed = false; e.dodged = true; }
        else { e.dodged = false; e.landed = false; }
        frogWarn = null; hideDodge(); return;
      }
      e.ft += dt; var tk = e.ft / 0.45; e.tongueK = tk < 0.4 ? tk / 0.4 : Math.max(0, 1 - (tk - 0.4) / 0.6);
      if (!e.landed && tk >= 0.4) { e.landed = true; if (!e.dodged) { strike(e, player, AREA.TONGUE_DMG, { noDodge: true, big: true }); KFW.Sfx.play('thud'); } }
      if (tk >= 1) { e.tongueK = 0; e.windK = 0; e.fired = false; e.fs = 'idle'; e.fsT = 1.0; e.tongueCd = 7 + Math.random() * 3; }
    }
  }
  function hideDodge() { if (dodgeEl) dodgeEl.classList.add('hidden'); }
  Game.dodge = function () {
    if (!player || player.dead) return;
    if (frogWarn) { if (frogWarn.braced) return; frogWarn.braced = true; KFW.Sfx.play('dodge'); addFloat(player, 'Ready!', { color: '#9ad0ff' }); return; }
    // Shadow Fortress: the dodge only works if it is pressed inside the window that ends the moment the attack lands (too early or too late = hit)
    if (!incoming || incoming.hitAt <= T || T < (player.dodgeLock || 0)) return;
    player.dodgeLock = T + FORT.DODGE_CD; player.dodgeT = T;
    player.dodgeAnim = { t: 0, dur: FORT.DODGE_ANIM, dir: player.x < incoming.e.x ? -1 : 1 }; KFW.Sfx.play('dodge');
  };

  /* ---------- Shadow Fortress duelists ---------- */
  function pickPlan(e) {
    var r = Math.random();
    if (e.special === 'peacock') return r < FORT.KNIFE_CHANCE ? 'knife' : r < FORT.KNIFE_CHANCE + (1 - FORT.KNIFE_CHANCE) / 2 ? 'fist' : 'kick';
    return r < FORT.GOR_FIST_CHANCE ? 'slam' : 'hammer';
  }
  function resolveIncoming() {
    var I = incoming; incoming = null; if (!I) return;
    var e = I.e; if (e.dying || player.dead) return;
    var proj = projectiles.filter(function (p) { return p.from === e; })[0];
    if (I.kind === 'slam' && dist(e, player) > 140) { addFloat(player, 'Miss', { color: '#ffffff' }); return; }
    var ok = player.dodgeT !== undefined && player.dodgeT >= I.hitAt - I.win - 0.001 && player.dodgeT <= I.hitAt + 0.001;
    if (ok) { addFloat(player, 'Dodged!', { color: '#9ad0ff', big: true }); KFW.Sfx.play('dodge'); if (proj) proj.pass = true; }
    else { if (proj) proj.dead = true; strike(e, player, I.dmg, { big: true, snd: I.kind === 'knife' ? 'sword' : I.kind === 'gslam' ? 'hammer' : 'fist' }); }
  }
  function fortressAI(e, dt, d) {
    var A = e.act;
    if (!A) {
      if (!e.plan) e.plan = pickPlan(e);
      var P = e.plan, reach = P === 'knife' ? FORT.KNIFE_RANGE : P === 'hammer' ? (e.reach || 70) : P === 'slam' ? 90 : 80;
      if (d > reach) { enemyMove(e, player.x, player.y, 118, dt, false); return; }
      e.facing = player.x >= e.x ? 1 : -1; e.cd -= dt;
      if (e.cd > 0) return;
      e.cd = 0; e.plan = null; sfxAt('warn', e);
      if (P === 'knife') { var tot = FORT.KNIFE_RELEASE + FORT.KNIFE_FLIGHT; e.act = { kind: P, t: 0, dur: tot + 0.15, hit: false }; incoming = { kind: 'knife', e: e, hitAt: T + tot, win: FORT.KNIFE_WIN, total: tot, dmg: FORT.KNIFE_DMG }; }
      else if (P === 'slam') { e.act = { kind: P, t: 0, dur: FORT.GOR_FIST_WIND + 0.3, hit: false }; e.tell = true; incoming = { kind: 'slam', e: e, hitAt: T + FORT.GOR_FIST_WIND, win: FORT.GOR_FIST_WIN, total: FORT.GOR_FIST_WIND, dmg: FORT.GOR_FIST_DMG }; }
      else if (P === 'hammer') e.act = { kind: P, t: 0, dur: e.swingDur || 0.62, hit: false };
      else if (P === 'fist') e.act = { kind: P, t: 0, dur: 0.45, hit: false, alt: Math.random() < 0.5 };
      else e.act = { kind: 'kick', t: 0, dur: 0.55, hit: false };
      return;
    }
    A.t += dt; e.facing = player.x >= e.x ? 1 : -1;
    var k = Math.min(1, A.t / A.dur);
    if (A.kind === 'knife') {
      e.attackAnim = { type: 'throw', k: Math.min(1, A.t / (FORT.KNIFE_RELEASE / 0.6)), alt: false };
      if (!A.hit && A.t >= FORT.KNIFE_RELEASE) { A.hit = true; projectiles.push({ from: e, x0: e.x + e.facing * 22, y0: e.y - 76, t0: T, dur: FORT.KNIFE_FLIGHT }); sfxAt('dagger_throw', e); }
      if (incoming && incoming.e === e && T >= incoming.hitAt) resolveIncoming();
    } else if (A.kind === 'slam') {
      var kk = A.t < FORT.GOR_FIST_WIND ? 0.5 * (A.t / FORT.GOR_FIST_WIND) : 0.5 + 0.5 * Math.min(1, (A.t - FORT.GOR_FIST_WIND) / 0.3);
      e.attackAnim = { type: 'fist', k: kk, alt: false };
      if (incoming && incoming.e === e && T >= incoming.hitAt) { e.tell = false; sfxAt('swing_fist', e); resolveIncoming(); }
    } else if (A.kind === 'hammer') {
      e.attackAnim = { type: 'hammer', k: k, alt: false };
      if (!A.hit && k >= hitFx.hammer) { A.hit = true; if (d < (e.reach || 70) + 24) strike(e, player, enemyDamage(e)); }
      if (A.t < 0.03) sfxAt('swing_hammer', e);
    } else if (A.kind === 'fist' || A.kind === 'kick') {
      e.attackAnim = { type: A.kind, k: k, alt: A.alt };
      if (A.t < 0.03) sfxAt(A.kind === 'kick' ? 'swing_fist' : 'swing_fist', e);
      if (!A.hit && k >= (A.kind === 'kick' ? 0.5 : 0.4)) { A.hit = true; if (d < 96) strike(e, player, FORT.PEA_MELEE, { snd: 'fist' }); }
    }
    if (A.t >= A.dur) {
      if (incoming && incoming.e === e) resolveIncoming();
      e.act = null; e.attackAnim = null; e.tell = false;
      e.cd = A.kind === 'hammer' ? (e.swingInt || 1.25) : 0.9 + Math.random() * 0.9;
    }
  }
  function projectileStep() {
    for (var i = projectiles.length - 1; i >= 0; i--) { var p = projectiles[i], u = (T - p.t0) / p.dur; if (p.dead || u > 1.7 || (!p.pass && u >= 1)) projectiles.splice(i, 1); }
  }
  function drawProjectile(c, p) {
    var u = (T - p.t0) / p.dur, tx = player.x, ty = player.y - 52, x = p.x0 + (tx - p.x0) * u, y = p.y0 + (ty - p.y0) * u - Math.sin(Math.min(1, u) * Math.PI) * 14;
    var sx = x - cam.x, sy = y - cam.y, ang = T * 30, dir = Math.atan2(ty - p.y0, tx - p.x0);
    c.save(); c.translate(sx, sy);
    c.globalAlpha = 0.35; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(-Math.cos(dir) * 34, -Math.sin(dir) * 34); c.lineTo(0, 0); c.stroke(); c.globalAlpha = 1;
    c.rotate(ang);
    g.poly(c, [[-16, 0], [-4, -4], [14, 0], [-4, 4]], '#d7dde6', 2.4); g.poly(c, [[-18, -3], [-12, 0], [-18, 3]], '#8a2a22', 1.6); g.ell(c, -3, 0, 2.4, 2.4, '#2a1a12', 0);
    c.restore();
  }


  /* ---------- per-frame work for the adventure areas ---------- */
  function areaStep(dt) {
    var sc = scene;
    if (player.dodgeAnim) { player.dodgeAnim.t += dt; if (player.dodgeAnim.t >= player.dodgeAnim.dur) player.dodgeAnim = null; }
    // tornado cutscene
    if (tornado) {
      tornado.t += dt; var t = tornado.t;
      player.path = []; player.atk = null;
      if (t > 0.3) { var k = Math.min(1, (t - 0.3) / 1.5); player.x += (tornado.x - player.x) * Math.min(1, dt * 2.4); player.y += (tornado.y + 36 - player.y) * Math.min(1, dt * 2.4); player.lift = k * 110; player.spin = t * 12; }
      if (t > 2.7) { var cb = tornado.cb; tornado = null; player.lift = 0; player.spin = 0; busy = false; if (cb) cb(); }
    }
    if (!sc.def || !sc.def.kind) { hideDodgeIf(); return; }
    // respawns
    if (sc.respawns && sc.respawns.length) {
      for (var i = sc.respawns.length - 1; i >= 0; i--) if (T >= sc.respawns[i].at) { spawnWolf(sc, sc.respawns[i].spec); sc.respawns.splice(i, 1); }
    }
    // gates open once everything alive has been beaten (once)
    if (!sc.def.noClear) {
      if (!sc.cleared && aliveCount() === 0) { sc.cleared = true; sc.locked = false; Game.banner('Area Cleared!', 'The gates are open'); KFW.Sfx.play('win'); }
      if (sc.hunt && aliveCount() === 0) { sc.hunt = false; if (Game.hooks.onHuntDone) Game.hooks.onHuntDone(); }
    }
    // the lake toad croaks now and then
    if (sc.id === 'lake' && sc.frog) { var f = sc.frog; f.croakCd -= dt; if (f.croakCd <= 0) { f.croakCd = 6 + Math.random() * 6; f.croakK = 1; if (dist(player, f) < 900) KFW.Sfx.play('croak'); } }
  }
  function dodgeUi() {                                                     // the DODGE button: frog tongue warning (swamp) or a timed Fortress attack
    if (!dodgeEl) {
      dodgeEl = document.createElement('button'); dodgeEl.id = 'dodgeBtn'; dodgeEl.className = 'hidden';
      dodgeEl.innerHTML = '<b>DODGE!</b><span>press SPACE or click</span><i></i><u></u>'; dodgeEl.onclick = Game.dodge; document.getElementById('hud').appendChild(dodgeEl);
      dodgeEl.lastChild.style.cssText = 'position:absolute;bottom:2px;width:3px;height:14px;background:#fff;border-radius:2px;display:none';
    }
    var tick = dodgeEl.lastChild, bar = dodgeEl.children[2];
    if (scene.id === 'toadarena' && frogWarn && !player.dead) {
      dodgeEl.classList.remove('hidden'); dodgeEl.classList.toggle('ready', frogWarn.braced); dodgeEl.firstChild.textContent = frogWarn.braced ? 'READY!' : 'DODGE!';
      bar.style.width = (100 * (1 - frogWarn.t / frogWarn.dur)) + '%'; tick.style.display = 'none'; bar.style.display = '';
    } else if (incoming && !player.dead && incoming.hitAt > T && incoming.hitAt - T <= incoming.win) {      // the button is only on screen while the dodge window is open
      var left = incoming.hitAt - T, used = T < (player.dodgeLock || 0);
      dodgeEl.classList.remove('hidden'); dodgeEl.classList.toggle('ready', used); dodgeEl.firstChild.textContent = used ? 'DODGED?' : 'DODGE!';
      var hide = true;      // souls-like: every timed dodge (duels + Dark Beast) shows the button but NO timing bar
      bar.style.display = hide ? 'none' : ''; bar.style.width = (100 * left / incoming.total) + '%'; tick.style.display = hide ? 'none' : 'block'; tick.style.left = 'calc(10px + (100% - 22px) * ' + (incoming.win / incoming.total) + ')';
    } else dodgeEl.classList.add('hidden');
  }
  function hideDodgeIf() { if (dodgeEl && !dodgeEl.classList.contains('hidden')) dodgeEl.classList.add('hidden'); }

  /* ---------- API used by js/shufu.js ---------- */
  Game.armHunt = function () {                                           // quest started: all wolves come back at once and must be beaten
    if (scene !== lakeScene) return;
    (lakeScene.respawns || []).forEach(function (r) { spawnWolf(lakeScene, r.spec); }); lakeScene.respawns = [];
    lakeScene.hunt = aliveCount() > 0; if (!lakeScene.hunt && Game.hooks.onHuntDone) Game.hooks.onHuntDone();
  };
  Game.huntAlive = function () { return scene === lakeScene ? aliveCount() : 0; };
  Game.tornado = function (cb) {
    if (scene !== lakeScene || tornado) return;
    var n = lakeScene.shufu; busy = true; KFW.Dialog.close(); KFW.Sfx.play('woosh'); n.emote = 'kungfu'; n.emoteT = 0;
    tornado = { t: 0, x: n.x, y: n.y + 10, cb: cb };
    lakeScene.extras.push({ y: 5000, draw: function (c, cam, tm) { if (!tornado) return; drawTornado(c, tornado, cam, tm); } });
  };
  function drawTornado(c, tn, cam, T0) {
    var k = Math.min(1, tn.t / 0.9), x = tn.x - cam.x, y = tn.y - cam.y, i;
    c.save();
    for (i = 0; i < 16; i++) {                                              // funnel: stacked swirling rings that widen towards the top
      var h = i / 15, wy = y - h * 330 * k, w = (20 + h * 120) * k, sw = Math.sin(tn.t * 11 + i * 0.7) * 16 * k;
      c.globalAlpha = (0.22 + 0.4 * (1 - h * 0.5)) * Math.min(1, tn.t * 2) * (tn.t > 2.3 ? Math.max(0, (2.7 - tn.t) / 0.4) : 1);
      c.strokeStyle = i % 2 ? '#e8f4ff' : '#9fc8e8'; c.lineWidth = 9 - h * 4;
      c.beginPath(); c.ellipse(x + sw, wy, w, w * 0.22, 0, 0, 6.3); c.stroke();
    }
    c.globalAlpha = 0.9; for (i = 0; i < 26; i++) {                         // leaves and sparkles flying round
      var a = tn.t * (5 + i % 4) + i * 1.3, hh = (i * 37 % 100) / 100, rr = (30 + hh * 130) * k;
      var lx = x + Math.cos(a) * rr, ly = y - hh * 320 * k + Math.sin(a) * rr * 0.22;
      c.fillStyle = i % 3 ? '#6fae4a' : '#e8f4ff'; c.save(); c.translate(lx, ly); c.rotate(a * 2); c.beginPath(); c.ellipse(0, 0, 7, 3.4, 0, 0, 6.3); c.fill(); c.restore();
    }
    // Shufu's spinning staff
    var sa = tn.t * 16; c.globalAlpha = 1; c.strokeStyle = INK_; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x + Math.cos(sa) * 58, y - 60 + Math.sin(sa) * 18); c.lineTo(x - Math.cos(sa) * 58, y - 60 - Math.sin(sa) * 18); c.stroke();
    c.strokeStyle = '#a06a36'; c.lineWidth = 5.4; c.stroke();
    c.restore();
  }
  var INK_ = '#2a1a12';

  /* ---------- scene switching ---------- */
  var switching = false;
  function enterScene(id, spawn, keepDuel) {
    if (duel && !keepDuel) { duel.noReturn = true; duelEnd(false, true); }
    var prevScene = scene;
    scene = sceneById(id);
    if (scene.areaInit) scene.areaInit();
    if (id === 'arena') setupArena();
    if (id === 'dojoring' && duel) setupRing(duel.npc.app);
    if (KFW.Bank) KFW.Bank.close();
    Game.npcs = scene.npcs;
    player.x = spawn.x; player.y = spawn.y; player.path = []; player.moving = false; player.atk = null; player.attackAnim = null; player.skill = null;
    incoming = null; projectiles.length = 0; player.dodgeLock = 0;
    if (escort && escort.walk && prevScene !== scene) { var wn = escort.npc, wix = prevScene.npcs.indexOf(wn); if (wix >= 0) prevScene.npcs.splice(wix, 1); wn.hidden = true; escort = null; }   // you left while he was walking to the bank: he is already back home
    if (escort && escort.npc) {                                                   // the pig you are escorting comes with you (not into the dojo, the bank or duels)
      var pn = escort.npc, pix = prevScene ? prevScene.npcs.indexOf(pn) : -1; if (pix >= 0) prevScene.npcs.splice(pix, 1);
      if (!scene.duelSpots && id !== 'bank' && id !== 'dojo' && id !== 'arena' && !pn.hidden && scene.npcs.indexOf(pn) < 0) { pn.x = spawn.x - 52; pn.y = spawn.y + 10; pn.path = []; scene.npcs.push(pn); }
    }
    pending = null; marker = null; floats.length = 0; KFW.Dialog && KFW.Dialog.close();
    setBars();
    var tx = player.x - vw / 2, ty = player.y - vh * 0.58;
    cam.x = scene.W <= vw ? (scene.W - vw) / 2 : Math.max(0, Math.min(scene.W - vw, tx));
    cam.y = scene.H <= vh ? (scene.H - vh) / 2 : Math.max(0, Math.min(scene.H - vh, ty));
    if (Game.hooks.onScene) Game.hooks.onScene(scene.id);
    if (KFW.Music) KFW.Music.zone(scene.id);
    if (id === 'arena') setTimeout(function () { Game.banner('Fists Only!', 'No weapons in the tournament - food is allowed'); }, 600);
  }
  Game.go = function (id, spawn) {
    if (switching || !player) return;
    if (duel) { toast('Finish the duel first!', true); return; }
    var target = sceneById(id);
    var sp = spawn || (scene.outSpawn && id === (scene.outId || 'hub') ? scene.outSpawn : null) || target.spawn;
    switching = true; busy = true; var f = $('fade'); f.classList.add('on');
    setTimeout(function () {
      if (running && player) enterScene(id, sp);
      setTimeout(function () { f.classList.remove('on'); switching = false; busy = false; }, 120);
    }, 380);
  };
  Game.isBusy = function () { return !!(duel || switching || (arena && arena.state !== 'idle') || (player && player.dead)); };
  Game.hubCenter = function () {                          // a free spot near the middle of the village
    var cx = 1500, cy = 1100, r, a, x, y;
    for (r = 0; r < 400; r += 20) for (a = 0; a < 6.3; a += 0.5) { x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r; if (!hubScene.blocked(x, y, 18)) return { x: x, y: y }; }
    return hubScene.spawn;
  };
  Game.sceneName = function () { return scene ? scene.name : 'Village Square'; };
  Game.sceneId = function () { return scene ? scene.id : 'hub'; };

  /* ---------- evasion / damage ---------- */
  function evasionOf(a) { return a.buff && T < a.buff.until ? a.buff.stacks * 0.05 : 0; }
  function addEvasion(a) {
    if (!a.buff || T >= a.buff.until) a.buff = { stacks: 0, until: 0 };     // the old buff is lost completely after 1 minute
    a.buff.stacks = Math.min(10, a.buff.stacks + 1); if (!a.buff.until) a.buff.until = T + 60;  // stacks add up but the 1 minute timer is NOT refreshed
    return a.buff.stacks * 5;
  }
  function floatY(t) { return t.isDummy ? t.y - 112 : t.y - charH(t) - 4; }
  function addFloat(t, text, o) {
    o = o || {}; floats.push({ x: t.x + (Math.random() - 0.5) * 24, y: floatY(t), t: 0, text: text, big: o.big, color: o.color });
  }

  /* returns true if the hit landed */
  function sfxAt(name, ent) { var v = 1 - dist(player, ent) / 1000; if (v > 0.06) KFW.Sfx.play(name, Math.min(1, v)); }
  function strike(att, tg, dmg, o) {
    if (!tg || tg.dead || tg.dying || tg.invuln) return false;
    if (att === player && tg.noPlayerHit) return false;
    if (att === player || tg === player) player.lastCombat = T;
    var ev = o && o.noDodge ? 0 : evasionOf(tg);
    if (ev > 0 && Math.random() < ev) { addFloat(tg, 'Dodge!', { color: '#9ad0ff', big: true }); sfxAt('dodge', tg); return false; }
    var crit = false;
    if (att === player) {
      var tb = toadBonusNow() + bfBonusNow(); if (tb > 0) { dmg *= 1 + tb; var fl = Math.floor(dmg); dmg = fl + (Math.random() < dmg - fl ? 1 : 0); }   // Scaled Toad set (0.5% per piece, 5% all five) + Black Feather set (2.5% with all five)
      if (!(o && o.noCrit)) { var cc = critNow(); if (cc > 0 && Math.random() < cc) { crit = true; dmg *= KFW.Items.CRIT_MULT; } }                          // critical hit: 200% damage
    }
    if (tg === player) { var dr = defReduction(); if (dr > 0) dmg *= 1 - dr; }
    else if (tg.defVal) dmg *= 1 - KFW.Items.reduction(tg.defVal);                  // armored opponents (Legendary Tournament)   // armor defense: def/(def+200)
    if (tg.isEscort) dmg *= ESCORT_DMG_MULT;                                  // the escorted pig takes reduced damage
    dmg = Math.max(0, Math.round(dmg)); tg.hp = Math.max(0, tg.hp - dmg);
    if (att === player) tg.lastPlayerHit = T;
    if (att === player && tg.isEnemy && tg.passive && !tg.aggro) aggroGroup(tg);
    if (tg.kind === 'frog') { tg.hurtK = 1; KFW.Sfx.play('hurt'); }
    if (att.kind !== 'frog') sfxAt('hit_' + ((o && o.snd) || (att === player ? Game.getCombat().type : (att.wtype || 'fist'))), tg);
    if (tg === player) KFW.Sfx.play('hurt_player');
    tg.lastHit = T; tg.shake = 0.3;
    if (crit) { KFW.Sfx.play('crit'); addFloat(tg, 'CRIT ' + dmg + '!', { big: true, color: '#ffd34d' }); }
    else addFloat(tg, String(dmg), { big: dmg >= 15 || (o && o.big), color: tg === player ? '#ff6a5a' : (o && o.color) });
    if (tg.onHit) tg.onHit(tg, att, dmg);
    if (tg.hp <= 0) { if (tg === player) { if (duel && duel.state === 'fight') duelEnd(false); else die(); } else if (tg.isEnemy) enemyDown(tg); else if (tg.isEscort) escortDown(); }
    return true;
  }

  /* ---------- skills (shared by the player and enemies) ---------- */
  function sdef(id) { return KFW.Skills.byId(id); }
  function beginSkill(a, id, tg) {
    var d = sdef(id);
    a.skill = { id: id, t: 0, dur: d.dur, target: tg, n: 0, hit: false }; sfxAt('skill_' + id, a);
    a.cdAt[id] = T + d.cd * (a.cdMul || 1); a.path = [];
    if (id === 'meditate') { if (a === player) player.sp = Math.min(MAX_SP, player.sp + 15); var pct = addEvasion(a); a.aura = 3; addFloat(a, 'Evasion ' + pct + '%', { color: '#ffffff' }); }
  }
  function skillStep(a, dt) {
    var s = a.skill; if (!s) return;
    s.t += dt; var k = s.t / s.dur, tg = s.target;
    if (tg && s.id !== 'meditate' && Math.abs(tg.x - a.x) > 2) a.facing = tg.x > a.x ? 1 : -1;
    if (s.id === 'backflip') {
      if (!s.hit && k >= 0.8) { s.hit = true; if (tg && !tg.dead && !tg.dying) strike(a, tg, 15 + Math.min(20, Math.round(0.2 * (tg.max - tg.hp))), { big: true, color: '#ffd34d', snd: 'fist' }); }
    } else if (s.id === 'fury') {
      while (s.n < 5 && k >= (s.n + 0.45) / 5) {
        s.n++;
        if (tg && !tg.dead && !tg.dying) { var dmg = Math.min(Math.max(1, Math.round(tg.hp / 10)), tg.hp - 1); if (dmg >= 1) strike(a, tg, dmg, { color: '#ffb347', snd: 'fist' }); }
      }
    }
    a.attackAnim = k < 1 ? { type: s.id, k: k, alt: s.n % 2 === 0 } : null;
    if (k >= 1) a.skill = null;
  }
  function validTarget(t) { return t && !t.dead && !t.dying && !t.invuln && !t.noPlayerHit; }
  function nearestTarget(range) {
    var best = null, bd = range + 40, list = scene.enemies.concat(scene.dummies);
    list.forEach(function (t) { if (!validTarget(t)) return; var d = dist(player, t); if (d < bd) { bd = d; best = t; } });
    return best;
  }
  Game.useSkill = function (id) {
    if (!running || !player || player.dead || busy || player.skill) return;
    var d = sdef(id); if (!d) return;
    if (KFW.Ranks.current() < d.rank) return toast('Unlocks at ' + KFW.Ranks.get(d.rank).name + '.', true);
    if ((player.cdAt[id] || 0) > T) return toast(d.name + ' is on cooldown.', true);
    if (player.sp < d.sp) return toast('Not enough stamina.', true);
    var tg = null;
    if (d.target) {
      tg = player.atk && validTarget(player.atk.target) ? player.atk.target : nearestTarget(SKILL_RANGE[id] || 120);
      if (!tg) return toast('Left-click an enemy or dummy first.', true);
      if (dist(player, tg) > (SKILL_RANGE[id] || 120) + 20) return toast('Too far away - get closer.', true);
    }
    player.sp -= d.sp;
    if (player.atk) player.atk.swing = null;
    if (d.target) player.lastCombat = T;
    beginSkill(player, id, tg); setBars();
  };
  Game.skillCd = function (id) { return player ? Math.max(0, (player.cdAt[id] || 0) - T) : 0; };

  /* ---------- player combat ---------- */
  var hitFx = { sword: 0.45, hammer: 0.62, staff: 0.5, fist: 0.4 };

  function setBars() {
    if (!player || !$('vitals')) return;
    $('hpFill').style.width = (100 * player.hp / MAX_HP) + '%';
    $('hpTxt').textContent = 'HP ' + Math.ceil(player.hp) + ' / ' + MAX_HP;
    $('spFill').style.width = (100 * player.sp / MAX_SP) + '%';
    $('spTxt').textContent = 'SP ' + Math.floor(player.sp) + ' / ' + MAX_SP;
    var sb = $('stopBtn'); if (sb) sb.classList.toggle('hidden', !player.atk);
  }
  function stopAttack(reason) {
    if (!player) return;
    var was = !!player.atk;
    player.atk = null; if (!player.skill) player.attackAnim = null;
    if (was && reason) say(player, reason, 2.5);
    setBars();
  }
  function startAttack(target) {
    if (!validTarget(target)) return;
    player.atk = { target: target, cd: 0, swing: null, hits: 0, alt: false, rp: 0 };
    setBars();
  }

  function combatStep(dt) {
    scene.dummies.forEach(function (d) {
      if (d.hp < d.max && T - d.lastHit >= DUMMY_RESET) d.hp = d.max;
      if (d.shake > 0) d.shake = Math.max(0, d.shake - dt);
    });
    floats.forEach(function (f) { f.t += dt; });
    floats = floats.filter(function (f) { return f.t < 1.1; });
    if (player.shake > 0) player.shake -= dt;

    // out-of-combat regeneration: 10 HP/s after 10 s of not hitting or being hit
    if (!player.dead && player.hp < MAX_HP && T - (player.lastCombat || -99) >= REGEN_DELAY) { player.hp = Math.min(MAX_HP, player.hp + HP_REGEN * dt); setBars(); }

    if (player.skill) { skillStep(player, dt); return; }
    var A = player.atk;
    if (!A) {
      if (player.sp < MAX_SP) { player.sp = Math.min(MAX_SP, player.sp + SP_REGEN * dt); setBars(); }
      return;
    }
    var c = Game.getCombat ? Game.getCombat() : { type: 'fist', atk: 3, spd: 0, sp: 4, range: 72, ramp: 0 };
    var tg = A.target;
    if (!validTarget(tg)) { stopAttack(); return; }
    var dx = tg.x - player.x, dy = tg.y - player.y, d = Math.sqrt(dx * dx + dy * dy);
    if (A.swing) {
      A.swing.t += dt;
      if (!A.swing.hit && A.swing.t >= A.swing.dur * (hitFx[A.swing.type] || 0.5)) { A.swing.hit = true; strike(player, tg, A.swing.dmg); }
      if (A.swing.t >= A.swing.dur) A.swing = null;
    }
    player.attackAnim = A.swing ? { type: A.swing.type, k: A.swing.t / A.swing.dur, alt: A.swing.alt } : null;
    if (d > c.range) {
      A.rp -= dt;
      if (!A.swing && (!player.path.length || (tg.isEnemy && A.rp <= 0))) {
        A.rp = 0.35;
        var f = c.range * 0.75, px = tg.x - dx / d * f, py = tg.y - dy / d * f;
        var p = scene.findPath(player.x, player.y, px, py);
        if (p && p.length) player.path = p; else stopAttack('I cannot reach that.');
      }
      return;
    }
    if (player.path.length && !A.swing) player.path = [];
    if (!player.moving) player.facing = dx >= 0 ? 1 : -1;
    A.cd -= dt;
    if (!A.swing && A.cd <= 0) {
      if (player.sp < c.sp) { stopAttack('Out of stamina!'); return; }
      player.sp -= c.sp; player.lastCombat = T;
      var spd = c.ramp ? c.spd * Math.min(1, A.hits / c.ramp) : c.spd;
      var interval = 1 / (1 + spd / 100);
      A.hits++; A.alt = !A.alt; A.cd = interval;
      A.swing = { t: 0, dur: Math.min(0.62, interval * 0.92), type: c.type, hit: false, dmg: c.atk, alt: A.alt }; KFW.Sfx.play('swing_' + c.type);
      player.emote = ''; player.emoteT = 0;
      setBars();
    }
  }

  /* ---------- death ---------- */
  function die() {
    if (player.dead) return;
    KFW.Sfx.play('ko'); incoming = null; projectiles.length = 0; if (Game.hooks.onDeath) Game.hooks.onDeath(); player.dead = true; player.hp = 0; player.atk = null; player.skill = null; player.attackAnim = null; player.path = []; pending = null;
    KFW.Dialog && KFW.Dialog.close(); if (KFW.Bank) KFW.Bank.close();
    setBars();
    $('game').classList.add('gray'); $('deathScreen').classList.remove('hidden');
  }
  function respawn() {
    if (!player || !player.dead) return;
    $('deathScreen').classList.add('hidden'); $('game').classList.remove('gray');
    player.dead = false; player.hp = MAX_HP; player.sp = MAX_SP; player.buff = null; player.aura = 0; player.lastCombat = T;
    arena.state = 'idle'; arena.enemy = null; $('countdown').textContent = '';
    var rt = Game.hooks.respawnTarget ? Game.hooks.respawnTarget() : null, rid = rt ? rt.id : 'hub', rsp = rt ? rt.spawn : hubScene.spawn;       // a quest can send you somewhere else (Shadow Fortress)
    if (scene.id !== 'hub') { switching = false; var f = $('fade'); f.classList.remove('on'); }
    enterScene(rid, rsp);
    say(player, 'Back on my feet!', 3);
  }

  /* ---------- enemies and the arena fight ---------- */
  function makeEnemy(round) {
    var app = KFW.randomAppearance(); app.rank = round;
    app.name = KFW.Ranks.get(round).name.replace(' Belt', '') + ' Belt Student';
    var e = makeActor(app, -70, arenaScene.entryY);
    e.isEnemy = true; e.hp = 100; e.max = 100; e.invuln = true; e.mode = 'enter'; e.round = round; e.rank = round; e.cd = 1; e.skT = 2.5 + Math.random() * 2; e.facing = 1;
    return e;
  }
  Game.arenaInfo = function () {
    var st = arena.state;
    return { state: st === 'idle' ? 'idle' : st === 'complete' ? 'complete' : 'busy', round: arena.round };
  };
  Game.arenaNext = function () {
    if (scene !== arenaScene || arena.state !== 'idle' || arena.round >= 3 || player.dead) return;
    var e = makeEnemy(arena.round); arenaScene.enemies.push(e); arena.enemy = e; arena.state = 'entering';
  };
  function countdownShow(txt) { var el = $('countdown'); el.textContent = txt; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }

  function enemyDown(e) {
    if (e.kind !== 'frog') sfxAt('defeat', e);
    e.dying = true; e.dyingT = 0; e.skill = null; e.attackAnim = null; e.swing = null;
    if (player.atk && player.atk.target === e) stopAttack();
    if (e.onDown) { e.onDown(e); return; }
    if (e.duel) { duelEnd(true); return; }
    if (e.area) { areaKill(e); return; }
    var xp = ENEMY_XP[e.round] || 0;
    arena.state = 'defeat'; arena.t = 0;
    Game.banner('Opponent Defeated!', 'Round ' + (e.round + 1) + ' of 3');
  }

  function enemyMove(e, tx, ty, speed, dt, free) {
    var dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy); if (d < 1) return;
    var s = Math.min(d, speed * dt), nx = e.x + dx / d * s, ny = e.y + dy / d * s;
    if (free || !scene.blocked(nx, ny, 6)) { e.x = nx; e.y = ny; }
    else if (!scene.blocked(nx, e.y, 6)) e.x = nx; else if (!scene.blocked(e.x, ny, 6)) e.y = ny;
    e.moving = true; if (Math.abs(dx) > 1) e.facing = dx > 0 ? 1 : -1;
  }

  function enemyStep(e, dt) {
    e.t += dt; e.moving = false;
    if (e.aura > 0) e.aura = Math.max(0, e.aura - dt);
    if (e.shake > 0) e.shake -= dt;
    if (e.dying) { e.dyingT += dt; if (e.dyingT > 1.4) { var i = scene.enemies.indexOf(e); if (i >= 0) scene.enemies.splice(i, 1); if (e.onGone) e.onGone(); } return; }
    if (e.mode === 'enter') {
      var fs = arenaScene.fightSpot;
      enemyMove(e, fs.x, fs.y, 150, dt, true);
      if (Math.hypot(fs.x - e.x, fs.y - e.y) < 3) { e.mode = 'wait'; e.facing = 1; arena.state = 'count'; arena.step = 0; arena.t = 0; }
      return;
    }
    if (e.stepFn) { e.stepFn(e, dt); return; }
    if (e.mode === 'wait') return;
    if (e.preFn && e.preFn(e, dt)) return;                                                   // quest fighters: special attacks that replace this frame's normal behaviour
    if (e.mode === 'wander') { wolfWander(e, dt); return; }
    if (e.kind === 'frog') { frogStep(e, dt); return; }
    if (e.skill) { skillStep(e, dt); return; }
    if (player.dead) return;
    var tgt = player, d = dist(e, player);
    if (escort && e.kind === 'wolf' && e.aggro && !escort.walk && scene.npcs.indexOf(escort.npc) >= 0 && escort.npc.hp > 0) { var dpg = dist(e, escort.npc); if (dpg < d) { tgt = escort.npc; d = dpg; } }   // a wolf goes for whoever is closer: you or the pig
    if (e.special) { fortressAI(e, dt, d); return; }
    if (e.swing) {
      e.swing.t += dt;
      var wt = e.wtype || 'fist';
      if (!e.swing.hit && e.swing.t >= e.swing.dur * (hitFx[wt] || 0.4)) { e.swing.hit = true; if (d < (e.reach || 66) + 24) strike(e, tgt, enemyDamage(e)); else if (tgt === player) player.lastCombat = T; }
      e.attackAnim = { type: wt, k: Math.min(1, e.swing.t / e.swing.dur), alt: e.swing.alt };
      if (e.swing.t >= e.swing.dur) { e.swing = null; e.attackAnim = null; }
      return;
    }
    e.skT -= dt;
    if (e.skT <= 0) {                                   // every so often: a special skill of their belt or lower
      e.skT = (3.5 + Math.random() * 2.5) * (e.cdMul || 1);
      var opts = KFW.Skills.defs.filter(function (s) {
        if (s.rank > e.rank || (e.cdAt[s.id] || 0) > T) return false;
        return !s.target || d < (SKILL_RANGE[s.id] || 120);
      });
      if (opts.length) {
        var strong = opts.filter(function (s) { return s.id !== 'meditate'; });          // favour the belt's attack skill; Meditate now and then
        var pick = strong.length && Math.random() < 0.8 ? strong[Math.floor(Math.random() * strong.length)] : opts[Math.floor(Math.random() * opts.length)];
        beginSkill(e, pick.id, s_target(opts)); return;
      }
    }
    if (d > (e.reach || 66)) enemyMove(e, tgt.x, tgt.y, 118, dt, false);
    else {
      e.facing = tgt.x >= e.x ? 1 : -1; e.cd -= dt;
      if (e.cd <= 0) { e.cd = e.swingInt || 1.2; e.swing = { t: 0, dur: e.swingDur || 0.42, hit: false, alt: Math.random() < 0.5 }; sfxAt('swing_' + (e.wtype || 'fist'), e); }
    }
  }
  function enemyDamage(e) {
    if (e.dmgVal) return e.dmgVal;
    if (!e.duel) return ENEMY_DMG[e.round] || 2;
    if (e.fists) return 8 + Math.floor(Math.random() * 3);                  // fists: 8-10 per hit
    return KFW.Items.BASE_ATK + KFW.Items.defs[e.weaponTpl].atk;
  }
  function s_target() { return player; }

  function arenaStep(dt) {
    if (arena.state === 'count') {
      arena.t -= dt;
      if (arena.t <= 0) {
        var labels = ['3', '2', '1', 'FIGHT!'];
        if (arena.step < 4) { countdownShow(labels[arena.step]); arena.step++; arena.t = arena.step === 4 ? 0.9 : 0.85; }
        else { var e = arena.enemy; e.invuln = false; e.mode = 'fight'; arena.state = 'fight'; }
      }
    } else if (arena.state === 'defeat') {
      arena.t += dt;
      if (arena.t > 1.6) {
        arena.round++;
        if (arena.round >= 3) { arena.state = 'complete'; if (KFW.Quests) KFW.Quests.complete('dojo_trial'); }
        else arena.state = 'idle';
      }
    }
  }

  /* ---------- duels with villagers ----------
     Rules: see GUIDE_ADD_CHARACTERS.txt (v10). d = your belt - their belt.
     Coins: same belt 25. Every belt higher than them: you pay double if you lose and win half (rounded down). Every belt lower: the reverse.
     A rematch after a loss is accepted 50% of the time and doubles both the winnings and the loss. 30 minute cooldown after a duel or a refusal. */
  var duel = null, COOLDOWN = 30 * 60 * 1000, DUEL_BASE = 25;
  var GREET = { friendly: ['Hello there, friend!', 'Well met, traveler!'], neutral: ['Yes?', 'Hello.'], snarky: ['What do you want?', 'Make it quick, newcomer.'] };
  var NPC_CHAT = {
    friendly: ['What a lovely day for training!', 'Welcome to Jade Valley! You will love it here.', 'The dumplings at the Duck\'s Kitchen are wonderful.', 'Train hard, and be kind.', 'I never tire of the cherry trees.'],
    neutral: ['Nice weather today.', 'I am practising my stance.', 'Mind the pond, it is deeper than it looks.', 'Not many fighters around here lately.', 'Keep your guard up.'],
    snarky: ['You call that a stance?', 'Did you lose your way, or just your skills?', 'I have seen scarecrows with better form.', 'Talk is cheap. So is your gear.', 'You walk like a sleepy turtle.']
  };
  var REMATCH_ACCEPT = { snarky: ['So you want to lose again huh?', 'Back for more? Fine, I could use the warm-up.', 'Again? Your funeral.'], friendly: ['Round two! I like your spirit!', 'Good for you for getting back up!'], neutral: ['Very well. Once more.', 'Alright, let us go again.'] };
  var FIRST_ACCEPT = { snarky: ['Hah! You have guts. Let us see if you have skill.', 'Fine. Try not to cry.'], friendly: ['A friendly duel! Let us both do our best!', 'Sure! May the best fighter win!'], neutral: ['Very well. Show me what you have.', 'Accepted. Take your stance.'] };
  var DECLINE = { snarky: ['Not today. I do not feel like it.', 'No. Come back when you are interesting.'], friendly: ['Sorry, friend, I need a rest. Maybe later!', 'Not right now, but thank you for asking!'], neutral: ['No, thank you.', 'I decline.'] };
  var WIN_SAY = { snarky: ['Hah. Too easy.', 'Come back when you can fight.'], friendly: ['Great match! You were close!', 'Well fought!'], neutral: ['Good bout.', 'A fair result.'] };
  var LOSE_SAY = { snarky: ['Hmph. Beginner\'s luck.', 'You got lucky. Do not get used to it.'], friendly: ['Wow, you are strong! Well fought!', 'You beat me fair and square!'], neutral: ['A fair defeat.', 'Well done.'] };
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function tierLabel(r) { var t = KFW.rankTier(r); return t.charAt(0).toUpperCase() + t.slice(1); }

  function npcMenu(n, text) {
    if (duel) return;
    n.freezeT = 25; n.path = []; n.facing = player.x >= n.x ? 1 : -1;
    var who = n.app.name + ' - ' + KFW.Ranks.get(n.app.rank).name + ' (' + tierLabel(n.app.rank) + ')';
    KFW.Dialog.open({ who: who, app: n.app, text: text || pick(GREET[n.personality]), choices: [
      { label: 'Chat', stay: true, fn: function () { npcMenu(n, pick(NPC_CHAT[n.personality])); } },
      { label: 'Challenge to a Duel', fn: function () { challenge(n); } },
      { label: 'Leave' }
    ] });
  }
  function npcMsg(n, text, again) {
    var who = n.app.name + ' - ' + KFW.Ranks.get(n.app.rank).name + ' (' + tierLabel(n.app.rank) + ')';
    KFW.Dialog.open({ who: who, app: n.app, text: text, choices: again ? again : [{ label: 'Leave' }] });
  }
  function challenge(n) {
    if (duel) return;
    var now = Date.now(), D = n.duel || (n.duel = { cd: 0, canRematch: false });
    if (D.cd <= now) D.canRematch = false;
    var d = KFW.Ranks.current() - n.app.rank, rematch = D.canRematch;
    if (D.cd > now && !rematch) {
      var mins = Math.ceil((D.cd - now) / 60000);
      return npcMsg(n, 'We have already fought. Come back in about ' + mins + ' minute' + (mins === 1 ? '' : 's') + '.');
    }
    var declineP = rematch ? 0.5 : Math.min(0.9, 0.10 * Math.max(0, d));        // 10% per belt you are above them
    if (Math.random() < declineP) {
      D.cd = now + COOLDOWN; D.canRematch = false;
      return npcMsg(n, pick(DECLINE[n.personality]) + ' (You can challenge ' + n.app.name + ' again in 30 minutes.)');
    }
    var line = rematch ? pick(REMATCH_ACCEPT[n.personality]) : pick(FIRST_ACCEPT[n.personality]);
    npcMsg(n, line, [{ label: 'Fight!', fn: function () { startDuel(n, rematch ? 2 : 1); } }]);
  }

  function startDuel(n, mult) {
    if (duel || !n || switching) return;
    var dsc = scene.id === 'dojo' ? ringScene : scene.id === 'shadow' ? shadowBridge : bridgeScene;
    var e = makeActor(n.app, dsc.duelSpots.e.x, dsc.duelSpots.e.y), wdef = n.fists ? null : KFW.Items.defs[n.weaponTpl];
    e.isEnemy = true; e.duel = true; e.hp = 100; e.max = 100; e.invuln = true; e.mode = 'wait'; e.rank = n.app.rank; e.facing = -1;
    e.fists = n.fists; e.weaponTpl = n.weaponTpl; e.wtype = wdef ? wdef.wtype : 'fist';
    e.reach = KFW.Items.WEAPON_TYPE[e.wtype].range * 0.8;
    e.swingInt = wdef ? KFW.Items.interval(wdef.spd) : 1.3; e.swingDur = Math.min(0.62, e.swingInt * 0.92);
    e.cdMul = n.fists ? 0.5 : 1;                                                  // fist fighters use their skills more often
    e.cd = 1; e.skT = (3 + Math.random() * 2) * e.cdMul;
    if (n.special) { e.special = n.special; e.skT = 1e9; e.plan = null; e.act = null; }          // Shadow Fortress gorilla / peacock: their own attack patterns
    n.hidden = true;
    var D = duel = { scene: dsc, npc: n, enemy: e, mult: mult, state: 'count', step: 0, t: 1.6, d: KFW.Ranks.current() - n.app.rank, origin: { id: scene.id, x: player.x, y: player.y } };
    KFW.Dialog.close(); stopAttack(); pending = null; player.path = [];
    switching = true; busy = true; var f = $('fade'); f.classList.add('on');
    setTimeout(function () {                                                      // whisk both fighters to the duel area
      if (running && player && duel === D) { enterScene(dsc.id, dsc.duelSpots.p, true); dsc.enemies.push(e); player.facing = 1; }
      setTimeout(function () { f.classList.remove('on'); switching = false; busy = false; }, 120);
    }, 380);
  }
  function returnFromDuel(D) {
    if (!running || !player) return;
    switching = true; busy = true; var f = $('fade'); f.classList.add('on');
    setTimeout(function () {
      if (running && player && !duel) enterScene(D.origin.id, { x: D.origin.x, y: D.origin.y });
      setTimeout(function () { f.classList.remove('on'); switching = false; busy = false; }, 120);
    }, 380);
  }
  function duelStep(dt) {
    if (!duel) return;
    if (duel.state === 'count') {
      duel.t -= dt;
      if (duel.t <= 0) {
        var labels = ['3', '2', '1', 'FIGHT!'];
        if (duel.step < 4) { countdownShow(labels[duel.step]); duel.step++; duel.t = duel.step === 4 ? 0.9 : 0.85; }
        else { duel.enemy.invuln = false; duel.enemy.mode = 'fight'; duel.state = 'fight'; }
      }
    } else if (duel.state === 'fight' && dist(player, duel.enemy) > 1600) duelEnd(false, true);
  }
  function duelCoins(d, win, mult) {
    var v = win ? DUEL_BASE / Math.pow(2, d) : DUEL_BASE * Math.pow(2, d);
    return Math.max(1, Math.floor(v)) * mult;
  }
  function duelEnd(win, ranAway) {
    if (!duel) return;
    var D = duel, n = D.npc, e = D.enemy, now = Date.now(); duel = null;
    var amt = duelCoins(D.d, win, D.mult), xpGain = 0, Inv = KFW.Inventory;
    n.duel.cd = now + COOLDOWN; n.duel.canRematch = !win && D.mult === 1;          // after a loss you may ask for one rematch
    player.atk = null; player.skill = null; player.attackAnim = null; $('countdown').textContent = '';
    if (win) {
      Inv.addCoins(amt);
      var need = KFW.Progress.need(KFW.Ranks.current());
      if (need) { xpGain = Math.max(1, Math.round(need * 0.05 * Math.pow(2, -D.d))); setTimeout(function () { KFW.Progress.addXp(xpGain); }, 900); }
      Game.banner('Duel Won!', '+' + amt + ' coin' + (xpGain ? '  +' + xpGain + ' XP' : ''));
      e.onGone = function () { n.hidden = false; n.path = []; n.freezeT = 0; if (!D.noReturn) { returnFromDuel(D); setTimeout(function () { say(n, pick(LOSE_SAY[n.personality]), 4); }, 700); } };
    } else {
      var pay = Math.min(amt, Inv.coins()); if (pay) Inv.addCoins(-pay);
      player.hp = Math.max(player.hp, 20);
      Game.banner(ranAway ? 'You ran away!' : 'Duel Lost', '-' + pay + ' coin');
      var i = D.scene.enemies.indexOf(e); if (i >= 0) D.scene.enemies.splice(i, 1);
      n.hidden = false; n.path = []; n.freezeT = 0;
      if (!D.noReturn) { setTimeout(function () { returnFromDuel(D); setTimeout(function () { say(n, pick(WIN_SAY[n.personality]), 4); }, 700); }, 1500); }
    }
    setBars();
  }

  /* ---------- villagers / students ---------- */
  function npcThink(n, dt) {
    if (n.isStatic || n.follow || n.walkAway || n.path.length || (scene.id !== 'hub' && !n.roam)) return;
    n.wait -= dt;
    if (n.wait > 0) return;
    n.wait = 2 + Math.random() * 6;
    var r = Math.random();
    if (r < 0.62) {
      var rw = n.roam ? n.roam.w : 520, rh = n.roam ? n.roam.h : 300;
      var tx = n.home.x + (Math.random() - 0.5) * rw, ty = n.home.y + (Math.random() - 0.5) * rh;
      var p = scene.findPath(n.x, n.y, tx, ty);
      if (p) n.path = p;
    } else if (r < 0.8) emote(n, ['wave', 'bow', 'kungfu'][Math.floor(Math.random() * 3)]);
    else if (n.sayT <= 0) { var pool = n.bankLines ? BANK_LINES : IDLE_LINES; say(n, pool[Math.floor(Math.random() * pool.length)], 4); }
  }
  function studentStep(n, dt) {
    if (n.train) {                                                  // practise punches on the dummy (or beat a tied-up wolf with a staff)
      n.trainT += dt; var per = n.trainPer || 0.9, k = (n.trainT % per) / per, cyc = Math.floor(n.trainT / per), ttype = n.trainType || 'fist';
      n.attackAnim = { type: ttype, k: k, alt: cyc % 2 === 0 };
      if (n.trainSnd && n.swCyc !== cyc) { n.swCyc = cyc; sfxAt(n.trainSnd[0], n); }
      if (k >= (hitFx[ttype] || 0.4) && n.hitCyc !== cyc) { n.hitCyc = cyc; n.train.shake = 0.3; if (n.trainSnd) { sfxAt(n.trainSnd[1], n.train); if (n.trainSnd[2]) sfxAt(n.trainSnd[2], n.train); } }
    } else if (n.noWander && !n.sit) {
      n.wait -= dt;
      if (n.wait <= 0) { n.wait = 4 + Math.random() * 5; emote(n, ['bow', 'kungfu'][Math.floor(Math.random() * 2)]); }
    } else if (n.cheer) {
      n.wait = (n.wait || 2) - dt;
      if (n.wait <= 0 && n.sayT <= 0) { n.wait = 4 + Math.random() * 8; if (Math.random() < 0.5) say(n, CHEERS[Math.floor(Math.random() * CHEERS.length)], 2.5); }
    }
  }
  var CHEERS = ['Go go go!', 'Nice one!', 'Watch your guard!', 'Hit him!', 'Wow!', 'Yeah!', 'Keep it up!'];
  var STUDENT_LINES = ['Please, I am concentrating!', 'Master says to breathe out when I strike.', 'I want to be a green belt one day.', 'Hit the dummy, not the floor!', 'Hi-yah!',
    'My arms hurt. Do not tell Master.', 'The Master is strict but fair.', 'Have you fought in the arena yet?'];

  /* ---------- input ---------- */
  function toWorld(ev) {
    var r = canvas.getBoundingClientRect();
    return { x: ev.clientX - r.left + cam.x, y: ev.clientY - r.top + cam.y };
  }
  function hitNpc(w) {
    var npcs = scene.npcs;
    for (var i = 0; i < npcs.length; i++) {
      var n = npcs[i], h = charH(n);
      if (n.hidden) continue;
      if (Math.abs(w.x - n.x) < 38 && w.y < n.y + 8 && w.y > n.y - h) return n;
    }
    var hs = scene.hotspots || [];                                    // e.g. the bank booths: clicking a booth = clicking its goose
    for (i = 0; i < hs.length; i++) { var r = hs[i].rect; if (hs[i].npc && w.x > r.x && w.x < r.x + r.w && w.y > r.y && w.y < r.y + r.h) return hs[i].npc; }
    return null;
  }
  function sceneShops() { return scene.id === 'hub' ? SHOPS : (scene.shops || []); }
  function hitShop(w) {
    var list = sceneShops();
    for (var i = 0; i < list.length; i++) { var sh = list[i]; if (Math.abs(w.x - sh.stallX) < 125 && w.y > sh.stallY - 215 && w.y < sh.y + 30) return sh; }
    return null;
  }
  function hitDoor(w) {
    for (var i = 0; i < scene.doors.length; i++) { var d = scene.doors[i], r = d.rect; if (w.x > r.x && w.x < r.x + r.w && w.y > r.y && w.y < r.y + r.h) return d; }
    return null;
  }
  function hitTarget(w) {
    var i, e = scene.enemies;
    for (i = 0; i < e.length; i++) { if (e[i].noClick || (!validTarget(e[i]) && !e[i].invuln)) continue; if (Math.abs(w.x - e[i].x) < (e[i].hitW || 38) && w.y < e[i].y + 8 && w.y > e[i].y - charH(e[i])) return e[i]; }
    var d = scene.dummies;
    for (i = 0; i < d.length; i++) if (Math.abs(w.x - d[i].x) < 38 && w.y < d[i].y + 12 && w.y > d[i].y - 112) return d[i];
    return null;
  }

  /* walk to a spot, then run fn */
  function approach(pt, range, fn) {
    stopAttack();
    if (Math.hypot(player.x - pt.x, player.y - pt.y) < range) { pending = null; player.path = []; fn(); return; }
    var p = scene.findPath(player.x, player.y, pt.x, pt.y);
    if (p && p.length) { player.path = p; pending = { fn: fn, pt: pt, range: range }; marker = { x: pt.x, y: pt.y, t: 0 }; }
  }
  function talkTo(n) {
    var st = n.talkStand || { x: n.x, y: n.y + 80 };
    approach(st, 70, function () { if (Game.hooks.onTalk) Game.hooks.onTalk(n); });
  }
  function talkVillager(n) {
    approach({ x: n.x + (player.x < n.x ? -55 : 55), y: n.y + 4 }, 110, function () {
      if (dist(player, n) > 260) { toast(n.app.name + ' wandered off.', true); return; }
      npcMenu(n);
    });
  }
  function enterDoor(d) {
    if (d.requireClear && scene.locked) { toast('The gate is sealed! Defeat all the enemies first (' + aliveCount() + ' left).', true); return; }
    approach(d.stand, 55, function () {
      if (d.requireClear && scene.locked) { toast('The gate is sealed! Defeat all the enemies first.', true); return; }
      if (d.check && d.check(d) === false) return;                                            // a door can refuse you (the arena needs a ticket)
      if (d.to === 'bank') { bankScene.outId = scene.id; bankScene.outSpawn = d.outSpawn || (scene.id === 'hub' ? { x: 2220, y: 955 } : null); }   // the one bank works from every town
      Game.go(d.to || scene.outId || 'hub', d.spawn === 'hubGate' ? hubGateSpawn : d.spawn);
    });
  }

  var CHAT_LINES = ['Hello.', 'You look kind of weak.', 'Nice weather today.', 'Have we met?', 'Mind the pond, it is deeper than it looks.',
    'Hmph. Another newcomer.', 'Try the dumplings, they are good.', 'I am training. Do not distract me.', 'Your stance is all wrong.',
    'Peace be with you, traveler.', 'Cannot talk, I am meditating.', 'Is that a weapon or a stick?', 'Not many fighters around here lately.',
    'Hi-yah! ...oh, hello.', 'Lovely day for a duel. Not with me, though.', 'I have seen tougher pandas. And tougher ducks.',
    'Stay out of trouble, newcomer.', 'The cherry trees are in bloom.', 'Keep your guard up.', 'You walk like a sleepy turtle.', 'Welcome to the valley, I suppose.'];
  function randomLine(n) {
    var pool = n.lines ? n.lines : n.studentLine ? (n.cheer ? CHEERS.concat(STUDENT_LINES) : STUDENT_LINES) : n.bankLines ? BANK_LINES : CHAT_LINES, l;
    do { l = pool[Math.floor(Math.random() * pool.length)]; } while (l === n.say && pool.length > 1);
    return l;
  }

  function onContext(ev) {
    ev.preventDefault();
    if (!running || busy || player.dead) return;
    var w = toWorld(ev), n = hitNpc(w), sh = (n && n.shop) || hitShop(w);
    if (duel && (sh || n || hitDoor(w))) { toast('Finish the duel first!', true); return; }
    if (sh) approach(sh.stand, 150, function () { if (Game.hooks.onShop) Game.hooks.onShop(sh); });
    else if (n) { if (n.talkId) talkTo(n); else if (n.duelable) talkVillager(n); else say(n, randomLine(n), 4); }
    else if (hitDoor(w)) enterDoor(hitDoor(w));
    else if (hitTarget(w)) { /* left-click attacks */ }
    else { stopAttack(); player.path = []; pending = null; marker = { x: w.x, y: w.y, t: 0 }; }   // right-click the ground = stop attacking
  }

  function onPointer(ev) {
    if (!running || busy || player.dead || ev.button > 0) return;
    pending = null;
    var w = toWorld(ev), tg = hitTarget(w);
    if (tg) {
      if (validTarget(tg) && (!player.atk || player.atk.target !== tg)) startAttack(tg);
      return;
    }
    if (player.atk) stopAttack();
    var n = hitNpc(w);
    if (n) {
      if (duel) { toast('Finish the duel first!', true); return; }
      if (n.talkId) { talkTo(n); return; }
      if (n.duelable) { talkVillager(n); return; }
      say(n, n.isShopkeeper ? 'Right-click me or my stall to trade!' : randomLine(n), 4);
      if (n.isShopkeeper) return;
      var p = scene.findPath(player.x, player.y, n.x + (player.x < n.x ? -60 : 60), n.y + 6);
      if (p) { player.path = p; marker = { x: n.x, y: n.y, t: 0 }; }
      if (Game.hooks.onNpcClick) Game.hooks.onNpcClick(n);
      return;
    }
    var dr = hitDoor(w);
    if (dr && dr.gate) { if (duel) { toast('Finish the duel first!', true); return; } enterDoor(dr); return; }
    var path = scene.findPath(player.x, player.y, w.x, w.y);
    if (path && path.length) {
      player.path = path;
      var e = path[path.length - 1];
      marker = { x: e.x, y: e.y, t: 0 };
    } else marker = { x: w.x, y: w.y, t: 0, bad: true };
  }

  function sendChat(text) {
    text = (text || '').trim();
    if (!text) return;
    say(player, text.slice(0, 80), 6);
    var log = $('chatlog');
    if (log) {
      var line = document.createElement('div');
      line.innerHTML = '<b></b><span></span>';
      line.firstChild.textContent = player.app.name + ': ';
      line.lastChild.textContent = text.slice(0, 200);
      log.appendChild(line);
      while (log.children.length > 40) log.removeChild(log.firstChild);
      log.scrollTop = log.scrollHeight;
    }
  }
  Game.sendChat = sendChat;
  Game.emote = function (name) { if (player) emote(player, name); };

  /* ---------- banner ---------- */
  var bnTimer = 0;
  Game.banner = function (title, sub) {
    var b = $('banner'); if (!b) return;
    $('bnTitle').textContent = title || ''; $('bnSub').textContent = sub || '';
    b.classList.add('show'); clearTimeout(bnTimer); bnTimer = setTimeout(function () { b.classList.remove('show'); }, 2600);
  };

  /* ---------- drawing ---------- */
  function drawActor(a, c, x, y, alpha) {
    if (alpha !== undefined) c.globalAlpha = alpha;
    var ap = a.app;
    if (a === player && scene.id === 'arena' && ap.equip && ap.equip.weapon) { ap = Object.assign({}, ap); ap.equip = Object.assign({}, ap.equip, { weapon: null }); }
    var xo = (a.shake > 0 && a !== player) ? Math.sin(a.shake * 60) * a.shake * 16 : 0, yo = a.lift ? -a.lift : 0;
    if (a.dodgeAnim) { var dk = Math.min(1, a.dodgeAnim.t / a.dodgeAnim.dur), sn = Math.sin(dk * Math.PI); yo -= sn * 46; xo = a.dodgeAnim.dir * sn * 44; }
    if (a.spin) { c.save(); c.translate(x + xo, y + yo - 30); c.rotate(a.spin); c.translate(-(x + xo), -(y + yo - 30)); }
    KFW.drawCharacter(c, ap, { t: a.t, moving: a.moving, facing: a.facing, emote: a.emote, emoteT: a.emoteT, attack: a.attackAnim, aura: a.aura, sit: a.sit, back: a.backView, kneel: a.kneel }, x + xo, y + yo, CHAR_SCALE * (a.scale || 1));
    if (a.spin) c.restore();
    if (alpha !== undefined) c.globalAlpha = 1;
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  function drawTag(a) {
    if ((a.dying && a.dyingT > 0.6) || (a.cheer && a.sayT <= 0)) return;
    var x = a.x - cam.x, y = a.y - cam.y - charH(a) - 14 + (a.sit ? 22 : 0);
    var bob = a.moving ? -2 : 0;
    ctx.font = '700 13px "Trebuchet MS", "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var name = a.app.name, w = ctx.measureText(name).width + 18;
    roundRect(ctx, x - w / 2, y - 11 + bob, w, 22, 11);
    ctx.fillStyle = a.isEnemy ? 'rgba(60,24,90,0.88)' : a.isNpc ? 'rgba(48,40,30,0.72)' : 'rgba(150,32,26,0.88)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = a.isEnemy ? '#ff9a8a' : a.isNpc ? 'rgba(255,240,200,0.5)' : '#f2c14e'; ctx.stroke();
    ctx.fillStyle = '#fff8e6'; ctx.fillText(name, x, y + 1 + bob);
    if ((a.isEnemy || a.showHp) && !a.dying && !a.noBar) {                      // HP bar above the name (enemies, and the pig you are escorting)
      var by2 = y - 30;
      roundRect(ctx, x - 40, by2, 80, 12, 6); ctx.fillStyle = '#3a1612'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = KFW.INK; ctx.stroke();
      var wd = 76 * a.hp / a.max; if (wd > 1) { roundRect(ctx, x - 38, by2 + 2, wd, 8, 4); ctx.fillStyle = a.hpColor || '#d9473a'; ctx.fill(); }
      ctx.font = '800 10px "Trebuchet MS", "Segoe UI", sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(Math.ceil(a.hp) + ' / ' + a.max, x, by2 + 6.5);
      y -= 0;
    }
    if (a.tell) { ctx.font = '900 34px "Trebuchet MS", sans-serif'; ctx.fillStyle = '#ff3a2e'; ctx.lineWidth = 5; ctx.strokeStyle = KFW.INK; ctx.strokeText('!', x, y - 66); ctx.fillText('!', x, y - 66); }
    if (a.sayT > 0) {
      var fade = Math.min(1, a.sayT / 0.5), lift = (a.isEnemy || a.showHp) ? 24 : 0;
      ctx.globalAlpha = fade;
      ctx.font = '600 14px "Trebuchet MS", "Segoe UI", sans-serif';
      var words = a.say.split(' '), lines = [], cur = '';
      words.forEach(function (wd2) {
        if (ctx.measureText(cur + ' ' + wd2).width > 190 && cur) { lines.push(cur); cur = wd2; } else cur = cur ? cur + ' ' + wd2 : wd2;
      });
      lines.push(cur);
      var bw = 0; lines.forEach(function (l) { bw = Math.max(bw, ctx.measureText(l).width); });
      bw += 24; var bh = lines.length * 18 + 14, bby = y - 26 - bh - lift;
      roundRect(ctx, x - bw / 2, bby, bw, bh, 12); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = KFW.INK; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 7, bby + bh - 1); ctx.lineTo(x, bby + bh + 9); ctx.lineTo(x + 7, bby + bh - 1); ctx.fillStyle = '#fffaf0'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 7, bby + bh); ctx.lineTo(x, bby + bh + 9); ctx.lineTo(x + 7, bby + bh); ctx.strokeStyle = KFW.INK; ctx.stroke();
      ctx.fillStyle = KFW.INK;
      lines.forEach(function (l, i) { ctx.fillText(l, x, bby + 16 + i * 18); });
      ctx.globalAlpha = 1;
    }
  }

  /* training dummy: wooden post, straw sack body, crossbar arms, painted target */
  function drawDummy(c, x, y, D) {
    var sh = D.shake > 0 ? Math.sin(D.shake * 55) * D.shake * 0.6 : 0;
    c.save(); c.translate(x, y);
    c.save(); c.scale(1, 0.28); g.ell(c, 0, 0, 34, 34, 'rgba(30,20,10,0.28)', 0); c.restore();
    g.ell(c, 0, -2, 24, 8, '#8a8f96', 2.4);                                   // stone base
    c.rotate(sh);
    g.limb(c, 0, -6, 0, -96, 10, '#9a6a3a', 2.6);                             // post
    g.limb(c, -36, -70, 36, -70, 8, '#8a5a2e', 2.6);                          // crossbar
    [-1, 1].forEach(function (s) { g.ell(c, s * 38, -70, 7, 7, '#d9b878', 2.2); });
    g.ell(c, 0, -62, 20, 26, '#d9b878', 2.8);                                 // sack torso
    for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-14 + i * 14, -80); c.lineTo(-10 + i * 14, -44); c.lineWidth = 1.2; c.strokeStyle = 'rgba(120,80,30,0.45)'; c.stroke(); }
    g.ell(c, 0, -62, 13, 13, '#fffaf0', 2); g.ell(c, 0, -62, 8.5, 8.5, '#c8372d', 1.6); g.ell(c, 0, -62, 3.6, 3.6, '#fffaf0', 0);
    g.limb(c, 0, -86, 0, -92, 16, '#c8372d', 2.4);                            // rope belt / neck wrap
    g.ell(c, 0, -104, 14, 14, '#d9b878', 2.8);                                // head
    g.poly(c, [[-12, -112], [-5, -128], [0, -114], [5, -130], [12, -112]], '#e8cf94', 2);   // straw tuft
    c.restore();
  }
  function drawDummyBar(D) {
    var targeted = player.atk && player.atk.target === D;
    if (D.hp >= D.max && !targeted) return;
    var x = D.x - cam.x, y = D.y - cam.y - 142;
    if (x < -100 || x > vw + 100 || y < -40 || y > vh + 40) return;
    ctx.save();
    ctx.font = '700 12px "Trebuchet MS", "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(48,40,30,0.72)'; roundRect(ctx, x - 44, y - 22, 88, 16, 8); ctx.fill();
    ctx.fillStyle = '#fff8e6'; ctx.fillText(D.name, x, y - 14);
    roundRect(ctx, x - 40, y - 2, 80, 12, 6); ctx.fillStyle = '#3a1612'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = KFW.INK; ctx.stroke();
    var wd = 76 * D.hp / D.max;
    if (wd > 1) { roundRect(ctx, x - 38, y, wd, 8, 4); ctx.fillStyle = '#d9473a'; ctx.fill(); }
    ctx.font = '800 10px "Trebuchet MS", "Segoe UI", sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(D.hp + ' / ' + D.max, x, y + 4.5);
    ctx.restore();
  }
  function drawFloats() {
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    floats.forEach(function (f) {
      var k = f.t / 1.1, x = f.x - cam.x, y = f.y - cam.y - k * 46;
      ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      ctx.font = '900 ' + (f.big ? 24 : 19) + 'px "Trebuchet MS", "Segoe UI", sans-serif';
      ctx.lineWidth = 4; ctx.strokeStyle = KFW.INK; ctx.strokeText(f.text, x, y);
      ctx.fillStyle = f.color || (f.big ? '#ffd34d' : '#ffffff'); ctx.fillText(f.text, x, y);
    });
    ctx.restore();
  }

  function drawSign(sx, sy, title, w) {
    var x = sx - cam.x, y = sy - cam.y;
    if (x < -150 || x > vw + 150 || y < -60 || y > vh + 60) return;
    ctx.save();
    ctx.strokeStyle = '#4a2f1b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - w / 2 + 16, y + 14); ctx.lineTo(x - w / 2 + 16, y + 30); ctx.moveTo(x + w / 2 - 16, y + 14); ctx.lineTo(x + w / 2 - 16, y + 30); ctx.stroke();
    roundRect(ctx, x - w / 2, y - 12, w, 28, 7); ctx.fillStyle = '#7a4a2e'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = KFW.INK; ctx.stroke();
    ctx.font = '800 15px "Trebuchet MS", "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe9a8'; ctx.fillText(title, x, y + 3);
    ctx.restore();
  }
  function drawShopSign() {
    sceneShops().forEach(function (sh) { drawSign(sh.stallX, sh.stallY - 236, sh.title, 132); });
    (scene.signs || []).forEach(function (sg) { drawSign(sg.x, sg.y, sg.title, sg.w); });
  }

  function drawMarker() {
    if (!marker) return;
    var k = marker.t / 0.9;
    if (k >= 1) { marker = null; return; }
    var x = marker.x - cam.x, y = marker.y - cam.y;
    ctx.save(); ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = marker.bad ? '#e04a3a' : '#fff6c8'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(x, y, 10 + k * 26, (10 + k * 26) * 0.5, 0, 0, 6.3); ctx.stroke();
    ctx.strokeStyle = marker.bad ? '#e04a3a' : '#f2c14e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x, y, 5 + k * 12, (5 + k * 12) * 0.5, 0, 0, 6.3); ctx.stroke();
    ctx.restore();
  }

  /* ---------- active buffs note under the Sound button: gear crit / set bonuses + stacked evasion with its countdown ---------- */
  var buffAcc = 0, buffHtml = null;
  function updateBuffs(dt) {
    buffAcc += dt; if (buffAcc < 0.2) return; buffAcc = 0;
    var el = document.getElementById('buffNote'); if (!el) return;
    var d = KFW.Account.data(), L = [], I = KFW.Items;
    if (d && d.inventory && player) {
      var eq = d.inventory.equip, cc = I.critChance(eq), bf = I.bfCount(eq), ab = I.bfAtkBonus(eq) + I.toadBonus(eq);
      function pc(x) { return (Math.round(x * 1000) / 10) + '%'; }
      if (cc > 0) L.push('<div class="bl">🎯 +' + pc(cc) + ' crit chance' + (I.bfFull(eq) ? ' (set)' : '') + '</div>');
      if (ab > 0) L.push('<div class="bl">⚔️ +' + pc(ab) + ' attack damage (set)</div>');
      if (player.buff && T < player.buff.until) {
        var left = Math.max(0, player.buff.until - T), m = Math.floor(left / 60), sec = Math.floor(left % 60);
        L.push('<div class="bl">💨 +' + (player.buff.stacks * 5) + '% evasion (x' + player.buff.stacks + ')<span class="bt' + (left < 10 ? ' low' : '') + '">⏳ ' + m + ':' + (sec < 10 ? '0' : '') + sec + '</span></div>');
      }
    }
    var h = L.join(''); if (h !== buffHtml) { buffHtml = h; el.innerHTML = h; el.classList.toggle('hidden', !h); }
  }
  function frame(now) {
    if (!running) return;
    var dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; T += dt;
    var all, i; updateBuffs(dt);
    if (player.dead) { player.path = []; player.moving = false; }
    stepActor(player, dt, player.skill ? 0 : SPEED);
    if (player.skill) { player.path = []; }
    combatStep(dt);
    if (pending && !player.path.length) { var pd = pending; pending = null; if (Math.hypot(player.x - pd.pt.x, player.y - pd.pt.y) < pd.range + 25) pd.fn(); }
    scene.npcs.forEach(function (n) { if (n.freezeT > 0) { n.freezeT -= dt; n.path = []; } if (n.shake > 0) n.shake -= dt; npcThink(n, dt); studentStep(n, dt); stepActor(n, dt, n.follow || n.walkAway ? 190 : NPC_SPEED); });
    escortStep(dt); projectileStep();
    duelStep(dt);
    scene.enemies.slice().forEach(function (e) { enemyStep(e, dt); });
    if (scene === arenaScene) arenaStep(dt);
    areaStep(dt); dodgeUi();
    if (KFW.Skills) KFW.Skills.update(Game.skillCd);
    setBars();
    if (Game.hooks.onTick) Game.hooks.onTick(dt, player, scene.npcs);

    var tx = player.x - vw / 2, ty = player.y - vh * 0.58;
    tx = vw >= scene.W ? (scene.W - vw) / 2 : Math.max(0, Math.min(scene.W - vw, tx));
    ty = vh >= scene.H ? (scene.H - vh) / 2 : Math.max(0, Math.min(scene.H - vh, ty));
    var k = 1 - Math.pow(0.0008, dt);
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
    cam.x = Math.round(cam.x); cam.y = Math.round(cam.y);

    var ents = [];
    scene.dummies.forEach(function (D) { ents.push({ y: D.y, draw: function (c) { drawDummy(c, D.x - cam.x, D.y - cam.y, D); } }); });
    if (scene.id === 'hub') hubScene.gates.forEach(function (gt) { ents.push({ y: gt.y, draw: function (c) { KFW.Areas.drawGate(c, gt.x - cam.x, gt.y - cam.y, { label: gt.label, locked: false, t: T }); } }); });
    projectiles.forEach(function (p) { ents.push({ y: player.y + 40, draw: function (c) { drawProjectile(c, p); } }); });
    all = scene.npcs.concat(scene.enemies, [player]).filter(function (a) { return !a.hidden; });
    all.forEach(function (a) {
      var al = a.dying ? Math.max(0, 1 - a.dyingT / 1.4) : undefined;
      ents.push({ y: a.y, draw: function (c) { if (a.drawFn) a.drawFn(c, a, a.x - cam.x, a.y - cam.y, al); else drawActor(a, c, a.x - cam.x, a.y - cam.y, al); } });
    });
    scene.draw(ctx, cam, vw, vh, T, ents);
    drawMarker();
    drawShopSign();
    scene.dummies.forEach(drawDummyBar);
    drawFloats();
    all.slice().sort(function (a, b) { return a.y - b.y; }).forEach(drawTag);
    requestAnimationFrame(frame);
  }

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    vw = window.innerWidth; vh = window.innerHeight;
    canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
    canvas.style.width = vw + 'px'; canvas.style.height = vh + 'px';
    ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* ---------- the Shadow Fortress: gorilla and peacock duelists, the ox armorer and the duck cook ---------- */
  var GORILLA_NAMES = ['Krag', 'Brutus', 'Thrum', 'Bolo', 'Gruk', 'Ogg', 'Mako', 'Ramm'], PEACOCK_NAMES = ['Vexa', 'Pavo', 'Zephyr', 'Tyrian', 'Skree', 'Plume', 'Dazzle', 'Razor'];
  var FORT_SHOPS = [
    { id: 'fgear', kind: 'gear', tier: 'fortress', species: 'ox', name: 'Mortar', title: "Ox's Rare Armory", at: 'gear' },
    { id: 'ffood', kind: 'food', tier: 'fortress', species: 'duck', name: 'Wok', title: "Duck's Fine Kitchen", at: 'food' }
  ];
  function setupShadow() {
    shadowScene = KFW.Fortress.make(); var list = shadowScene.npcs, L = KFW.Fortress.L; list.length = 0;
    L.homes.forEach(function (h, i) {
      var gor = i % 2 === 0, a = KFW.makeAppearance(gor ? 'gorilla' : 'peacock', Math.random() < 0.5 ? 'male' : 'female');
      a.name = (gor ? GORILLA_NAMES : PEACOCK_NAMES)[Math.floor(i / 2) % 8]; a.rank = Math.random() < 0.45 ? 8 : 7; a.accessory = 'none';       // red or red-stripe belts
      Object.assign(a.colors, { outfit: '#1d1c22', trim: '#c8372d', pants: '#16151a', wraps: '#2a2830', shoes: '#101014' });
      var n = makeActor(a, h[0], h[1]);
      n.isNpc = true; n.duelable = true; n.special = gor ? 'gorilla' : 'peacock'; n.personality = Math.random() < 0.75 ? 'snarky' : 'neutral';
      n.fists = !gor;                                                       // gorillas swing a Steel Hammer, peacocks throw daggers and use their hands and feet
      if (gor) { n.weaponTpl = 'weapon.hammer.rare'; n.app.equip = Object.assign(KFW.defaultEquip(a), { weapon: KFW.Items.look(KFW.Items.make(n.weaponTpl), a) }); }
      n.wait = 1 + Math.random() * 5; n.home = { x: h[0], y: h[1] }; n.roam = { w: 300, h: 170 };
      list.push(n);
    });
    FORT_SHOPS.forEach(function (d) {
      var p = L[d.at], sh = { id: d.id, kind: d.kind, tier: d.tier, species: d.species, name: d.name, title: d.title, x: p.x, y: p.y + 36, stallX: p.x, stallY: p.y, stand: { x: p.x + (d.kind === 'gear' ? 85 : -85), y: p.y + 96 } };
      var a = KFW.makeAppearance(d.species, 'male'); a.name = d.name; a.noBelt = true; a.accessory = d.species === 'duck' ? 'hat' : 'headband';
      if (d.species === 'ox') { a.colors.outfit = '#3a2a2a'; a.colors.trim = '#c8372d'; } else { a.colors.outfit = '#4a1f2a'; a.colors.trim = '#f2c14e'; }
      var n = makeActor(a, sh.x, sh.y); n.isNpc = true; n.isShopkeeper = true; n.isStatic = true; n.shop = sh; sh.actor = n;
      list.push(n); shadowScene.shops.push(sh);
    });
    shadowScene.rebuildPaths();
  }

  /* ---------- escorting an NPC (the pig in "All Bill No Skill") ---------- */
  function escortDown() {
    if (!escort) return; var n = escort.npc, ix = scene.npcs.indexOf(n); if (ix >= 0) scene.npcs.splice(ix, 1);
    escort = null; Game.banner('Peter Pork was defeated!', 'Talk to him again to retry'); KFW.Sfx.play('ko');
    if (Game.hooks.onEscortFail) Game.hooks.onEscortFail();
  }
  function escortStep(dt) {
    if (!escort) return; var n = escort.npc;
    if (n.hp < n.max && T - n.lastHit >= REGEN_DELAY) n.hp = Math.min(n.max, n.hp + HP_REGEN * dt);              // same regen rule as the player
    if (escort.walk) {                                                                                           // the walk into the bank after the quest
      if (!n.path.length && !n.moving) {
        var w = escort.walk.shift();
        if (w) { var p = w.direct ? [{ x: w.x, y: w.y }] : scene.findPath(n.x, n.y, w.x, w.y); n.path = p || [{ x: w.x, y: w.y }]; }
        else { var ix = scene.npcs.indexOf(n); if (ix >= 0) scene.npcs.splice(ix, 1); n.hidden = true; var cb = escort.done; escort = null; if (cb) cb(); }
      }
      return;
    }
    if (scene.npcs.indexOf(n) < 0 || n.hidden) return;
    var d = dist(n, player);
    if (d > 900) { n.x = player.x - 52; n.y = player.y + 10; n.path = []; return; }
    escort.rp = (escort.rp || 0) - dt;
    if (d > 105 && (escort.rp <= 0 || !n.path.length)) { escort.rp = 0.45; var p2 = scene.findPath(n.x, n.y, player.x + (n.x < player.x ? -62 : 62), player.y + 8); if (p2) n.path = p2; }
    else if (d <= 90 && n.path.length) n.path = [];
  }
  Game.escortStart = function (npc) {
    escort = { npc: npc, rp: 0 }; npc.follow = true; npc.isStatic = false; npc.noWander = true; npc.hp = npc.max = 100; npc.showHp = true; npc.hpColor = '#4fc46a'; npc.isEscort = true; npc.lastHit = -99; npc.path = [];
  };
  Game.escortActive = function () { return !!escort; };
  Game.escortNpc = function () { return escort ? escort.npc : null; };
  Game.escortStop = function () { if (!escort) return; var ix = scene.npcs.indexOf(escort.npc); if (ix >= 0) scene.npcs.splice(ix, 1); escort = null; };
  Game.escortWalkAway = function (steps, done) {                       // steps = [{x,y,direct}] : the pig walks them in order, then vanishes and done() is called
    if (!escort) return; var n = escort.npc; n.follow = false; n.walkAway = true; n.path = []; escort.walk = steps.slice(); escort.done = done;
  };
  Game.travelLocked = function () { return !!escort; };                // the map cannot teleport you while you escort someone

  /* internals the quest modules (js/forest.js) need */
  Game.api = {
    makeActor: makeActor, say: say, dist: dist, strike: strike, addFloat: addFloat, sfxAt: sfxAt, enemyMove: enemyMove, spawnWolf: spawnWolf, newWolfSpec: newWolfSpec, wolfApp: wolfApp,
    scene: function () { return scene; }, sceneById: sceneById, time: function () { return T; }, player: function () { return player; }, toast: toast, hitFx: hitFx,
    busy: function (b) { busy = b; }, stopAttack: stopAttack, countdown: countdownShow, resetArea: resetArea,
    armIncoming: function (e, kind, wind, win, dmg) { incoming = { kind: kind, e: e, hitAt: T + wind, win: win, total: wind, dmg: dmg }; }, resolveIncoming: resolveIncoming, incomingNow: function () { return incoming; }, enemyDamage: enemyDamage, floats: function () { return floats; }, setBars: setBars
  };

  /* ---------- public ---------- */
  Game.start = function (app) {
    canvas = document.getElementById('game');
    if (!canvas.__wired) {
      canvas.__wired = true;
      canvas.addEventListener('mousedown', onPointer);
      canvas.addEventListener('contextmenu', onContext);
      window.addEventListener('resize', function () { if (canvas) resize(); });
      $('btnRespawn').onclick = respawn;
      window.addEventListener('keydown', function (ev) { if (ev.code === 'Space' && (frogWarn || incoming) && running) { ev.preventDefault(); Game.dodge(); } });
    }
    resize();
    if (!World._built) { World.init(); World._built = true; }
    hubScene = makeHub();
    setupDojoWorld();
    bridgeScene = KFW.Interiors.bridge(); bridgeScene.rebuildPaths(); ringScene = KFW.Interiors.ring(); ringScene.rebuildPaths();
    var AD = KFW.Areas.defs();
    woodScene = KFW.Areas.make(AD.darkwood); woodScene.areaInit = initWood;
    lakeScene = KFW.Areas.make(AD.lake); lakeScene.areaInit = initLake;
    toadScene = KFW.Areas.make(AD.toadarena); toadScene.areaInit = initToad;
    forestNScene = KFW.Areas.make(AD.forestN); forestNScene.areaInit = initForestN;
    forestSScene = KFW.Areas.make(AD.forestS); forestSScene.areaInit = initForestS;
    forestWScene = KFW.Areas.make(AD.forestW); forestWScene.areaInit = initForestW;
    rabbitScene = KFW.Areas.make(AD.rabbitquest); rabbitScene.areaInit = initRabbit;
    shadowBridge = KFW.Interiors.bridge({ id: 'shadowbridge', name: 'Fortress Duel Bridge', tint: 'rgba(80,0,14,0.4)' }); shadowBridge.rebuildPaths();
    escort = null; incoming = null; projectiles.length = 0;
    tornado = null; frogWarn = null;
    scene = hubScene; Game.npcs = hubScene.npcs;
    player = makeActor(app, hubScene.spawn.x, hubScene.spawn.y);
    Game.player = player; player.hp = MAX_HP; player.max = MAX_HP; player.sp = MAX_SP; player.lastCombat = -99; player.dead = false;
    floats.length = 0; pending = null; busy = false; switching = false; arena.state = 'idle'; arena.round = 0; duel = null;
    $('deathScreen').classList.add('hidden'); $('game').classList.remove('gray'); $('fade').classList.remove('on');
    setBars();
    spawnVillagers(); setupShadow(); lobbyScene = KFW.Castle.makeLobby(); tarenaScene = KFW.Castle.makeArena(); lobbyScene.rebuildPaths(); tarenaScene.rebuildPaths();
    cam.x = player.x - vw / 2; cam.y = player.y - vh * 0.58;
    marker = null; running = true; last = performance.now();
    if (KFW.Progress) KFW.Progress.render();
    if (KFW.Skills) { KFW.Skills.refresh(); }
    if (KFW.Quests) KFW.Quests.refresh();
    if (Game.hooks.onScene) Game.hooks.onScene('hub');
    if (KFW.Music) KFW.Music.zone('hub');
    say(player, 'Welcome to Jade Valley!', 4);
    requestAnimationFrame(frame);
  };

  Game.setEquip = function (equip) { if (player) player.app.equip = equip; };
  Game.stop = function () {
    running = false; pending = null; if (KFW.Music) KFW.Music.zone(null); if (player) { player.atk = null; player.skill = null; }
    $('deathScreen').classList.add('hidden'); $('game').classList.remove('gray'); $('fade').classList.remove('on'); $('countdown').textContent = '';
    if (KFW.Dialog) KFW.Dialog.close();
  };
  /* the arena is fists only: equipped weapons are ignored (and hidden) there */
  Game.getCombat = function () {
    if (scene && scene.id === 'arena') { var F = KFW.Items.WEAPON_TYPE.fist; return { type: 'fist', atk: KFW.Items.BASE_ATK, spd: 0, sp: F.sp, range: F.range, ramp: 0 }; }
    return KFW.Inventory ? KFW.Inventory.combat() : null;
  };
  Game.stopAttack = function () { stopAttack(); };
  Game.heal = function (n) {
    if (!player || player.dead) return 0;
    var before = player.hp; player.hp = Math.min(MAX_HP, player.hp + n); setBars();
    var got = Math.round(player.hp - before);
    if (got > 0) floats.push({ x: player.x, y: player.y - 130, t: 0, text: '+' + got, color: '#7be07a' });
    return got;
  };
  Game.hurt = function (n) { if (player) { player.hp = Math.max(1, player.hp - (n || 20)); setBars(); } };
  Game.isFull = function () { return player && player.hp >= MAX_HP; };
  Game.isRunning = function () { return running; };
  /* test / debug access */
  Game._dbg = function () { return { duel: duel, inc: function () { return incoming; }, player: player, scene: scene, arena: arena, T: T, cam: cam, scenes: { hub: hubScene, dojo: dojoScene, arena: arenaScene } }; };

  /* hooks (all optional):  onTick(dt, player, npcs)  onNpcClick(npc)  onShop(shop)  onTalk(npc)  onScene(id) */
})();
