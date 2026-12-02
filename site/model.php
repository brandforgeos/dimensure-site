<?php
// Developer pages: shows a 3D model cut down to the model and its controls (no intro text, side panel,
// long section or "All samples" link), so it sits cleanly inside the developer pages.
// The model files themselves stay where they are; this only trims what is shown.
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

$css = '<style id="dev-trim">'
  . '.band,.intro,.side,.sec,.foot{display:none!important}'
  . '.layout{grid-template-columns:minmax(0,1fr)!important;padding-block:0 6px!important}'
  . '.stage{height:clamp(320px,64vh,680px)!important}'
  . '.dev-note{font:12px/1.4 system-ui,sans-serif;color:#6b7f87;padding:4px 2px 8px}'
  . '#dev-back{display:none;margin:10px 0 2px 16px;background:#071820;color:#8ED8BF;font:600 14px/1 system-ui,sans-serif;'
  . 'padding:12px 16px;border-radius:8px;text-decoration:none;box-shadow:0 2px 10px rgba(0,0,0,.3)}'
  . '</style>';
$back = htmlspecialchars($BACK[$m]);
$top = '<a id="dev-back" href="' . $back . '">&larr; Back</a>'
  . '<script>(function(){if(window.top===window.self){var b=document.getElementById("dev-back");b.style.display="inline-block";'
  . 'b.addEventListener("click",function(e){if(document.referrer&&document.referrer.indexOf(location.host)>-1&&history.length>1){e.preventDefault();history.back();}});}})();</script>';
$note = '<div class="wrap dev-note">Demonstration model. &copy; Dimensure &ndash; not to be copied or relied on for design or construction.</div>';

$h = str_replace('</head>', $css . '</head>', $h);
$h = preg_replace('#<body([^>]*)>#', '<body$1>' . $top, $h, 1);
$h = str_replace('</main>', $note . '</main>', $h);

header('Content-Type: text/html; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-cache');
echo $h;
