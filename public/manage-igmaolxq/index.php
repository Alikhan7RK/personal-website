<?php
declare(strict_types=1);
require __DIR__ . '/_auth.php';
require_login();

$pdo = db();

// ---- Actions (all POST + CSRF token) ----
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    check_csrf();
    $id = (int)($_POST['id'] ?? 0);
    switch ($_POST['action'] ?? '') {
        case 'project_toggle':
            $pdo->prepare('UPDATE projects SET is_published = 1 - is_published WHERE id = ?')->execute([$id]);
            flash('Project visibility changed.');
            break;
        case 'project_delete':
            $pdo->prepare('DELETE FROM projects WHERE id = ?')->execute([$id]);
            flash('Project deleted.');
            break;
        case 'message_read':
            $pdo->prepare('UPDATE messages SET is_read = 1 - is_read WHERE id = ?')->execute([$id]);
            break;
        case 'message_delete':
            $pdo->prepare('DELETE FROM messages WHERE id = ?')->execute([$id]);
            flash('Message deleted.');
            break;
    }
    $tab = preg_replace('/[^a-z]/', '', (string)($_POST['tab'] ?? 'projects'));
    header('Location: ' . ADMIN_PATH . '/?tab=' . $tab);
    exit;
}

$tab = $_GET['tab'] ?? 'projects';
if (!in_array($tab, ['projects', 'messages', 'stats'], true)) {
    $tab = 'projects';
}

admin_header(ucfirst($tab), $tab);

// ---------------- PROJECTS ----------------
if ($tab === 'projects'):
    $projects = $pdo->query('SELECT p.* FROM projects p ORDER BY p.sort_order, p.id')->fetchAll();
?>
  <div class="head-row">
    <h1>Projects <span class="muted">(<?= count($projects) ?>)</span></h1>
    <a class="btn" href="<?= ADMIN_PATH ?>/project.php">+ New project</a>
  </div>
  <div class="table-wrap">
  <table>
    <thead><tr><th>Order</th><th>Title</th><th>My role</th><th>Tags</th><th>Status</th><th>Updated</th><th></th></tr></thead>
    <tbody>
    <?php foreach ($projects as $p): ?>
      <tr>
        <td><?= (int)$p['sort_order'] ?></td>
        <td><strong><?= e($p['title_en']) ?></strong><br><span class="muted mono"><?= e($p['slug']) ?></span></td>
        <td><?= $p['role_en'] !== null && $p['role_en'] !== '' ? e($p['role_en']) : '<span class="muted">—</span>' ?><?php if (!$p['role_ru'] || !$p['role_kk']): ?><br><span class="muted">RU/KK role missing</span><?php endif; ?></td>
        <td><?php foreach (array_filter(array_map('trim', explode(',', $p['tags']))) as $t): ?><span class="tag"><?= e($t) ?></span><?php endforeach; ?></td>
        <td>
          <form method="post"><?= csrf_field() ?><input type="hidden" name="tab" value="projects"><input type="hidden" name="action" value="project_toggle"><input type="hidden" name="id" value="<?= (int)$p['id'] ?>">
            <button class="pill <?= $p['is_published'] ? 'ok' : 'off' ?>" title="Click to change"><?= $p['is_published'] ? 'Published' : 'Hidden' ?></button>
          </form>
        </td>
        <td class="muted"><?= e(substr($p['updated_at'], 0, 16)) ?></td>
        <td class="actions">
          <a href="<?= ADMIN_PATH ?>/project.php?id=<?= (int)$p['id'] ?>">Edit</a>
          <form method="post" data-confirm="Delete “<?= e($p['title_en']) ?>” ? This cannot be undone."><?= csrf_field() ?><input type="hidden" name="tab" value="projects"><input type="hidden" name="action" value="project_delete"><input type="hidden" name="id" value="<?= (int)$p['id'] ?>"><button class="link danger">Delete</button></form>
        </td>
      </tr>
    <?php endforeach; ?>
    <?php if (!$projects): ?><tr><td colspan="7" class="muted">No projects yet. Add your first one.</td></tr><?php endif; ?>
    </tbody>
  </table>
  </div>

<?php
// ---------------- MESSAGES ----------------
elseif ($tab === 'messages'):
    $messages = $pdo->query('SELECT * FROM messages ORDER BY created_at DESC LIMIT 200')->fetchAll();
