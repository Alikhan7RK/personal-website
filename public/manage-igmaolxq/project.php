<?php
/**
 * Create or edit a project. project.php (new) or project.php?id=3 (edit)
 */
declare(strict_types=1);
require __DIR__ . '/_auth.php';
require_login();

$pdo = db();
$id = (int)($_GET['id'] ?? $_POST['id'] ?? 0);

$fields = ['slug', 'title_en', 'title_ru', 'title_kk', 'summary_en', 'summary_ru', 'summary_kk',
           'role_en', 'role_ru', 'role_kk',
           'tags', 'url', 'repo_url', 'image_url', 'sort_order', 'is_published'];

$p = array_fill_keys($fields, '');
$p['sort_order'] = 100;
$p['is_published'] = 1;

if ($id) {
    $st = $pdo->prepare('SELECT * FROM projects WHERE id = ?');
    $st->execute([$id]);
    $found = $st->fetch();
    if (!$found) {
        http_response_code(404);
        exit('Project not found');
    }
    $p = $found;
}

$errors = [];
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST') {
    check_csrf();
    foreach ($fields as $f) {
        $p[$f] = trim((string)($_POST[$f] ?? ''));
    }
    $p['is_published'] = isset($_POST['is_published']) ? 1 : 0;
    $p['sort_order'] = (int)$p['sort_order'];
    // tidy tags: "angular , Django REST,," → "angular,Django REST"
    $p['tags'] = implode(',', array_unique(array_filter(array_map('trim', explode(',', $p['tags'])))));

    // ---- validation ----
    if (!preg_match('/^[a-z0-9-]{2,60}$/', $p['slug'])) {
        $errors['slug'] = 'Use 2–60 lowercase letters, numbers or dashes, e.g. "cinetrack".';
    }
    if ($p['title_en'] === '' || mb_strlen($p['title_en']) > 120) {
        $errors['title_en'] = 'English title is required (max 120 characters).';
    }
    foreach (['role_en', 'role_ru', 'role_kk'] as $r) {
        if (mb_strlen($p[$r]) > 300) {
            $errors[$r] = 'Max 300 characters.';
        }
    }
    foreach (['url', 'repo_url', 'image_url'] as $u) {
        if ($p[$u] !== '' && !is_safe_url($p[$u])) {
            $errors[$u] = 'Must start with https:// (or a single / for a file on this site).';
        }
    }
    if ($p['repo_url'] !== '' && !isset($errors['repo_url']) && !str_starts_with($p['repo_url'], 'https://github.com/')) {
        $errors['repo_url'] = 'GitHub link must start with https://github.com/.';
    }
    if (!$errors) {
        $st = $pdo->prepare('SELECT id FROM projects WHERE slug = ? AND id <> ?');
        $st->execute([$p['slug'], $id]);
        if ($st->fetch()) {
            $errors['slug'] = 'Another project already uses this slug.';
        }
    }

    if (!$errors) {
        $values = [];
        foreach ($fields as $f) {
            $v = $p[$f];
            $values[$f] = ($v === '' && !in_array($f, ['slug', 'title_en', 'tags'], true)) ? null : $v;
        }
        if ($id) {
            $set = implode(', ', array_map(fn($f) => "$f = :$f", $fields));
            $values['id'] = $id;
            $pdo->prepare("UPDATE projects SET $set WHERE id = :id")->execute($values);
            flash('Saved “' . $p['title_en'] . '”.');
        } else {
            $cols = implode(', ', $fields);
            $ph = implode(', ', array_map(fn($f) => ":$f", $fields));
            $pdo->prepare("INSERT INTO projects ($cols) VALUES ($ph)")->execute($values);
            flash('Created “' . $p['title_en'] . '”.');
        }
        header('Location: ' . ADMIN_PATH . '/?tab=projects');
        exit;
    }
}

function field_error(array $errors, string $f): string
{
    return isset($errors[$f]) ? '<p class="error">' . e($errors[$f]) . '</p>' : '';
}

