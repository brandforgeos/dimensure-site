<?php
// Developer pages: shows a 3D model cut down to the model and its controls (no intro text, side panel,
// long section or "All samples" link), with on-screen zoom and move controls for mouse users.
// The model files themselves stay where they are; this only changes what is shown.
$MODELS = [
  'design-audit' => '/home1/sufktgte/public_html/app.dimensure.co.uk/samples/28295d432b2cd9597d4d/model.html',
];
$BACK = [
  'design-audit' => 'developers-design-audit.html',
];
$m = isset($_GET['m']) ? preg_replace('/[^a-z0-9-]/', '', $_GET['m']) : '';
if (!isset($MODELS[$m]) || !is_file($MODELS[$m])) { http_response_code(404); exit('Model not found'); }
$h = file_get_contents($MODELS[$m]);

// remove the sample pack's "All samples" button
$h = preg_replace('#<a href="index\.html"[^>]*>&larr; All samples</a>#', '', $h);
// let the view controls below reach the model's camera
$h = str_replace('controls.enableDamping = true;', 'controls.enableDamping = true; window.__dimView = { controls: controls, camera: camera };', $h);

$css = <<<'CSS'
<style id="dev-trim">
.band,.intro,.side,.sec,.foot{display:none!important}
.layout{grid-template-columns:minmax(0,1fr)!important;padding-block:0 6px!important}
.stage{height:clamp(320px,64vh,680px)!important}
.dev-note{font:12px/1.4 system-ui,sans-serif;color:#6b7f87;padding:4px 2px 8px}
#dev-back{display:none;margin:10px 0 2px 16px;background:#071820;color:#8ED8BF;font:600 14px/1 system-ui,sans-serif;padding:12px 16px;border-radius:8px;text-decoration:none;box-shadow:0 2px 10px rgba(0,0,0,.3)}
.dim-nav3d{position:absolute;right:10px;top:50%;transform:translateY(-50%);z-index:6;display:flex;flex-direction:column;align-items:center;gap:6px;
 background:rgba(255,255,255,.92);border:1px solid #cdd8dc;border-radius:12px;padding:8px 6px;box-shadow:0 4px 14px rgba(7,24,32,.12);font:600 12px/1 system-ui,sans-serif;color:#0B222C;user-select:none}
.dim-nav3d button{width:34px;height:34px;border:1px solid #cdd8dc;border-radius:8px;background:#fff;color:#0B222C;font:600 18px/1 system-ui,sans-serif;cursor:pointer;display:grid;place-items:center;padding:0}
.dim-nav3d button:hover{border-color:#0E8F6E;color:#0E8F6E}
.dim-nav3d button:focus-visible{outline:2px solid #0E8F6E;outline-offset:1px}
.dim-nav3d .zr{writing-mode:vertical-lr;direction:rtl;width:22px;height:110px;margin:2px 0;accent-color:#0E8F6E;cursor:pointer}
.dim-nav3d .dim-lbl{font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:#4A616B;margin-top:2px}
.dim-nav3d .pad{display:grid;grid-template-columns:repeat(3,26px);grid-template-rows:repeat(3,26px);gap:2px}
.dim-nav3d .pad button{width:26px;height:26px;font-size:13px;border-radius:6px}
.dim-nav3d .pad .c{visibility:hidden}
.dim-nav3d .mode{width:auto;height:auto;padding:6px 7px;font-size:11px;line-height:1.15;text-align:center}
.dim-nav3d .mode[aria-pressed="true"]{background:#0E8F6E;border-color:#0E8F6E;color:#fff}
.dim-hint{font:12px/1.4 system-ui,sans-serif;color:#4A616B;padding:6px 2px 0}
.dim-hint b{color:#0B222C}
@media (hover:none) and (pointer:coarse){.dim-nav3d .pad,.dim-nav3d .mode,.dim-nav3d .sep{display:none}.dim-hint{display:none}}
@media (max-width:520px){.dim-nav3d .zr{height:80px}}
</style>
CSS;

$back = htmlspecialchars($BACK[$m]);
$top = '<a id="dev-back" href="' . $back . '">&larr; Back</a>'
  . '<script>(function(){if(window.top===window.self){var b=document.getElementById("dev-back");b.style.display="inline-block";'
  . 'b.addEventListener("click",function(e){if(document.referrer&&document.referrer.indexOf(location.host)>-1&&history.length>1){e.preventDefault();history.back();}});}})();</script>';
$note = '<div class="wrap dim-hint"><b>Mouse:</b> scroll to zoom, drag to turn, right-drag (or Shift-drag) to move. Or use the controls on the right.</div>'
  . '<div class="wrap dev-note">Demonstration model. &copy; Dimensure &ndash; not to be copied or relied on for design or construction.</div>';

$nav = <<<'NAV'
<script>
(function () {
  function start() {
    var V = window.__dimView, stage = document.getElementById('stage');
    if (!V || !stage || !window.THREE) return;
    var C = V.controls, cam = V.camera, T = THREE;
    var box = document.createElement('div');
    box.className = 'dim-nav3d'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'View controls');
    box.innerHTML =
      '<button type="button" data-z="in" aria-label="Zoom in" title="Zoom in">+</button>' +
      '<input class="zr" type="range" min="0" max="100" step="1" aria-label="Zoom" title="Zoom">' +
      '<button type="button" data-z="out" aria-label="Zoom out" title="Zoom out">&minus;</button>' +
      '<span class="dim-lbl">Zoom</span>' +
      '<div class="pad sep" aria-label="Move">' +
        '<span class="c"></span><button type="button" data-p="f" aria-label="Move forward" title="Move">&#9650;</button><span class="c"></span>' +
        '<button type="button" data-p="l" aria-label="Move left" title="Move">&#9664;</button><span class="c"></span><button type="button" data-p="r" aria-label="Move right" title="Move">&#9654;</button>' +
        '<span class="c"></span><button type="button" data-p="b" aria-label="Move back" title="Move">&#9660;</button><span class="c"></span>' +
      '</div>' +
      '<span class="dim-lbl sep">Move</span>' +
      '<button type="button" class="mode" aria-pressed="false" title="Switch what dragging with the mouse does: turn the view or move it">Drag:<br>turn</button>';
    stage.appendChild(box);
    var zr = box.querySelector('.zr'), mode = box.querySelector('.mode');

    var base = null;                                     // the whole-site viewing distance
    function dist() { return cam.position.distanceTo(C.target); }
    function lim() { if (!base) base = dist(); return { lo: base * 0.04, hi: base * 2.5 }; }
    function toSlider(d) { var L = lim(); return 100 * Math.log(L.hi / d) / Math.log(L.hi / L.lo); }
    function fromSlider(v) { var L = lim(); return L.hi * Math.pow(L.lo / L.hi, v / 100); }
    function setDist(d) {
      var L = lim(); d = Math.min(L.hi, Math.max(L.lo, d));
      var off = cam.position.clone().sub(C.target).setLength(d);
      cam.position.copy(C.target).add(off); C.update();
    }
    var anim = null;
    function zoomTo(d) {
      var from = dist(), t0 = performance.now(); cancelAnimationFrame(anim);
      (function step(now) {
        var k = Math.min(1, (now - t0) / 220); k = 1 - Math.pow(1 - k, 3);
        setDist(from + (d - from) * k); if (k < 1) anim = requestAnimationFrame(step);
      })(t0);
    }
    function sync() { if (document.activeElement !== zr) zr.value = Math.round(toSlider(dist())); }
    C.addEventListener('change', sync);

    function pan(dir) {
      var d = dist() * 0.14, fwd = new T.Vector3(), right = new T.Vector3();
      cam.getWorldDirection(fwd); fwd.y = 0;
      if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1);
      fwd.normalize(); right.crossVectors(fwd, new T.Vector3(0, 1, 0)).normalize();
      var mv = new T.Vector3();
      if (dir === 'f') mv.copy(fwd); if (dir === 'b') mv.copy(fwd).negate();
      if (dir === 'r') mv.copy(right); if (dir === 'l') mv.copy(right).negate();
      mv.multiplyScalar(d); cam.position.add(mv); C.target.add(mv); C.update();
    }

    var rep = null;
    function hold(fn) { fn(); clearInterval(rep); rep = setInterval(fn, 110); }
    function release() { clearInterval(rep); rep = null; }
    box.addEventListener('pointerdown', function (e) {
      var z = e.target.closest('[data-z]'), p = e.target.closest('[data-p]');
      if (z) { e.preventDefault(); hold(function () { setDist(dist() * (z.dataset.z === 'in' ? 0.88 : 1.14)); }); }
      if (p) { e.preventDefault(); hold(function () { pan(p.dataset.p); }); }
    });
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function (ev) { (ev === 'blur' ? window : box).addEventListener(ev, release); });
    box.addEventListener('keydown', function (e) {
      var z = e.target.closest('[data-z]'), p = e.target.closest('[data-p]');
      if ((e.key === 'Enter' || e.key === ' ') && (z || p)) {
        e.preventDefault();
        if (z) zoomTo(dist() * (z.dataset.z === 'in' ? 0.75 : 1.33)); else pan(p.dataset.p);
      }
    });
    zr.addEventListener('input', function () { setDist(fromSlider(+zr.value)); });
    mode.addEventListener('click', function () {
      var on = mode.getAttribute('aria-pressed') !== 'true';
      mode.setAttribute('aria-pressed', on ? 'true' : 'false');
      C.mouseButtons.LEFT = on ? T.MOUSE.PAN : T.MOUSE.ROTATE;
      C.mouseButtons.RIGHT = on ? T.MOUSE.ROTATE : T.MOUSE.PAN;
      mode.innerHTML = on ? 'Drag:<br>move' : 'Drag:<br>turn';
    });
    // stop the zoom panel's own wheel events scrolling the page
    box.addEventListener('wheel', function (e) { e.preventDefault(); setDist(dist() * (e.deltaY > 0 ? 1.1 : 0.9)); }, { passive: false });
    setTimeout(function () { base = null; lim(); sync(); }, 900);
    sync();
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
</script>
NAV;

$h = str_replace('</head>', $css . '</head>', $h);
$h = preg_replace('#<body([^>]*)>#', '<body$1>' . $top, $h, 1);
$h = str_replace('</main>', $note . '</main>', $h);
$h = str_replace('</body>', $nav . '</body>', $h);

header('Content-Type: text/html; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-cache');
echo $h;