?>
  <h1>Messages <span class="muted">(<?= count($messages) ?>)</span></h1>
  <p class="muted">Email notifications: <?= empty(config()['notify_enabled']) ? 'off' : 'on' ?></p>
  <?php if (!$messages): ?><p class="muted">No messages yet.</p><?php endif; ?>
  <?php foreach ($messages as $m): ?>
    <article class="message <?= $m['is_read'] ? '' : 'unread' ?>">
      <header>
        <strong><?= e($m['name']) ?></strong>
        <a href="mailto:<?= e($m['email']) ?>"><?= e($m['email']) ?></a>
        <span class="muted"><?= e($m['created_at']) ?></span>
      </header>
      <p><?= nl2br(e($m['body'])) ?></p>
      <div class="actions">
        <form method="post"><?= csrf_field() ?><input type="hidden" name="tab" value="messages"><input type="hidden" name="action" value="message_read"><input type="hidden" name="id" value="<?= (int)$m['id'] ?>"><button class="link"><?= $m['is_read'] ? 'Mark unread' : 'Mark read' ?></button></form>
        <form method="post" data-confirm="Delete this message?"><?= csrf_field() ?><input type="hidden" name="tab" value="messages"><input type="hidden" name="action" value="message_delete"><input type="hidden" name="id" value="<?= (int)$m['id'] ?>"><button class="link danger">Delete</button></form>
      </div>
    </article>
  <?php endforeach; ?>

<?php
// ---------------- STATS ----------------
else:
    $since = today(-29);   // last 30 days, Almaty dates (computed in PHP, not CURDATE())
    $q = function (string $sql) use ($pdo, $since): array {
        $st = $pdo->prepare($sql);
        $st->execute([$since]);
        return $st->fetchAll();
    };
    $days = $q(
        "SELECT d.day, d.views, COALESCE(u.visitors,0) AS visitors
           FROM (SELECT day, SUM(views) AS views FROM pageviews WHERE day >= ? GROUP BY day) d
      LEFT JOIN daily_uniques u ON u.day = d.day
       ORDER BY d.day DESC"
    );
    $pages = $q("SELECT path, SUM(views) AS v FROM pageviews WHERE day >= ? GROUP BY path ORDER BY v DESC LIMIT 10");
    $refs  = $q("SELECT ref_host, SUM(views) AS v FROM pageviews WHERE day >= ? AND ref_host <> '' GROUP BY ref_host ORDER BY v DESC LIMIT 10");
    $totalViews = array_sum(array_column($days, 'views'));
    $totalVisitors = array_sum(array_column($days, 'visitors'));
    $max = max(1, ...array_map('intval', array_column($days, 'views') ?: [1]));
?>
  <h1>Stats <span class="muted">· last 30 days · no cookies, no IPs stored</span></h1>
  <div class="kpis">
    <div><span class="kpi"><?= $totalViews ?></span><span class="muted">page views</span></div>
    <div><span class="kpi"><?= $totalVisitors ?></span><span class="muted">visitor-days</span></div>
  </div>

  <h2>Views per day</h2>
  <div class="bars">
    <?php foreach (array_reverse($days) as $d): $h = (int)round(((int)$d['views']) / $max * 100); ?>
      <div class="bar" title="<?= e($d['day']) ?>: <?= (int)$d['views'] ?> views, <?= (int)$d['visitors'] ?> visitors"><span class="h<?= $h ?>"></span><small><?= e(substr($d['day'], 8, 2)) ?></small></div>
    <?php endforeach; ?>
    <?php if (!$days): ?><p class="muted">No visits recorded yet.</p><?php endif; ?>
  </div>

  <div class="grid2">
    <section>
      <h2>Top pages</h2>
      <table><tbody>
        <?php foreach ($pages as $r): ?><tr><td class="mono"><?= e($r['path']) ?></td><td class="num"><?= (int)$r['v'] ?></td></tr><?php endforeach; ?>
      </tbody></table>
    </section>
    <section>
      <h2>Where visitors come from</h2>
      <table><tbody>
        <?php foreach ($refs as $r): ?><tr><td class="mono"><?= e($r['ref_host']) ?></td><td class="num"><?= (int)$r['v'] ?></td></tr><?php endforeach; ?>
        <?php if (!$refs): ?><tr><td class="muted">Direct visits only so far.</td></tr><?php endif; ?>
      </tbody></table>
    </section>
  </div>

<?php endif;

admin_footer();
