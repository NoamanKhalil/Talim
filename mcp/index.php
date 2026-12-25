<?php
/**
 * Read-only MCP endpoint for trytalim.com.
 * Tools return facts already published on this site.
 */

declare(strict_types=1);

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$site = 'https://trytalim.com';

$product = [
    'name' => 'Talim',
    'url' => $site . '/',
    'summary' => 'Talim turns a PDF or text file into a question bank. You answer out loud, in your own words.',
    'prototype' => $site . '/app.html',
    'maker' => 'Noaman Khalil',
    'makerUrl' => 'https://noamankhalil.com',
    'source' => 'https://github.com/NoamanKhalil/Talim',
    'pricing' => 'Pricing has not been published on this site.',
];

$pages = [
    ['name' => 'Home', 'url' => $site . '/', 'markdown' => $site . '/index.md'],
    ['name' => 'Prototype', 'url' => $site . '/app.html', 'markdown' => $site . '/app.md'],
    ['name' => 'About', 'url' => $site . '/about/', 'markdown' => $site . '/about/index.md'],
    ['name' => 'Contact', 'url' => $site . '/contact/', 'markdown' => $site . '/contact/index.md'],
    ['name' => 'Privacy', 'url' => $site . '/privacy/', 'markdown' => $site . '/privacy/index.md'],
    ['name' => 'Terms', 'url' => $site . '/terms/', 'markdown' => $site . '/terms/index.md'],
];

$prototype = [
    'url' => $site . '/app.html',
    'version' => '0.4.0',
    'runsLocally' => true,
    'acceptedFiles' => ['PDF', 'TXT'],
    'questionCount' => ['min' => 3, 'max' => 15, 'default' => 8],
    'models' => [
        'embeddings' => 'Xenova/all-MiniLM-L6-v2',
        'questionWriting' => 'onnx-community/Qwen2.5-0.5B-Instruct',
        'speechRecognition' => 'Xenova/whisper-tiny.en',
    ],
    'notes' => [
        'The file, embeddings, and question generation stay in the browser tab.',
        'Scanned or image-only PDF pages are not supported yet.',
        'Password-protected PDFs are rejected.',
    ],
];

$contact = [
    'contactPage' => $site . '/contact/',
    'maker' => 'Noaman Khalil',
    'makerSite' => 'https://noamankhalil.com',
    'makerEmail' => 'hi@noamankhalil.com',
    'github' => 'https://github.com/NoamanKhalil',
    'repository' => 'https://github.com/NoamanKhalil/Talim',
];

$tools = [
    [
        'name' => 'get_product',
        'description' => 'Return the public Talim product summary from this site.',
        'inputSchema' => ['type' => 'object', 'properties' => new stdClass()],
    ],
    [
        'name' => 'list_pages',
        'description' => 'List the public pages on trytalim.com.',
        'inputSchema' => ['type' => 'object', 'properties' => new stdClass()],
    ],
    [
        'name' => 'get_prototype',
        'description' => 'Return facts about the in-browser Talim question-bank prototype.',
        'inputSchema' => ['type' => 'object', 'properties' => new stdClass()],
    ],
    [
        'name' => 'get_contact',
        'description' => 'Return the public contact links already printed on this site.',
        'inputSchema' => ['type' => 'object', 'properties' => new stdClass()],
    ],
];

function json_out($payload, int $code = 200): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function tool_result($data): array
{
    return [
        'content' => [
            [
                'type' => 'text',
                'text' => json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT),
            ],
        ],
        'structuredContent' => $data,
    ];
}

if ($_SERVER['REQUEST_METHOD'] === 'GET' || $_SERVER['REQUEST_METHOD'] === 'HEAD') {
    $card = dirname(__DIR__) . '/.well-known/mcp/server-card.json';
    if (is_readable($card)) {
        header('Content-Type: application/json; charset=utf-8');
        readfile($card);
        exit;
    }
    json_out(['name' => 'com.trytalim/site', 'endpoint' => $site . '/mcp/']);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Use POST with a JSON-RPC body.'], 405);
}

$raw = file_get_contents('php://input');
$request = json_decode($raw ?: 'null', true);
if (!is_array($request) || !isset($request['method'])) {
    json_out(['jsonrpc' => '2.0', 'id' => null, 'error' => ['code' => -32700, 'message' => 'Parse error']], 400);
}

$id = $request['id'] ?? null;
$method = $request['method'];
$params = is_array($request['params'] ?? null) ? $request['params'] : [];

if ($method === 'initialize') {
    json_out([
        'jsonrpc' => '2.0',
        'id' => $id,
        'result' => [
            'protocolVersion' => '2025-06-18',
            'capabilities' => ['tools' => ['listChanged' => false]],
            'serverInfo' => ['name' => 'com.trytalim/site', 'version' => '0.4.0'],
            'instructions' => 'Read-only tools for Talim product facts, public pages, prototype details, and contact links already published on trytalim.com.',
        ],
    ]);
}

if ($method === 'notifications/initialized' || $method === 'ping') {
    if ($id === null) {
        http_response_code(202);
        exit;
    }
    json_out(['jsonrpc' => '2.0', 'id' => $id, 'result' => new stdClass()]);
}

if ($method === 'tools/list') {
    json_out(['jsonrpc' => '2.0', 'id' => $id, 'result' => ['tools' => $tools]]);
}

if ($method === 'tools/call') {
    $name = $params['name'] ?? '';
    $map = [
        'get_product' => $product,
        'list_pages' => $pages,
        'get_prototype' => $prototype,
        'get_contact' => $contact,
    ];
    if (!isset($map[$name])) {
        json_out(['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => -32601, 'message' => 'Unknown tool']]);
    }
    json_out(['jsonrpc' => '2.0', 'id' => $id, 'result' => tool_result($map[$name])]);
}

json_out(['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => -32601, 'message' => 'Method not found']]);
