/* Dimensure developer pages: view tracker for tracked email links. No cookies; nothing is stored on the visitor's device.
   The person's link code (?r=) and this visit (?v=) are carried on every link between the developer pages. */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search);
  var r = (q.get('r') || '').replace(/[^a-z0-9]/gi, '').slice(0, 24);
  var team = q.get('t') === '1';
  var page = (location.pathname.split('/').pop() || '').replace(/\.html$/, '');
  var uuid = function () {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var n = Math.random() * 16 | 0; return (c === 'x' ? n : (n & 3 | 8)).toString(16); });
  };
  var passed = (q.get('v') || '').toLowerCase();
  var cont = /^[0-9a-f-]{36}$/.test(passed);
  var visit = cont ? passed : uuid();

  var secs = 0, base = 0, visibleSince = document.visibilityState === 'visible' ? Date.now() : 0;
  if (/^\d+$/.test(q.get('s') || '')) base = Math.min(+q.get('s'), 21600);
  function now() { return base + secs + (visibleSince ? Math.round((Date.now() - visibleSince) / 1000) : 0); }

  function send(kind, extra, beacon) {
    var b = { visit: visit, r: r, kind: kind, secs: now(), t: team ? 1 : 0, ref: document.referrer ? document.referrer.slice(0, 300) : '' };
    for (var k in extra || {}) b[k] = extra[k];
    var body = JSON.stringify(b), url = 'dev-track.php';
    try {
      if (beacon && navigator.sendBeacon) { navigator.sendBeacon(url, new Blob([body], { type: 'application/json' })); return; }
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true, credentials: 'same-origin' }).catch(function () {});
    } catch (e) { /* never break the page */ }
  }

  // carry the code and visit on every link to another developer page (and to contact, so the enquiry can be matched up)
  function carry(a) {
    var h = a.getAttribute('href') || '';
    if (!/^(developers[\w-]*\.html|contact\.html)(\?[^#]*)?(#.*)?$/.test(h)) return;
    a.addEventListener('click', function () {
      var hash = h.split('#'), base = hash[0].split('?'), p = new URLSearchParams(base[1] || '');
      if (r) p.set('r', r);
      if (team) p.set('t', '1');
      p.set('v', visit); p.set('s', String(now()));
      a.href = base[0] + '?' + p.toString() + (hash[1] ? '#' + hash[1] : '');
      if (/^(developers-)?contact\.html/.test(h)) send('contact', { item: 'svc-' + page }, true);
    });
  }
  document.querySelectorAll('a[href]').forEach(carry);

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { if (visibleSince) { secs += Math.round((Date.now() - visibleSince) / 1000); visibleSince = 0; } send('leave', {}, true); }
    else visibleSince = Date.now();
  });
  window.addEventListener('pagehide', function () { send('leave', {}, true); });
  setInterval(function () { if (document.visibilityState === 'visible') send('beat'); }, 20000);

  send(cont ? 'view' : 'open', { item: 'svc-' + page });

  // 3D models: count an open when the visitor starts interacting with one
  document.querySelectorAll('[data-model]').forEach(function (el) {
    var done = false, id = el.getAttribute('data-model');
    function hit() { if (!done) { done = true; send('model', { item: id }); } }
    el.addEventListener('pointerdown', hit, { capture: true });
    el.addEventListener('focusin', hit);
    el.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', hit); });
  });

  // example reports opened in the reader (plot & road page and others)
  window.DimDevTrack = {
    report: function (id, pages) { send('report', { item: id, page: 1, pages: pages }); },
    page: function (id, p, pages) { send('page', { item: id, page: p, pages: pages }); },
    download: function (id) { send('download', { item: id }); },
    enquiry: function () { send('contact', { item: 'svc-developers-contact' }, true); },
    code: r
  };
})();
