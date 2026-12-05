<?php
/**
 * Shared helpers for every API endpoint and the admin panel.
 * Blocked from direct web access by .htaccess.
 */
declare(strict_types=1);

/** URL path of the private admin panel (folder public/manage-igmaolxq/). Never link to it from public pages. */
const ADMIN_PATH = '/manage-igmaolxq';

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
        // Show TIMESTAMP columns (created_at, updated_at) in Almaty time. Kazakhstan is UTC+5 all year;
        // a fixed offset works without MySQL's time-zone tables, which shared hosts often lack.
        $pdo->exec("SET time_zone = '+05:00'");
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
    $allowed = [$host, $_SERVER['HTTP_HOST'] ?? ''];
    // Development only: trust localhost when debug is on or the server itself runs on localhost.
    $serverHost = parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST);
    if (!empty(config()['debug']) || in_array($serverHost, ['localhost', '127.0.0.1'], true)) {
        array_push($allowed, 'localhost', '127.0.0.1');
    }
    if ($originHost === null || !in_array($originHost, $allowed, true)) {
        fail('Forbidden', 403);
    }
}

/**
 * Link check for the admin project form: an https:// URL or a path on this site ("/img/x.webp").
 * Rejects http://, other schemes, and "//other-site" or "/\other-site" (browsers treat both as another site).
 */
function is_safe_url(string $u): bool
{
    return (bool)preg_match('~^(https://[^/\\\\\s]+|/(?![/\\\\]))\S*$~', $u);
}

/**
 * Date in Almaty as Y-m-d, computed in PHP (not MySQL CURDATE(), which uses the server's time zone),
 * so stats days change at midnight in Almaty. $offsetDays = -2 gives the day before yesterday.
 */
function today(int $offsetDays = 0): string
{
    $d = new DateTimeImmutable('now', new DateTimeZone('Asia/Almaty'));
    return ($offsetDays ? $d->modify("{$offsetDays} days") : $d)->format('Y-m-d');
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

/*
 * Admin login lockout. Only WRONG passwords are counted, keyed by a hash of the IP address
 * (never the IP itself) in rate_limits, bucket "login".
 * 5 wrong attempts within 15 minutes lock the login for 15 minutes; a correct login clears the counter.
 */
const LOGIN_MAX_FAILS = 5;
const LOGIN_WINDOW    = 900; // seconds (15 minutes)

/** Hash of the visitor's IP with our secret. Not reversible, not stored anywhere else. */
function ip_hash(): string
{
    return hash('sha256', config()['secret'] . '|login|' . ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'));
}

/** Returns the row for this IP if it is still inside its 15-minute window, else null. */
function login_row(): ?array
{
    $st = db()->prepare("SELECT window_start, hits FROM rate_limits WHERE bucket = 'login' AND visitor_hash = ?");
    $st->execute([ip_hash()]);
    $row = $st->fetch();
    $cutoff = (new DateTimeImmutable('now', new DateTimeZone('UTC')))->modify('-' . LOGIN_WINDOW . ' seconds');
    if (!$row || new DateTimeImmutable($row['window_start'], new DateTimeZone('UTC')) < $cutoff) {
        return null;
    }
    return $row;
}

function login_locked(): bool
{
    $row = login_row();
    return $row !== null && (int)$row['hits'] >= LOGIN_MAX_FAILS;
}

/** Record one wrong password. The 5th one restarts the window, so the lock lasts 15 minutes from then. */
function login_failed(): void
{
    $now = (new DateTimeImmutable('now', new DateTimeZone('UTC')))->format('Y-m-d H:i:s');
    $row = login_row();
    $hits = $row ? (int)$row['hits'] + 1 : 1;
    $start = ($row && $hits < LOGIN_MAX_FAILS) ? $row['window_start'] : $now;
    db()->prepare("REPLACE INTO rate_limits (bucket, visitor_hash, window_start, hits) VALUES ('login', ?, ?, ?)")
        ->execute([ip_hash(), $start, $hits]);
}

function login_clear(): void
{
    db()->prepare("DELETE FROM rate_limits WHERE bucket = 'login' AND visitor_hash = ?")->execute([ip_hash()]);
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
