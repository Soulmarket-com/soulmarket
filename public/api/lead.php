<?php
declare(strict_types=1);

// Credenciales en directorio private de HestiaCP (no accesible por web)
$private = str_replace('/public_html', '/private', dirname(__DIR__));
$config = require $private . '/odoo.config.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: https://soulmarket.es');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    exit;
}

$body = json_decode(file_get_contents('php://input'), true);
if (!$body) {
    http_response_code(400);
    echo json_encode(['error' => 'invalid_json']);
    exit;
}

$name       = trim((string)($body['name']       ?? ''));
$email      = trim((string)($body['email']      ?? ''));
$phone      = trim((string)($body['phone']      ?? ''));
$message    = trim((string)($body['message']    ?? ''));
$source     = trim((string)($body['source']     ?? ''));
$newsletter = (bool)($body['newsletter'] ?? false);
$privacy    = (bool)($body['privacy'] ?? false);
$lang       = in_array($body['lang'] ?? '', ['es', 'en']) ? $body['lang'] : 'es';

$phone_digits = preg_replace('/[\s\-\.\(\)]/', '', $phone);
$phone_valid  = (bool) preg_match('/^\+?\d{7,15}$/', $phone_digits);

if (!$name || !filter_var($email, FILTER_VALIDATE_EMAIL) || !$phone_valid || !$message) {
    http_response_code(422);
    echo json_encode(['error' => 'missing_fields']);
    exit;
}

if (!$privacy) {
    http_response_code(422);
    echo json_encode(['error' => 'privacy_not_accepted']);
    exit;
}

function odoo_rpc(string $base_url, string $service, string $method, array $args): mixed
{
    $payload = json_encode([
        'jsonrpc' => '2.0',
        'method'  => 'call',
        'id'      => 1,
        'params'  => compact('service', 'method', 'args'),
    ]);
    $ch = curl_init($base_url . '/jsonrpc');
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $payload,
        CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 10,
    ]);
    $res  = curl_exec($ch);
    $err  = curl_error($ch);
    curl_close($ch);
    if ($err || !$res) return null;
    $data = json_decode($res, true);
    return $data['result'] ?? null;
}

$uid = odoo_rpc(
    $config['url'], 'common', 'authenticate',
    [$config['db'], $config['user'], $config['password'], []]
);

if (!$uid) {
    http_response_code(502);
    echo json_encode(['error' => 'crm_unavailable']);
    exit;
}

$lead_name = 'Web soulmarket.es — ' . $name;
if ($source) $lead_name .= ' [' . $source . ']';

$privacy_url = $lang === 'en' ? 'https://soulmarket.es/en/privacy' : 'https://soulmarket.es/privacidad';
$description = $message;
if ($newsletter) $description .= "\n\n[Newsletter: sí]";
$description .= "\n\n---\nAceptó la política de privacidad ($privacy_url) el " . gmdate('c') . '.';

$lead_id = odoo_rpc(
    $config['url'], 'object', 'execute_kw',
    [$config['db'], $uid, $config['password'], 'crm.lead', 'create', [[
        'name'         => $lead_name,
        'partner_name' => $name,
        'email_from'   => $email,
        'phone'        => $phone,
        'description'  => $description,
        'company_id'   => $config['company_id'],
        'team_id'      => 1,
        'user_id'      => false,
    ]]]
);

if (!$lead_id) {
    http_response_code(502);
    echo json_encode(['error' => 'lead_failed']);
    exit;
}

// Avisos best-effort: si fallan, el lead ya está en Odoo y el formulario responde OK igual.
$odoo_link = rtrim($config['public_url'] ?? 'https://erp.soulmarket.es', '/') . '/web#model=crm.lead&id=' . $lead_id . '&view_type=form';

if (!empty($config['notify_email'])) {
    mail(
        $config['notify_email'],
        'Nuevo lead — ' . $name,
        "Nuevo lead recibido en soulmarket.es.\n\n" . $odoo_link,
        'From: hola@soulmarket.es'
    );
}

if (!empty($config['discord_webhook_url'])) {
    $ch = curl_init($config['discord_webhook_url']);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => json_encode(['content' => "🎯 Nuevo lead: **$name** — $odoo_link"]),
        CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 5,
    ]);
    curl_exec($ch);
    curl_close($ch);
}

http_response_code(200);
echo json_encode(['ok' => true]);
