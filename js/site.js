// Ouvrages d'art en pratique — version à plusieurs pages (hébergement web).
// Recherche dans search.json, filtre du formulaire, copie du code, mise en avant de la fiche visée.

(function () {
  'use strict';

  var root = document.body.getAttribute('data-root') || '';
  var header = document.querySelector('.top');

  function setPadding() {
    document.documentElement.style.scrollPaddingTop = (header.offsetHeight + 12) + 'px';
  }
  setPadding();
  window.addEventListener('resize', setPadding);

  // ---------- Filtre du formulaire ----------
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip[data-rub]'));
  var fiches = Array.prototype.slice.call(document.querySelectorAll('.fiche'));
  var compteur = document.getElementById('compte-fiches');

  function applyFilter(rub) {
    var n = 0;
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-rub') === rub)); });
    fiches.forEach(function (f) {
      var ok = rub === 'toutes' || f.getAttribute('data-rub') === rub;
      f.hidden = !ok;
      if (ok) n += 1;
    });
    if (compteur) compteur.textContent = n + (n > 1 ? ' fiches' : ' fiche');
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () { applyFilter(c.getAttribute('data-rub')); });
  });

  // ---------- Élément visé par l'adresse (#fiche-m-01, #code-ed3, titre d'article) ----------
  function showTarget() {
    document.querySelectorAll('.cible').forEach(function (el) { el.classList.remove('cible'); });
    var id = decodeURIComponent(location.hash.slice(1));
    var target = id && document.getElementById(id);
    if (!target) return;
    if (target.classList.contains('fiche')) {
      applyFilter('toutes');
      target.classList.add('cible');
    }
    target.scrollIntoView({ block: 'start' });
  }
  window.addEventListener('hashchange', showTarget);
  if (location.hash) window.addEventListener('load', showTarget);

  // ---------- Copie du code ----------
  document.querySelectorAll('button[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var pre = document.getElementById(btn.getAttribute('data-copy'));
      var lines = Array.prototype.map.call(pre.querySelectorAll('.l'), function (l) { return l.textContent; });
      var label = btn.textContent;
      var done = function (msg) {
        btn.textContent = msg;
        setTimeout(function () { btn.textContent = label; }, 2200);
      };
      try {
        navigator.clipboard.writeText(lines.join('\n') + '\n').then(
          function () { done('Copié'); },
          function () { done('Copie refusée : sélectionnez le texte'); }
        );
      } catch (err) {
        done('Copie refusée : sélectionnez le texte');
      }
    });
  });

  // ---------- Recherche ----------
  function norm(s) {
    return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2019']/g, ' ');
  }
  function esc(s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }

  var q = document.getElementById('q');
  var box = document.getElementById('resultats');
  var index = null;
  var loading = false;

  function load(then) {
    if (index) { then(); return; }
    if (loading) return;
    loading = true;
    fetch(root + 'search.json').then(function (r) { return r.json(); }).then(function (data) {
      index = data;
      index.forEach(function (it) { it.n = norm(it.t + ' ' + it.x); it.nt = norm(it.t); });
      then();
    }).catch(function () {
      loading = false;
      box.innerHTML = '<li class="r-none">La recherche n\'a pas pu être chargée. Rechargez la page.</li>';
      box.hidden = false;
    });
  }
  function snippet(it, term) {
    var raw = it.x;
    var pos = norm(raw).indexOf(term);
    if (pos < 0) return esc(raw.slice(0, 110)) + (raw.length > 110 ? '…' : '');
    var a = Math.max(0, pos - 45), b = Math.min(raw.length, pos + term.length + 65);
    return (a > 0 ? '…' : '') + esc(raw.slice(a, pos)) + '<mark>' + esc(raw.slice(pos, pos + term.length)) + '</mark>' + esc(raw.slice(pos + term.length, b)) + (b < raw.length ? '…' : '');
  }
  function search() {
    var terms = norm(q.value).split(/\s+/).filter(function (t) { return t.length > 1; });
    if (!terms.length) { box.hidden = true; box.innerHTML = ''; return; }
    load(function () {
      var hits = index.map(function (it) {
        var score = 0;
        for (var i = 0; i < terms.length; i += 1) {
          if (it.n.indexOf(terms[i]) < 0) return null;
          score += it.nt.indexOf(terms[i]) >= 0 ? 3 : 1;
        }
        return { it: it, score: score };
      }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 10);
      if (!hits.length) {
        box.innerHTML = '<li class="r-none">Aucun résultat pour « ' + esc(q.value) + ' ». Essayez un mot plus court.</li>';
      } else {
        box.innerHTML = hits.map(function (h) {
          var it = h.it;
          return '<li><a href="' + root + it.u + '">' +
            '<span class="r-kind">' + it.k + '</span>' +
            '<span class="r-title">' + esc(it.t) + '</span>' +
            '<span class="r-snip">' + snippet(it, terms[0]) + '</span></a></li>';
        }).join('');
      }
      box.hidden = false;
    });
  }
  q.addEventListener('input', search);
  q.addEventListener('focus', search);
  q.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { box.hidden = true; q.blur(); }
    if (e.key === 'Enter') {
      var first = box.querySelector('a');
      if (first) { e.preventDefault(); first.click(); }
    }
  });
  box.addEventListener('click', function (e) {
    if (e.target.closest('a')) { box.hidden = true; q.blur(); }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.search')) box.hidden = true;
  });

  if (fiches.length) applyFilter('toutes');
})();
