<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * An open concurso imported from PCI Concursos (see announcements:import).
 */
class Announcement extends Model
{
    public $incrementing = false;

    protected $guarded = [];

    protected function casts(): array
    {
        return ['starts_at' => 'date', 'ends_at' => 'date', 'positions' => 'array'];
    }

    public static function normalize(string $text): string
    {
        return Str::lower(Str::ascii($text));
    }
}
