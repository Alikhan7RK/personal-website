# 04b · Email notifications (Prompt 4b)

- **Date and time:** 2026-12-04, 23:05 (Asia/Almaty, UTC+5)
- **Tool:** Claude Code (VS Code extension)
- **Model:** Claude Opus 5.5 (`claude-opus-5-5`)
- **Mode:** Auto
- **Code commit:** `feat: email notifications for contact messages`

## Prompt

```
Prompt 4b: email notifications for contact messages. Follow AGENTS.md (Back end rules).

InfinityFree blocks PHP mail(), so send through Gmail SMTP with PHPMailer:
1. Vendor PHPMailer (latest 6.x: src/PHPMailer.php, src/SMTP.php, src/Exception.php + LICENSE) into
   public/api/lib/phpmailer/ (no Composer at runtime). Block direct web access to public/api/lib/ in
   .htaccess. Update AGENTS.md: the only libraries are three.js (front end) and PHPMailer (back end).
   Add PHPMailer (version, LGPL-2.1, location) to README "Credits".
2. In config.example.php add (empty values): smtp_host 'smtp.gmail.com', smtp_port 587 (STARTTLS),
   smtp_user, smtp_pass, mail_from_name 'alikhan-ryskulov.wuaze.com', notify_to, notify_enabled false.
   Add the same keys to my local public/api/config.php with EMPTY values and notify_enabled false.
   Never ask me for the passwords or emails and never write them anywhere else.
3. In contact.php: save the message to MySQL FIRST (as now). Then, only if notify_enabled is true, send
   one plain-text email to notify_to: From = smtp_user, Reply-To = the visitor's email (validated),
   subject "New message from <name> · portfolio" (name stripped of line breaks, max 60 chars), body =
   name, email, time (Asia/Almaty), message, and a link to /admin/?tab=messages. Timeout 10 s.
   If sending fails, the visitor still gets the normal success message, the failure is written to the
   PHP error log only (no secrets), and the message stays in the database. No HTML email.
4. In /admin → Messages show a small note "Email notifications: on/off" (no addresses shown).
5. Tests: php -l; with notify_enabled false nothing is sent and everything works as before; with a
   fake SMTP host the message is still saved and the visitor sees success; header injection in name/email
   (\r\n) is rejected or stripped. Tell me exactly which 5 values I must fill in config.php myself, then
   I will send a real test message.

AI log: create docs/ai-log/04b-email-notify.md with title "04b · Email notifications (Prompt 4b)",
date and time (Asia/Almaty, UTC+5), tool and exact model, mode (Auto), this prompt word for word in a
code block, your full response and the files changed.
When everything passes, confirm config.php is not staged, commit
"feat: email notifications for contact messages" and push.
```

## Response

### 1. PHPMailer vendored
- **PHPMailer 6.12.0** (the latest 6.x tag; 7.x exists but the prompt asked for 6.x), downloaded from the
  official tag `v6.12.0` on GitHub, unmodified: `public/api/lib/phpmailer/src/{PHPMailer,SMTP,Exception}.php`
  + `LICENSE` (LGPL-2.1). Loaded with `require_once` only when an email is actually built (no Composer).
- Web access blocked twice: a `RewriteRule ^api/lib(/|$) - [F,L]` in the root `.htaccess` and
  `public/api/lib/.htaccess` with `Require all denied` (in case mod_rewrite is off). The root FilesMatch
  now blocks every `_*.php` file (so the new `_notify.php` is covered next to `_lib.php` and `_auth.php`).
- AGENTS.md: the only libraries are three.js (front end) and PHPMailer (back end); layout and back-end
  rules updated. README "Credits": PHPMailer 6.12.0, LGPL-2.1, location, source.

### 2. Config
- `config.example.php`: `smtp_host` 'smtp.gmail.com', `smtp_port` 587, `smtp_user` '', `smtp_pass` '',
  `mail_from_name` 'alikhan-ryskulov.wuaze.com', `notify_to` '', `notify_enabled` false, with comments
  (smtp_pass is a Gmail **app password**).
- Local `public/api/config.php` (git-ignored): the same keys, empty values, `notify_enabled` false.

### 3. Sending (`public/api/_notify.php`, `public/api/contact.php`)
- `contact.php` saves to MySQL first, then calls `notify_new_message()`, which never throws.
- Only if `notify_enabled` is true (and smtp_host/user/pass and notify_to are not empty, otherwise one log
  line naming the empty key). SMTP with STARTTLS on 587, auth, UTF-8, base64, plain text only.
