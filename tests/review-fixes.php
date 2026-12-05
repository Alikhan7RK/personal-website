<?php
/**
 * Checks for the accepted review findings (docs/review-findings.md): F-01, F-04, F-08, F-09, F-10.
 * Run from the repository root while the local server runs (see tests/README.md):
 *   C:\xampp\php\php.exe tests/review-fixes.php
 * Uses the local database through public/api/_lib.php (and therefore the local config.php).
 * Never prints the private admin path or any secret.
 */
declare(strict_types=1);

require __DIR__ . '/../public/api/_lib.php';

$base = getenv('BASE_URL') ?: 'http://localhost:8000';
$failed = 0;
function check(string $id, bool $ok, string $actual): void
{
    global $failed;
    if (!$ok) {
        $failed++;
    }
    echo str_pad($id, 6), $ok ? 'PASS' : 'FAIL', ' :: ', $actual, "\n";
}

/** POST to the local server; returns the HTTP status code. */
function post(string $url, array $headers, string $body): int
{
    $ctx = stream_context_create(['http' => [
        'method' => 'POST',
        'header' => implode("\r\n", $headers),
        'content' => $body,
        'ignore_errors' => true,
        'timeout' => 10,
    ]]);
    @file_get_contents($url, false, $ctx);
    $line = $http_response_header[0] ?? 'HTTP/1.1 000';
    return (int)explode(' ', $line)[1];
}

$pdo = db();
$ua = 'User-Agent: Mozilla/5.0 (Windows NT 10.0) review-fixes-test';
$site = 'alikhan-ryskulov.freedev.app';   // the live domain (the local config may use localhost)

// F-01: the MySQL session shows TIMESTAMP columns in Almaty time (UTC+5).
$r = $pdo->query('SELECT @@session.time_zone AS tz, TIMESTAMPDIFF(MINUTE, UTC_TIMESTAMP(), NOW()) AS diff')->fetch();
$last = $pdo->query('SELECT created_at FROM messages ORDER BY id DESC LIMIT 1')->fetchColumn();
check('F-01', $r['tz'] === '+05:00' && (int)$r['diff'] === 300,
    "session time_zone={$r['tz']}, NOW() - UTC = {$r['diff']} min; newest message created_at=" . ($last ?: 'none'));

// F-04: one tracked visit deletes visitor hashes older than allowed, every time (not 1 % of visits).
$old = (new DateTimeImmutable('-3 days', new DateTimeZone('UTC')))->format('Y-m-d H:i:s');
$tag = hash('sha256', 'review-fixes-test' . random_int(0, PHP_INT_MAX));
$pdo->prepare("REPLACE INTO rate_limits (bucket, visitor_hash, window_start, hits) VALUES ('track', ?, ?, 1), ('contact', ?, ?, 1)")
    ->execute([$tag, $old, $tag, $old]);
$pdo->prepare('INSERT IGNORE INTO daily_visitors (day, visitor_hash) VALUES (?, ?)')->execute([today(-5), $tag]);
$status = post("$base/api/track.php", ["Origin: $base", $ua, 'Content-Type: text/plain'], '{"path":"/review-fixes-test","ref":""}');
$left = $pdo->prepare('SELECT (SELECT COUNT(*) FROM rate_limits WHERE visitor_hash = ?) + (SELECT COUNT(*) FROM daily_visitors WHERE visitor_hash = ?)');
$left->execute([$tag, $tag]);
$n = (int)$left->fetchColumn();
check('F-04', $status === 204 && $n === 0,
    "inserted 2 rate_limits rows (3 days old) + 1 daily_visitors row (5 days old); after one tracked visit ($status) rows left: $n");

// F-08: with production settings (debug off) and the live host name, Origin http://localhost is refused.
// The local config.php may have debug on, so the real _lib.php is copied to a temporary folder next to a
// production-like test config and a probe that only calls require_same_origin(), served on a spare port.
$tmp = sys_get_temp_dir() . '/review-fixes-' . bin2hex(random_bytes(4));
mkdir($tmp);
copy(__DIR__ . '/../public/api/_lib.php', "$tmp/_lib.php");
file_put_contents("$tmp/config.php", "<?php return ['site_host' => " . var_export($site, true) . ", 'debug' => false, 'secret' => 'test'];");
file_put_contents("$tmp/probe.php", "<?php require __DIR__ . '/_lib.php'; require_same_origin(); echo 'ok';");
$port = 8790;
$srv = proc_open([PHP_BINARY, '-S', "127.0.0.1:$port", '-t', $tmp], [['pipe', 'r'], ['file', "$tmp/log.txt", 'a'], ['file', "$tmp/log.txt", 'a']], $pipes);
usleep(700000);
$probe = "http://127.0.0.1:$port/probe.php";
$res = [
    'live host, Origin http://localhost' => post($probe, ["Host: $site", 'Origin: http://localhost'], ''),
    'live host, Origin https://<live domain>' => post($probe, ["Host: $site", "Origin: https://$site"], ''),
    'local host, Origin http://localhost' => post($probe, ['Host: localhost', 'Origin: http://localhost'], ''),
];
proc_terminate($srv);
proc_close($srv);
array_map('unlink', glob("$tmp/*"));
rmdir($tmp);
check('F-08', array_values($res) === [403, 200, 200],
    implode('; ', array_map(fn ($k, $v) => "$k → $v", array_keys($res), $res)) . ' (debug off)');

// F-09: admin URL rule.
$cases = [
    'https://github.com/Alikhan7RK/BISproject' => true, '/img/avatar-hero.webp' => true,
    '//other-site.example/x' => false, '/\\other-site.example' => false, 'http://example.com' => false,
    'javascript:alert(1)' => false, 'https://' => false,
];
$wrong = [];
foreach ($cases as $u => $want) {
    if (is_safe_url($u) !== $want) {
        $wrong[] = $u;
    }
}
check('F-09', !$wrong, count($cases) . ' URLs checked with is_safe_url(); wrong: ' . ($wrong ? implode(', ', $wrong) : 'none'));

// F-10: admin pages declare the site favicon (no /favicon.ico 404).
$dir = __DIR__ . '/../public' . ADMIN_PATH;
$withIcon = array_filter(['_auth.php', 'login.php'], fn ($f) => str_contains((string)file_get_contents("$dir/$f"), '<link rel="icon" href="/icons/icon-192.png"'));
$iconOk = is_file(__DIR__ . '/../public/icons/icon-192.png');
check('F-10', count($withIcon) === 2 && $iconOk, count($withIcon) . '/2 admin layouts link /icons/icon-192.png; file exists: ' . ($iconOk ? 'yes' : 'no'));

// Clean up the test rows (today's local unique-visitor count keeps the +1 of this script).
$pdo->prepare("DELETE FROM pageviews WHERE path = '/review-fixes-test'")->execute();
$pdo->prepare('DELETE FROM rate_limits WHERE visitor_hash = ?')->execute([$tag]);
$pdo->prepare('DELETE FROM daily_visitors WHERE visitor_hash = ?')->execute([$tag]);
exit($failed ? 1 : 0);
