/* GHVST NEXT-GEN EXPERIENCE (2026-11-28). No dependencies, no tracking. */
(function () {
  'use strict';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  /* Dimensional focus, never required for reading or checkout. */
  if (!reduced && finePointer) {
    function tilt(element, strength) {
      var frame = 0;
      function reset() {
        element.style.setProperty('--hero-rx', '0deg');
        element.style.setProperty('--hero-ry', '0deg');
        element.style.setProperty('--card-rx', '0deg');
        element.style.setProperty('--card-ry', '0deg');
      }
      element.addEventListener('pointermove', function (event) {
        if (frame) return;
        frame = requestAnimationFrame(function () {
          frame = 0;
          var rect = element.getBoundingClientRect();
          var x = (event.clientX - rect.left) / Math.max(1, rect.width);
          var y = (event.clientY - rect.top) / Math.max(1, rect.height);
          var rx = ((0.5 - y) * strength).toFixed(2) + 'deg';
          var ry = ((x - 0.5) * strength).toFixed(2) + 'deg';
          element.style.setProperty('--hero-rx', rx);
          element.style.setProperty('--hero-ry', ry);
          element.style.setProperty('--card-rx', rx);
          element.style.setProperty('--card-ry', ry);
          element.style.setProperty('--shine-x', (x * 100).toFixed(1) + '%');
          element.style.setProperty('--shine-y', (y * 100).toFixed(1) + '%');
        });
      }, { passive: true });
      element.addEventListener('pointerleave', reset, { passive: true });
    }
    var hero = document.querySelector('.hero');
    if (hero) tilt(hero, 3.4);
    document.querySelectorAll('.flagship-card,.proof-shot').forEach(function (card) { tilt(card, 2.6); });
  }

  /* Proof filtering keeps the whole collection one tap away without a long scroll. */
  var filters = Array.prototype.slice.call(document.querySelectorAll('.proof-filter'));
  var shots = Array.prototype.slice.call(document.querySelectorAll('.proof-shot'));
  filters.forEach(function (button) {
    button.addEventListener('click', function () {
      var category = button.getAttribute('data-filter') || 'all';
      filters.forEach(function (item) { item.setAttribute('aria-pressed', String(item === button)); });
      shots.forEach(function (shot) {
        var show = category === 'all' || shot.getAttribute('data-category') === category;
        shot.hidden = !show;
      });
    });
  });

  /* Native dialog: keyboard escape, labelled caption, visible close button. */
  var dialog = document.getElementById('proof-lightbox');
  var dialogImage = document.getElementById('lightbox-image');
  var dialogCaption = document.getElementById('lightbox-caption');
  shots.forEach(function (shot) {
    shot.addEventListener('click', function () {
      if (!dialog) return;
      var image = shot.querySelector('img');
      if (!image) return;
      dialogImage.src = image.src;
      dialogImage.alt = image.alt;
      dialogCaption.textContent = shot.getAttribute('data-caption') || image.alt;
      if (typeof dialog.showModal === 'function') dialog.showModal();
    });
  });
  if (dialog) {
    dialog.querySelector('.lightbox-close').addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) dialog.close();
    });
  }

  /* Seasonal atmosphere. Bounded 30 fps, deterministic, paused off-tab and reduced-motion aware. */
  var canvas = document.getElementById('season-snow');
  var toggle = document.getElementById('snow-toggle');
  if (!canvas || !toggle) return;
  var context = canvas.getContext('2d');
  var enabled = !reduced && (function () {
    try { return localStorage.getItem('ghvst.snow') !== 'off'; } catch (e) { return true; }
  })();
  var flakes = [];
  var width = 0, height = 0, lastFrame = 0, raf = 0, seed = 20261128;
  function random() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function resize() {
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    var count = width < 700 ? 28 : 58;
    flakes = [];
    for (var i = 0; i < count; i++) {
      flakes.push({
        x: random() * width,
        y: random() * height,
        r: 0.8 + random() * 2.2,
        speed: 10 + random() * 22,
        drift: -9 + random() * 18,
        phase: random() * 6.283,
        alpha: 0.25 + random() * 0.48
      });
    }
  }
  function draw(time) {
    raf = 0;
    if (!enabled || document.hidden) return;
    if (time - lastFrame < 33) { raf = requestAnimationFrame(draw); return; }
    var delta = Math.min(0.08, (time - lastFrame) / 1000 || 0.033);
    lastFrame = time;
    context.clearRect(0, 0, width, height);
    for (var i = 0; i < flakes.length; i++) {
      var flake = flakes[i];
      flake.y += flake.speed * delta;
      flake.x += (flake.drift + Math.sin(time / 1700 + flake.phase) * 6) * delta;
      if (flake.y > height + 8) { flake.y = -8; flake.x = random() * width; }
      if (flake.x < -10) flake.x = width + 10;
      if (flake.x > width + 10) flake.x = -10;
      context.beginPath();
      context.fillStyle = 'rgba(226,238,255,' + flake.alpha.toFixed(3) + ')';
      context.arc(flake.x, flake.y, flake.r, 0, 6.283);
      context.fill();
    }
    raf = requestAnimationFrame(draw);
  }
  function sync() {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.textContent = enabled ? 'Snow: On' : 'Snow: Off';
    canvas.style.display = enabled ? 'block' : 'none';
    if (enabled && !raf) raf = requestAnimationFrame(draw);
  }
  toggle.addEventListener('click', function () {
    enabled = !enabled;
    try { localStorage.setItem('ghvst.snow', enabled ? 'on' : 'off'); } catch (e) { /* optional preference only */ }
    sync();
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && enabled && !raf) raf = requestAnimationFrame(draw);
  });
  window.addEventListener('resize', resize, { passive: true });
  resize();
  sync();
})();
