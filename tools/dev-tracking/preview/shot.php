<?php
// TEST preview only: makes a developer-page app screenshot with site and company names replaced,
// from the live original plus a small patch (app-shot-patches.json, same file the site build uses). Cached after the first request.
$i = isset($_GET['i']) ? preg_replace('/[^a-z0-9_-]/', '', $_GET['i']) : '';
$p = json_decode(@file_get_contents(__DIR__ . '/app-shot-patches.json'), true);
if (!$i || !is_array($p) || !isset($p[$i])) { http_response_code(404); exit; }
$out = __DIR__ . '/images/dev/app/' . $i . '.webp';
if (!is_file($out)) {
  $src = '/home1/sufktgte/public_html/dimensure.co.uk/images/' . $p[$i]['src'];
  $im = @imagecreatefromwebp($src);
  $pt = @imagecreatefromstring(base64_decode($p[$i]['png']));
  if (!$im || !$pt) { http_response_code(500); exit; }
  imagecopy($im, $pt, (int)$p[$i]['x'], (int)$p[$i]['y'], 0, 0, imagesx($pt), imagesy($pt));
  @mkdir(dirname($out), 0755, true);
  imagewebp($im, $out, 82);
}
header('Content-Type: image/webp');
header('Cache-Control: no-cache');
readfile($out);
