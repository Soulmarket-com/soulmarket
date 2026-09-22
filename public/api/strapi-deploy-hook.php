<?php
declare(strict_types=1);

// Recibe el webhook de Strapi (entry.publish / entry.unpublish en blog o
// portfolio) y dispara el workflow de deploy en GitHub Actions.
$private = str_replace('/public_html', '/private', dirname(__DIR__));
$config = require $private . '/strapi-deploy-hook.config.php';

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit;
}

$secret = $_SERVER['HTTP_X_WEBHOOK_SECRET'] ?? '';
if (!hash_equals($config['webhook_secret'], $secret)) {
    http_response_code(401);
    exit;
}

// Debounce: una publicación en lote en Strapi (varias entradas seleccionadas y
// publicadas a la vez) emite un evento entry.publish por entrada, y cada uno
// llegaba aquí y disparaba su propio workflow_dispatch — 182 disparos en 2
// minutos el 7 de septiembre de 2026 al publicar un lote de borradores. Con
// un lock de unos segundos, solo el primer evento de la ráfaga dispara el
// deploy; el resto se descarta sin llamar a la API de GitHub.
$debounceSeconds = 30;
$lockFile = $private . '/deploy-hook.lock';
$lock = fopen($lockFile, 'c+');
flock($lock, LOCK_EX);
$lastDispatch = (int) fread($lock, 32);
$now = time();
if ($now - $lastDispatch < $debounceSeconds) {
    flock($lock, LOCK_UN);
    fclose($lock);
    http_response_code(200);
    echo json_encode(['ok' => true, 'debounced' => true]);
    exit;
}
ftruncate($lock, 0);
rewind($lock);
fwrite($lock, (string) $now);
flock($lock, LOCK_UN);
fclose($lock);

$ch = curl_init('https://api.github.com/repos/Soulmarket-com/soulmarket/actions/workflows/deploy.yml/dispatches');
curl_setopt_array($ch, [
    CURLOPT_POST           => true,
    CURLOPT_POSTFIELDS     => json_encode(['ref' => 'main']),
    CURLOPT_HTTPHEADER     => [
        'Authorization: Bearer ' . $config['github_token'],
        'Accept: application/vnd.github+json',
        'X-GitHub-Api-Version: 2022-11-28',
        'User-Agent: soulmarket-strapi-webhook',
        'Content-Type: application/json',
    ],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => 10,
]);
$res = curl_exec($ch);
$status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

$ok = $status >= 200 && $status < 300;
http_response_code($ok ? 200 : 502);
echo json_encode(['ok' => $ok, 'github_status' => $status]);
