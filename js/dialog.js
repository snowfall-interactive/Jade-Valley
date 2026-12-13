/* ==========================================================
   JADE VALLEY - dialogue box with choices
   KFW.Dialog.open({ who: 'Name the Title', app: appearance (for the portrait), text: '...',
                     choices: [{ label: 'Talk', fn: function () {...}, stay: true }] })
   A choice closes the box first, unless it has stay:true (then it is up to fn to call Dialog.open again).
   ========================================================== */
(function () {
  var KFW = window.KFW, Dialog = KFW.Dialog = {};
  function $(id) { return document.getElementById(id); }

  Dialog.close = function () { $('dlgModal').classList.add('hidden'); };
  Dialog.isOpen = function () { return !$('dlgModal').classList.contains('hidden'); };

  Dialog.open = function (o) {
    $('dlgWho').textContent = o.who || '';
    $('dlgText').textContent = o.text || '';
    var box = $('dlgChoices'); box.innerHTML = '';
    (o.choices || []).forEach(function (c) {
      var b = document.createElement('button'); b.className = 'pill'; b.textContent = c.label;
      b.onclick = function () { if (!c.stay) Dialog.close(); if (c.fn) c.fn(); };
      box.appendChild(b);
    });
    var cv = $('dlgDuck'), ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (o.app) {
      var h = KFW.characterHeight(o.app), sc = Math.min(1.6, 112 / h * 1.15);
      KFW.drawCharacter(ctx, o.app, { t: 0.3, facing: 1 }, 60, 132, sc);
    }
    $('dlgModal').classList.remove('hidden');
  };
})();
