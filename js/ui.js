/* ==========================================================
   JADE VALLEY - login, character creator and HUD wiring
   Flow:  login screen -> (new account: creator) -> village hub
   The creator builds its buttons from whatever species are registered,
   so a new species file shows up here automatically.
   ========================================================== */
(function () {
  var KFW = window.KFW;
  var $ = function (id) { return document.getElementById(id); };
  var app = null, pvEmote = '', pvEmoteT = 0, pvFacing = 1, loginMode = 'login', busy = false;

  function rankNow() { return KFW.Ranks.current(); }

  /* ---------- screens ---------- */
  function show(which) {
    $('login').classList.toggle('hidden', which !== 'login');
    $('creator').classList.toggle('hidden', which !== 'creator');
    $('hud').classList.toggle('hidden', which !== 'game');
  }

  /* ---------- appearance helpers ---------- */
  function hydrate(s) {
    if (!s || !KFW.species[s.species]) return null;
    var base = KFW.makeAppearance(s.species, s.gender);
    base.name = String(s.name || 'Hero').slice(0, 14);
    base.colors = Object.assign(base.colors, s.colors || {});
    base.accessory = s.accessory === 'scarf' ? 'mask' : (s.accessory || 'none');
    return base;
  }
  function plain(a) {                      // what gets saved (rank is stored separately)
    var o = JSON.parse(JSON.stringify(a)); delete o.rank; delete o.equip; return o;
  }

  /* ---------- creator builders ---------- */
  function buildSpecies() {
    var row = $('speciesRow'); row.innerHTML = '';
    KFW.speciesOrder.forEach(function (id) {
      var sp = KFW.species[id], b = document.createElement('button');
      b.className = 'chip'; b.dataset.id = id; b.textContent = sp.name;
      b.onclick = function () { pickSpecies(id); };
      row.appendChild(b);
    });
  }

  function buildColors() {
    var box = $('colorRows'); box.innerHTML = '';
    var slots = KFW.getSlots(app.species), keys = Object.keys(slots);
    if (!keys.length) { box.innerHTML = '<div class="note">This animal uses artwork images, so it has no colour options.</div>'; return; }
    keys.forEach(function (k) {
      var slot = slots[k], row = document.createElement('div'); row.className = 'crow';
      var lab = document.createElement('span'); lab.textContent = slot.label; row.appendChild(lab);
      var sw = document.createElement('div'); sw.className = 'swatches';
      slot.presets.forEach(function (hex) {
        var s = document.createElement('button'); s.className = 'sw'; s.style.background = hex; s.dataset.hex = hex; s.title = hex;
        s.onclick = function () { app.colors[k] = hex; refresh(); };
        sw.appendChild(s);
      });
      var pick = document.createElement('input'); pick.type = 'color'; pick.className = 'cpick'; pick.value = app.colors[k]; pick.title = 'Custom colour';
      pick.oninput = function () { app.colors[k] = pick.value; refresh(true); };
      pick.dataset.slot = k;
      sw.appendChild(pick); row.appendChild(sw); box.appendChild(row);
    });
  }

  function buildAcc() {
    var row = $('accRow'); row.innerHTML = '';
    KFW.ACCESSORIES.forEach(function (a) {
      var b = document.createElement('button'); b.className = 'chip'; b.dataset.id = a.id; b.textContent = a.label;
      b.onclick = function () { app.accessory = a.id; refresh(); };
      row.appendChild(b);
    });
  }

  function refresh(skipPickers) {
    var i, els;
    els = $('speciesRow').children; for (i = 0; i < els.length; i++) els[i].classList.toggle('on', els[i].dataset.id === app.species);
    els = $('genderRow').children; for (i = 0; i < els.length; i++) els[i].classList.toggle('on', els[i].dataset.g === app.gender);
    els = $('accRow').children; for (i = 0; i < els.length; i++) els[i].classList.toggle('on', els[i].dataset.id === app.accessory);
    var sws = document.querySelectorAll('#colorRows .sw');
    for (i = 0; i < sws.length; i++) {
      var slotKey = sws[i].parentNode.querySelector('.cpick').dataset.slot;
      sws[i].classList.toggle('on', (app.colors[slotKey] || '').toLowerCase() === sws[i].dataset.hex.toLowerCase());
    }
    if (!skipPickers) {
      var ps = document.querySelectorAll('#colorRows .cpick');
      for (i = 0; i < ps.length; i++) if (app.colors[ps[i].dataset.slot]) ps[i].value = app.colors[ps[i].dataset.slot];
    }
    $('speciesBlurb').textContent = KFW.species[app.species].blurb || '';
  }

  function pickSpecies(id) {
    var keep = { name: app.name, gender: app.gender, accessory: app.accessory };
    app = KFW.makeAppearance(id, keep.gender);
    app.name = keep.name; app.accessory = keep.accessory;
    buildColors(); refresh();
  }

  function fillCreator(a) {
    app = a;
    $('nameInput').value = (app.name && app.name !== 'Hero') ? app.name : '';
    buildColors(); refresh();
  }

  /* ---------- preview canvas ---------- */
  function previewLoop(now) {
    requestAnimationFrame(previewLoop);
    if (!app || $('creator').classList.contains('hidden')) return;
    app.rank = rankNow();
    var cv = $('preview'), c = cv.getContext('2d');
    c.clearRect(0, 0, cv.width, cv.height);
    var gr = c.createRadialGradient(180, 330, 10, 180, 330, 190);
    gr.addColorStop(0, 'rgba(255,236,170,0.95)'); gr.addColorStop(1, 'rgba(255,236,170,0)');
    c.fillStyle = gr; c.fillRect(0, 150, 360, 250);
    if (pvEmote) { pvEmoteT += 1 / 60; if (pvEmoteT > 2.4) { pvEmote = ''; pvEmoteT = 0; } }
    var h = KFW.characterHeight(app), sc = Math.min(2.6, 270 / h);
    KFW.drawCharacter(c, app, { t: now / 1000, moving: false, facing: pvFacing, emote: pvEmote, emoteT: pvEmoteT }, 180, 350, sc);
  }

  /* ---------- HUD ---------- */
  function drawPortrait() {
    var cv = $('portrait'), c = cv.getContext('2d');
    c.clearRect(0, 0, 84, 84);
    var h = KFW.characterHeight(app), sc = 150 / h;
    c.save(); c.beginPath(); c.arc(42, 42, 40, 0, 6.3); c.clip();
    c.fillStyle = '#f6e7c1'; c.fillRect(0, 0, 84, 84);
    KFW.drawCharacter(c, app, { t: 0, facing: 1 }, 42, 42 + h * sc * 0.88, sc);
    c.restore();
  }
  function updatePlate() {
    if (!app) return;
    $('plateName').textContent = app.name;
    $('plateSub').textContent = (KFW.Game.sceneName ? KFW.Game.sceneName() : 'Village Square') + ' · ' + KFW.Ranks.get(rankNow()).name;
  }

  /* start (or restart) the game at the main hub with the account's saved rank */
  function startGame() {
    app.rank = rankNow();
    app.accessory = 'none';
    KFW.Inventory.begin(app);                 // sets app.equip from the saved gear
    show('game');
    KFW.Ranks.selected = rankNow(); KFW.Ranks.refresh(); KFW.Ranks.open(false);
    drawPortrait(); updatePlate();
    KFW.Game.start(JSON.parse(JSON.stringify(app)));    // always spawns at the hub
  }

  function enterFromCreator() {
    app.name = ($('nameInput').value || '').trim().slice(0, 14) || KFW.randomName();
    KFW.Account.data().appearance = plain(app);
    KFW.Account.save();
    startGame();
  }

  function backToCreator() {
    KFW.Game.stop();
    KFW.Inventory.open(false); KFW.Shop.closeAll();
    delete app.equip;
    show('creator');
    $('nameInput').value = app.name;
  }

  /* ---------- login ---------- */
  function setMode(m) {
    loginMode = m;
    var tabs = $('loginTabs').children;
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].dataset.m === m);
    $('confirmRow').classList.toggle('hidden', m !== 'create');
    $('btnLogin').textContent = m === 'create' ? 'Create Account' : 'Log In';
    $('passInput').autocomplete = m === 'create' ? 'new-password' : 'current-password';
    msg('');
  }
  function msg(t, ok) { var el = $('loginMsg'); el.textContent = t || ''; el.classList.toggle('ok', !!ok); }

  function afterAuth(res) {
    var data = KFW.Account.data();
    var saved = hydrate(data.appearance);
    $('passInput').value = ''; $('pass2Input').value = '';
    if (saved) { app = saved; startGame(); return; }             // returning player: straight to the hub
    var legacy = hydrate(KFW.Account.legacyCharacter());          // first time: start from the old single-player save if any
    fillCreator(legacy || KFW.makeAppearance(KFW.species.panda ? 'panda' : KFW.speciesOrder[0], 'male'));
    show('creator');
  }

  function submitLogin(e) {
    e.preventDefault();
    if (busy) return;
    var u = $('userInput').value.trim(), p = $('passInput').value;
    if (!u || !p) { msg('Enter a username and password.'); return; }
    if (loginMode === 'create' && p !== $('pass2Input').value) { msg('The two passwords do not match.'); return; }
    busy = true; $('btnLogin').disabled = true; msg('Please wait...', true);
    var job = loginMode === 'create' ? KFW.Account.create(u, p) : KFW.Account.login(u, p);
    job.then(function (res) {
      busy = false; $('btnLogin').disabled = false;
      if (!res.ok) { msg(res.error); return; }
      msg('');
      afterAuth(res);
    });
  }

  function logout() {
    KFW.Game.stop();
    KFW.Inventory.reset(); KFW.Shop.closeAll();
    KFW.Account.logout();
    app = null;
    KFW.Ranks.open(false);
    show('login');
    setMode('login');
    $('userInput').value = KFW.Account.lastUsername();
    $('passInput').focus();
  }

  /* ---------- init ---------- */
  function init() {
    if (!KFW.speciesOrder.length) { document.body.innerHTML = '<p style="padding:30px;font:16px sans-serif">No species loaded. Check the script lines in index.html.</p>'; return; }
    app = KFW.makeAppearance(KFW.species.panda ? 'panda' : KFW.speciesOrder[0], 'male');
    $('nameInput').placeholder = 'Enter a name';
    buildSpecies(); buildColors(); buildAcc(); refresh();

    var gb = $('genderRow').children, i;
    for (i = 0; i < gb.length; i++) gb[i].onclick = function () { app.gender = this.dataset.g; refresh(); };

    $('btnRandom').onclick = function () {
      var keepName = $('nameInput').value;
      app = KFW.randomAppearance(); if (keepName) app.name = keepName;
      $('nameInput').value = keepName || ''; buildColors(); refresh();
    };
    $('btnEnter').onclick = enterFromCreator;
    $('nameInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') enterFromCreator(); });
    $('btnLogout').onclick = logout;
    $('preview').onclick = function () { pvEmote = ['wave', 'bow', 'kungfu'][Math.floor(Math.random() * 3)]; pvEmoteT = 0; };
    $('preview').addEventListener('mousemove', function (e) {
      var r = this.getBoundingClientRect(); pvFacing = (e.clientX - r.left) > r.width / 2 ? 1 : -1;
    });

    // login screen
    var tabs = $('loginTabs').children;
    for (i = 0; i < tabs.length; i++) tabs[i].onclick = function (ev) { ev.preventDefault(); setMode(this.dataset.m); };
    $('loginForm').addEventListener('submit', submitLogin);
    $('btnLogin').disabled = true;
    KFW.Account.init().then(function (mode) {
      $('userInput').value = KFW.Account.lastUsername();
      setMode(Object.keys(JSON.parse(KFW.Account.exportJSON()).users).length && KFW.Account.lastUsername() ? 'login' : 'create');
      var note = $('storageNote');
      if (mode === 'file') note.textContent = 'Saves are stored in the jade-valley/saves folder (accounts.json), so they work in any browser.';
      else if (!KFW.Account.persistent) note.textContent = 'Warning: this browser is blocking storage, so progress will NOT be saved after you close the page.';
      else note.textContent = 'Browser-only saves. To keep saves in the jade-valley folder instead, start the game with start.bat or start.command.';
      $('btnLogin').disabled = false;
    });

    // backup / restore saves
    $('btnExport').onclick = function (e) {
      e.preventDefault();
      var blob = new Blob([KFW.Account.exportJSON()], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'jade-valley-saves.json';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      msg('Saves exported to jade-valley-saves.json', true);
    };
    $('btnImport').onclick = function (e) { e.preventDefault(); $('importFile').click(); };
    $('importFile').onchange = function () {
      var f = this.files && this.files[0]; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        KFW.Account.importJSON(String(rd.result)).then(function (r) {
          if (!r.ok) { msg(r.error); return; }
          msg('Imported ' + r.added + ' account' + (r.added === 1 ? '' : 's') + (r.skipped ? ' (' + r.skipped + ' skipped: already exist or invalid)' : '') + '.', true);
          if (r.added && !$('userInput').value) $('userInput').value = KFW.Account.lastUsername();
        });
      };
      rd.readAsText(f); this.value = '';
    };

    // chat + emotes
    var ci = $('chatinput');
    function chatOpen(on) {
      $('chatwrap').classList.toggle('hidden', !on); $('btnChat').classList.toggle('on', on);
      if (on) ci.focus(); else ci.blur();
    }
    KFW.UI = { chat: function () { chatOpen($('chatwrap').classList.contains('hidden')); } };
    ci.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter') { KFW.Game.sendChat(ci.value); ci.value = ''; ci.blur(); }
      else if (e.key === 'Escape') { ci.blur(); }
    });
    document.addEventListener('keydown', function (e) {
      if (!KFW.Game.isRunning()) return;
      if (e.key === 'Enter' && document.activeElement !== ci) { e.preventDefault(); chatOpen(true); }
    });

    // rank tab + live updates when the rank changes
    KFW.Ranks.init();
    $('stopBtn').onclick = function () { KFW.Game.stopAttack(); };
    KFW.Inventory.onChange(function () { if (app && app.equip) drawPortrait(); });
    KFW.Game.hooks.onScene = function () { updatePlate(); };
    KFW.Ranks.onChange(function () { if (app) { app.rank = rankNow(); drawPortrait(); updatePlate(); } });

    show('login');
    requestAnimationFrame(previewLoop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
