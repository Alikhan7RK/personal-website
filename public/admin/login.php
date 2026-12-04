<?php
declare(strict_types=1);
require __DIR__ . '/_auth.php';

if (is_logged_in()) {
    header('Location: /admin/');
    exit;
}

$error = null;
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    check_csrf();
    $cfg = config();

    // Max 5 attempts per 15 minutes per visitor → slows down password guessing
    if (!rate_limit('login', 5, 900)) {
        $error = 'Too many attempts. Wait 15 minutes and try again.';
    } else {
        $user = (string)($_POST['user'] ?? '');
        $pass = (string)($_POST['password'] ?? '');
        $hash = (string)($cfg['admin_password_hash'] ?? '');

        $ok = $hash !== ''
            && hash_equals((string)$cfg['admin_user'], $user)
            && password_verify($pass, $hash);

        if ($ok) {
            session_regenerate_id(true);           // new session ID after login (stops session fixation)
            $_SESSION['admin'] = true;
            $_SESSION['last_seen'] = time();
            unset($_SESSION['csrf']);
            header('Location: /admin/');
            exit;
        }
        $error = 'Wrong username or password.';   // same message for both, so attackers learn nothing
    }
}
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Admin login</title>
<link rel="stylesheet" href="/admin/admin.css">
</head>
<body class="admin-login">
<main class="card">
  <h1>Admin</h1>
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
