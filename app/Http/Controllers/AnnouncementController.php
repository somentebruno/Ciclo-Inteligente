<?php

namespace App\Http\Controllers;

use App\Models\Announcement;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AnnouncementController extends Controller
{
    private const PER_PAGE = 10;

    private const UFS = [
        'ac', 'al', 'am', 'ap', 'ba', 'ce', 'df', 'es', 'go', 'ma', 'mg', 'ms', 'mt', 'pa',
        'pb', 'pe', 'pi', 'pr', 'rj', 'rn', 'ro', 'rr', 'rs', 'sc', 'se', 'sp', 'to',
    ];

    public function index(Request $request): Response
    {
        // Query values may arrive as arrays, so anything that is not a string is ignored.
        $q = $request->query('q');
        $q = is_string($q) ? Str::limit(trim($q), 100, '') : '';

        $uf = $request->query('uf');
        $uf = is_string($uf) && in_array(strtolower($uf), self::UFS, true) ? strtolower($uf) : '';

        $query = Announcement::query()
            ->where(fn ($open) => $open->whereNull('ends_at')->orWhereDate('ends_at', '>=', today()));

        if ($uf !== '') {
            $query->where('uf', strtoupper($uf));
        }

        // Every word must appear. "!" escapes the LIKE wildcards on both SQLite and Postgres.
        foreach (preg_split('/\s+/', Announcement::normalize($q), -1, PREG_SPLIT_NO_EMPTY) as $word) {
            $word = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], $word);
            $query->whereRaw("search_text like ? escape '!'", ["%{$word}%"]);
        }

        $total = (clone $query)->count();
        $lastPage = max(1, (int) ceil($total / self::PER_PAGE));
        $page = min($lastPage, max(1, (int) $request->query('page', 1)));

        // Closest deadline first, undated ones last.
        $announcements = $query->orderByRaw('ends_at is null')->orderBy('ends_at')->orderBy('id')
            ->forPage($page, self::PER_PAGE)
            ->get()
            ->map(fn (Announcement $item) => [
                'id' => $item->id,
                'title' => $item->title,
                'uf' => $item->uf,
                'summary' => $item->summary,
                'startsAt' => $item->starts_at?->toDateString(),
                'endsAt' => $item->ends_at?->toDateString(),
                'positions' => $item->positions,
                'positionsTotal' => $item->positions_total,
                'url' => $item->url,
                'image' => $item->image,
            ]);

        $updatedAt = Announcement::max('updated_at');

        return Inertia::render('Announcements', [
            'announcements' => $announcements,
            'filters' => ['q' => $q, 'uf' => $uf],
            'pagination' => ['page' => $page, 'lastPage' => $lastPage, 'total' => $total],
            'updatedAt' => $updatedAt ? Carbon::parse($updatedAt)->toDateString() : null,
        ]);
    }
}
