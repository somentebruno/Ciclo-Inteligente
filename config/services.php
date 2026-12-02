<?php

return [

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],


    'pci' => [
        'url' => env('PCI_MCP_URL', 'https://mcp.pciconcursos.com.br/mcp'),
        // Editais added by hand, merged into the list by announcements:import.
        'manual_file' => env('PCI_MANUAL_FILE', database_path('data/manual-announcements.json')),
    ],

];
