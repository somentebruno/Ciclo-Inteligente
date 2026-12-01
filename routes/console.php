<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('app:setup-vercel', 'Setup application for Vercel deployment')
    ->call('migrate', ['--force' => true])
    ->then(function () {
        $this->info('✅ Vercel setup completed!');
    });