- From = `smtp_user` (name `mail_from_name`), To = `notify_to`, Reply-To = visitor email (already validated,
  checked again with `PHPMailer::validateAddress`).
- Subject `New message from <name> · portfolio`, name with control characters turned into spaces, max 60
  characters. Body: name, email, time `Y-m-d H:i (Asia/Almaty)`, message, link
  `https://<site_host>/admin/?tab=messages`.
- Timeout 10 s: `Timeout = 10` (connect) **and** `SMTP::Timelimit = 10` (each server reply; PHPMailer's
  default is 300 s). Without the second one, a server that accepts the connection but never answers held
  the request for 21 s in testing.
- Failure → `error_log('[notify] send failed: …')` with PHPMailer's message only (no password, no
  addresses), visitor still gets `201 {"ok":true}`, message stays in the database.
- Header injection: line breaks/control characters in the **name** are replaced with spaces before
  validation and saving; an **email** containing any control character is rejected (`email_invalid`).

### 4. Admin
`/admin/?tab=messages` shows "Email notifications: on/off" under the heading (no addresses).

### 5. Tests (local, XAMPP PHP 8, test server on :8001 with its own error log)

| Test | Result |
|---|---|
| `php -l` on every changed/new PHP file, `npm run check:php` (whole `public/`) | PASS |
| notify off: valid message → 201, saved, nothing in the error log | PASS |
| fake SMTP 127.0.0.1:1 (refused) → 201 in 2.1 s, saved, one `[notify] send failed` log line | PASS |
| fake SMTP 10.255.255.1:587 (no answer) → 201 in 10.07 s, saved, logged | PASS (21 s before the Timelimit fix) |
| fake password `FAKEPASS-…` appears in the log | no → PASS |
| name `Eve\r\nBcc: evil@…` → 201, saved as `Eve Bcc: evil@…`; built email has no `Bcc:` header, one-line subject cut at 60 chars | PASS |
| email `d@example.com\r\nBcc: …` and `d@example.com\r\n` → 422 `email_invalid` | PASS |
| built email: `Content-Type: text/plain; charset=utf-8`, Kazakh letters kept, Almaty time, admin link | PASS |
| config restored (empty values, notify off) → message saved, no log line | PASS |
| `/admin/?tab=messages` shows "Email notifications: off" | PASS |
| `/api/lib/…` blocked by `.htaccess` | not testable locally (`php -S` ignores `.htaccess`); the files only define classes and print nothing |

The fake-SMTP tests temporarily changed the local `config.php` (fake host/user/password, notify on); it was
restored from a backup right after and the test rows and rate-limit counters were deleted.

### The values you fill in yourself (local `config.php` and the server's `htdocs/api/config.php`)
The prompt asked for 5. In fact only **4** need your input, because 3 of the 7 keys are already filled.
1. `smtp_user`: the Gmail address that sends the email
2. `smtp_pass`: a Gmail **app password** for that account (Google Account → Security → 2-Step Verification →
   App passwords; 16 characters; not your normal password)
3. `notify_to`: the address that receives notifications (can be the same Gmail)
4. `notify_enabled`: `true`

Already filled, leave as is: `smtp_host` 'smtp.gmail.com', `smtp_port` 587, `mail_from_name`
'alikhan-ryskulov.wuaze.com'. The server's `config.php` does not have these keys yet, so add all 7 there.

On InfinityFree, upload the updated `config.php` by FTP yourself (CI never touches it). Then send a real
message through the contact form. If no email arrives, check the PHP error log for `[notify]`.

## Files changed
- `public/api/lib/phpmailer/src/PHPMailer.php`, `SMTP.php`, `Exception.php`, `public/api/lib/phpmailer/LICENSE`: new (PHPMailer 6.12.0)
- `public/api/lib/.htaccess`: new, deny all
- `public/api/_notify.php`: new, builds and sends the notification
- `public/api/contact.php`: name cleanup, control-character email rejection, notify after saving
- `public/api/config.example.php`: SMTP / notify keys
- `public/admin/index.php`: "Email notifications: on/off" note
- `public/.htaccess`: block `/api/lib/`, block all `_*.php`
- `AGENTS.md`, `README.md`: libraries, layout, back-end rule, credits
- `docs/ai-log/04b-email-notify.md`: this log
- Not committed: `public/api/config.php` (local, git-ignored; new keys with empty values)