admin_header($id ? 'Edit project' : 'New project', 'projects');
?>
  <p><a href="<?= ADMIN_PATH ?>/?tab=projects">← All projects</a></p>
  <h1><?= $id ? 'Edit: ' . e($p['title_en']) : 'New project' ?></h1>
  <?php if ($errors): ?><p class="error" role="alert">Please fix the highlighted fields.</p><?php endif; ?>

  <form method="post" class="form">
    <?= csrf_field() ?>
    <input type="hidden" name="id" value="<?= (int)$id ?>">

    <div class="row">
      <div><label for="slug">Slug (URL name)</label><input id="slug" name="slug" value="<?= e($p['slug']) ?>" required pattern="[a-z0-9-]{2,60}"><?= field_error($errors, 'slug') ?></div>
      <div><label for="sort_order">Order (lower = first)</label><input id="sort_order" name="sort_order" type="number" value="<?= (int)$p['sort_order'] ?>"></div>
    </div>

    <fieldset>
      <legend>Title</legend>
      <div class="row3">
        <div><label for="title_en">English *</label><input id="title_en" name="title_en" value="<?= e($p['title_en']) ?>" required maxlength="120"><?= field_error($errors, 'title_en') ?></div>
        <div><label for="title_ru">Русский</label><input id="title_ru" name="title_ru" value="<?= e($p['title_ru']) ?>" maxlength="120"></div>
        <div><label for="title_kk">Қазақша</label><input id="title_kk" name="title_kk" value="<?= e($p['title_kk']) ?>" maxlength="120"></div>
      </div>
    </fieldset>

    <fieldset>
      <legend>Short description</legend>
      <label for="summary_en">English</label><textarea id="summary_en" name="summary_en" rows="3"><?= e($p['summary_en']) ?></textarea>
      <label for="summary_ru">Русский</label><textarea id="summary_ru" name="summary_ru" rows="3"><?= e($p['summary_ru']) ?></textarea>
      <label for="summary_kk">Қазақша</label><textarea id="summary_kk" name="summary_kk" rows="3"><?= e($p['summary_kk']) ?></textarea>
      <p class="muted">Empty translations fall back to English on the site.</p>
    </fieldset>

    <fieldset>
      <legend>My role</legend>
      <div class="row3">
        <div><label for="role_en">English</label><input id="role_en" name="role_en" value="<?= e($p['role_en']) ?>" maxlength="300"><?= field_error($errors, 'role_en') ?></div>
        <div><label for="role_ru">Русский</label><input id="role_ru" name="role_ru" value="<?= e($p['role_ru']) ?>" maxlength="300"><?= field_error($errors, 'role_ru') ?></div>
        <div><label for="role_kk">Қазақша</label><input id="role_kk" name="role_kk" value="<?= e($p['role_kk']) ?>" maxlength="300"><?= field_error($errors, 'role_kk') ?></div>
      </div>
    </fieldset>

    <label for="tags">Tags (comma-separated)</label>
    <input id="tags" name="tags" value="<?= e($p['tags']) ?>" placeholder="Angular, Django REST, Security">

    <div class="row3">
      <div><label for="url">Live demo URL</label><input id="url" name="url" value="<?= e($p['url']) ?>" placeholder="https://…"><?= field_error($errors, 'url') ?></div>
      <div><label for="repo_url">GitHub URL</label><input id="repo_url" name="repo_url" value="<?= e($p['repo_url']) ?>" placeholder="https://github.com/Alikhan7RK/…"><?= field_error($errors, 'repo_url') ?></div>
      <div><label for="image_url">Image URL</label><input id="image_url" name="image_url" value="<?= e($p['image_url']) ?>" placeholder="/assets/img/…"><?= field_error($errors, 'image_url') ?></div>
    </div>

    <label class="check"><input type="checkbox" name="is_published" value="1" <?= $p['is_published'] ? 'checked' : '' ?>> Published (visible on the site)</label>

    <div class="buttons"><button type="submit" class="btn">Save</button><a href="<?= ADMIN_PATH ?>/?tab=projects">Cancel</a></div>
  </form>
<?php admin_footer();
