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

  /* Buyer/tester curtain: a real issuer check, with no key persistence. */
  var curtainDialog = document.getElementById('curtain-unlock');
  var curtainKey = document.getElementById('curtain-licence');
  var curtainVerify = document.getElementById('curtain-verify');
  var curtainStatus = document.getElementById('curtain-unlock-status');
  document.querySelectorAll('[data-curtain-unlock]').forEach(function (button) {
    button.addEventListener('click', function () {
      if (!curtainDialog) return;
      curtainStatus.textContent = '';
      if (typeof curtainDialog.showModal === 'function') curtainDialog.showModal();
      if (curtainKey) curtainKey.focus();
    });
  });
  if (curtainDialog) {
    document.getElementById('curtain-unlock-close').addEventListener('click', function () { curtainDialog.close(); });
    curtainDialog.addEventListener('click', function (event) { if (event.target === curtainDialog) curtainDialog.close(); });
  }
  function revealCollection() {
    document.body.classList.add('curtain-unlocked');
    document.querySelectorAll('[data-curtain-unlock]').forEach(function (button) {
      button.textContent = 'REVEALED';
      button.disabled = true;
    });
    if (curtainKey) curtainKey.value = '';
    if (curtainDialog) curtainDialog.close();
  }
  if (curtainVerify) curtainVerify.addEventListener('click', function () {
    var key = curtainKey ? curtainKey.value.trim() : '';
    if (!key || key.indexOf('GVST1.') !== 0) {
      curtainStatus.textContent = 'Paste the buyer or tester licence key first.';
      return;
    }
    curtainVerify.disabled = true;
    curtainStatus.textContent = 'Verifying your licence…';
    window.GHVST_GUARD.findIssuer().then(function (base) {
      if (!base) throw new Error('The licence service is unreachable. Try again shortly.');
      return fetch(base + '/update', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ license: key })
      }).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (body) {
          if (response.status === 200 && body && body.ok) {
            curtainStatus.textContent = 'Licence verified. Collection revealed.';
            revealCollection();
            return;
          }
          curtainStatus.textContent = (body && (body.reason || body.error)) || 'That licence could not be verified.';
        });
      });
    }).catch(function (error) {
      curtainStatus.textContent = error && error.message ? error.message : 'Verification failed. Check your connection.';
    }).then(function () { curtainVerify.disabled = false; });
  });

  /* Seasonal atmosphere. Bounded 30 fps, deterministic, always on in season, paused off-tab. */
  var canvas = document.getElementById('season-snow');
  if (!canvas) return;
  var context = canvas.getContext('2d');
  var enabled = Date.now() < new Date('2027-01-07T00:00:00').getTime();
  var flakes = [];
  var width = 0, height = 0, lastFrame = 0, raf = 0, seed = 20261128;
  var parallaxX = 0, parallaxY = 0;
  window.addEventListener('pointermove', function (event) {
    parallaxX = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    parallaxY = (event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });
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
        depth: 0.25 + random() * 0.95,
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
      context.arc(flake.x + parallaxX * flake.depth * 26,
                  flake.y + parallaxY * flake.depth * 18,
                  flake.r * (0.7 + flake.depth * 0.45), 0, 6.283);
      context.fill();
    }
    raf = requestAnimationFrame(draw);
  }
  function sync() {
    canvas.style.display = enabled ? 'block' : 'none';
    if (enabled && !raf) raf = requestAnimationFrame(draw);
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && enabled && !raf) raf = requestAnimationFrame(draw);
  });
  window.addEventListener('resize', resize, { passive: true });
  resize();
  sync();
})();
