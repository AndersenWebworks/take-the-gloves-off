/* Take the gloves off! – Landingpage: Sprache, Effekte, Schwärzung, Demos, Galerie */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TITLE = { de: 'Take the gloves off! – Musiktheater von Lilith Diringer', en: 'Take the gloves off! – A musical by Lilith Diringer' };

  // Sprache
  function setLang(l) {
    root.lang = l;
    document.title = TITLE[l];
    document.querySelectorAll('img[data-alt-en]').forEach(function (im) {
      if (!im.hasAttribute('data-alt-de')) im.setAttribute('data-alt-de', im.alt);
      im.alt = im.getAttribute('data-alt-' + l);
    });
    try { localStorage.setItem('ttgo-lang', l); } catch (e) {}
    window.dispatchEvent(new Event('ttgo-lang'));
  }
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-set')); });
  });
  setLang(root.lang === 'en' ? 'en' : 'de');

  // Videoeffekte
  if (window.TTGOfx) {
    [['bendFx', 'bendVid', 'biegen'], ['fullFx', 'fullVid', 'nachbild']].forEach(function (f) {
      var el = document.getElementById(f[0]), v = document.getElementById(f[1]);
      if (el && v) try { TTGOfx[f[2]](el, v); } catch (e) {}
    });
  }

  // Stumme Hintergrundvideos laufen nur, solange sie im Bild sind
  var loops = Array.prototype.slice.call(document.querySelectorAll('video[muted], video[aria-hidden]'));
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
        else if (!v.paused) v.pause();
      });
    }, { rootMargin: '150px 0px' });
    loops.forEach(function (v) { vio.observe(v); });
  }

  // Schwärzung zum Antippen
  var bars = Array.prototype.slice.call(document.querySelectorAll('.rd'));
  var hints = document.querySelectorAll('.hint');
  var lastUser = 0, silenceOver = false, jumping = false;
  // Deutsche und englische Fassung eines Absatzes teilen sich ihre Balken, damit der Sprachwechsel nichts zurücksetzt
  document.querySelectorAll('p[data-l="de"]').forEach(function (de) {
    var en = de.nextElementSibling;
    if (!en || en.getAttribute('data-l') !== 'en') return;
    var a = de.querySelectorAll('.rd'), b = en.querySelectorAll('.rd');
    if (a.length === b.length) a.forEach(function (el, i) { el._twin = b[i]; b[i]._twin = el; });
  });
  function set(el, open, ms, solo) {
    el.classList.toggle('open', open);
    el.setAttribute('aria-pressed', open ? 'true' : 'false');
    clearTimeout(el._t);
    if (open && ms && !silenceOver) el._t = setTimeout(function () { set(el, false); }, ms);
    if (el._twin && !solo) set(el._twin, open, 0, true);
  }
  bars.forEach(function (el) {
    var act = function () {
      lastUser = Date.now();
      hints.forEach(function (h) { h.classList.add('gone'); });
      set(el, !el.classList.contains('open'), 6000);
    };
    el.addEventListener('click', act);
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
  });
  function inView(el) { var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight && el.offsetParent; }
  if (!reduce) {
    setInterval(function () {
      if (silenceOver || Date.now() - lastUser < 9000 || document.hidden) return;
      var c = bars.filter(function (el) { return !el.classList.contains('open') && inView(el); });
      if (c.length) set(c[Math.floor(Math.random() * c.length)], true, 1400);
    }, 4200);
  }
  // Beim letzten Song fallen alle Balken: Don't stay silent. Nur wenn man selbst dorthin scrollt, nicht beim Vorbeifliegen nach einem Menüsprung
  var fin = document.getElementById('final');
  if (fin && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es, o) {
      if (!es[0].isIntersecting || jumping) return;
      silenceOver = true; o.disconnect();
      bars.filter(function (el) { return el.offsetParent; }).forEach(function (el, i) { setTimeout(function () { set(el, true); }, reduce ? 0 : 90 * i); });
      bars.forEach(function (el) { if (!el.offsetParent && !el._twin) set(el, true); });
    }, { threshold: 0.9 }).observe(fin);
  }

  // Songliste: 06, 12 und 13 öffnen sich zum Schriftspiel, sobald man dort ankommt
  var auf = document.querySelectorAll('.songs li.auf'), aio = null;
  if ('IntersectionObserver' in window && !reduce) {
    aio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); aio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -38% 0px' });
    auf.forEach(function (li) { aio.observe(li); });
  } else auf.forEach(function (li) { li.classList.add('on'); });

  // Sprünge über Menü und Knöpfe: Songzeilen vor dem Ziel sofort öffnen, sonst wächst die Liste unterwegs und man landet zu früh
  var jumpT = null;
  function jumpEnd() { clearTimeout(jumpT); jumpT = setTimeout(function () { jumping = false; window.removeEventListener('scroll', jumpEnd); }, 200); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    var t = a && a.getAttribute('href').length > 1 ? document.getElementById(a.getAttribute('href').slice(1)) : null;
    if (!t) return;
    var y = t.getBoundingClientRect().top;
    Array.prototype.filter.call(auf, function (li) { return !li.classList.contains('on') && li.getBoundingClientRect().top < y; }).forEach(function (li) {
      li.classList.add('sofort', 'on'); if (aio) aio.unobserve(li);
      setTimeout(function () { li.classList.remove('sofort'); }, 50);
    });
    jumping = true; window.addEventListener('scroll', jumpEnd, { passive: true }); jumpEnd();
  }, true);

  // Demos: Titel und Play/Pause-Zeichen sind Knöpfe, immer nur einer spielt
  var audio = new Audio(), cur = null;
  audio.preload = 'none';
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  var demos = Array.prototype.slice.call(document.querySelectorAll('.demo'));
  demos.forEach(function (d) {
    var btn = d.querySelector('.d-t'), bar = d.querySelector('.d-prog');
    d._time = d.querySelector('.d-time'); d._bar = bar.querySelector('span');
    function toggle() {
      if (cur === d) { if (audio.paused) audio.play(); else audio.pause(); return; }
      if (cur) reset(cur);
      cur = d; audio.src = d.getAttribute('data-src'); audio.play();
    }
    btn.addEventListener('click', toggle);
    d._time.addEventListener('click', toggle);   // Play/Pause-Zeichen vor der Zeit startet und stoppt ebenso
    bar.addEventListener('click', function (e) {
      if (cur !== d || !audio.duration) return;
      var r = bar.getBoundingClientRect();
      audio.currentTime = audio.duration * (e.clientX - r.left) / r.width;
    });
  });
  audio.addEventListener('play', function () { if (cur) { cur.classList.add('on'); bend(); } });
  audio.addEventListener('pause', function () { if (cur) cur.classList.remove('on'); });
  audio.addEventListener('timeupdate', function () {
    if (!cur) return;
    var p = audio.duration ? audio.currentTime / audio.duration : 0;
    cur._time.textContent = fmt(audio.currentTime);
    cur._bar.style.width = (100 * p) + '%';
    var sink = cur.querySelector('.sink');
    if (sink) sink.style.setProperty('--p', (100 * Math.min(1, p * 3)).toFixed(2) + '%');   // nach einem Drittel ganz im Schwarz
  });
  // Zurück auf Anfang: beim Songwechsel und am Ende eines Songs
  function reset(d) {
    d._bar.style.width = '0%'; d._time.textContent = d._time.getAttribute('data-total');
    var sink = d.querySelector('.sink'); if (sink) sink.style.setProperty('--p', '0%');
    d.classList.remove('on');
  }
  audio.addEventListener('ended', function () { if (cur) reset(cur); });

  // Monster biegt sich, solange es läuft: die Buchstaben folgen einer langsamen S-Kurve
  var mon = document.querySelector('.biege'), mi = [], amp = 0, bending = false;
  if (mon) {
    var mt = mon.textContent; mon.textContent = ''; mon.setAttribute('aria-label', mt);
    mt.split('').forEach(function (c) { var i = document.createElement('i'); i.textContent = c; i.setAttribute('aria-hidden', 'true'); mon.appendChild(i); mi.push(i); });
  }
  function bend() {
    if (!mon || reduce || bending) return;
    bending = true;
    var t0 = performance.now();
    (function f(now) {
      var playing = cur && cur.classList.contains('d-monster') && !audio.paused;
      amp += ((playing ? 1 : 0) - amp) * 0.035;
      var t = (now - t0) / 1000, n = mi.length;
      mi.forEach(function (i, k) {
        var x = n > 1 ? k / (n - 1) : 0;
        var y = Math.sin(x * Math.PI * 1.15 + t * 0.9) * 0.12 * amp;   // in em
        var r = Math.cos(x * Math.PI * 1.15 + t * 0.9) * 7 * amp;
        i.style.transform = amp > 0.002 ? 'translateY(' + y.toFixed(3) + 'em) rotate(' + r.toFixed(2) + 'deg)' : '';
      });
      if (playing || amp > 0.002) requestAnimationFrame(f); else bending = false;
    })(t0);
  }

  // Probenvideo: eigenes Startbild, danach die normalen Bedienelemente
  var pls = Array.prototype.slice.call(document.querySelectorAll('.player'));
  pls.forEach(function (pl) {
    var pv = pl.querySelector('video');
    function others() { pls.forEach(function (o) { var v = o.querySelector('video'); if (v !== pv && !v.paused) v.pause(); }); }
    pl.querySelector('.pl-start').addEventListener('click', function () {
      if (cur && !audio.paused) audio.pause();
      others();
      pl.classList.add('on'); pv.controls = true;
      var pr = pv.play(); if (pr && pr.catch) pr.catch(function () {});
    });
    pv.addEventListener('play', function () { if (cur && !audio.paused) audio.pause(); others(); });
    audio.addEventListener('play', function () { if (!pv.paused) pv.pause(); });
    pv.addEventListener('ended', function () { pl.classList.remove('on'); pv.controls = false; pv.currentTime = 0; });
  });

  // Filmstreifen: ziehen, Pfeile, Zähler, Fortschritt
  var strip = document.getElementById('galerie');
  var links = Array.prototype.slice.call(strip.querySelectorAll('a'));
  var film = strip.closest('.film'), cnt = film.querySelector('.count'), prev = film.querySelector('.prev'), next = film.querySelector('.next'), prog = film.querySelector('.film-prog span');
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function padLeft() { return parseFloat(getComputedStyle(strip).paddingLeft) || 0; }
  function current() {
    var x = strip.scrollLeft, best = 0, d = Infinity;
    links.forEach(function (a, i) { var dd = Math.abs(a.offsetLeft - padLeft() - x); if (dd < d) { d = dd; best = i; } });
    return best;
  }
  function ui() {
    var max = strip.scrollWidth - strip.clientWidth;
    var i = current();
    if (max > 0 && strip.scrollLeft >= max - 4) i = links.length - 1;
    cnt.textContent = pad2(i + 1) + ' / ' + pad2(links.length);
    prev.disabled = strip.scrollLeft <= 4;
    next.disabled = strip.scrollLeft >= max - 4;
    var vis = max > 0 ? strip.clientWidth / strip.scrollWidth : 1;
    prog.style.width = (vis * 100) + '%';
    prog.style.left = (max > 0 ? (strip.scrollLeft / max) * (100 - vis * 100) : 0) + '%';
  }
  // Blättert eine ganze Ansicht weiter, damit schmale Hochformate nicht nur ein kleines Stück schieben
  function go(dir) {
    var L = padLeft(), x = strip.scrollLeft, view = strip.clientWidth - 2 * L, i = current(), t = i;
    if (dir > 0) {
      t = links.length - 1;
      for (var k = i + 1; k < links.length; k++) {
        if (links[k].offsetLeft + links[k].offsetWidth > x + L + view + 1) { t = k; break; }
      }
      if (t <= i) t = Math.min(links.length - 1, i + 1);
    } else {
      t = 0;
      for (var j = i - 1; j >= 0; j--) {
        if (links[i].offsetLeft - links[j].offsetLeft > view + 1) { t = j + 1; break; }
      }
      if (t >= i) t = Math.max(0, i - 1);
    }
    strip.scrollTo({ left: links[t].offsetLeft - L, behavior: reduce ? 'auto' : 'smooth' });
  }
  prev.addEventListener('click', function () { go(-1); });
  next.addEventListener('click', function () { go(1); });
  strip.addEventListener('scroll', ui, { passive: true });
  window.addEventListener('resize', ui);
  strip.querySelectorAll('img').forEach(function (im) { im.addEventListener('load', ui); });
  ui();
  var dragX = null, dragS = 0, moved = false;
  strip.addEventListener('pointerdown', function (e) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    dragX = e.clientX; dragS = strip.scrollLeft; moved = false;
  });
  window.addEventListener('pointermove', function (e) {
    if (dragX === null) return;
    var dx = e.clientX - dragX;
    if (!moved && Math.abs(dx) > 6) { moved = true; strip.classList.add('drag'); }
    if (moved) strip.scrollLeft = dragS - dx;
  });
  window.addEventListener('pointerup', function () {
    if (dragX === null) return;
    dragX = null;
    if (moved) { strip.classList.remove('drag'); var i = current(); strip.scrollTo({ left: links[i].offsetLeft - padLeft(), behavior: 'smooth' }); }
  });
  strip.addEventListener('keydown', function (e) {
    if (e.target !== strip) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });

  // Lightbox mit Zähler und Bildunterschrift
  var lb = document.getElementById('lightbox'), lbImg = lb.querySelector('img'), lbNum = lb.querySelector('.lb-n-c'), lbCap = lb.querySelector('.lb-cap'), idx = 0, opener = null;
  function show(i) {
    idx = (i + links.length) % links.length;
    var a = links[idx], l = root.lang === 'en' ? 'en' : 'de';
    lbImg.classList.add('load');
    lbImg.onload = function () { lbImg.classList.remove('load'); };
    lbImg.src = a.getAttribute('href');
    lbImg.alt = a.querySelector('img').alt;
    lbNum.textContent = pad2(idx + 1) + ' / ' + pad2(links.length);
    lbCap.textContent = a.getAttribute('data-cap-' + l);
    [idx - 1, idx + 1].forEach(function (k) { var n = links[(k + links.length) % links.length]; (new Image()).src = n.getAttribute('href'); });
  }
  function close() { lb.hidden = true; document.body.style.overflow = ''; if (opener) opener.focus(); }
  links.forEach(function (a, i) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (moved) return;
      opener = a; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; lb.querySelector('.lb-x').focus();
    });
  });
  lb.querySelector('.lb-x').addEventListener('click', close);
  lb.querySelector('.lb-p').addEventListener('click', function () { show(idx - 1); });
  lb.querySelector('.lb-n').addEventListener('click', function () { show(idx + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target.tagName === 'FIGURE') close(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === 'ArrowRight') show(idx + 1);
  });
  var tx = null;
  lb.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (tx === null) return;
    var d = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(d) > 40) show(idx + (d < 0 ? 1 : -1));
  });

  // Blocksatz: jede Zeile auf die Breite des Kastens ziehen
  function fitAll() {
    document.querySelectorAll('.fitbox').forEach(function (box) {
      var W = box.clientWidth; if (!W) return;
      box.querySelectorAll('.fit').forEach(function (el) {
        el.style.fontSize = '100px'; el.style.display = 'inline-block';
        var w = el.getBoundingClientRect().width;
        el.style.fontSize = (100 * W / w) + 'px'; el.style.display = 'block';
      });
    });
  }

  // Gestaucht und gedehnt: die Breite wandert, jede Zeile füllt trotzdem die ganze Breite
  var STEPS = [62, 72, 82, 92, 102, 112, 125], sq = [], sqOn = false;
  function sqMeasure() {
    sq = [];
    document.querySelectorAll('.squeeze').forEach(function (box) {
      box.querySelectorAll('span').forEach(function (el, i) {
        el.style.display = 'inline-block'; el.style.fontSize = '100px';
        var ws = STEPS.map(function (w) { el.style.fontVariationSettings = '"wdth" ' + w; return el.getBoundingClientRect().width; });
        el.style.display = '';
        sq.push({ el: el, box: box, ws: ws, ph: i * 0.5 });
      });
    });
  }
  function sqSet(it, w) {
    var W = it.box.clientWidth; if (!W) return;
    var j = 0; while (j < STEPS.length - 2 && w > STEPS[j + 1]) j++;
    var r = (w - STEPS[j]) / (STEPS[j + 1] - STEPS[j]);
    var px = it.ws[j] + (it.ws[j + 1] - it.ws[j]) * r;
    it.el.style.fontVariationSettings = '"wdth" ' + w.toFixed(1);
    it.el.style.fontSize = (100 * W / px).toFixed(2) + 'px';
  }
  function sqFrame(now) {
    if (!sqOn) return;
    sq.forEach(function (it) {
      var u = 0.5 - 0.5 * Math.cos((now / 9000 + it.ph) * Math.PI * 2);
      u = u * u * (3 - 2 * u);
      sqSet(it, 62 + 63 * u);
    });
    requestAnimationFrame(sqFrame);
  }
  function sqStatic() { sq.forEach(function (it) { sqSet(it, 90); }); }
  function typeStart() {
    fitAll(); sqMeasure(); sqStatic();
    if (reduce) return;
    var boxes = document.querySelectorAll('.squeeze');
    if (!boxes.length || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) {
      var vis = es.some(function (e) { return e.isIntersecting; });
      if (vis && !sqOn) { sqOn = true; requestAnimationFrame(sqFrame); } else if (!vis) sqOn = false;
    }).observe(boxes[0]);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(typeStart); else typeStart();
  window.addEventListener('resize', function () { fitAll(); if (!sqOn) sqStatic(); });

  // Verblassend: in den Wiederholungen gehen Buchstaben verloren und kommen wieder
  document.querySelectorAll('.echo').forEach(function (box) {
    var lines = Array.prototype.slice.call(box.querySelectorAll('span')).slice(1);
    var letters = lines.map(function (ln) {
      var t = ln.textContent; ln.textContent = '';
      return t.split('').map(function (c) { var i = document.createElement('i'); i.textContent = c; ln.appendChild(i); return i; });
    });
    var LOSS = [0.08, 0.2, 0.36, 0.55];
    function tick() {
      if (document.hidden) return;
      letters.forEach(function (ls, k) {
        ls.forEach(function (i) { if (Math.random() < 0.18) i.classList.toggle('weg', Math.random() < LOSS[k]); });
      });
    }
    if (!reduce) { tick(); setInterval(tick, 1400); }
  });
})();

(function () {
  var b = document.querySelector('.totop'); if (!b) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches, on = false;
  function upd() { var s = window.scrollY > window.innerHeight * 0.9; if (s !== on) { on = s; b.classList.toggle('on', s); } }
  window.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); upd();
  b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); b.blur(); });
})();

(function () {
  // Menüleiste: rechts auslaufen lassen, solange sich weitere Punkte wischen lassen
  var l = document.querySelector('nav.bar .links, nav.toc .wrap'); if (!l) return;
  function upd() { l.classList.toggle('mehr', l.scrollLeft + l.clientWidth < l.scrollWidth - 2); }
  l.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd); window.addEventListener('ttgo-lang', upd); upd();
  if (document.fonts) document.fonts.ready.then(upd);
})();
