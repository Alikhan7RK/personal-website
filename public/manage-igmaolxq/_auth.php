<?php
/**
 * Admin session, login check, CSRF tokens and page layout.
 * Blocked from direct web access by .htaccess.
 */
declare(strict_types=1);
require __DIR__ . '/../api/_lib.php';

$https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
      || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

session_name('admin_sid');
session_set_cookie_params([
    'lifetime' => 0,          // until the browser closes
    'path'     => ADMIN_PATH,
    'secure'   => $https,
    'httponly' => true,       // JavaScript can't read the session cookie
    'samesite' => 'Strict',   // not sent with requests from other sites
]);
session_start();

header('X-Robots-Tag: noindex, nofollow');
header('Cache-Control: no-store');

const SESSION_IDLE_LIMIT = 1800; // log out after 30 minutes without activity

function e(?string $s): string
{
    return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
}

function is_logged_in(): bool
{
    if (empty($_SESSION['admin'])) {
        return false;
    }
    if (time() - ($_SESSION['last_seen'] ?? 0) > SESSION_IDLE_LIMIT) {
        $_SESSION = [];
        session_destroy();
        return false;
    }
    $_SESSION['last_seen'] = time();
    return true;
}

function require_login(): void
{
    if (!is_logged_in()) {
        header('Location: ' . ADMIN_PATH . '/login.php');
        exit;
    }
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function csrf_field(): string
{
    return '<input type="hidden" name="csrf" value="' . e(csrf_token()) . '">';
}

function check_csrf(): void
{
    $sent = (string)($_POST['csrf'] ?? '');
    $known = (string)($_SESSION['csrf'] ?? '');
    // Both must be non-empty: otherwise a fresh session (no token yet) would accept a missing token,
    // because hash_equals('', '') is true.
    if ($sent === '' || $known === '' || !hash_equals($known, $sent)) {
        http_response_code(400);
        exit('Invalid form token. Go back, reload the page and try again.');
    }
}

function flash(?string $msg = null): ?string
{
    if ($msg !== null) {
        $_SESSION['flash'] = $msg;
        return null;
    }
    $m = $_SESSION['flash'] ?? null;
    unset($_SESSION['flash']);
    return $m;
}

function admin_header(string $title, string $active = ''): void
{
    $tabs = ['projects' => 'Projects', 'messages' => 'Messages', 'stats' => 'Stats'];
    $unread = (int)db()->query('SELECT COUNT(*) FROM messages WHERE is_read = 0')->fetchColumn();
    ?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title><?= e($title) ?> · Admin</title>
<link rel="icon" href="/icons/icon-192.png" type="image/png">
<link rel="stylesheet" href="<?= ADMIN_PATH ?>/admin.css?v=dev">
<script src="<?= ADMIN_PATH ?>/admin.js?v=dev" defer></script>
</head>
<body>
<header class="topbar">
  <a class="brand" href="<?= ADMIN_PATH ?>/">AR · admin</a>
  <nav>
    <?php foreach ($tabs as $key => $label): ?>
      <a href="<?= ADMIN_PATH ?>/?tab=<?= $key ?>" class="<?= $active === $key ? 'on' : '' ?>"><?= $label ?><?php if ($key === 'messages' && $unread): ?> <span class="badge"><?= $unread ?></span><?php endif; ?></a>
    <?php endforeach; ?>
  </nav>
  <div class="right">
    <a href="/" target="_blank" rel="noopener">View site ↗</a>
    <form method="post" action="<?= ADMIN_PATH ?>/logout.php"><?= csrf_field() ?><button class="link">Log out</button></form>
  </div>
</header>
<main class="wrap">
<?php if ($f = flash()): ?><p class="flash"><?= e($f) ?></p><?php endif; ?>
<?php
}

function admin_footer(): void
{
    echo "</main>\n</body>\n</html>\n";
}
