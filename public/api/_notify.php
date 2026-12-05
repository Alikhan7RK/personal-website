<?php
/**
 * Email notification for a new contact message, sent through SMTP (Gmail) with PHPMailer.
 * InfinityFree blocks PHP mail(), so SMTP is the only way. Blocked from direct web access by .htaccess.
 *
 * The message is ALWAYS saved to MySQL first; this email is only a heads-up.
 * If sending fails, the error goes to the PHP error log (never secrets) and the visitor still sees success.
 */
declare(strict_types=1);

use PHPMailer\PHPMailer\PHPMailer;

/** True when notifications are switched on in config.php. */
function notify_enabled(): bool
{
    return !empty(config()['notify_enabled']);
}

/** Remove line breaks and other control characters (header injection), collapse spaces. */
function one_line(string $s): string
{
    return trim((string)preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $s));
}

/** Build the plain-text email (does not send). Separate from sending so it can be tested offline. */
function notify_build(array $c, string $name, string $email, string $message, DateTimeInterface $when): PHPMailer
{
    require_once __DIR__ . '/lib/phpmailer/src/Exception.php';
    require_once __DIR__ . '/lib/phpmailer/src/PHPMailer.php';
    require_once __DIR__ . '/lib/phpmailer/src/SMTP.php';

    $mail = new PHPMailer(true);           // true = throw exceptions
    $mail->isSMTP();
    $mail->Host       = (string)($c['smtp_host'] ?? 'smtp.gmail.com');
    $mail->Port       = (int)($c['smtp_port'] ?? 587);
    $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
    $mail->SMTPAuth   = true;
    $mail->Username   = (string)($c['smtp_user'] ?? '');
    $mail->Password   = (string)($c['smtp_pass'] ?? '');
    $mail->Timeout    = 10;                // seconds to connect...
    $mail->getSMTPInstance()->Timelimit = 10;   // ...and per SMTP reply (default would be 300)
    $mail->SMTPDebug  = 0;                 // never print the SMTP dialogue
    $mail->CharSet    = PHPMailer::CHARSET_UTF8;
    $mail->Encoding   = PHPMailer::ENCODING_BASE64;
    $mail->isHTML(false);

    $name = one_line($name);
    $mail->setFrom($mail->Username, one_line((string)($c['mail_from_name'] ?? '')));
    $mail->addAddress((string)($c['notify_to'] ?? ''));
    if (PHPMailer::validateAddress($email)) {
        $mail->addReplyTo($email, $name);
    }

    $mail->Subject = 'New message from ' . mb_substr($name, 0, 60) . ' · portfolio';
    $host = (string)($c['site_host'] ?? 'alikhan-ryskulov.freedev.app');
    $mail->Body =
        "Name:    {$name}\n" .
        "Email:   {$email}\n" .
        'Time:    ' . $when->format('Y-m-d H:i') . " (Asia/Almaty)\n\n" .
        $message . "\n\n" .
        "-- \nRead it in the admin panel: https://{$host}" . ADMIN_PATH . "/?tab=messages\n";
    return $mail;
}

/** Send the notification. Never throws: failures are logged and ignored. */
function notify_new_message(string $name, string $email, string $message): void
{
    if (!notify_enabled()) {
        return;
    }
    $c = config();
    foreach (['smtp_host', 'smtp_user', 'smtp_pass', 'notify_to'] as $key) {
        if (trim((string)($c[$key] ?? '')) === '') {
            error_log("[notify] not sent: config key '{$key}' is empty");
            return;
        }
    }
    try {
        $when = new DateTimeImmutable('now', new DateTimeZone('Asia/Almaty'));
        notify_build($c, $name, $email, $message, $when)->send();
    } catch (Throwable $e) {
        // PHPMailer messages do not contain the password; log nothing else from the config.
        error_log('[notify] send failed: ' . one_line($e->getMessage()));
    }
}
