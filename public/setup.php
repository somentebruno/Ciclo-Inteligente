<?php

// Quick setup endpoint for Vercel
// Access via: https://ciclo-inteligente.vercel.app/setup.php?key=your_app_key

if ($_GET['key'] ?? null !== hash('sha256', env('APP_KEY'))) {
    http_response_code(403);
    die('Forbidden');
}

require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(\Illuminate\Contracts\Console\Kernel::class);

echo "🚀 Running migrations...\n";
$status = $kernel->call('migrate', ['--force' => true]);

if ($status === 0) {
    echo "✅ Migrations completed successfully!\n";
} else {
    echo "❌ Migrations failed with status: $status\n";
}
