<?php
/**
 * One-time helper: turns your admin password into a secure hash for config.php.
 * Works ONLY while 'setup_enabled' => true in api/config.php.
 * After you copy the hash: set setup_enabled back to false (or delete this folder from the server).
 */
declare(strict_types=1);
require __DIR__ . '/../api/_lib.php';

$cfg = config();
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex');

if (empty($cfg['setup_enabled'])) {
    http_response_code(404);
    echo 'Not found';
    exit;
}

$hash = null;
$error = null;
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    $pw = (string)($_POST['password'] ?? '');
    if (strlen($pw) < 12) {
        $error = 'Use at least 12 characters.';
    } else {
        $hash = password_hash($pw, PASSWORD_DEFAULT);
    }
}
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Create admin password hash</title>
<link rel="stylesheet" href="/manage-igmaolxq/admin.css?v=dev">
</head>
<body class="admin-login">
<main class="card">
  <h1>Admin password hash</h1>
  <p class="muted">Type the password you want for the admin panel. Nothing is saved: copy the result into <code>api/config.php</code> as <code>admin_password_hash</code>.</p>
  <?php if ($error): ?><p class="error"><?= htmlspecialchars($error) ?></p><?php endif; ?>
  <form method="post" autocomplete="off">
    <label for="pw">New password (12+ characters)</label>
    <input id="pw" name="password" type="password" required minlength="12">
    <button type="submit">Create hash</button>
  </form>
  <?php if ($hash): ?>
    <label for="out">Your hash</label>
    <textarea id="out" rows="3" readonly><?= htmlspecialchars($hash) ?></textarea>
    <p class="warn">Now set <code>'setup_enabled' => false</code> in config.php.</p>
  <?php endif; ?>
</main>
</body>
</html>
