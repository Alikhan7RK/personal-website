<?php
/**
 * Shared helpers for every API endpoint and the admin panel.
 * Blocked from direct web access by .htaccess.
 */
declare(strict_types=1);

function config(): array
{
    static $cfg = null;
    if ($cfg === null) {
        $file = __DIR__ . '/config.php';
        if (!is_file($file)) {
            http_response_code(500);
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['error' => 'Server not configured: copy api/config.example.php to api/config.php']);
            exit;
        }
        $cfg = require $file;
        if (!empty($cfg['debug'])) {
            ini_set('display_errors', '1');
            error_reporting(E_ALL);
        } else {
            ini_set('display_errors', '0');
        }
    }
    return $cfg;
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $c = config();
        $dsn = "mysql:host={$c['db_host']};dbname={$c['db_name']};charset=utf8mb4";
        $pdo = new PDO($dsn, $c['db_user'], $c['db_pass'], [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,   // real prepared statements → no SQL injection
        ]);
    }
    return $pdo;
}

/** Send a JSON response and stop. */
function json_out($data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $message, int $status = 400): void
{
    json_out(['error' => $message], $status);
}

/** Allow only the given HTTP methods. */
function require_method(string ...$methods): string
{
    $m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    if (!in_array($m, $methods, true)) {
        header('Allow: ' . implode(', ', $methods));
        fail('Method not allowed', 405);
    }
    return $m;
}

/** Read a JSON request body (max 10 KB). */
function json_body(): array
{
    $raw = file_get_contents('php://input', false, null, 0, 10240) ?: '';
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

/**
 * Basic CSRF protection for public POST endpoints:
 * the request must come from a page on our own site.
 */
function require_same_origin(): void
{
    $host = config()['site_host'] ?? ($_SERVER['HTTP_HOST'] ?? '');
    $origin = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
    $originHost = $origin !== '' ? parse_url($origin, PHP_URL_HOST) : null;
    $allowed = [$host, $_SERVER['HTTP_HOST'] ?? '', 'localhost', '127.0.0.1'];
    if ($originHost === null || !in_array($originHost, $allowed, true)) {
        fail('Forbidden', 403);
    }
}

/** Today's date in Almaty, as Y-m-d. */
function today(): string
{
    return (new DateTimeImmutable('now', new DateTimeZone('Asia/Almaty')))->format('Y-m-d');
}

/**
 * Anonymous visitor ID: sha256(secret + today + IP + browser).
 * Changes every day and cannot be reversed to an IP address. We never store the IP itself.
 */
function visitor_hash(): string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    $ua = substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 200);
    return hash('sha256', config()['secret'] . '|' . today() . '|' . $ip . '|' . $ua);
}

/**
 * Fixed-window rate limit. Returns true if the request is allowed.
 * Example: rate_limit('contact', 3, 3600) = max 3 messages per hour per visitor.
 */
function rate_limit(string $bucket, int $max, int $windowSeconds, ?string $who = null): bool
{
    $who = $who ?? visitor_hash();
    $pdo = db();
    $now = new DateTimeImmutable('now', new DateTimeZone('UTC'));

    $st = $pdo->prepare('SELECT window_start, hits FROM rate_limits WHERE bucket = ? AND visitor_hash = ?');
    $st->execute([$bucket, $who]);
    $row = $st->fetch();

    if (!$row || (new DateTimeImmutable($row['window_start'], new DateTimeZone('UTC'))) < $now->modify("-{$windowSeconds} seconds")) {
        $pdo->prepare('REPLACE INTO rate_limits (bucket, visitor_hash, window_start, hits) VALUES (?, ?, ?, 1)')
            ->execute([$bucket, $who, $now->format('Y-m-d H:i:s')]);
        return true;
    }
    if ((int)$row['hits'] >= $max) {
        return false;
    }
    $pdo->prepare('UPDATE rate_limits SET hits = hits + 1 WHERE bucket = ? AND visitor_hash = ?')
        ->execute([$bucket, $who]);
    return true;
}

/** Pick a supported language from ?lang=, default English. */
function lang_param(): string
{
    $l = $_GET['lang'] ?? 'en';
    return in_array($l, ['en', 'ru', 'kk'], true) ? $l : 'en';
}

/** Run an endpoint and turn unexpected errors into a clean JSON 500. */
function run(callable $handler): void
{
    try {
        $handler();
    } catch (Throwable $e) {
        error_log('[api] ' . $e->getMessage());
        $msg = !empty(config()['debug']) ? $e->getMessage() : 'Server error';
        json_out(['error' => $msg], 500);
    }
}
