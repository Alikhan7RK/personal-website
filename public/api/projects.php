<?php
/**
 * GET /api/projects.php?lang=en|ru|kk
 * Public list of published projects, already in the requested language
 * (falls back to English when a translation is empty).
 */
declare(strict_types=1);
require __DIR__ . '/_lib.php';

run(function () {
    require_method('GET');
    $lang = lang_param();

    $rows = db()->query(
        'SELECT p.*
           FROM projects p
          WHERE p.is_published = 1
       ORDER BY p.sort_order, p.id'
    )->fetchAll();

    $pick = function (array $r, string $field) use ($lang): string {
        $v = $r["{$field}_{$lang}"] ?? '';
        return ($v !== null && $v !== '') ? $v : (string)($r["{$field}_en"] ?? '');
    };

    $out = array_map(fn($r) => [
        'slug'     => $r['slug'],
        'title'    => $pick($r, 'title'),
        'summary'  => $pick($r, 'summary'),
        'role'     => $pick($r, 'role'),
        'tags'     => array_values(array_filter(array_map('trim', explode(',', $r['tags'])))),
        'url'      => $r['url'],
        'repo'     => $r['repo_url'],
        'image'    => $r['image_url'],
        'updated'  => $r['updated_at'],
    ], $rows);

    header('Cache-Control: public, max-age=60');
    http_response_code(200);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['lang' => $lang, 'projects' => $out], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
});
