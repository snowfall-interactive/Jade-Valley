/* ==========================================================
   JADE VALLEY - tiny synthesized sound effects (Web Audio, no files).  KFW.Sfx.play('croak')
   Names: croak, ribbit, tongue, hop, thud, splash, hurt, woosh, dodge, warn, win
   ========================================================== */
(function () {
  var KFW = window.KFW, S = KFW.Sfx = {}, ac = null, noiseBuf = null, cur = 1, pv = 1;
  S.volume = 0.5; S.muted = false;
  try { S.muted = localStorage.getItem('jv_sfx') === 'off'; } catch (e) { }
  S.setMuted = function (m) { S.muted = !!m; try { localStorage.setItem('jv_sfx', m ? 'off' : 'on'); } catch (e) { } };
  S.context = function () { return ctx(); };
  function ctx() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function noise(a) {
    if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    var s = a.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s;
  }
  function env(a, g, t0, atk, dur, peak) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * S.volume * cur), t0 + atk); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); }
  function tone(a, type, f0, f1, t0, dur, peak, filt) {
    var o = a.createOscillator(), g = a.createGain(); o.type = type; f0 *= pv; f1 *= pv; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    var n = o; if (filt) { var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filt; o.connect(f); n = f; }
    n.connect(g); g.connect(a.destination); env(a, g, t0, 0.02, dur, peak); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  function burst(a, t0, dur, peak, ftype, f0, f1, q) {
    var s = noise(a), f = a.createBiquadFilter(), g = a.createGain(); f.type = ftype; f.Q.value = q || 1;
    f0 *= pv; f1 *= pv; f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    s.connect(f); f.connect(g); g.connect(a.destination); env(a, g, t0, Math.min(0.03, dur / 3), dur, peak); s.start(t0); s.stop(t0 + dur + 0.05);
  }
  var R = {
    croak: function (a, t) {                              // deep pulsing "bro-ak"
      for (var i = 0; i < 3; i++) { tone(a, 'sawtooth', 150 - i * 12, 85, t + i * 0.13, 0.12, 0.5, 500); tone(a, 'square', 300, 160, t + i * 0.13, 0.1, 0.12, 700); }
    },
    ribbit: function (a, t) { tone(a, 'sawtooth', 110, 220, t, 0.14, 0.5, 600); tone(a, 'sawtooth', 240, 120, t + 0.16, 0.2, 0.5, 600); },
    tongue: function (a, t) { burst(a, t, 0.22, 0.6, 'bandpass', 2400, 500, 2); tone(a, 'sine', 900, 200, t, 0.18, 0.25); },
    hop: function (a, t) { tone(a, 'sine', 140, 60, t, 0.16, 0.7); burst(a, t + 0.14, 0.12, 0.25, 'lowpass', 600, 200, 1); },
    thud: function (a, t) { tone(a, 'sine', 90, 35, t, 0.28, 0.9); burst(a, t, 0.18, 0.35, 'lowpass', 500, 120, 1); },
    splash: function (a, t) { burst(a, t, 0.4, 0.45, 'bandpass', 1800, 500, 0.8); burst(a, t + 0.05, 0.3, 0.25, 'highpass', 2500, 1200, 0.6); },
    hurt: function (a, t) { tone(a, 'sawtooth', 220, 90, t, 0.22, 0.45, 800); },
    woosh: function (a, t) { burst(a, t, 2.4, 0.9, 'bandpass', 250, 1800, 1.4); burst(a, t + 0.4, 2.0, 0.5, 'bandpass', 1800, 300, 1.2); tone(a, 'sine', 90, 260, t, 2.2, 0.18); },
    dodge: function (a, t) { burst(a, t, 0.22, 0.5, 'bandpass', 1200, 3000, 1.5); },
    // --- combat: a swing sound per weapon type, an impact sound per weapon type, and sounds for skills
    swing_fist:   function (a, t) { burst(a, t, 0.1, 0.35, 'bandpass', 1600, 3200, 1.6); },
    swing_sword:  function (a, t) { burst(a, t, 0.2, 0.5, 'bandpass', 1400, 4800, 2.4); tone(a, 'sine', 2200, 3400, t, 0.14, 0.07); },
    swing_hammer: function (a, t) { burst(a, t, 0.32, 0.6, 'bandpass', 300, 900, 1.2); tone(a, 'sine', 120, 70, t, 0.3, 0.2); },
    swing_staff:  function (a, t) { burst(a, t, 0.17, 0.4, 'bandpass', 700, 2200, 1.8); tone(a, 'triangle', 420, 300, t, 0.14, 0.08); },
    hit_fist:     function (a, t) { tone(a, 'sine', 170, 60, t, 0.14, 0.7); burst(a, t, 0.08, 0.35, 'lowpass', 1800, 400, 0.8); },
    hit_sword:    function (a, t) { burst(a, t, 0.14, 0.55, 'highpass', 3000, 1500, 0.8); tone(a, 'square', 1800, 1500, t, 0.1, 0.12, 4000); tone(a, 'sine', 130, 70, t, 0.1, 0.3); },
    hit_hammer:   function (a, t) { tone(a, 'sine', 110, 32, t, 0.34, 1.0); burst(a, t, 0.22, 0.5, 'lowpass', 900, 150, 0.8); burst(a, t, 0.05, 0.4, 'highpass', 2500, 1800, 0.6); },
    hit_staff:    function (a, t) { burst(a, t, 0.05, 0.6, 'bandpass', 2400, 1800, 3); tone(a, 'triangle', 320, 180, t, 0.14, 0.45); tone(a, 'sine', 110, 70, t, 0.12, 0.35); },
    hurt_player:  function (a, t) { tone(a, 'sawtooth', 300, 130, t + 0.02, 0.2, 0.35, 900); tone(a, 'triangle', 200, 90, t + 0.02, 0.22, 0.3); },
    defeat:       function (a, t) { tone(a, 'sawtooth', 240, 60, t, 0.5, 0.45, 600); burst(a, t + 0.05, 0.4, 0.3, 'lowpass', 900, 150, 1); },
    ko:           function (a, t) { [392, 330, 262, 196].forEach(function (f, i) { tone(a, 'triangle', f, f * 0.97, t + i * 0.2, 0.34, 0.4); }); },
    skill_meditate: function (a, t) { [440, 660, 880].forEach(function (f, i) { tone(a, 'sine', f, f, t + i * 0.12, 1.4 - i * 0.2, 0.28 / (i + 1)); }); },
    skill_backflip: function (a, t) { burst(a, t, 0.5, 0.55, 'bandpass', 400, 3000, 1.4); tone(a, 'sine', 300, 700, t, 0.45, 0.14); },
    skill_fury:     function (a, t) { for (var i = 0; i < 5; i++) burst(a, t + 0.09 + i * 0.22, 0.09, 0.4, 'bandpass', 1500, 3000, 1.6); tone(a, 'sawtooth', 120, 200, t, 0.35, 0.18, 500); },
    levelup:      function (a, t) { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(a, 'triangle', f, f, t + i * 0.09, 0.4, 0.35); }); },
    yelp:         function (a, t) { tone(a, 'sawtooth', 700, 320, t, 0.22, 0.3, 1800); tone(a, 'triangle', 520, 260, t + 0.05, 0.2, 0.2); },
    dagger_throw: function (a, t) { burst(a, t, 0.22, 0.45, 'bandpass', 2400, 6000, 3); tone(a, 'sine', 1800, 3600, t, 0.16, 0.08); },
    whistle:      function (a, t) { tone(a, 'sine', 1500, 2300, t, 0.28, 0.35); tone(a, 'sine', 2300, 1900, t + 0.3, 0.45, 0.3); burst(a, t, 0.7, 0.07, 'bandpass', 2400, 2400, 4); },
    crit:         function (a, t) { tone(a, 'square', 1500, 1900, t, 0.08, 0.2, 4000); tone(a, 'sawtooth', 700, 1500, t + 0.04, 0.16, 0.25, 3000); burst(a, t, 0.18, 0.5, 'highpass', 3500, 2000, 0.8); },
    cheer:        function (a, t) { for (var i = 0; i < 5; i++) burst(a, t + i * 0.05, 0.9 + i * 0.08, 0.16, 'bandpass', 600 + i * 260, 1100 + i * 300, 1.1); tone(a, 'sawtooth', 280, 420, t, 0.7, 0.07, 900); },
    gasp:         function (a, t) { burst(a, t, 0.6, 0.22, 'bandpass', 1500, 600, 0.9); burst(a, t + 0.05, 0.5, 0.12, 'bandpass', 900, 500, 0.7); },
    gong:         function (a, t) { [110, 165, 220, 275, 331].forEach(function (f, i) { tone(a, 'sine', f, f * 0.99, t, 2.2 - i * 0.25, 0.28 / (i + 1)); }); burst(a, t, 0.5, 0.2, 'bandpass', 2000, 800, 1); },
    cage_close:   function (a, t) { burst(a, t, 0.5, 0.5, 'bandpass', 3200, 600, 3); tone(a, 'square', 220, 90, t, 0.35, 0.3, 900); tone(a, 'sine', 70, 40, t + 0.12, 0.4, 0.8); },
    cage_open:    function (a, t) { burst(a, t, 0.4, 0.35, 'bandpass', 600, 2800, 2.5); tone(a, 'square', 140, 200, t, 0.3, 0.12, 900); },
    shing:        function (a, t) { burst(a, t, 0.22, 0.28, 'highpass', 3600, 6500, 2); tone(a, 'sine', 3000, 4200, t, 0.18, 0.05); },
    grand_slam:   function (a, t) { tone(a, 'sine', 130, 28, t, 0.7, 1.0); burst(a, t, 0.55, 0.7, 'lowpass', 700, 80, 0.8); burst(a, t + 0.02, 0.2, 0.5, 'highpass', 2500, 1500, 0.6); tone(a, 'sawtooth', 60, 30, t, 0.6, 0.35, 300); },
    slam_warn:    function (a, t) { tone(a, 'sawtooth', 90, 190, t, 0.9, 0.3, 500); burst(a, t, 0.9, 0.18, 'bandpass', 200, 900, 1.2); },
    shove_wind:   function (a, t) { burst(a, t, 0.25, 0.25, 'bandpass', 300, 1200, 1.5); tone(a, 'sawtooth', 110, 70, t, 0.3, 0.2, 600); },
    shove:        function (a, t) { tone(a, 'sine', 120, 40, t, 0.35, 0.9); burst(a, t, 0.18, 0.55, 'lowpass', 900, 150, 0.8); burst(a, t + 0.04, 0.3, 0.3, 'bandpass', 500, 1800, 1.2); },
    buy:          function (a, t) { tone(a, 'square', 988, 988, t, 0.06, 0.16, 4000); tone(a, 'square', 1318, 1318, t + 0.07, 0.06, 0.16, 4000); tone(a, 'triangle', 1976, 1976, t + 0.14, 0.22, 0.18, 5000); burst(a, t + 0.02, 0.08, 0.1, 'highpass', 4000, 6000, 1); },
    sell:         function (a, t) { tone(a, 'square', 1568, 1568, t, 0.06, 0.16, 4000); tone(a, 'square', 1175, 1175, t + 0.07, 0.06, 0.16, 4000); tone(a, 'triangle', 784, 784, t + 0.14, 0.18, 0.18, 3000); burst(a, t + 0.03, 0.12, 0.12, 'highpass', 3500, 6500, 1); },
    eat:          function (a, t) { for (var i = 0; i < 3; i++) { burst(a, t + i * 0.13, 0.07, 0.35, 'bandpass', 900 + i * 150, 300, 2); tone(a, 'sine', 180 - i * 20, 90, t + i * 0.13, 0.07, 0.25); } tone(a, 'sine', 300, 520, t + 0.42, 0.12, 0.08); },
    trash:        function (a, t) { burst(a, t, 0.3, 0.3, 'bandpass', 2400, 400, 1.5); tone(a, 'square', 160, 60, t, 0.25, 0.14, 800); },
    coin:         function (a, t) { tone(a, 'square', 1760, 1760, t, 0.07, 0.2, 5000); tone(a, 'square', 2349, 2349, t + 0.07, 0.2, 0.2, 5000); },
    warn: function (a, t) { tone(a, 'square', 660, 660, t, 0.1, 0.3); tone(a, 'square', 880, 880, t + 0.14, 0.14, 0.3); },
    win: function (a, t) { [523, 659, 784, 1047].forEach(function (f, i) { tone(a, 'triangle', f, f, t + i * 0.12, 0.3, 0.4); }); }
  };
  S.play = function (name, vol) { if (S.muted) return; var a = ctx(); if (!a || !R[name]) return; cur = vol == null ? 1 : vol; pv = 0.94 + Math.random() * 0.12; try { R[name](a, a.currentTime + 0.01); } catch (e) { } cur = 1; pv = 1; };
})();
