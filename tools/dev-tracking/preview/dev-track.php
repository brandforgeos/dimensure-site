<?php
// TEST copy: relays to the Dimensure Test project. Relays developer-page view events (tracked email links) to the Dimensure server. Accepts small JSON posts from this site only.
header('Content-Type: application/json');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit('{}'); }
$raw = file_get_contents('php://input', false, null, 0, 4096);
$d = json_decode($raw, true);
if (!is_array($d)) { http_response_code(400); exit('{}'); }
$origin = isset($_SERVER['HTTP_ORIGIN']) ? $_SERVER['HTTP_ORIGIN'] : '';
$allowed = ['https://dimensure.co.uk', 'https://app-test.dimensure.co.uk'];
if ($origin !== '' && !in_array($origin, $allowed, true)) { http_response_code(403); exit('{}'); }
$d['ua'] = isset($_SERVER['HTTP_USER_AGENT']) ? substr($_SERVER['HTTP_USER_AGENT'], 0, 400) : '';
$d['pack'] = 'developers';
$ch = curl_init('https://fywbmalzezepmlryndqd.supabase.co/functions/v1/sample-track');
curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode($d), CURLOPT_RETURNTRANSFER => true,
  CURLOPT_HTTPHEADER => ['Content-Type: application/json'], CURLOPT_TIMEOUT => 6, CURLOPT_CONNECTTIMEOUT => 4]);
curl_exec($ch);
curl_close($ch);
echo '{"ok":true}';
