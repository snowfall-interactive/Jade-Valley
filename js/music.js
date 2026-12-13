// Jade Valley - procedural per-zone background music (Web Audio, no audio files).
// KFW.Music.zone(sceneId) crossfades to that scene's theme. Add a theme to THEMES and map a scene id in ZONE.
(function () {
  var KFW = window.KFW, M = KFW.Music = {};
  var SCALES = {
    penta: [0, 2, 4, 7, 9], minpenta: [0, 3, 5, 7, 10], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10],
    phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], hirajoshi: [0, 2, 3, 7, 8], whole: [0, 2, 4, 6, 8, 10]
  };
  // step = seconds per note slot; arp = chance a slot plays a melody note; pad = chord degrees (scale indices), padLen = seconds per chord
  var THEMES = {
    hub:      { arpOct: 0, root: 62, scale: 'penta', step: 0.42, arp: 0.55, arpType: 'triangle', arpVol: 0.10, pad: [[0, 2, 4], [3, 5, 7], [1, 3, 5], [4, 6, 8]], padType: 'sine', padVol: 0.07, padLen: 6.7, bass: true, birds: true, vol: 0.9 },
    dojo:     { root: 57, scale: 'hirajoshi', step: 0.5, arp: 0.35, arpType: 'sine', arpVol: 0.11, pad: [[0, 2, 4], [1, 3, 5]], padType: 'triangle', padVol: 0.06, padLen: 8, drum: 'taiko', vol: 0.9 },
    arena:    { root: 50, scale: 'minpenta', step: 0.25, arp: 0.5, arpType: 'square', arpVol: 0.04, pad: [[0, 2, 4], [0, 2, 4], [3, 5, 7], [4, 6, 8]], padType: 'sawtooth', padVol: 0.035, padLen: 4, bass: true, drum: 'war', vol: 0.95 },
    bank:     { root: 65, scale: 'penta', step: 0.6, arp: 0.4, arpType: 'sine', arpVol: 0.1, pad: [[0, 2, 4], [2, 4, 6]], padType: 'triangle', padVol: 0.05, padLen: 9, vol: 0.8 },
    duelbridge:{ root: 55, scale: 'minpenta', step: 0.3, arp: 0.4, arpType: 'triangle', arpVol: 0.08, pad: [[0, 2, 4], [3, 5, 7]], padType: 'sawtooth', padVol: 0.03, padLen: 5, bass: true, drum: 'taiko', water: true, vol: 0.9 },
    dojoring: { root: 52, scale: 'hirajoshi', step: 0.3, arp: 0.4, arpType: 'triangle', arpVol: 0.08, pad: [[0, 2, 4], [1, 3, 5]], padType: 'sawtooth', padVol: 0.03, padLen: 5, bass: true, drum: 'taiko', vol: 0.9 },
    // Dark Forest: dark, mellow, sparse
    darkwood: { root: 45, scale: 'minor', step: 0.9, arp: 0.22, arpType: 'sine', arpVol: 0.12, pad: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]], padType: 'sine', padVol: 0.09, padLen: 10, wind: 0.05, crickets: true, vol: 0.95 },
    lake:     { root: 60, scale: 'lydian', step: 0.7, arp: 0.35, arpType: 'sine', arpVol: 0.1, pad: [[0, 2, 4], [1, 3, 5], [3, 5, 7]], padType: 'triangle', padVol: 0.05, padLen: 9, water: true, frogs: true, vol: 0.85 },
    toadarena:{ root: 40, scale: 'phrygian', step: 0.26, arp: 0.45, arpType: 'square', arpVol: 0.03, pad: [[0, 2, 4], [1, 3, 5]], padType: 'sawtooth', padVol: 0.04, padLen: 4, bass: true, drum: 'war', frogs: true, vol: 0.95 },
    // Frostborn Valley (planned): dark, lonely ambient
    frost:    { root: 43, scale: 'minor', step: 1.6, arp: 0.16, arpType: 'sine', arpVol: 0.09, pad: [[0, 4, 7], [5, 7, 11], [3, 7, 10]], padType: 'sine', padVol: 0.1, padLen: 14, wind: 0.09, bell: true, vol: 0.95 },
    // other planned zones
    golden:   { root: 62, scale: 'penta', step: 0.3, arp: 0.6, arpType: 'triangle', arpVol: 0.1, pad: [[0, 2, 4], [3, 5, 7]], padType: 'triangle', padVol: 0.05, padLen: 5, bass: true, drum: 'taiko', vol: 0.9 },
    harbor:   { root: 57, scale: 'dorian', step: 0.4, arp: 0.5, arpType: 'triangle', arpVol: 0.09, pad: [[0, 2, 4], [3, 5, 7]], padType: 'sine', padVol: 0.06, padLen: 6, water: true, vol: 0.9 },
    celestial:{ root: 72, scale: 'lydian', step: 0.8, arp: 0.5, arpType: 'sine', arpVol: 0.1, pad: [[0, 2, 4], [1, 3, 5], [2, 4, 6]], padType: 'sine', padVol: 0.08, padLen: 11, bell: true, vol: 0.85 },
    shadow:   { root: 38, scale: 'phrygian', step: 0.5, arp: 0.25, arpType: 'sawtooth', arpVol: 0.03, pad: [[0, 2, 4], [1, 3, 5]], padType: 'sawtooth', padVol: 0.045, padLen: 8, drum: 'war', wind: 0.04, vol: 0.95 },
    lobby:    { root: 45, scale: 'phrygian', step: 0.6, arp: 0.3, arpType: 'triangle', arpVol: 0.07, pad: [[0, 2, 4], [1, 3, 5], [3, 5, 7]], padType: 'sawtooth', padVol: 0.04, padLen: 8, bass: true, drum: 'taiko', vol: 0.85 },
    tarena:   { file: 'assets/music/legendary_arena.mp3', root: 40, scale: 'phrygian', step: 0.22, arp: 0.5, arpType: 'square', arpVol: 0.035, pad: [[0, 2, 4], [0, 2, 4], [1, 3, 5], [4, 6, 8]], padType: 'sawtooth', padVol: 0.04, padLen: 4, bass: true, drum: 'war', crowd: true, vol: 0.95 },
    jade:     { root: 64, scale: 'hirajoshi', step: 0.6, arp: 0.45, arpType: 'sine', arpVol: 0.1, pad: [[0, 2, 4], [1, 3, 5]], padType: 'triangle', padVol: 0.06, padLen: 8, bell: true, vol: 0.85 }
  };
  var ZONE = { forestN: 'darkwood', forestS: 'darkwood', forestW: 'darkwood', rabbitquest: 'toadarena', shadowbridge: 'shadow', hub: 'hub', dojo: 'dojo', arena: 'arena', bank: 'bank', duelbridge: 'duelbridge', dojoring: 'dojoring', darkwood: 'darkwood', lake: 'lake', toadarena: 'toadarena',
    shadow: 'shadow', lobby: 'lobby', tarena: 'tarena', frost: 'frost', golden: 'golden', harbor: 'harbor', celestial: 'celestial', shadow: 'shadow', jade: 'jade' };
  M.THEMES = THEMES; M.ZONE = ZONE;
  M.volume = 0.5; M.muted = false;
  try { var sv = localStorage.getItem('jv_music'); if (sv === 'off') M.muted = true; } catch (e) { }

  var ac = null, master = null, want = null, active = null, timer = null, noiseBuf = null;
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function ctx() { ac = KFW.Sfx && KFW.Sfx.context ? KFW.Sfx.context() : null; return ac; }
  function noise() {
    if (noiseBuf) return noiseBuf; var n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return (noiseBuf = b);
  }
  function note(T, out, type, f, t0, dur, vol, atk) {
    var o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + (atk || 0.02)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function nz(out, t0, dur, vol, ft, f0, f1, q) {
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise(); f.type = ft; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }
  /* gothic choir voice: detuned saw through two vowel formants, slow swell, vibrato */
  var VOW = [[650, 1080], [450, 800], [340, 870]];            // ah, oh, oo
  function choirVoice(out, f, t0, dur, vol, vow) {
    var o = ac.createOscillator(), o2 = ac.createOscillator(), lf = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), v = VOW[vow % 3];
    o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.value = f; o2.frequency.value = f * 1.006;
    lf.frequency.value = 4.6 + Math.random() * 1.2; lg.gain.value = f * 0.006; lf.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + dur * 0.4); g.gain.linearRampToValueAtTime(vol * 0.8, t0 + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    [v[0], v[1]].forEach(function (fc, i) {
      var bp = ac.createBiquadFilter(), gg = ac.createGain(); bp.type = 'bandpass'; bp.frequency.value = fc; bp.Q.value = 5 + i * 2; gg.gain.value = i ? 0.55 : 1;
      o.connect(bp); o2.connect(bp); bp.connect(gg); gg.connect(g);
    });
    g.connect(out); o.start(t0); o2.start(t0); lf.start(t0); o.stop(t0 + dur + 0.1); o2.stop(t0 + dur + 0.1); lf.stop(t0 + dur + 0.1);
  }
  function deg(T, d) { var sc = SCALES[T.scale], n = sc.length, oct = Math.floor(d / n); return T.root + sc[((d % n) + n) % n] + 12 * oct; }

  function build(name) {
    var T = THEMES[name]; if (!T) return null;
    var gain = ac.createGain(); gain.gain.value = 0.0001; gain.connect(master);
    var th = { name: name, T: T, gain: gain, next: ac.currentTime + 0.1, padNext: ac.currentTime + 0.1, ci: 0, step: 0, nodes: [], last: 2 };
    // continuous wind bed
    if (T.wind) {
      var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
      s.buffer = noise(); s.loop = true; f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.7; g.gain.value = T.wind;
      l.frequency.value = 0.07; lg.gain.value = 250; l.connect(lg); lg.connect(f.frequency);
      s.connect(f); f.connect(g); g.connect(gain); s.start(); l.start(); th.nodes.push(s, l);
    }
    if (T.crowd) {                                  // arena crowd: a low roar that swells now and then
      var s3 = ac.createBufferSource(), f3 = ac.createBiquadFilter(), g3 = ac.createGain(), l3 = ac.createOscillator(), lg3 = ac.createGain();
      s3.buffer = noise(); s3.loop = true; f3.type = 'bandpass'; f3.frequency.value = 850; f3.Q.value = 0.5; g3.gain.value = 0.05;
      l3.frequency.value = 0.23; lg3.gain.value = 0.025; l3.connect(lg3); lg3.connect(g3.gain);
      s3.connect(f3); f3.connect(g3); g3.connect(gain); s3.start(); l3.start(); th.nodes.push(s3, l3);
    }
    if (T.water) {
      var s2 = ac.createBufferSource(), f2 = ac.createBiquadFilter(), g2 = ac.createGain(), l2 = ac.createOscillator(), lg2 = ac.createGain();
      s2.buffer = noise(); s2.loop = true; f2.type = 'lowpass'; f2.frequency.value = 700; g2.gain.value = 0.03;
      l2.frequency.value = 0.18; lg2.gain.value = 0.02; l2.connect(lg2); lg2.connect(g2.gain);
      s2.connect(f2); f2.connect(g2); g2.connect(gain); s2.start(); l2.start(); th.nodes.push(s2, l2);
    }
    return th;
  }
  /* ---------- a theme with a `file` plays that audio file on a loop (HTML audio element, so it also works from file://) ---------- */
  var track = null, trackFade = null;
  function trackVol() { return M.muted ? 0 : Math.min(1, M.volume * 1.2); }
  function startFile(T, name) {
    if (track && track.name === name) return;
    stopFile();
    var a = new Audio(T.file); a.loop = true; a.volume = 0; a.preload = 'auto'; track = { name: name, a: a, target: (T.vol || 1) };
    var pr = a.play(); if (pr && pr.catch) pr.catch(function () { });
    var t0 = Date.now(); clearInterval(trackFade); trackFade = setInterval(function () { if (!track || track.a !== a) { clearInterval(trackFade); return; } var k = Math.min(1, (Date.now() - t0) / 2500); a.volume = Math.max(0, Math.min(1, trackVol() * track.target * k)); if (k >= 1) clearInterval(trackFade); }, 80);
  }
  function stopFile() {
    if (!track) return; var old = track.a; track = null; clearInterval(trackFade);
    var v0 = old.volume, t0 = Date.now(); var iv = setInterval(function () { var k = Math.min(1, (Date.now() - t0) / 1500); old.volume = Math.max(0, v0 * (1 - k)); if (k >= 1) { clearInterval(iv); try { old.pause(); } catch (e) { } } }, 80);
  }
  function syncTrack() { if (track) track.a.volume = Math.max(0, Math.min(1, trackVol() * track.target)); }
  function stopNodes(th) { if (!th.gain) return; th.nodes.forEach(function (n) { try { n.stop(); } catch (e) { } }); try { th.gain.disconnect(); } catch (e) { } }

  function schedule(th) {
    var T = th.T, now = ac.currentTime, ahead = now + 0.6;
    // pads (long evolving chords)
    while (th.padNext < ahead) {
      var ch = T.pad[th.ci % T.pad.length]; th.ci++;
      ch.forEach(function (d, i) {
        var f = mtof(deg(T, d)); var t0 = th.padNext + i * 0.15, dur = T.padLen * 1.15;
        note(T, th.gain, T.padType, f, t0, dur, T.padVol / ch.length * 1.6, T.padLen * 0.4);
        note(T, th.gain, T.padType, f * 1.004, t0, dur, T.padVol / ch.length, T.padLen * 0.4);
      });
      if (T.choir) {                                // a distant gothic choir holds each chord: bass + tenor + soprano voices, a cathedral bell under it
        var vw = th.ci % 3;
        ch.forEach(function (d, i) {
          choirVoice(th.gain, mtof(deg(T, d) + 12), th.padNext + i * 0.4, T.padLen * 1.25, 0.075 * (T.choirVol || 1), vw);
          choirVoice(th.gain, mtof(deg(T, d) + 24), th.padNext + 0.8 + i * 0.4, T.padLen * 1.1, 0.045 * (T.choirVol || 1), (vw + 1) % 3);
        });
        choirVoice(th.gain, mtof(deg(T, ch[0]) - 12), th.padNext, T.padLen * 1.3, 0.09 * (T.choirVol || 1), 2);
        note(T, th.gain, 'sine', mtof(deg(T, ch[0]) + 12), th.padNext, 5, 0.1, 0.005); note(T, th.gain, 'sine', mtof(deg(T, ch[0]) + 12) * 2.76, th.padNext, 3, 0.03, 0.005);
      }
      if (T.bass !== false && T.bass) note(T, th.gain, 'sine', mtof(deg(T, ch[0]) - 12), th.padNext, T.padLen, T.padVol * 1.6, 0.4);
      else note(T, th.gain, 'sine', mtof(deg(T, ch[0]) - 24), th.padNext, T.padLen * 1.1, T.padVol * 1.2, T.padLen * 0.4);
      th.padNext += T.padLen;
    }
    // melody / percussion on a grid
    while (th.next < ahead) {
      var t = th.next, k = th.step++;
      if (Math.random() < T.arp) {
        var ch2 = T.pad[Math.max(0, th.ci - 1) % T.pad.length], pick = Math.random() < 0.6 ? ch2[Math.floor(Math.random() * ch2.length)] : th.last + (Math.random() < 0.5 ? -1 : 1) * (1 + Math.floor(Math.random() * 2));
        pick = Math.max(0, Math.min(11, pick)); th.last = pick;
        var f = mtof(deg(T, pick) + (T.arpOct === undefined ? 12 : T.arpOct));
        note(T, th.gain, T.arpType, f, t, T.bell ? 3.2 : Math.max(0.5, T.step * 2.2), T.arpVol, T.bell ? 0.01 : 0.03);
        if (T.bell) note(T, th.gain, 'sine', f * 2.01, t, 1.6, T.arpVol * 0.35, 0.01);
      }
      if (T.drum === 'taiko' && k % 8 === 0) { note(T, th.gain, 'sine', 90, t, 0.5, 0.2, 0.005); nz(th.gain, t, 0.25, 0.1, 'lowpass', 500, 100); }
      if (T.drum === 'taiko' && k % 8 === 4) note(T, th.gain, 'sine', 70, t, 0.4, 0.12, 0.005);
      if (T.drum === 'war') {
        if (k % 4 === 0) { note(T, th.gain, 'sine', 80, t, 0.45, 0.28, 0.004); nz(th.gain, t, 0.2, 0.12, 'lowpass', 400, 80); }
        if (k % 4 === 2) nz(th.gain, t, 0.12, 0.06, 'bandpass', 1800, 900, 2);
        if (k % 8 === 7) note(T, th.gain, 'sine', 60, t, 0.3, 0.16, 0.004);
      }
      if (T.epic) {                                 // boss-fight energy: galloping bass ostinato, huge toms, choir swells, brass stabs
        var cr = T.pad[Math.max(0, th.ci - 1) % T.pad.length][0];
        if (k % 2 === 0 || k % 8 === 7) note(T, th.gain, 'sawtooth', mtof(deg(T, cr) - 12), t, 0.2, 0.05, 0.005);
        if (k % 8 === 0 || k % 8 === 3 || k % 8 === 6) { note(T, th.gain, 'sine', 55, t, 0.6, 0.4, 0.003); nz(th.gain, t, 0.35, 0.16, 'lowpass', 300, 50); }
        if (k % 16 === 8) { [0, 2, 4].forEach(function (dd) { note(T, th.gain, 'sawtooth', mtof(deg(T, cr + dd) + 12), t, 0.9, 0.028, 0.03); note(T, th.gain, 'square', mtof(deg(T, cr + dd)), t, 0.9, 0.018, 0.03); }); }
        if (k % 32 === 0) { [0, 2, 4, 7].forEach(function (dd, q) { note(T, th.gain, 'triangle', mtof(deg(T, cr + dd) + 24), t, 3.4, 0.02, 1.2 + q * 0.1); }); nz(th.gain, t, 1.2, 0.09, 'highpass', 3000, 7000, 1); }
        if (k % 64 === 0) nz(th.gain, t, 2.4, 0.12, 'bandpass', 200, 3500, 0.8);
      }
      if (T.crowd && Math.random() < 0.035) { nz(th.gain, t, 1.3, 0.1, 'bandpass', 700, 1500, 1); nz(th.gain, t + 0.1, 1.1, 0.06, 'bandpass', 1400, 2400, 1.2); }   // a cheer ripples through the stands
      if (T.birds && Math.random() < 0.05) { var bf = 2000 + Math.random() * 1500; note(T, th.gain, 'sine', bf, t, 0.12, 0.025, 0.01); note(T, th.gain, 'sine', bf * 1.2, t + 0.14, 0.1, 0.02, 0.01); }
      if (T.crickets && Math.random() < 0.08) { for (var c = 0; c < 3; c++) note(T, th.gain, 'sine', 4300, t + c * 0.07, 0.05, 0.012, 0.005); }
      if (T.frogs && Math.random() < 0.05) { note(T, th.gain, 'square', 140, t, 0.1, 0.02, 0.01); note(T, th.gain, 'square', 190, t + 0.12, 0.12, 0.02, 0.01); }
      th.next += T.step;
    }
  }
  function tick() { if (!ac || !active || active.file || ac.state !== 'running') return; try { schedule(active); } catch (e) { } }

  function apply() {
    if (!want || !ctx()) return;
    if (!master) { master = ac.createGain(); master.gain.value = M.muted ? 0 : M.volume; master.connect(ac.destination); }
    if (ac.state === 'suspended') { try { ac.resume(); } catch (e) { } }
    var name = ZONE[want] || null;
    if (active && active.name === name) return;
    var now = ac.currentTime, T0 = name ? THEMES[name] : null;
    if (T0 && T0.file) {                                           // file-based theme: fade the synth out, start the loop
      if (active && active.gain) { var o2 = active; o2.gain.gain.cancelScheduledValues(now); o2.gain.gain.setValueAtTime(o2.gain.gain.value, now); o2.gain.gain.linearRampToValueAtTime(0.0001, now + 1.5); setTimeout(function () { stopNodes(o2); }, 1700); }
      active = { name: name, T: T0, file: true, gain: null, nodes: [] }; startFile(T0, name); return;
    }
    stopFile();
    if (active && active.gain) { var old = active; old.gain.gain.cancelScheduledValues(now); old.gain.gain.setValueAtTime(old.gain.gain.value, now); old.gain.gain.linearRampToValueAtTime(0.0001, now + 2.2); setTimeout(function () { stopNodes(old); }, 2600); }
    active = name ? build(name) : null;
    if (active) { active.gain.gain.setValueAtTime(0.0001, now); active.gain.gain.linearRampToValueAtTime(active.T.vol || 1, now + 2.5); }
    if (!timer) timer = setInterval(tick, 250);
  }
  // public API
  M.zone = function (id) { want = id; if (!id) { stopAll(); return; } if (unlocked) apply(); };
  function stopAll() { stopFile(); if (active && active.gain && ac) { var o = active; o.gain.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 1); setTimeout(function () { stopNodes(o); }, 1200); } active = null; }
  M.setMuted = function (m) { M.muted = !!m; try { localStorage.setItem('jv_music', m ? 'off' : 'on'); } catch (e) { } if (master) master.gain.setTargetAtTime(M.muted ? 0 : M.volume, ac.currentTime, 0.15); syncTrack(); };
  M.setVolume = function (v) { M.volume = v; if (master && !M.muted) master.gain.setTargetAtTime(v, ac.currentTime, 0.1); syncTrack(); };
  M.trackInfo = function () { return track ? { name: track.name, paused: track.a.paused, loop: track.a.loop, vol: track.a.volume, t: track.a.currentTime, dur: track.a.duration, err: !!track.a.error } : null; };
  M.current = function () { return active ? active.name : null; };
  var unlocked = false;
  function unlock() { if (unlocked) return; unlocked = true; if (KFW.Sfx && KFW.Sfx.context) KFW.Sfx.context(); apply(); }
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, function () { if (!unlocked) unlock(); else if (ac && ac.state === 'suspended') apply(); }, true); });
  document.addEventListener('visibilitychange', function () { if (!ac) return; if (document.hidden) { try { ac.suspend(); } catch (e) { } if (track) try { track.a.pause(); } catch (e) { } } else if (unlocked) { try { ac.resume(); } catch (e) { } if (track) try { track.a.play(); } catch (e) { } } });
})();
// HUD toggle: click = music + sfx on/off together
(function () {
  var b = document.getElementById('btnSound'); if (!b) return;
  function paint() { var off = KFW.Music.muted && KFW.Sfx.muted; b.textContent = off ? '🔇 Sound' : '🔊 Sound'; }
  b.addEventListener('click', function () { var off = !(KFW.Music.muted && KFW.Sfx.muted); KFW.Music.setMuted(off); KFW.Sfx.setMuted(off); paint(); b.blur(); });
  paint();
})();
