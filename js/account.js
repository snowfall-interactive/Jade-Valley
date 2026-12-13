/* ==========================================================
   JADE VALLEY - accounts
   Username + password accounts. Each account keeps its own data:
     data = { appearance, rank, progress:{} }
   Future systems (quests, items...) should store their state in
   KFW.Account.data().progress.<yourSystem> and call KFW.Account.save().

   WHERE SAVES LIVE (automatic):
     "file"    when the game is opened through server.js
               (start.bat / start.command): saved to  saves/accounts.json
               inside the jade-valley folder. Works from any browser and
               survives clearing the browser.
     "browser" when index.html is opened directly: saved in this
               browser's localStorage only.
   Passwords are hashed (PBKDF2), never stored as plain text. Anyone who
   can read the saves folder / browser profile can still read or delete
   the save data. This is a local save system, not an online service.
   ========================================================== */
(function () {
  var KFW = window.KFW;
  var KEY = 'jadeValley.accounts.v1', LAST = 'jadeValley.lastUser.v1', LEGACY = 'jadeValley.character.v1';
  var db = { users: {} }, cur = null, mode = 'browser', readyP = null, queue = Promise.resolve();
  var Account = KFW.Account = { persistent: true, saveFailed: false };
  Object.defineProperty(Account, 'mode', { get: function () { return mode; } });

  /* ---------- storage ---------- */
  function loadLocal() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = null; }
    db = (d && d.users) ? d : { users: {} };
    try { localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); } catch (e) { Account.persistent = false; }
  }
  function flushLocal() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { Account.persistent = false; } }

  function key(name) { return String(name || '').trim().toLowerCase(); }

  /* save one account. Returns a promise that rejects if it could not be saved. */
  function persist(user, unloading) {
    if (mode === 'file') {
      var body = JSON.stringify(user);
      var send = function () {
        return fetch('api/user/' + encodeURIComponent(key(user.name)), {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: !!unloading && body.length < 60000
        }).then(function (r) { if (!r.ok) throw new Error('save failed (' + r.status + ')'); return true; });
      };
      if (unloading) return send();
      var p = queue.then(send);
      queue = p.catch(function () { /* keep the chain alive */ });
      return p;
    }
    flushLocal();
    return Account.persistent ? Promise.resolve(true) : Promise.reject(new Error('browser storage blocked'));
  }

  /* call once at start. Decides file vs browser mode and loads accounts. */
  Account.init = function () {
    if (readyP) return readyP;
    loadLocal();
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      readyP = fetch('api/accounts', { cache: 'no-store' }).then(function (r) {
        if (!r.ok) throw new Error('no server api');
        return r.json();
      }).then(function (remote) {
        mode = 'file'; db = { users: (remote && remote.users) || {} }; Account.persistent = true;
        return mode;
      }).catch(function () { mode = 'browser'; return mode; });
    } else readyP = Promise.resolve(mode);
    return readyP;
  };

  /* ---------- password hashing ---------- */
  function toHex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function randomHex(n) {
    var a = new Uint8Array(n);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else for (var i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
    return toHex(a);
  }
  function fnv(str, seed) { var h = seed >>> 0; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
  function weakHash(pw, salt) {                       // fallback only when WebCrypto is unavailable
    var r = salt + '|' + pw;
    for (var i = 0; i < 4000; i++) r = fnv(r, 2166136261).toString(16) + fnv(r + salt, 40503).toString(16) + fnv(salt + r, 9973).toString(16) + fnv(r, 7).toString(16);
    return r;
  }
  function derive(pw, salt, algo) {
    if (algo === 'pbkdf2') {
      if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('nocrypto'));
      var enc = new TextEncoder();
      return crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']).then(function (k) {
        return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256' }, k, 256);
      }).then(toHex);
    }
    return Promise.resolve(weakHash(pw, salt));
  }

  function fresh() { return { appearance: null, rank: 0, progress: {} }; }

  /* ---------- API ---------- */
  Account.lastUsername = function () { try { return localStorage.getItem(LAST) || ''; } catch (e) { return ''; } };
  Account.legacyCharacter = function () { try { return JSON.parse(localStorage.getItem(LEGACY)); } catch (e) { return null; } };
  Account.current = function () { return cur; };
  Account.data = function () { return cur ? cur.data : fresh(); };

  Account.create = function (username, pw) {
    var name = String(username || '').trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(name)) return Promise.resolve({ ok: false, error: 'Username must be 3-16 letters, numbers or underscores.' });
    if (String(pw || '').length < 4) return Promise.resolve({ ok: false, error: 'Password must be at least 4 characters.' });
    if (db.users[key(name)]) return Promise.resolve({ ok: false, error: 'That username is already taken.' });
    var salt = randomHex(16), algo = (window.crypto && crypto.subtle) ? 'pbkdf2' : 'weak';
    return derive(pw, salt, algo).then(function (hash) {
      var u = { name: name, salt: salt, algo: algo, hash: hash, created: Date.now(), data: fresh() };
      db.users[key(name)] = u;
      return persist(u).then(function () {
        cur = u;
        try { localStorage.setItem(LAST, name); } catch (e) { /* ignore */ }
        return { ok: true, isNew: true };
      }, function () {
        delete db.users[key(name)];
        return { ok: false, error: mode === 'file' ? 'Could not save to the saves folder. Is the server still running?' : 'Could not save: this browser is blocking storage.' };
      });
    }).catch(function () { return { ok: false, error: 'Could not create the account.' }; });
  };

  Account.login = function (username, pw) {
    var u = db.users[key(username)];
    if (!u) return Promise.resolve({ ok: false, error: 'Wrong username or password.' });
    return derive(pw || '', u.salt, u.algo).then(function (hash) {
      if (hash !== u.hash) return { ok: false, error: 'Wrong username or password.' };
      cur = u;
      if (!cur.data) cur.data = fresh();
      if (typeof cur.data.rank !== 'number') cur.data.rank = 0;
      if (!cur.data.progress) cur.data.progress = {};
      try { localStorage.setItem(LAST, u.name); } catch (e) { /* ignore */ }
      return { ok: true, hasCharacter: !!cur.data.appearance };
    }).catch(function () { return { ok: false, error: 'This account needs a browser feature that is unavailable here.' }; });
  };

  Account.save = function (unloading) {
    if (!cur) return;
    persist(cur, unloading).then(function () { Account.saveFailed = false; }, function (e) { Account.saveFailed = true; console.error('[Jade Valley] could not save:', e); });
  };
  Account.logout = function () { Account.save(); cur = null; };

  /* set the rank (0 = white ... 8 = black). Used by the future rank-up system. */
  Account.setRank = function (n) {
    if (!cur) return false;
    n = Math.max(0, Math.min(KFW.MAX_RANK, Math.floor(n)));
    cur.data.rank = n;
    if (KFW.Game && KFW.Game.player) KFW.Game.player.app.rank = n;
    Account.save();
    if (KFW.Ranks) KFW.Ranks.notify();
    return true;
  };

  /* ---------- backup / restore ---------- */
  Account.exportJSON = function () {
    return JSON.stringify({ format: 'jadeValley.saves.v1', exported: new Date().toISOString(), users: db.users }, null, 2);
  };

  /* merges accounts from an exported file. Existing usernames are kept (not overwritten). */
  Account.importJSON = function (text) {
    var obj;
    try { obj = JSON.parse(text); } catch (e) { return Promise.resolve({ ok: false, error: 'That file is not a Jade Valley save file.' }); }
    var users = obj && obj.users;
    if (!users || typeof users !== 'object') return Promise.resolve({ ok: false, error: 'That file is not a Jade Valley save file.' });
    var added = 0, skipped = 0, jobs = [];
    Object.keys(users).forEach(function (k) {
      var u = users[k];
      var good = /^[a-z0-9_]{3,16}$/.test(k) && u && typeof u.name === 'string' && key(u.name) === k && typeof u.salt === 'string' && typeof u.hash === 'string' && u.data && typeof u.data.rank === 'number';
      if (!good || db.users[k]) { skipped++; return; }
      if (!u.algo) u.algo = 'pbkdf2';
      db.users[k] = u; added++;
      jobs.push(persist(u).catch(function () { return false; }));
    });
    return Promise.all(jobs).then(function () { return { ok: true, added: added, skipped: skipped }; });
  };

  window.addEventListener('beforeunload', function () { Account.save(true); });
  window.addEventListener('pagehide', function () { Account.save(true); });
})();
