<?php
/**
 * Copy this file to config.php (same folder) and fill in your values.
 * config.php is in .gitignore: it must NEVER be committed to GitHub.
 * Upload it to the server once by FTP (htdocs/api/config.php). The deploy workflow does not touch it.
 */
return [
    // InfinityFree → Control panel → MySQL Databases
    'db_host' => 'sqlXXX.infinityfree.com',
    'db_name' => 'if0_XXXXXXXX_site',
    'db_user' => 'if0_XXXXXXXX',
    'db_pass' => 'your-mysql-password',

    // A long random string (at least 32 characters). Used to hash visitor identities.
    // Generate one: https://www.random.org/strings/ or `php -r "echo bin2hex(random_bytes(32));"`
    'secret' => 'CHANGE-ME-to-a-long-random-string',

    // Admin login. Create the hash with /setup/hash.php (then set setup_enabled to false).
    'admin_user' => 'alikhan',
    'admin_password_hash' => '',

    // Turn on ONLY while you create the password hash, then switch it back to false.
    'setup_enabled' => false,

    // Your site's address, used to block requests coming from other websites.
    'site_host' => 'alikhan-ryskulov.freedev.app',

    // Email notification for each new contact message (Gmail SMTP via PHPMailer, STARTTLS on port 587).
    // smtp_pass is a Gmail APP PASSWORD (Google account → Security → 2-Step Verification → App passwords),
    // not your normal password. Messages are always saved in MySQL; the email is only a heads-up.
    'smtp_host'      => 'smtp.gmail.com',
    'smtp_port'      => 587,
    'smtp_user'      => '',   // the Gmail address that sends (also the From address)
    'smtp_pass'      => '',   // its 16-character app password
    'mail_from_name' => 'alikhan-ryskulov.freedev.app',
    'notify_to'      => '',   // where notifications go
    'notify_enabled' => false,

    // Show detailed PHP errors (true only on your own computer).
    'debug' => false,
];
