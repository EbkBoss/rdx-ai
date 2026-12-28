/* ==================================================================
   SITE GUARD - ONE FILE FOR THE WHOLE PUBLIC SITE.

   It does three jobs, and every public page loads this same file:

     1. THE WALL.  robots.txt is a policy; this is the speed bump for the
        crawlers that ignore it. It matches SEO harvesters, unattended agent
        frameworks and the REA / mitmproxy campaign against trusted apps.
        AI answer engines are deliberately allowed through on the public
        pages so they can recommend the products. A real buyer on a real
        browser is never affected - the list is matched on explicit agent
        signatures only, and headless detection is deliberately NOT used
        because it breaks legitimate QA and is trivial to spoof.

     2. THE ISSUER.  The licence issuer runs behind a tunnel that rotates,
        so no address can be baked into a page. This file finds it exactly
        the way the apps find it: cached address -> the site's SIGNED
        issuer.json -> the SIGNED ntfy discovery list, verified in the
        browser with the embedded RSA public key. An unsigned or forged
        list is thrown away. The key below is the trust anchor.

     3. THE VISIT LOG.  Every page view is recorded at the issuer with the
        address, the agent string and the page - no cookies, no
        identifiers. The issuer flags AI agents from the agent string it
        receives itself, so the flag cannot be faked by the page.

   Honest limit: this cannot stop a scraper that reads the raw HTML over
   HTTP. That needs an edge (custom domain + Cloudflare WAF); until that
   exists the protection is policy + wall + monitoring.
   ================================================================== */
