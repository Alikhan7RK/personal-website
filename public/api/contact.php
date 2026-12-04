<?php
/**
 * POST /api/contact.php  {"name":"...","email":"...","message":"...","website":""}
 *
 * - validates every field on the server (never trust the browser)
 * - "website" is a hidden honeypot field: real people leave it empty, spam bots fill it in
 * - max 3 messages per visitor per hour
 * - saves to MySQL; you read messages in /admin (InfinityFree's free plan does not send email reliably)
 */
declare(strict_types=1);
require __DIR__ . '/_lib.php';

run(function () {
    require_method('POST');
    require_same_origin();
    $b = json_body();

    // Honeypot: pretend success so the bot doesn't retry
    if (trim((string)($b['website'] ?? '')) !== '') {
        json_out(['ok' => true]);
    }

    $name    = trim((string)($b['name'] ?? ''));
    $email   = trim((string)($b['email'] ?? ''));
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

    json_out(['ok' => true], 201);
});
