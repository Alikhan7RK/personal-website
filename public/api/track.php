<?php
/**
 * POST /api/track.php  {"path":"/projects.html","ref":"https://t.me/..."}
 *
 * Privacy-friendly page view counter:
 *  - no cookies, no localStorage, no fingerprinting
 *  - we store only: date, page path, the referring site's domain, and a daily count
 *  - unique visitors use a hash with a salt that changes every day, deleted after 2 days
 *  - the browser script skips tracking when "Do Not Track" or "Global Privacy Control" is on
 */
declare(strict_types=1);
require __DIR__ . '/_lib.php';

run(function () {
    require_method('POST');
    require_same_origin();

    // Ignore obvious bots
    $ua = strtolower($_SERVER['HTTP_USER_AGENT'] ?? '');
    if ($ua === '' || preg_match('/bot|crawl|spider|slurp|headless|lighthouse|preview/', $ua)) {
        http_response_code(204);
        return;
    }

    // sendBeacon sends text/plain, so read the raw body
    $b = json_decode(file_get_contents('php://input', false, null, 0, 2048) ?: '', true) ?: [];

    $path = (string)($b['path'] ?? '/');
    $path = '/' . ltrim(substr(parse_url($path, PHP_URL_PATH) ?: '/', 0, 180), '/');   // drop query strings

    $refHost = '';
    if (!empty($b['ref'])) {
        $h = parse_url((string)$b['ref'], PHP_URL_HOST);
        $self = config()['site_host'] ?? '';
        if ($h && $h !== $self) {
            $refHost = substr(preg_replace('/^www\./', '', strtolower($h)), 0, 180);
        }
    }

    if (!rate_limit('track', 120, 600)) {
        http_response_code(204);
        return;
    }

    $pdo = db();
    $day = today();
    $pdo->prepare('INSERT INTO pageviews (day, path, ref_host, views) VALUES (?, ?, ?, 1) ON DUPLICATE KEY UPDATE views = views + 1')
        ->execute([$day, $path, $refHost]);

    $ins = $pdo->prepare('INSERT IGNORE INTO daily_visitors (day, visitor_hash) VALUES (?, ?)');
    $ins->execute([$day, visitor_hash()]);
    if ($ins->rowCount() === 1) {
        $pdo->prepare('INSERT INTO daily_uniques (day, visitors) VALUES (?, 1) ON DUPLICATE KEY UPDATE visitors = visitors + 1')
            ->execute([$day]);
    }

    // Privacy: visitor hashes are kept for 2 days at most (Almaty dates). Both deletes run on every tracked
    // visit. rate_limits also holds daily visitor hashes (track, contact) and salted IP hashes (login);
    // every rate-limit window is 1 hour or shorter, so rows older than 1 day are never needed. The table is tiny.
    $pdo->prepare('DELETE FROM daily_visitors WHERE day < ?')->execute([today(-2)]);
    $old = (new DateTimeImmutable('-1 day', new DateTimeZone('UTC')))->format('Y-m-d H:i:s');
    $pdo->prepare('DELETE FROM rate_limits WHERE window_start < ?')->execute([$old]);

    http_response_code(204);
});
