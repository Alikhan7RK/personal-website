<?php
/**
 * POST /api/contact.php  {"name":"...","email":"...","message":"...","website":""}
 *
 * - validates every field on the server (never trust the browser)
 * - "website" is a hidden honeypot field: real people leave it empty, spam bots fill it in
 * - max 3 messages per visitor per hour
 * - saves to MySQL FIRST; you read messages in the admin panel
 * - then, only if notify_enabled is true in config.php, emails a short notification via SMTP (_notify.php);
 *   a failed email is only logged: the message is already saved and the visitor still sees success
 */
declare(strict_types=1);
require __DIR__ . '/_lib.php';
require __DIR__ . '/_notify.php';

run(function () {
    require_method('POST');
    require_same_origin();
    $b = json_body();

    // Honeypot: pretend success so the bot doesn't retry
    if (trim((string)($b['website'] ?? '')) !== '') {
        json_out(['ok' => true]);
    }

    // Line breaks in the name are turned into spaces (no header injection in the notification email)
    $name    = one_line((string)($b['name'] ?? ''));
    $rawEmail = (string)($b['email'] ?? '');
    // An email with a line break or other control character is rejected, never "fixed"
    $email   = preg_match('/[\x00-\x1F\x7F]/', $rawEmail) ? '' : trim($rawEmail);
    $message = trim((string)($b['message'] ?? ''));

    $errors = [];
    if (mb_strlen($name) < 2 || mb_strlen($name) > 80)              $errors['name'] = 'name_length';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 160) $errors['email'] = 'email_invalid';
    if (mb_strlen($message) < 10 || mb_strlen($message) > 3000)     $errors['message'] = 'message_length';
    if ($errors) {
        json_out(['ok' => false, 'errors' => $errors], 422);
    }

    if (!rate_limit('contact', 3, 3600)) {
        fail('too_many', 429);
    }

    db()->prepare('INSERT INTO messages (name, email, body) VALUES (?, ?, ?)')
        ->execute([$name, $email, $message]);

    notify_new_message($name, $email, $message);   // never throws; off unless notify_enabled

    json_out(['ok' => true], 201);
});
