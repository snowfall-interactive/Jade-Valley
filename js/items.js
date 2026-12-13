/* ==========================================================
   JADE VALLEY - items: gear, weapons, rarity, stats, icons
   Everything about WHAT an item is lives here. Where items are kept
   (bag, equipment, coins) is js/inventory.js. Shop is js/shop.js.

   An item the player owns is a tiny object:  { uid, tpl, species }
     tpl      key into Items.defs, e.g. 'armor.body.uncommon.brocade'
              or 'weapon.hammer.common'
     species  which animal class can wear it (armor only; weapons: any)

   Rarities (border colour): common light gray, uncommon white,
   rare dark blue, epic purple, legendary gold.
   ========================================================== */
(function () {
  var KFW = window.KFW, g = KFW.g, INK = KFW.INK;
  var Items = KFW.Items = {};

  /* ---------- combat numbers (used by the stats panel; combat itself comes later) ---------- */
  Items.BASE_ATK = 3;          // attack with bare hands
  Items.BASE_INTERVAL = 1.0;   // seconds between swings with bare hands (speed 0%)

  Items.RARITIES = {
    common:    { id: 'common',    name: 'Common',    color: '#c4c7cc', order: 0 },
    uncommon:  { id: 'uncommon',  name: 'Uncommon',  color: '#ffffff', order: 1 },
    rare:      { id: 'rare',      name: 'Rare',      color: '#3a63d8', order: 2 },
    epic:      { id: 'epic',      name: 'Epic',      color: '#a24be0', order: 3 },
    legendary: { id: 'legendary', name: 'Legendary', color: '#f2b727', order: 4 }
  };

  Items.SLOTS = ['head', 'body', 'hands', 'legs', 'feet'];                 // armor slots
  Items.SLOT_NAMES = { head: 'Head', body: 'Body', hands: 'Hands', legs: 'Legs', feet: 'Feet', weapon: 'Weapon' };
  Items.WEAPON_TYPES = ['staff', 'sword', 'hammer'];                         // 4th category = no weapon (bare hands)

  var defs = Items.defs = {};

  /* ---------- ARMOR ----------
     Same numbers for every species, so a Tiger body piece costs and
     defends exactly like a Mantis body piece. */
  var ARMOR_STYLES = {
    head:  { common: [['headband', 'Training Headband'], ['hat', 'Bamboo Hat'], ['mask', 'Face Mask']], uncommon: [['circlet', 'Silk Circlet']] },
    body:  { common: [['tunic', 'Training Tunic']],  uncommon: [['brocade', 'Brocade Tunic']] },
    hands: { common: [['wraps', 'Cloth Wraps']],     uncommon: [['bracers', 'Iron Bracers']] },
    legs:  { common: [['pants', 'Training Pants']],  uncommon: [['reinforced', 'Reinforced Pants']] },
    feet:  { common: [['shoes', 'Cloth Shoes']],     uncommon: [['boots', 'Leather Boots']] }
  };
  // def = defense, sell = coins the shop pays you, buy = coins the shop charges you
  var ARMOR_NUMBERS = {
    common:   { head: { def: 2, sell: 2,  buy: 3 },  body: { def: 4,  sell: 4,  buy: 6 },   hands: { def: 2, sell: 1, buy: 2 },  legs: { def: 3, sell: 3,  buy: 4 },  feet: { def: 2, sell: 2,  buy: 3 } },
    uncommon: { head: { def: 4, sell: 18, buy: 45 }, body: { def: 10, sell: 40, buy: 100 }, hands: { def: 3, sell: 8, buy: 20 }, legs: { def: 7, sell: 28, buy: 70 }, feet: { def: 3, sell: 12, buy: 30 } }
  };

  Items.SLOTS.forEach(function (slot) {
    ['common', 'uncommon'].forEach(function (rar) {
      ARMOR_STYLES[slot][rar].forEach(function (st) {
        var n = ARMOR_NUMBERS[rar][slot], id = 'armor.' + slot + '.' + rar + '.' + st[0];
        defs[id] = { id: id, kind: 'armor', slot: slot, rarity: rar, style: st[0], name: st[1], def: n.def, sell: n.sell, buy: n.buy };
      });
    });
  });

  /* ---------- WEAPONS ----------
     atk = attack added to your base attack, spd = attack speed bonus in percent (negative = slower).
     Swing interval = BASE_INTERVAL / (1 + spd/100).
     DPS = (BASE_ATK + atk) / interval.   staff builds up to 12.0, sword 11.0, hammer 14.4.
     staff: fastest, small hits.  sword: baseline.  hammer: slow, big hits. */
  /* per weapon TYPE: stamina used per swing, reach in pixels, and "ramp" = number of consecutive hits
     before the full attack speed bonus is reached (staff only: it starts slow and builds up). */
  Items.WEAPON_TYPE = {
    staff:  { sp: 5,  range: 105, ramp: 6 },
    sword:  { sp: 12, range: 92,  ramp: 0 },
    hammer: { sp: 22, range: 88,  ramp: 0 },
    fist:   { sp: 4,  range: 72,  ramp: 0 }
  };
  function weapon(wtype, rarity, name, atk, spd, sell, buy) {
    var id = 'weapon.' + wtype + '.' + rarity, T = Items.WEAPON_TYPE[wtype];
    defs[id] = { id: id, kind: 'weapon', slot: 'weapon', wtype: wtype, rarity: rarity, name: name, atk: atk, spd: spd, sell: sell, buy: buy, sp: T.sp, range: T.range, ramp: T.ramp };
  }
  /* Common weapons are all wooden. Staff: starts at +0% speed and ramps up to +50% over 6 hits, so it
     begins weaker than the sword (8 vs 11 dmg/sec), overtakes it after a few seconds, and ends at 12 dmg/sec
     (sword 11, hammer 14.4). */
  weapon('staff',  'common', 'Wooden Staff',  5,  50,  12, 30);
  weapon('sword',  'common', 'Wooden Sword',  8,  0,   18, 45);
  weapon('hammer', 'common', 'Wooden Hammer', 15, -20, 28, 70);
  // Uncommon weapons: quest rewards, +5 attack over the common version (not sold in the shop).
  weapon('staff',  'uncommon', 'Ironwood Staff',  10, 50,  40, 0);
  weapon('sword',  'uncommon', 'Ironwood Sword',  13, 0,   55, 0);
  weapon('hammer', 'uncommon', 'Ironwood Hammer', 20, -20, 80, 0);
  // Rare weapons are sold ONLY by the merchant in the Shadow Fortress (buy: 1 just means 'stocked': the real price comes from the rarity range below).
  // Epic and legendary are not sold anywhere (buy: 0).
  // Hand them to yourself from the console: KFW.Account.giveItem('weapon.hammer.legendary')
  weapon('sword',  'rare',      'Steel Sword',     22, 10, 60,  1);
  weapon('staff',  'rare',      'Moonwillow Staff', 16, 50, 60, 1);
  weapon('hammer', 'rare',      'Steel Hammer',     34, -20, 60, 1);
  weapon('staff',  'epic',      'Wind Staff',      38, 55, 150, 0);
  weapon('hammer', 'legendary', 'Dragon Hammer',   100, 20, 500, 0);
  /* Console-only legendary staff (KFW.cmd.staff()): 999 attack. Not in any pool, shop or drop table. */
  weapon('staff',  'legendary', 'Heavenpiercer Staff', 999, 50, 500, 0);
  defs['weapon.staff.legendary'].noPool = true;
  /* Epic weapons used by the Legendary Tournament fighters (noPool = villagers never pick them). */
  weapon('sword',  'epic',      'Nightsteel Sword', 32, 12, 150, 0);
  defs['weapon.sword.epic'].noPool = true;
  /* Curved Bandit Twinblades: a sword with its own 3% crit chance, dropped by the Tournament Champion (the giant buffalo). */
  defs['weapon.sword.epic.twinblades'] = { id: 'weapon.sword.epic.twinblades', kind: 'weapon', slot: 'weapon', wtype: 'sword', rarity: 'epic', name: 'Curved Bandit Twinblades', atk: 36, spd: 18, sell: 150, buy: 0,
    sp: Items.WEAPON_TYPE.sword.sp, range: Items.WEAPON_TYPE.sword.range, ramp: 0, crit: 0.03, noPool: true, twin: true };

  /* ---------- SCALED TOAD SET (rare, dark green) - dropped by the giant toad ----------
     Each piece worn gives +0.5% damage (1 piece 0.5%, 2 pieces 1%, 3 pieces 1.5%, 4 pieces 2%), but wearing ALL 5 pieces gives +5% total.
     That jump is on purpose: it rewards farming the whole set. The bonus vanishes when a piece is taken off. */
  Items.TOAD_PER_PIECE = 0.005; Items.TOAD_FULL = 0.05;
  [['head', 'toadmask', 'mask', 'Scaled Toad Mask', 14], ['body', 'toadvest', 'brocade', 'Scaled Toad Vest', 24], ['hands', 'toadbracers', 'bracers', 'Scaled Toad Bracers', 9],
   ['legs', 'toadpants', 'reinforced', 'Scaled Toad Leggings', 18], ['feet', 'toadboots', 'boots', 'Scaled Toad Boots', 10]].forEach(function (t) {
    var id = 'armor.' + t[0] + '.rare.' + t[1];
    defs[id] = { id: id, kind: 'armor', slot: t[0], rarity: 'rare', style: t[2], name: t[3], def: t[4], sell: 0, buy: 0, set: 'toad' };
  });
  /* ---------- RARE SHOP ARMOR (Steelguard) - sold only in the Shadow Fortress ----------
     Same pieces for every class, wearing the class colours. Total defense 63 (the Scaled Toad set, dropped by the boss, is slightly better at 75). */
  [['head', 'steelcirclet', 'circlet', 'Steelguard Circlet', 12], ['body', 'steelbrocade', 'brocade', 'Steelguard Brocade', 20], ['hands', 'steelbracers', 'bracers', 'Steelguard Bracers', 8],
   ['legs', 'steelgreaves', 'reinforced', 'Steelguard Greaves', 15], ['feet', 'steelboots', 'boots', 'Steelguard Boots', 8]].forEach(function (t) {
    var id = 'armor.' + t[0] + '.rare.' + t[1];
    defs[id] = { id: id, kind: 'armor', slot: t[0], rarity: 'rare', style: t[2], name: t[3], def: t[4], sell: 0, buy: 1, shopTier: 'fortress' };
  });
  /* ---------- BLACK FEATHER SET (epic) - dropped by the Tournament Champion ----------
     Each piece: +0.5% crit chance. Wearing ALL 5: +2.5% attack damage and +5% crit chance on top (set bonuses only count for complete sets). */
  Items.BF_CRIT_PIECE = 0.005; Items.BF_CRIT_SET = 0.05; Items.BF_ATK_SET = 0.025; Items.CRIT_MULT = 2;
  [['head', 'bfmask', 'mask', 'Black Feather Mask', 18], ['body', 'bfvest', 'brocade', 'Black Feather Vest', 30], ['hands', 'bfbracers', 'bracers', 'Black Feather Bracers', 12],
   ['legs', 'bfleggings', 'reinforced', 'Black Feather Leggings', 24], ['feet', 'bfboots', 'boots', 'Black Feather Boots', 14]].forEach(function (t) {
    var id = 'armor.' + t[0] + '.epic.' + t[1];
    defs[id] = { id: id, kind: 'armor', slot: t[0], rarity: 'epic', style: t[2], name: t[3], def: t[4], sell: 0, buy: 0, set: 'blackfeather', crit: Items.BF_CRIT_PIECE };
  });
  Items.BF_PIECES = Object.keys(defs).filter(function (k) { return defs[k].set === 'blackfeather'; });
  Items.bfCount = function (equip) { var n = 0; Items.SLOTS.forEach(function (sl) { var d = equip && equip[sl] ? defs[equip[sl].tpl] : null; if (d && d.set === 'blackfeather') n++; }); return n; };
  Items.bfFull = function (equip) { return Items.bfCount(equip) >= Items.BF_PIECES.length; };
  Items.bfAtkBonus = function (equip) { return Items.bfFull(equip) ? Items.BF_ATK_SET : 0; };
  /* total crit chance: armor pieces + weapon + the full-set bonus (0..1) */
  Items.critChance = function (equip) {
    var c = 0; if (!equip) return 0;
    var full = Items.bfFull(equip);                                            // full set: the set bonus REPLACES the per-piece crit (no stacking)
    if (!full) Items.SLOTS.forEach(function (sl) { var d = equip[sl] ? defs[equip[sl].tpl] : null; if (d && d.crit) c += d.crit; });
    var w = equip.weapon ? defs[equip.weapon.tpl] : null; if (w && w.crit) c += w.crit;
    if (full) c += Items.BF_CRIT_SET;
    return Math.min(1, c);
  };
  Items.TOAD_PIECES = Object.keys(defs).filter(function (k) { return defs[k].set === 'toad'; });
  Items.toadBonus = function (equip) {                                              // equip = { head: inst, ... }
    var n = 0; Items.SLOTS.forEach(function (sl) { var d = equip && equip[sl] ? defs[equip[sl].tpl] : null; if (d && d.set === 'toad') n++; });
    return n >= Items.TOAD_PIECES.length ? Items.TOAD_FULL : n * Items.TOAD_PER_PIECE;
  };

  /* ---------- PRICES (fixed ranges by rarity - the exact price inside the range comes from the item's stats) ----------
     common 3-25 | uncommon 50-200 | rare 500-1,000 | epic 5,000-25,000
     legendary WEAPONS 500,000-1,000,000 | legendary GEAR 50,000-500,000
     Weapons are placed in the range by their damage per second; armor by the slot (body > legs > head > feet > hands).
     Shop "buy" price = 1.5 x the sell price (only for things the shop actually stocks). */
  Items.PRICE_RANGES = { common: [3, 25], uncommon: [50, 200], rare: [500, 1000], epic: [5000, 25000], legendary_weapon: [500000, 1000000], legendary_gear: [50000, 500000] };
  var DPS_BAND = { common: [10, 15], uncommon: [15, 22], rare: [22, 36], epic: [40, 70], legendary: [100, 200] };
  var SLOT_W = { body: 1, legs: 0.65, head: 0.5, feet: 0.3, hands: 0.2 };
  function nice(v) { var step = v >= 100000 ? 5000 : v >= 10000 ? 500 : v >= 1000 ? 50 : v >= 100 ? 5 : 1; return Math.round(v / step) * step; }
  Items.priceFor = function (d) {
    var key = d.rarity, w;
    if (d.kind === 'weapon') { var b = DPS_BAND[d.rarity], dps = (BASE_ATK_ + d.atk) / (1 / (1 + (d.spd || 0) / 100)); w = Math.max(0, Math.min(1, (dps - b[0]) / (b[1] - b[0]))); if (d.rarity === 'legendary') key = 'legendary_weapon'; }
    else { w = SLOT_W[d.slot] || 0.5; if (d.rarity === 'legendary') key = 'legendary_gear'; }
    var r = Items.PRICE_RANGES[key]; return nice(r[0] + (r[1] - r[0]) * w);
  };
  var BASE_ATK_ = Items.BASE_ATK;
  Object.keys(defs).forEach(function (k) {
    var d = defs[k]; if (d.kind !== 'weapon' && d.kind !== 'armor') return;
    var shop = d.buy > 0; d.sell = Items.priceFor(d); d.buy = shop ? Math.max(d.sell + 1, Math.round(d.sell * 1.5)) : 0;
  });

  /* ---------- FOOD ----------
     No rarity and no border. heal = HP restored when eaten (from the Inventory: right-click > Eat).
     Small: 3-8 coin, 5-8 HP.  Medium: 10-24 coin, 10-20 HP.  Large: 40-150 coin, 50-80 HP. */
  Items.FOOD_SIZES = { small: 'Small snacks', medium: 'Meals', large: 'Big feasts' };
  function food(id, name, size, heal, buy, style) {
    defs['food.' + id] = { id: 'food.' + id, kind: 'food', slot: 'food', name: name, size: size, heal: heal, buy: buy, sell: Math.max(1, Math.round(buy * 0.4)), style: style };
  }
  food('dumpling',   'Steamed Dumpling', 'small', 5, 3, 'dumpling');
  food('ricecake',   'Rice Cake',        'small', 6, 4, 'ricecake');
  food('bun',        'Pork Bun',         'small', 8, 5, 'bun');
  food('springroll', 'Spring Rolls',     'medium', 10, 10, 'springroll');
  food('wonton',     'Wonton Soup',      'medium', 13, 15, 'wonton');
  food('noodles',    'Bowl of Noodles',  'medium', 16, 20, 'noodles');
  food('friedrice',  'Fried Rice',       'medium', 20, 24, 'friedrice');
  food('steak',      'Grilled Steak',    'large', 50, 40, 'steak');
  food('pork',       'Braised Pork',     'large', 60, 60, 'pork');
  food('fish',       'Steamed Fish',     'large', 72, 90, 'fish');
  food('ramen',      'Ramen Bowl',       'large', 45, 0, 'noodles');       // Clover's gift (not sold)
  defs['food.ramen'].noshop = true; defs['food.ramen'].sell = 20;
  food('banquet',    'Emperor\'s Banquet', 'large', 80, 150, 'banquet');
  Items.shopFood = function (tier) {      // the fortress duck sells meals and feasts only (no small snacks)
    return Object.keys(defs).filter(function (k) { return defs[k].kind === 'food' && !defs[k].noshop && (tier !== 'fortress' || defs[k].size !== 'small'); }).map(function (k) { return { tpl: k }; });
  };

  /* ---------- QUEST ITEMS: black, cannot be sold, tooltip shows "Quest Item" in red ---------- */
  function questItem(id, name, desc, style) { defs['quest.' + id] = { id: 'quest.' + id, kind: 'quest', slot: 'quest', name: name, desc: desc, style: style, sell: 0, buy: 0, nosell: true }; }
  questItem('toadhead', 'Corrupted Toad Head', 'The oily, corrupted head of the giant toad of Shufu Lake. Someone might want to see this.', 'toadhead');
  questItem('letter', 'Letter of Endorsement', 'A sealed letter written by Shufu, vouching for the bearer. It opens doors that stay closed to strangers.', 'letter');
  questItem('ticket', 'Tournament Ticket', 'A black ticket stamped in gold. It grants entry to the Grand Tournament, where the greatest fighters in the land compete.', 'ticket');

  /* ---------- species theme colours for Uncommon+ armor (Common armor uses the player's own colours) ---------- */
  Items.THEMES = {
    panda:  { main: '#2f7d6b', trim: '#f2c14e', accent: '#fff4d6' },
    tiger:  { main: '#b5481e', trim: '#2b1b16', accent: '#f2c14e' },
    monkey: { main: '#2b6f9c', trim: '#d9d9d9', accent: '#f2c14e' },
    mantis: { main: '#6b4a9c', trim: '#b8e86a', accent: '#d9f08c' },
    turtle: { main: '#8a6a3a', trim: '#7fd6c2', accent: '#f2c14e' },
    snake:  { main: '#8a2433', trim: '#f2c14e', accent: '#ffe6a0' }
  };
  var FALLBACK_THEME = { main: '#3b5fa8', trim: '#f2c14e', accent: '#fff4d6' };

  /* ---------- lookups ---------- */
  Items.def = function (inst) { return inst ? defs[inst.tpl || inst] : null; };
  Items.make = function (tpl, species) {
    var d = defs[tpl];
    if (!d) return null;
    var it = { tpl: tpl };
    if (d.kind === 'armor') it.species = species;
    return it;
  };
  Items.speciesName = function (id) { return (KFW.species[id] && KFW.species[id].name) || id; };
  Items.nameOf = function (inst) {
    var d = Items.def(inst);
    return d.kind === 'armor' ? Items.speciesName(inst.species) + ' ' + d.name : d.name;
  };
  Items.rarityOf = function (inst) { var d = Items.def(inst); return d.rarity ? Items.RARITIES[d.rarity] : null; };   // food has none

  function TOAD_N() { return Items.TOAD_PIECES.length; }
  Items.statLines = function (d) {
    var out = [];
    if (d.kind === 'food') out.push('Restores ' + d.heal + ' HP');
    else if (d.kind === 'quest') out.push(d.desc);
    else if (d.kind === 'armor') { out.push('+' + d.def + ' DEF'); if (d.crit) out.push('+' + (d.crit * 100) + '% Crit Chance'); if (d.set === 'blackfeather') out.push('Black Feather Set (all ' + Items.BF_PIECES.length + '): +' + (Items.BF_ATK_SET * 100) + '% attack damage, +' + (Items.BF_CRIT_SET * 100) + '% crit chance'); if (d.set === 'toad') out.push('Scaled Toad Set: +' + (Items.TOAD_PER_PIECE * 100) + '% damage per piece worn - wear all ' + TOAD_N() + ' for +' + (Items.TOAD_FULL * 100) + '%'); }
    else {
      out.push('+' + d.atk + ' ATK');
      if (d.spd) out.push((d.spd > 0 ? '+' : '') + d.spd + '% Attack Speed' + (d.ramp ? ' (builds up over ' + d.ramp + ' hits)' : ''));
      if (d.crit) out.push('+' + (d.crit * 100) + '% Crit Chance');
      out.push(d.sp + ' SP per attack');
    }
    return out;
  };
  Items.interval = function (spd) { return Items.BASE_INTERVAL / (1 + (spd || 0) / 100); };
  Items.dps = function (atk, spd) { return (Items.BASE_ATK + (atk || 0)) / Items.interval(spd); };

  /* Can this player wear / wield it? appearance = { species, ... } */
  Items.canUse = function (inst, appearance) {
    var d = Items.def(inst);
    if (d.kind !== 'armor') return { ok: true };
    if (appearance && inst.species === appearance.species) return { ok: true };
    return { ok: false, reason: 'Unable to use: this gear is made for the ' + Items.speciesName(inst.species) + ' class.' };
  };

  /* The drawing recipe for an item: { style, main, trim, accent } (armor) or { style, rarity } (weapon).
     Common armor takes the owner's colour choices; Uncommon+ uses the species theme. */
  Items.look = function (inst, appearance) {
    var d = Items.def(inst);
    if (d.kind === 'food' || d.kind === 'quest') return { style: d.style };
    if (d.kind === 'weapon') return { style: d.wtype, rarity: d.rarity, twin: d.twin };
    if (d.set === 'toad') return { style: d.style, main: '#2f5d34', trim: '#16301b', accent: '#8fcf6a' };
    if (d.set === 'blackfeather') return { style: d.style, main: '#1b1a22', trim: '#8a1f2c', accent: '#d9d4e8' };
    var theme = Items.THEMES[inst.species] || FALLBACK_THEME;
    if (d.rarity !== 'common') return { style: d.style, main: theme.main, trim: theme.trim, accent: theme.accent };
    var colors = (appearance && appearance.species === inst.species && appearance.colors) ? Object.assign({}, KFW.defaultColors(inst.species), appearance.colors) : KFW.defaultColors(inst.species);
    switch (d.style) {
      case 'headband': return { style: 'headband', main: colors.outfit, trim: colors.trim };
      case 'hat':      return { style: 'hat', main: '#e6c37a', trim: colors.trim };
      case 'mask':     return { style: 'mask', main: colors.outfit, trim: colors.trim };
      case 'tunic':    return { style: 'tunic', main: colors.outfit, trim: colors.trim };
      case 'wraps':    return { style: 'wraps', main: colors.wraps, trim: colors.trim };
      case 'pants':    return { style: 'pants', main: colors.pants, trim: colors.trim };
      default:         return { style: 'shoes', main: colors.shoes, trim: colors.trim };
    }
  };

  /* DEFENSE: damage reduction = defense / (defense + K), K = 200 (10 def = 4.8%, 100 = 33.3%, 200 = 50%, 1000 = 83.3%) */
  Items.DEF_K = 200;
  Items.reduction = function (def) { return def > 0 ? def / (def + Items.DEF_K) : 0; };

  /* totals for the stats panel. equip = { head: inst|null, ..., weapon: inst|null } */
  Items.totals = function (equip) {
    var def = 0, atk = 0, spd = 0;
    Items.SLOTS.forEach(function (s) { if (equip[s]) def += Items.def(equip[s]).def; });
    if (equip.weapon) { var w = Items.def(equip.weapon); atk = w.atk; spd = w.spd; }
    return { def: def, atk: Items.BASE_ATK + atk, spd: spd, interval: Items.interval(spd), dps: Items.dps(atk, spd) };
  };

  /* ---------- shop catalogue ---------- */
  Items.shopGear = function (tier) {      // hub: every class's Common + Uncommon armor.  fortress: the Rare Steelguard set for every class
    var list = [];
    KFW.speciesOrder.forEach(function (sp) {
      Items.SLOTS.forEach(function (slot) {
        if (tier === 'fortress') { Object.keys(defs).filter(function (k) { return defs[k].shopTier === 'fortress' && defs[k].slot === slot; }).forEach(function (k) { list.push({ tpl: k, species: sp }); }); return; }
        ['common', 'uncommon'].forEach(function (rar) {
          ARMOR_STYLES[slot][rar].forEach(function (st) { list.push({ tpl: 'armor.' + slot + '.' + rar + '.' + st[0], species: sp }); });
        });
      });
    });
    return list;
  };
  Items.shopWeapons = function (tier) {   // hub: Common weapons.  fortress: Rare weapons
    var rar = tier === 'fortress' ? 'rare' : 'common';
    return Object.keys(defs).filter(function (k) { return defs[k].kind === 'weapon' && defs[k].buy > 0 && defs[k].rarity === rar; }).map(function (k) { return { tpl: k }; });
  };
  Items.sellPrice = function (inst) { return Items.def(inst).sell; };
  Items.buyPrice = function (entry) { return Items.def(entry).buy; };

  /* ================= DRAWING =================
     Weapon shapes are drawn with the GRIP at (0,0) pointing UP (-y), at k scale. */
  function palette(rarity) {
    switch (rarity) {
      case 'uncommon':  return { wood: '#7a4a2e', metal: '#eef1f3', accent: '#f2c14e', glow: null };
      case 'rare':      return { wood: '#4a3a5a', metal: '#7ea0ff', accent: '#2a4fa8', glow: 'rgba(90,130,255,0.7)' };
      case 'epic':      return { wood: '#3a2a52', metal: '#d09bff', accent: '#6a2fb0', glow: 'rgba(190,110,255,0.8)' };
      case 'legendary': return { wood: '#5a3a14', metal: '#ffd34d', accent: '#c78a00', glow: 'rgba(255,200,60,0.9)' };
      default:          return { wood: '#a06a36', metal: '#c8935a', accent: '#6a4220', glow: null };   // common = all wood
    }
  }

  Items.drawWeaponShape = function (ctx, style, rarity, k) {
    var P = palette(rarity), i;
    ctx.save(); ctx.scale(k || 1, k || 1);
    if (P.glow) { ctx.shadowColor = P.glow; ctx.shadowBlur = 10; }
    if (style === 'staff') {                                   // bo staff: long plain rod, held in the middle
      var cap = rarity === 'common' ? '#5a3a1e' : P.metal;
      g.limb(ctx, 0, 72, 0, -72, 5.4, P.wood, 2.2);
      g.limb(ctx, 0, 72, 0, 64, 6.6, cap, 2);
      g.limb(ctx, 0, -72, 0, -64, 6.6, cap, 2);
      g.limb(ctx, 0, -10, 0, -4, 6.4, P.accent, 1.6);
      g.limb(ctx, 0, 4, 0, 10, 6.4, P.accent, 1.6);
      ctx.beginPath(); ctx.moveTo(-1.4, -58); ctx.lineTo(-1.4, 56); ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.stroke();
    } else if (style === 'sword') {
      g.limb(ctx, 0, 18, 0, -2, 5.2, P.wood, 2.2);
      g.ell(ctx, 0, 21, 4.6, 4.6, P.accent, 2);
      g.poly(ctx, [[-4.8, -8], [4.8, -8], [3.2, -62], [0, -72], [-3.2, -62]], P.metal, 2.4);
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -60); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.stroke();
      ctx.shadowBlur = 0;
      g.poly(ctx, [[-11, -4], [11, -4], [12, -9], [-12, -9]], P.accent, 2.2);
    } else {                                                                   // hammer
      g.limb(ctx, 0, 34, 0, -50, 5.8, P.wood, 2.2);
      ctx.shadowBlur = P.glow ? 8 : 0;
      Art_rr(ctx, -18, -76, 36, 28, 5); g.paint(ctx, P.metal, 2.6);
      ctx.shadowBlur = 0;
      Art_rr(ctx, -18, -76, 7, 28, 3); g.paint(ctx, P.accent, 2);
      Art_rr(ctx, 11, -76, 7, 28, 3); g.paint(ctx, P.accent, 2);
      ctx.beginPath(); ctx.moveTo(-6, -72); ctx.lineTo(-6, -52); ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.stroke();
    }
    ctx.restore();
  };

  function Art_rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }

  /* Icon for any look. ctx is a canvas context; the icon fills a size x size square at (0,0). */
  function bowl(ctx, rim, body) {
    ctx.beginPath(); ctx.moveTo(8, 32); ctx.quadraticCurveTo(32, 74, 56, 32); ctx.closePath(); g.paint(ctx, body, 2.8);
    ctx.beginPath(); ctx.moveTo(24, 56); ctx.lineTo(40, 56); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.stroke();
    g.ell(ctx, 32, 32, 24, 8, rim, 2.8);
  }
  function drawFood(ctx, style) {
    var i;
    if (style === 'dumpling') {
      ctx.beginPath(); ctx.moveTo(8, 42); ctx.quadraticCurveTo(10, 14, 32, 14); ctx.quadraticCurveTo(54, 14, 56, 42); ctx.quadraticCurveTo(32, 52, 8, 42); ctx.closePath(); g.paint(ctx, '#fff8ea', 2.8);
      ctx.strokeStyle = 'rgba(150,120,80,0.6)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      for (i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(18 + i * 7, 17 - (i === 2 ? 1 : 0)); ctx.quadraticCurveTo(19 + i * 7, 26, 21 + i * 6, 31); ctx.stroke(); }
    } else if (style === 'ricecake') {
      Items_rr(ctx, 10, 22, 44, 26, 8); g.paint(ctx, '#fffdf4', 2.8);
      g.ell(ctx, 32, 35, 6, 6, '#c8372d', 1.6); Items_rr(ctx, 10, 40, 44, 8, 4); g.paint(ctx, '#e8e0c8', 2);
    } else if (style === 'bun') {
      g.ell(ctx, 32, 36, 24, 20, '#f6e4c0', 2.8);
      ctx.beginPath(); ctx.arc(32, 28, 7, 0, 5.2); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(150,110,60,0.7)'; ctx.stroke();
      g.ell(ctx, 32, 28, 2, 2, 'rgba(150,110,60,0.7)', 0);
    } else if (style === 'springroll') {
      [[22, 40, 0.5], [42, 30, 0.5]].forEach(function (r) {
        ctx.save(); ctx.translate(r[0], r[1]); ctx.rotate(r[2]);
        Items_rr(ctx, -22, -9, 44, 18, 9); g.paint(ctx, '#e0a53a', 2.8);
        g.ell(ctx, 22, 0, 4, 7, '#f2c872', 1.6); ctx.restore();
      });
    } else if (style === 'steak') {
      g.ell(ctx, 32, 38, 26, 18, '#fff', 2.8); g.ell(ctx, 32, 36, 20, 12, '#8a4a2a', 2.6, 0.1);
      ctx.strokeStyle = '#3a1c10'; ctx.lineWidth = 2.2;
      for (i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(18 + i * 8, 29 + i * 1); ctx.lineTo(26 + i * 8, 44 + i * 1); ctx.stroke(); }
    } else if (style === 'pork') {
      g.ell(ctx, 32, 40, 27, 15, '#fff', 2.8);
      [[22, 34], [34, 32], [28, 42], [42, 41], [16, 42]].forEach(function (c2) { Items_rr(ctx, c2[0] - 7, c2[1] - 6, 14, 12, 3); g.paint(ctx, '#8f3b22', 2.2); });
    } else if (style === 'fish') {
      g.ell(ctx, 32, 40, 28, 16, '#fff', 2.8);
      g.ell(ctx, 30, 36, 17, 8, '#e8d9b0', 2.4); g.poly(ctx, [[45, 36], [56, 28], [56, 44]], '#e8d9b0', 2.2);
      g.ell(ctx, 20, 34, 2, 2, INK, 0); g.ell(ctx, 28, 34, 5, 2, '#7fbf5a', 0); g.ell(ctx, 36, 36, 5, 2, '#7fbf5a', 0);
    } else if (style === 'banquet') {
      g.ell(ctx, 32, 46, 28, 10, '#f2c14e', 2.8);
      ctx.beginPath(); ctx.moveTo(8, 44); ctx.quadraticCurveTo(10, 14, 32, 14); ctx.quadraticCurveTo(54, 14, 56, 44); ctx.closePath(); g.paint(ctx, '#d9a62c', 2.8);
      g.ell(ctx, 32, 12, 4, 4, '#f2c14e', 2.2); g.ell(ctx, 22, 28, 5, 3, '#fff3b0', 0);
    } else {                                   // bowls: wonton / noodles / friedrice
      var rim = style === 'wonton' ? '#e6c98a' : style === 'noodles' ? '#f0dc9a' : '#fffaf0';
      bowl(ctx, rim, '#c8372d');
      if (style === 'noodles') { ctx.strokeStyle = '#d9b44a'; ctx.lineWidth = 2; for (i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(16 + i * 8, 33); ctx.bezierCurveTo(18 + i * 8, 24, 26 + i * 8, 22, 30 + i * 6, 28); ctx.stroke(); } g.ell(ctx, 38, 30, 5, 3.4, '#fffaf0', 1.4); }
      if (style === 'wonton') { [[24, 32], [36, 31], [30, 35]].forEach(function (c2) { g.ell(ctx, c2[0], c2[1], 6, 4, '#fff8ea', 1.8); }); }
      if (style === 'friedrice') { g.ell(ctx, 32, 28, 17, 8, '#f6e4a8', 1.6); for (i = 0; i < 6; i++) g.ell(ctx, 22 + i * 4, 26 + (i % 2) * 3, 1.6, 1.6, i % 2 ? '#7fbf5a' : '#d9622b', 0); }
    }
  }
  function Items_rr(ctx, x, y, w, h, r) { Art_rr(ctx, x, y, w, h, r); }

  Items.drawIcon = function (ctx, slot, look, size) {
    ctx.save(); ctx.scale(size / 64, size / 64);
    if (slot === 'food') { drawFood(ctx, look.style); ctx.restore(); return; }
    if (slot === 'quest' && look.style === 'toadhead') {                        // corrupted toad head: dark green, purple glow
      ctx.translate(32, 36); g.ell(ctx, 0, 14, 22, 6, 'rgba(0,0,0,0.25)', 0);
      g.ell(ctx, 0, 2, 25, 18, '#35603a', 2.6); g.ell(ctx, -4, 6, 14, 8, '#4e8a52', 0);
      [-1, 1].forEach(function (s) { g.ell(ctx, s * 13, -14, 9, 9, '#35603a', 2.4); g.ell(ctx, s * 13, -14, 5.6, 5.6, '#c9a8ff', 1.6); ctx.fillStyle = '#2a1a12'; ctx.fillRect(s * 13 - 1, -18, 2, 8); });
      ctx.beginPath(); ctx.moveTo(-18, 10); ctx.quadraticCurveTo(0, 20, 18, 10); ctx.lineWidth = 2.4; ctx.strokeStyle = '#2a1a12'; ctx.stroke();
      g.ell(ctx, -6, -2, 3, 2, '#1c3a22', 0); g.ell(ctx, 8, -4, 3.4, 2.4, '#1c3a22', 0); g.ell(ctx, 18, 2, 2, 2, '#8a4bd0', 0);
      ctx.restore(); return;
    }
    if (slot === 'quest' && look.style === 'letter') {                          // sealed cream letter with a red wax seal
      ctx.translate(32, 32); ctx.rotate(-0.15);
      Items_rr(ctx, -24, -17, 48, 34, 3); g.paint(ctx, '#f7ecd0', 2.8);
      ctx.beginPath(); ctx.moveTo(-24, -17); ctx.lineTo(0, 3); ctx.lineTo(24, -17); ctx.lineWidth = 2.4; ctx.strokeStyle = '#2a1a12'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-24, 17); ctx.lineTo(-6, 1); ctx.moveTo(24, 17); ctx.lineTo(6, 1); ctx.lineWidth = 1.6; ctx.stroke();
      g.ell(ctx, 0, 4, 7.5, 7.5, '#bf3a2f', 2); g.ell(ctx, 0, 4, 3.2, 3.2, '#8f2a22', 0);
      ctx.restore(); return;
    }
    if (slot === 'quest') {                                                     // black ticket with gold trim
      ctx.translate(32, 32); ctx.rotate(-0.28);
      Items_rr(ctx, -27, -16, 54, 32, 5); g.paint(ctx, '#17171d', 3);
      ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 2.2; Items_rr(ctx, -23, -12, 46, 24, 3); ctx.stroke();
      g.ell(ctx, -27, 0, 5, 5, '#3a3a44', 2); g.ell(ctx, 27, 0, 5, 5, '#3a3a44', 2);   // punched notches
      ctx.beginPath(); ctx.moveTo(12, -12); ctx.lineTo(12, 12); ctx.setLineDash([3, 3]); ctx.lineWidth = 1.6; ctx.strokeStyle = '#f2c14e'; ctx.stroke(); ctx.setLineDash([]);
      g.ell(ctx, -6, 0, 8, 8, '#f2c14e', 1.8); g.ell(ctx, -6, 0, 3.4, 3.4, '#17171d', 0);
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(15, -6, 5, 2.4); ctx.fillRect(15, -1, 5, 2.4); ctx.fillRect(15, 4, 5, 2.4);
      ctx.restore(); return;
    }
    var m = look.main, t = look.trim, a = look.accent || t, i;
    if (slot === 'weapon') {
      ctx.translate(32, 32); ctx.rotate(0.72);                                  // every weapon is centred on its own middle
      var len = look.style === 'staff' ? 0.4 : look.style === 'sword' ? 0.7 : 0.56, mid = look.style === 'staff' ? 0 : look.style === 'sword' ? -23.5 : -21;
      ctx.translate(0, -mid * len);
      Items.drawWeaponShape(ctx, look.style, look.rarity, len);
    } else if (slot === 'head') {
      if (look.style === 'hat') {
        ctx.beginPath(); ctx.moveTo(4, 42); ctx.quadraticCurveTo(18, 38, 32, 8); ctx.quadraticCurveTo(46, 38, 60, 42); ctx.quadraticCurveTo(32, 54, 4, 42); ctx.closePath();
        g.paint(ctx, m, 2.8);
        ctx.strokeStyle = 'rgba(120,80,30,0.45)'; ctx.lineWidth = 1.4;
        for (i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(32, 11); ctx.lineTo(32 + i * 9, 45); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(10, 43); ctx.quadraticCurveTo(32, 51, 54, 43); ctx.lineWidth = 4; ctx.strokeStyle = t; ctx.stroke();
      } else if (look.style === 'mask') {
        ctx.beginPath(); ctx.moveTo(8, 18); ctx.quadraticCurveTo(32, 30, 56, 18); ctx.quadraticCurveTo(54, 46, 32, 58); ctx.quadraticCurveTo(10, 46, 8, 18); ctx.closePath();
        g.paint(ctx, m, 2.8);
        ctx.beginPath(); ctx.moveTo(10, 20); ctx.quadraticCurveTo(32, 32, 54, 20); ctx.lineWidth = 3.4; ctx.strokeStyle = t; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(32, 30); ctx.lineTo(32, 54); ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.stroke();
      } else if (look.style === 'circlet') {
        g.limb(ctx, 52, 30, 62, 46, 4, t, 1.6); g.limb(ctx, 52, 34, 60, 54, 4, t, 1.6);
        ctx.beginPath(); ctx.moveTo(6, 36); ctx.quadraticCurveTo(32, 14, 58, 36); ctx.lineTo(56, 46); ctx.quadraticCurveTo(32, 26, 8, 46); ctx.closePath();
        g.paint(ctx, m, 2.6);
        g.poly(ctx, [[26, 24], [32, 8], [38, 24]], t, 2);
        g.ell(ctx, 32, 28, 6.5, 8, a, 2.2); g.ell(ctx, 30.5, 25.5, 1.8, 2.4, 'rgba(255,255,255,0.8)', 0);
      } else {                                                                  // headband
        g.limb(ctx, 52, 32, 62, 46, 4.5, m, 1.8); g.limb(ctx, 52, 36, 60, 54, 4.5, m, 1.8);
        ctx.beginPath(); ctx.moveTo(6, 34); ctx.quadraticCurveTo(32, 14, 58, 34); ctx.lineTo(56, 48); ctx.quadraticCurveTo(32, 28, 8, 48); ctx.closePath();
        g.paint(ctx, m, 2.6);
        g.ell(ctx, 32, 28, 6, 5, t, 2);
      }
    } else if (slot === 'body') {
      ctx.beginPath();
      ctx.moveTo(6, 20); ctx.lineTo(22, 8); ctx.quadraticCurveTo(32, 14, 42, 8); ctx.lineTo(58, 20); ctx.lineTo(53, 34); ctx.lineTo(46, 31);
      ctx.lineTo(47, 58); ctx.lineTo(17, 58); ctx.lineTo(18, 31); ctx.lineTo(11, 34); ctx.closePath();
      g.paint(ctx, m, 2.8);
      ctx.beginPath(); ctx.moveTo(24, 9); ctx.lineTo(36, 30); ctx.moveTo(40, 9); ctx.lineTo(30, 26); ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.strokeStyle = t; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(18, 56); ctx.lineTo(46, 56); ctx.lineWidth = 3.4; ctx.strokeStyle = t; ctx.stroke();
      if (look.style === 'brocade') {
        g.ell(ctx, 13, 21, 8, 6, a, 2); g.ell(ctx, 51, 21, 8, 6, a, 2);
        for (i = 0; i < 3; i++) g.poly(ctx, [[24 + i * 8, 44], [28 + i * 8, 49], [24 + i * 8, 54], [20 + i * 8, 49]], a, 1.4);
        ctx.beginPath(); ctx.moveTo(18, 42); ctx.lineTo(46, 42); ctx.lineWidth = 2.2; ctx.strokeStyle = a; ctx.stroke();
      }
    } else if (slot === 'hands') {
      if (look.style === 'bracers') {
        ctx.save(); ctx.translate(32, 32); ctx.rotate(-0.5);
        Art_rr(ctx, -12, -22, 24, 44, 6); g.paint(ctx, m, 2.8);
        Art_rr(ctx, -12, -22, 24, 9, 4); g.paint(ctx, t, 2);
        Art_rr(ctx, -12, 13, 24, 9, 4); g.paint(ctx, t, 2);
        for (i = 0; i < 2; i++) g.ell(ctx, -5 + i * 10, 0, 2.6, 2.6, a, 1.4);
        ctx.restore();
      } else {
        g.ell(ctx, 32, 36, 17, 15, m, 2.8);
        ctx.beginPath(); ctx.ellipse(32, 36, 17, 15, 0, 0, 6.3); ctx.save(); ctx.clip();
        ctx.strokeStyle = t; ctx.lineWidth = 3;
        for (i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(14 + i * 10, 54); ctx.lineTo(32 + i * 10, 18); ctx.stroke(); }
        ctx.restore(); g.ell(ctx, 32, 36, 17, 15, null, 2.8);
        Art_rr(ctx, 20, 46, 24, 10, 3); g.paint(ctx, m, 2.4);
      }
    } else if (slot === 'legs') {
      ctx.beginPath();
      ctx.moveTo(12, 8); ctx.lineTo(52, 8); ctx.lineTo(55, 58); ctx.lineTo(37, 58); ctx.lineTo(32, 26); ctx.lineTo(27, 58); ctx.lineTo(9, 58); ctx.closePath();
      g.paint(ctx, m, 2.8);
      ctx.beginPath(); ctx.moveTo(13, 12); ctx.lineTo(51, 12); ctx.lineWidth = 5; ctx.strokeStyle = t; ctx.lineCap = 'round'; ctx.stroke();
      if (look.style === 'reinforced') {
        ctx.beginPath(); ctx.moveTo(11, 40); ctx.lineTo(29, 40); ctx.moveTo(35, 40); ctx.lineTo(53, 40); ctx.lineWidth = 5; ctx.strokeStyle = a; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(15, 18); ctx.lineTo(13, 52); ctx.moveTo(49, 18); ctx.lineTo(51, 52); ctx.lineWidth = 2; ctx.strokeStyle = t; ctx.stroke();
      }
    } else {                                                                    // feet
      var boot = look.style === 'boots';
      ctx.beginPath();
      if (boot) { ctx.moveTo(10, 6); ctx.lineTo(30, 6); ctx.lineTo(31, 34); ctx.quadraticCurveTo(40, 40, 58, 42); }
      else { ctx.moveTo(10, 28); ctx.lineTo(28, 26); ctx.quadraticCurveTo(36, 40, 58, 42); }
      ctx.lineTo(58, 54); ctx.lineTo(8, 54);
      if (boot) ctx.lineTo(10, 6); else ctx.lineTo(10, 28);
      ctx.closePath(); g.paint(ctx, m, 2.8);
      ctx.beginPath(); ctx.moveTo(8, 51); ctx.lineTo(58, 51); ctx.lineWidth = 5; ctx.strokeStyle = t; ctx.stroke();
      if (boot) { ctx.beginPath(); ctx.moveTo(10, 12); ctx.lineTo(30, 12); ctx.lineWidth = 4; ctx.strokeStyle = a; ctx.stroke(); }
    }
    ctx.restore();
  };

  /* convenience: a ready canvas element holding an item's icon */
  Items.iconCanvas = function (inst, appearance, size) {
    var d = Items.def(inst), cv = document.createElement('canvas');
    cv.width = cv.height = size * 2; cv.style.width = cv.style.height = size + 'px';
    var c = cv.getContext('2d'); Items.drawIcon(c, d.slot, Items.look(inst, appearance), size * 2);
    return cv;
  };
})();