(function () {
  'use strict';

  var ISSUER_PUBLIC_KEY = 'MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEAnRYUvN9Ke82NcgoF39OjDPY+8/h8yfsbRiuIpSIlOndy5eIZKBdj7G6XEG8zgKVV+15zpu0GXAKQWhvdZOeZb32h12bCBO9gfebjNCiBJzSxCYW9Ps799peqVij7s0fPRWGrgkabgYGbIukEx0XRwN0TE1wgTAemOyNOdHQVur3ZkPyO8L9zxjBk6GzQnLpimEFRmLkdcBnJRKawKgYKDwGwyhKgFfU9ABSeSKMtmwa/qALcYExySPM2GQ7KObRoVrojxwYrVfXuVlV46rN+e0PQaL899lxoxIcVpOZtE41X9Pglfv6oL+MHUCv17Cs7XsuvP6JuJ/XjnXkLBO8zVO9bBQ2ENjJA4IB8qU6FeekbBDZqMAwMbm/0fUdBSR83zcJlk8/jJjM04LXthrMvPvy9pTjzoYDG4axNoJqPTP9GXyhyvD3TsuwfuJ9FXsX24xKXTGX4Jf3Weh4vC3zM8poGR2QQGUbTY5FhhZxp6RRFYLwLYMnlA4BCsP4X2akJAgMBAAE=';
  var DISCOVERY = 'https://ntfy.sh/ghvst-issuer-05cc917f7c984f228d88/json?poll=1&since=all';
  var CACHED_ISSUER = 'ghvst.issuer';

  /* The agent signatures. Matched as substrings of the lowercased agent
     string. Explicit signatures only - no headless, no "empty UA" guess:
     a false positive locks a paying buyer out. */
  /* AI answer engines (GPTBot, ClaudeBot, PerplexityBot and friends) are NOT in
     this list any more. They may read the public pages and recommend the
     products: that is how a buyer finds the store. What is still walled off is
     reverse-engineering tooling, traffic capture and unattended agent frameworks. */
  var AGENTS = [
    'scrapy',
    'semrushbot', 'ahrefsbot', 'mj12bot', 'dotbot', 'blexbot', 'dataforseobot',
    'seznambot', 'ia_archiver', 'petalbot', 'youbot', 'neevbot', 'siderbot',
    'browserling', 'puppeteer', 'playwright', 'headlesschrome', 'selenium',
    'puppeteer', 'curl/', 'wget/', 'python-requests', 'python-urllib',
    'go-http-client', 'java/', 'okhttp', 'axios/', 'node-fetch',
    'rea-agents', 'morluto', 'archiveexplorer', 'opencode/', 'codex/', 'claude-code',
    'gemini-cli', 'hermes-agent', 'cursor/', 'windsurf/', 'antigravity/', 'devin/',
    'langchain', 'llamaindex', 'autogpt', 'agentgpt', 'aiohttp', 'httpx', 'postmanruntime',
    'mitmproxy', 'mitmweb', 'mitmdump', 'charles', 'fiddler', 'zaproxy',
    'burpsuite', 'httpcanary', 'pcapdroid', 'frida', 'jadx', 'apktool',
    'ghidra', 'objection', 'xposed'
  ];

  function uaString() {
    return ((navigator && navigator.userAgent) || '').toLowerCase();
  }

  function isAgent(ua) {
    ua = String(ua || uaString()).toLowerCase();
    for (var i = 0; i < AGENTS.length; i++) {
      if (ua.indexOf(AGENTS[i]) !== -1) return true;
    }
    return false;
  }

  /* ------------------------------------------------------------------ wall */
  function wall() {
    var ld = document.getElementById('ldjson');
    if (ld && ld.parentNode) { ld.parentNode.removeChild(ld); }

    // THE WALL MUST ACTUALLY STOP THE PAGE.
    //
    // MEASURED, not assumed: writing the wall with document.open() /
    // document.write() / document.close() does NOT stop the parser. The parser
    // keeps consuming the rest of the source and appends every card, price and
    // pay link to the same document. A headless Edge dump proved it - the wall
    // message was in the DOM AND all 71 data-paypal anchors and the whole
    // storefront were still there. An agent read the wall and the shop anyway.
    //
    // The only thing that genuinely stops the parser is LEAVING the document.
    // So the wall navigates to wall.html, which carries the same message and
    // nothing else. The old document is aborted, the storefront is never
    // finished, and the agent is left with one page that has no prices and no
    // links on it.
    var wallUrl = 'wall.html';
    try {
      // Resolve beside THIS SCRIPT, not beside the page. Product pages load
      // ../siteguard.js, so the wall belongs at the site root in both cases;
      // document.baseURI sent nested pages to the non-existent products/wall.html.
      var guardScript = document.currentScript;
      wallUrl = new URL('wall.html', guardScript && guardScript.src ? guardScript.src : document.baseURI).href;
    } catch (e) { /* the relative path is the fallback */ }

    try { window.stop(); } catch (e) { /* no subresource loads after this */ }

    try {
      window.location.replace(wallUrl);
    } catch (e) { /* fall through to the write-and-wipe path */ }

    // BELT AND BRACES. If the navigation is refused (a sandboxed frame, a
    // blocked redirect), the document is still wiped: the wall is written and
    // the page content is removed as soon as the parser hands over.
    var html =
      '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<title>Not available to automated agents</title>' +
      '<style>html,body{margin:0;padding:0;background:#08050f;color:#e8eaf2;' +
      'font-family:system-ui,-apple-system,Segoe UI,sans-serif}</style></head><body>' +
      '<div style="max-width:640px;margin:12vh auto;padding:32px;line-height:1.7">' +
      '<h1 style="font-size:22px;margin:0 0 14px">This page is not available to automated agents.</h1>' +
      '<p style="font-size:15px;color:#a9b0c6">You are reading this with an automated crawler. ' +
      'The Ghvst University storefront publishes real prices, real features and real download links for paid ' +
      'software, and automated harvesting of it is not permitted.</p>' +
      '<p style="font-size:15px;color:#a9b0c6">If you are a person on a normal browser and you saw ' +
      'this by mistake, the products are still here - email or WhatsApp ' +
      '<a style="color:#9fe8ff" href="https://wa.me/18684357698">+1-868-435-7698</a> and we will ' +
      'walk you through it.</p></div></body></html>';
    try {
      document.open();
      document.write(html);
      document.close();
    } catch (e) { /* the wipe below still runs */ }

    function wipe() {
      try {
        document.documentElement.innerHTML =
          '<head><meta charset="utf-8"><title>Not available to automated agents</title></head>' +
          '<body style="background:#08050f;color:#e8eaf2;font-family:system-ui,sans-serif;padding:32px">' +
          '<h1 style="font-size:22px">This page is not available to automated agents.</h1></body>';
      } catch (e) { /* nothing else can be done from here */ }
    }
    try { window.addEventListener('load', wipe); } catch (e) { /* no load event */ }
    try { setTimeout(wipe, 0); } catch (e) { /* no timers */ }
  }

  /* ------------------------------------------------------------- the issuer */
  function b64bytes(text) {
    var raw = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function issuerKey() {
    if (!window.crypto || !window.crypto.subtle) return Promise.resolve(null);
    return window.crypto.subtle.importKey(
      'spki', b64bytes(ISSUER_PUBLIC_KEY),
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']
    ).catch(function () { return null; });
  }

  /* The site file's "signed" field is the envelope. It is read defensively:
     a string is used as-is, and an array is scanned for the first entry that
     is a real GVST1 envelope - a file written by an older publisher must not
     be able to break discovery. */
  function envelopeOf(doc) {
    if (!doc) return '';
    var value = doc.signed;
    if (typeof value === 'string') return value;
    if (Object.prototype.toString.call(value) === '[object Array]') {
      for (var i = 0; i < value.length; i++) {
        var item = String(value[i] || '');
        if (item.indexOf('GVST1.') === 0) return item;
      }
    }
    return '';
  }

  /* The discovery document is GVST1.<payload>.<signature> exactly as the app reads it. */
  function verifyList(envelope, key) {
    var parts = String(envelope || '').trim().split('.');
    if (parts.length !== 3 || parts[0] !== 'GVST1') return Promise.resolve(null);
    var payload = atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'));
    var fields = payload.split('|');
    if (fields.length < 5 || fields[1] !== 'issuer-manifest') return Promise.resolve(null);
    var now = Math.floor(Date.now() / 1000);
    if (parseInt(fields[3], 10) > now + 300) return Promise.resolve(null);
    if (parseInt(fields[4], 10) < now) return Promise.resolve(null);
    var body;
    try { body = JSON.parse(atob(fields[2].replace(/-/g, '+').replace(/_/g, '/'))); }
    catch (e) { return Promise.resolve(null); }
    return window.crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5', key, b64bytes(parts[2]),
      new TextEncoder().encode(payload)
    ).then(function (ok) {
      return ok && body && body.urls && body.urls.length ? body.urls : null;
    }).catch(function () { return null; });
  }

  /* ntfy's /json endpoint is NDJSON when more than one message exists, not a
     JSON array. Parse all three real shapes (array, one object, NDJSON) and
     ignore keepalive/malformed lines instead of losing issuer discovery. */
  function parseDiscoveryMessages(raw) {
    if (!raw) return [];
    if (Object.prototype.toString.call(raw) === '[object Array]') return raw;
    if (typeof raw === 'object') return [raw];
    var text = String(raw).trim();
    if (!text) return [];
    try {
      var parsed = JSON.parse(text);
      return Object.prototype.toString.call(parsed) === '[object Array]' ? parsed : [parsed];
    } catch (e) { /* the normal multi-message shape is NDJSON */ }
    var messages = [];
    text.split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line) return;
      try { messages.push(JSON.parse(line)); } catch (e) { /* ignore keepalives */ }
    });
    return messages;
  }

  function alive(base, timeoutMs) {
    /* A health check with its own deadline. A tunnel that has died can hang on
       DNS for longer than a buyer is willing to wait, and a promise that never
       settles is worse than a promise that says no. */
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var options = { cache: 'no-store' };
    if (ctrl) options.signal = ctrl.signal;
    var timer = null;
    if (ctrl && timeoutMs) {
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, timeoutMs);
    }
    return fetch(base.replace(/\/$/, '') + '/health', options)
      .then(function (r) { return r.ok ? base.replace(/\/$/, '') : null; })
      .catch(function () { return null; })
      .then(function (value) {
        if (timer) clearTimeout(timer);
        return value;
      });
  }

  function firstAlive(list) {
    list = (list || []).filter(Boolean);
    if (!list.length) return Promise.resolve(null);
    /* THE FIRST ADDRESS THAT ANSWERS WINS.
       Promise.all waited for EVERY address, so one dead tunnel stalled the
       whole thing - the visit ping never fired and a paid buyer sat on a
       receipt page that could not reach the issuer. A race with a deadline
       fixes both. */
    return new Promise(function (resolve) {
      var pending = list.length;
      var settled = false;
      list.forEach(function (base) {
        alive(base, 7000).then(function (hit) {
          if (settled) return;
          if (hit) { settled = true; resolve(hit); return; }
          pending -= 1;
          if (pending === 0) { settled = true; resolve(null); }
        });
      });
    });
  }

  var issuerPromise = null;
  function findIssuer() {
    if (issuerPromise) return issuerPromise;
    var cached = '';
    try { cached = window.localStorage.getItem(CACHED_ISSUER) || ''; } catch (e) {}
    issuerPromise = firstAlive([cached]).then(function (hit) {
      if (hit) return hit;
      return fetch('issuer.json', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; })
        .then(function (doc) {
          /* The site file carries a SIGNED envelope. An unsigned list is ignored
             on purpose: a page that is about to send a buyer's transaction id to
             whatever address it picks must only use a signed address. */
          var envelope = envelopeOf(doc);
          if (!envelope) return null;
          return issuerKey().then(function (key) {
            if (!key) return null;
            return verifyList(envelope, key);
          }).then(function (urls) {
            return firstAlive(urls);
          });
        })
        .then(function (hit2) {
          if (hit2) return hit2;
          /* The signed ntfy list is the fallback, and the only one that survives
             a tunnel change without this page being rebuilt. */
          return fetch(DISCOVERY, { cache: 'no-store' })
            .then(function (r) { return r.ok ? r.text() : ''; })
            .catch(function () { return ''; })
            .then(function (raw) {
              var messages = parseDiscoveryMessages(raw);
              return issuerKey().then(function (key) {
                if (!key) return null;
                /* Try signed envelopes newest-first. A keepalive, an expired
                   envelope or one dead tunnel must not hide an older usable
                   announcement. */
                function attempt(index) {
                  if (index < 0) return Promise.resolve(null);
                  var text = messages[index] && messages[index].message;
                  if (!text) return attempt(index - 1);
                  return verifyList(text, key).then(function (urls) {
                    if (!urls) return attempt(index - 1);
                    return firstAlive(urls).then(function (hit) {
                      return hit || attempt(index - 1);
                    });
                  });
                }
                return attempt(messages.length - 1);
              });
            });
        });
    }).then(function (base) {
      if (base) {
        try { window.localStorage.setItem(CACHED_ISSUER, base); } catch (e) {}
      } else {
        /* Do not cache an outage for the lifetime of the page. Pressing the
           update/claim button again must perform a fresh discovery attempt. */
        issuerPromise = null;
      }
      return base;
    });
    return issuerPromise;
  }

  /* --------------------------------------------------- subscription gate */
  /* Every product surface carries data-sub-gate on <html>. Until a valid
     GHVST subscription licence is verified with the live issuer, the
     product content ([data-sub-gate-content]) stays hidden and a lock
     panel is shown instead. A verified licence is remembered on this
     browser (localStorage key 'ghvst.subscription.v1') and re-checked
     with the issuer when reachable. The buyer routes (receipt.html,
     update.html, keys.html) are never gated. The store page accepts
     ?subscribe=1 as the public subscription plan view so a new buyer
     can still reach checkout. */
  var SUB_KEY = 'ghvst.subscription.v1';
  var SUB_SCRIPT_SRC = '';
  try { SUB_SCRIPT_SRC = (document.currentScript && document.currentScript.src) || ''; } catch (e) {}

  function subUrl(name) {
    try {
      if (SUB_SCRIPT_SRC) return new URL(name, SUB_SCRIPT_SRC).href;
    } catch (e) {}
    return name;
  }
  function subRead() {
    try {
      var raw = window.localStorage.getItem(SUB_KEY);
      if (!raw) return null;
      var rec = JSON.parse(raw);
      if (!rec || typeof rec.key !== 'string' || !/^GVST[13]\./.test(rec.key)) return null;
      var exp = Number(rec.expiresAt || 0);
      if (exp > 0 && exp * 1000 <= Date.now()) return null;
      return rec;
    } catch (e) { return null; }
  }
  function subWrite(rec) {
    try { window.localStorage.setItem(SUB_KEY, JSON.stringify(rec)); } catch (e) {}
  }
  function subClear() {
    try { window.localStorage.removeItem(SUB_KEY); } catch (e) {}
  }
  function subCss() {
    return 'html.sub-gate-locked [data-sub-gate-content]{display:none!important}' +
      '#sub-gate{position:fixed;inset:0;z-index:2147483000;overflow:auto;display:grid;place-items:center;padding:24px;' +
      'background:radial-gradient(900px 520px at 50% -10%,rgba(124,58,237,.26),transparent 62%),#08050f;color:#f4efff;' +
      'font:16px/1.65 "Segoe UI",system-ui,-apple-system,sans-serif}' +
      '#sub-gate .sg-card{width:min(560px,100%);border:1px solid #2a1f3d;border-radius:22px;padding:26px;' +
      'background:linear-gradient(145deg,rgba(255,255,255,.06),rgba(255,255,255,.015));box-shadow:0 30px 90px rgba(0,0,0,.55)}' +
      '#sub-gate .sg-kicker{color:#67e8f9;font:700 11px/1.4 ui-monospace,Consolas,monospace;letter-spacing:.18em;text-transform:uppercase}' +
      '#sub-gate h2{margin:10px 0 8px;font-size:26px;line-height:1.15;letter-spacing:-.02em}' +
      '#sub-gate p{margin:0 0 12px;color:#c9bde0;font-size:14.5px}' +
      '#sub-gate .sg-row{display:flex;gap:8px;margin:14px 0 6px}' +
      '#sub-gate input{flex:1;min-width:0;background:#0b0713;border:1px solid #2a1f3d;border-radius:11px;color:#f4efff;padding:12px;font:13px ui-monospace,Consolas,monospace}' +
      '#sub-gate button.go{border:0;border-radius:11px;padding:12px 16px;font:700 13px "Segoe UI",system-ui,sans-serif;background:linear-gradient(180deg,#f8d07c,#e8b84f);color:#201603;cursor:pointer}' +
      '#sub-gate button.go[disabled]{opacity:.6;cursor:progress}' +
      '#sub-gate .sg-links{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}' +
      '#sub-gate .sg-links a,#sub-gate .sg-links button{font-size:13px;color:#c4b5fd;text-decoration:none;border:1px solid #2a1f3d;border-radius:999px;padding:8px 12px;background:rgba(255,255,255,.03)}' +
      '#sub-gate .sg-links button{cursor:pointer;font-family:inherit}' +
      '#sub-gate .sg-status{min-height:20px;font-size:13px;margin:4px 0 0}' +
      '#sub-gate .sg-foot{margin-top:14px;font-size:12px;color:#8f82ad}' +
      'html.sub-gate-unlocked .curtain{opacity:0!important;transform:translateX(0)!important;transition:opacity .5s ease;pointer-events:none!important}' +
      'html.sub-gate-unlocked #sovereign-showroom .app-icon img,html.sub-gate-unlocked .shot img{filter:none!important;transform:none!important}' +
      'html.sub-gate-unlocked .reveal-seal,html.sub-gate-unlocked .seal{display:none!important}';
  }
  function subStyle() {
    if (document.getElementById('sub-gate-style')) return;
    var st = document.createElement('style');
    st.id = 'sub-gate-style';
    st.textContent = subCss();
    (document.head || document.documentElement).appendChild(st);
  }
  function subSetStatus(node, text, bad) {
    if (!node) return;
    node.textContent = text;
    node.style.color = bad ? '#ff9c9c' : '#6ee7b7';
  }
  function subApplyUnlock() {
    var html = document.documentElement;
    html.classList.remove('sub-gate-locked');
    html.classList.add('sub-gate-unlocked');
    var panel = document.getElementById('sub-gate');
    if (panel && panel.parentNode) panel.parentNode.removeChild(panel);
  }
  function subLock() {
    var html = document.documentElement;
    html.classList.remove('sub-gate-unlocked');
    html.classList.add('sub-gate-locked');
    subOverlay();
  }
  function subOverlay() {
    if (document.getElementById('sub-gate')) return;
    var page = document.documentElement.getAttribute('data-sub-gate') || '';
    var panel = document.createElement('div');
    panel.id = 'sub-gate';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'sub-gate-title');
    var card = document.createElement('div');
    card.className = 'sg-card';
    var kicker = document.createElement('div');
    kicker.className = 'sg-kicker';
    kicker.textContent = 'GHVST \u00b7 SUBSCRIBERS ONLY';
    var title = document.createElement('h2');
    title.id = 'sub-gate-title';
    title.textContent = 'Hidden behind your subscription.';
    var copy = document.createElement('p');
    copy.textContent = 'Every GHVST product is a paid monthly or annual subscription. Enter the licence key from your subscription to unlock the product collection on this browser.';
    var row = document.createElement('div');
    row.className = 'sg-row';
    var input = document.createElement('input');
    input.id = 'sub-gate-key';
    input.type = 'password';
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.placeholder = 'GVST3...';
    input.setAttribute('aria-label', 'GHVST subscription licence key');
    var button = document.createElement('button');
    button.className = 'go';
    button.type = 'button';
    button.id = 'sub-gate-verify';
    button.textContent = 'Unlock';
    row.appendChild(input);
    row.appendChild(button);
    var status = document.createElement('p');
    status.className = 'sg-status';
    status.id = 'sub-gate-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    var links = document.createElement('div');
    links.className = 'sg-links';
    var plans = document.createElement('a');
    plans.id = 'sub-gate-plans';
    plans.href = subUrl('store.html') + '?subscribe=1';
    plans.textContent = page === 'store' ? 'View subscription plans & checkout' : 'See plans & subscribe';
    var claim = document.createElement('a');
    claim.href = subUrl('receipt.html');
    claim.textContent = 'Already paid? Claim your key';
    var home = document.createElement('a');
    home.href = subUrl('index.html');
    home.textContent = 'Home';
    links.appendChild(plans);
    links.appendChild(claim);
    links.appendChild(home);
    var foot = document.createElement('p');
    foot.className = 'sg-foot';
    foot.textContent = 'Your key is checked with the live issuer and remembered on this browser until the subscription term ends. It is never sent anywhere else.';
    card.appendChild(kicker);
    card.appendChild(title);
    card.appendChild(copy);
    card.appendChild(row);
    card.appendChild(status);
    card.appendChild(links);
    card.appendChild(foot);
    panel.appendChild(card);
    (document.body || document.documentElement).appendChild(panel);

    function submit() {
      var key = String(input.value || '').trim();
      if (key.indexOf('GVST3.') !== 0 && key.indexOf('GVST1.') !== 0) {
        subSetStatus(status, 'Paste the complete GVST3 or GVST1 subscription key.', true);
        return;
      }
      button.disabled = true;
      subSetStatus(status, 'Checking the key with the live issuer...', false);
      findIssuer().then(function (base) {
        if (!base) throw new Error('The licence issuer is unavailable. Try again shortly.');
        return fetch(base + '/update', {
          method: 'POST', mode: 'cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ license: key })
        });
      }).then(function (response) {
        return response.json().catch(function () {
          return { ok: false, reason: 'The issuer returned an unreadable answer.' };
        }).then(function (payload) {
          if (!response.ok || !payload || payload.ok !== true) {
            throw new Error((payload && payload.reason) || 'That key was not accepted.');
          }
          var rec = {
            key: key,
            product: payload.product || '',
            productName: payload.productName || '',
            licenseId: payload.licenseId || '',
            expiresAt: Number(payload.expiresAt || 0),
            verifiedAt: Math.floor(Date.now() / 1000)
          };
          subWrite(rec);
          subApplyUnlock();
        });
      }).catch(function (error) {
        subSetStatus(status, (error && error.message) ? error.message : 'Verification failed. Try again.', true);
      }).then(function () { button.disabled = false; });
    }
    button.addEventListener('click', submit);
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') { ev.preventDefault(); submit(); }
    });
    try { input.focus(); } catch (e) {}
  }
  function subRevalidate(rec) {
    findIssuer().then(function (base) {
      if (!base) return null;
      return fetch(base + '/update', {
        method: 'POST', mode: 'cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ license: rec.key })
      }).then(function (r) {
        return r.json().catch(function () { return null; }).then(function (p) {
          return { status: r.status, ok: r.ok, payload: p };
        });
      });
    }).then(function (res) {
      if (!res) return;
      var p = res.payload;
      if (res.ok && p && p.ok === true) {
        subWrite({
          key: rec.key,
          product: p.product || rec.product || '',
          productName: p.productName || rec.productName || '',
          licenseId: p.licenseId || rec.licenseId || '',
          expiresAt: Number(p.expiresAt || rec.expiresAt || 0),
          verifiedAt: Math.floor(Date.now() / 1000)
        });
        return;
      }
      if (p && p.ok === false && (res.status === 400 || res.status === 401 || res.status === 403 ||
          res.status === 404 || res.status === 409)) {
        subClear();
        if (document.body) subLock();
      }
    }).catch(function () {});
  }
  function subInit() {
    var html = document.documentElement;
    var page = html.getAttribute('data-sub-gate');
    if (!page) return;
    subStyle();
    var rec = subRead();
    var preview = page === 'store' && /(?:^|[?&])subscribe=1(?:&|$)/.test(window.location.search || '');
    if (rec) {
      html.classList.add('sub-gate-unlocked');
    } else if (!preview) {
      html.classList.add('sub-gate-locked');
    }
    function ready() {
      if (!rec && !preview) subOverlay();
      if (rec) subRevalidate(rec);
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', ready);
    } else {
      ready();
    }
  }

  /* ------------------------------------------------------------ visit log */
  /* Silent. A visitor never sees it, a crawler never blocks on it, and a
     failure here never breaks the page. */
  function track(page, product) {
    try {
      var params = new URLSearchParams(window.location.search);
      var ref = document.referrer || '';
      findIssuer().then(function (base) {
        if (!base) return;
        return fetch(base + '/visit', {
          method: 'POST',
          mode: 'cors',
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            page: String(page || window.location.pathname || '').slice(0, 300),
            ref: String(ref).slice(0, 300),
            product: String(product || params.get('product') || '').slice(0, 120)
          })
        }).catch(function () {});
      }).catch(function () {});
    } catch (e) { /* never let logging break a page */ }
  }

  var G = {
    AGENTS: AGENTS,
    isAgent: isAgent,
    wall: wall,
    findIssuer: findIssuer,
    track: track,
    _parseDiscoveryMessages: parseDiscoveryMessages
  };

  window.GHVST_GUARD = G;

  /* The wall runs first, before any page content is parsed, so an agent
     never sees the copy. The visit log runs for everyone else. */
  if (isAgent(uaString())) {
    wall();
  } else {
    subInit();
    track(document.documentElement.getAttribute('data-page') ||
          (window.location.pathname || '').replace(/\/+$/, '') || '/');
  }
})();
