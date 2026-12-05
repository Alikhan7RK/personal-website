<?php
declare(strict_types=1);
require __DIR__ . '/_auth.php';

if (is_logged_in()) {
    header('Location: ' . ADMIN_PATH . '/');
    exit;
}

$error = null;
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    check_csrf();
    $cfg = config();

    // 5 wrong passwords in 15 minutes (per IP) → login locked for 15 minutes
    if (login_locked()) {
        $error = 'Too many wrong attempts. Wait 15 minutes and try again.';
    } else {
        $user = (string)($_POST['user'] ?? '');
        $pass = (string)($_POST['password'] ?? '');
        $hash = (string)($cfg['admin_password_hash'] ?? '');

        $ok = $hash !== ''
            && hash_equals((string)$cfg['admin_user'], $user)
            && password_verify($pass, $hash);

        if ($ok) {
            login_clear();
            session_regenerate_id(true);          // new session ID after login (stops session fixation)
            $_SESSION['admin'] = true;
            $_SESSION['last_seen'] = time();
            unset($_SESSION['csrf']);
            header('Location: ' . ADMIN_PATH . '/');
            exit;
        }
        login_failed();
        $error = login_locked()
            ? 'Too many wrong attempts. Wait 15 minutes and try again.'
            : 'Wrong username or password.';   // same message for both, so attackers learn nothing
    }
}
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Private admin panel</title>
<link rel="icon" href="/icons/icon-192.png" type="image/png">
<link rel="stylesheet" href="<?= ADMIN_PATH ?>/admin.css?v=dev">
</head>
<body class="admin-login">
<main class="card">
  <h1>Private admin panel</h1>
  <p class="muted">Private admin panel of alikhan-ryskulov.freedev.app – site owner only.</p>
  <?php if ($error): ?><p class="error" role="alert"><?= e($error) ?></p><?php endif; ?>
  <form method="post" autocomplete="on">
    <?= csrf_field() ?>
    <label for="user">Username</label>
    <input id="user" name="user" required autocomplete="username">
    <label for="password">Password</label>
    <input id="password" name="password" type="password" required autocomplete="current-password">
    <button type="submit">Log in</button>
  </form>
  <p class="muted"><a href="/">← back to the site</a></p>
</main>
</body>
</html>
