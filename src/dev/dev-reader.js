/* Example report reader for the developer pages: tap a report card to read every page, with a PDF download. */
(function () {
  'use strict';
  var rd = document.getElementById('reader');
  if (!rd) return;
  var pagesEl = rd.querySelector('.pages'), title = rd.querySelector('h2'), dl = rd.querySelector('a.dl'), closeBtn = rd.querySelector('button.close');
  var current = null, last = null, io = null, maxPage = 0;
  var T = function () { return window.DimDevTrack || { report: function () {}, page: function () {}, download: function () {} }; };

  function open(card) {
    var id = card.dataset.rep, n = +card.dataset.pages, src = card.dataset.src, pdf = card.dataset.pdf;
    current = id; maxPage = 1; last = card;
    title.textContent = card.dataset.title;
    dl.href = pdf; dl.setAttribute('download', card.dataset.file || '');
    var html = '';
    for (var i = 1; i <= n; i++) html += '<img src="' + src + String(i).padStart(2, '0') + '.webp" alt="Page ' + i + ' of ' + n + '" loading="' + (i < 3 ? 'eager' : 'lazy') + '" width="1076" height="1522">';
    pagesEl.innerHTML = html; pagesEl.scrollTop = 0;
    rd.classList.add('on'); document.body.style.overflow = 'hidden'; closeBtn.focus();
    T().report(id, n);
    if (io) io.disconnect();
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var m = /Page (\d+) of (\d+)/.exec(e.target.alt || '');
          if (m && +m[1] > maxPage && current === id) { maxPage = +m[1]; T().page(id, maxPage, +m[2]); }
        });
      }, { threshold: 0.5 });
      pagesEl.querySelectorAll('img').forEach(function (im) { io.observe(im); });
    }
  }
  function close() {
    rd.classList.remove('on'); document.body.style.overflow = ''; current = null;
    if (io) io.disconnect();
    if (last) last.focus();
  }
  document.querySelectorAll('.dev-sheet[data-rep]').forEach(function (c) { c.addEventListener('click', function () { open(c); }); });
  closeBtn.addEventListener('click', close);
  dl.addEventListener('click', function () { if (current) T().download(current); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && rd.classList.contains('on')) close(); });
})();
