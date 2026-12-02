/* Developer pages: 3D models load only when the visitor taps "Open the 3D model" (they are large). */
(function () {
  'use strict';
  document.querySelectorAll('.dev-frame[data-src]').forEach(function (f) {
    var b = f.querySelector('button.load');
    if (!b) return;
    b.addEventListener('click', function () {
      var i = document.createElement('iframe');
      i.src = f.dataset.src; i.title = f.dataset.title || '3D model'; i.loading = 'eager';
      i.setAttribute('allow', 'fullscreen; xr-spatial-tracking'); i.allowFullscreen = true;
      f.querySelectorAll('.poster').forEach(function (p) { p.remove(); });
      f.appendChild(i);
      var o = f.querySelector('a.open'); if (o) o.hidden = false;
    });
  });
})();
