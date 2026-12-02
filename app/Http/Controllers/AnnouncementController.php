<?php

namespace App\Http\Controllers;

use App\Console\Commands\ImportAnnouncements;
use App\Models\Announcement;
use App\Models\Course;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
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

        $today = today()->toDateString();

        // Open ones, closed ones still in the retention window, and every manual one.
        $query = Announcement::query()->where(fn ($listed) => $listed
            ->where('source', 'manual')
            ->orWhereNull('ends_at')
            ->orWhereDate('ends_at', '>=', today()->subDays(ImportAnnouncements::RETENTION_DAYS)));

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

        // Open ones first (closest deadline first, undated last), then closed
        // ones (most recently closed first).
        $closed = 'case when ends_at is not null and ends_at < ? then 1 else 0 end';
        $announcements = $query
            ->orderByRaw($closed, [$today])
            ->orderByRaw('case when ends_at is null then 1 else 0 end')
            ->orderByRaw('case when ends_at >= ? then ends_at end asc', [$today])
            ->orderBy('ends_at', 'desc')
            ->orderBy('id')
            ->forPage($page, self::PER_PAGE)
            ->get();

        $contents = $this->contents($announcements->pluck('id')->all());

        $announcements = $announcements->map(fn (Announcement $item) => [
            'id' => $item->id,
            'title' => $item->title,
            'uf' => $item->uf,
            'summary' => $item->summary,
            'startsAt' => $item->starts_at?->toDateString(),
            'endsAt' => $item->ends_at?->toDateString(),
            'closed' => $item->ends_at !== null && $item->ends_at->isBefore(today()),
            'positions' => $item->positions,
            'positionsTotal' => $item->positions_total,
            'url' => $item->url,
            'image' => $item->image,
            // Keyed by normalized position name; an object even when empty.
            'contents' => (object) ($contents[$item->id] ?? []),
        ]);

        $updatedAt = Announcement::max('updated_at');

        return Inertia::render('Announcements', [
            'announcements' => $announcements,
            'filters' => ['q' => $q, 'uf' => $uf],
            'pagination' => ['page' => $page, 'lastPage' => $lastPage, 'total' => $total],
            'updatedAt' => $updatedAt ? Carbon::parse($updatedAt)->toDateString() : null,
        ]);
    }

    public function subjects(Course $course): JsonResponse
    {
        // Students' private courses are not part of the catalog.
        abort_if($course->user_id !== null, 404);

        $subjects = $course->subjects()
            ->orderBy('id')
            ->with(['topics' => fn ($query) => $query->orderBy('order')->orderBy('id')])
            ->get()
            ->map(fn ($subject) => ['name' => $subject->name, 'topics' => $subject->topics->pluck('name')]);

        return response()->json($subjects);
    }

    /**
     * Catalog courses linked to these announcements, keyed by announcement id
     * and then by the normalized name of each of the course's cargos.
     *
     * @param  array<int, int>  $announcementIds
     * @return array<int, array<string, array<string, mixed>>>
     */
    private function contents(array $announcementIds): array
    {
        $courses = Course::catalog()
            ->whereIn('announcement_id', $announcementIds)
            ->with('cargos:id,course_id,name')
            ->withCount([
                'subjects',
                'topics',
                'studyCycles as students_count' => fn ($query) => $query->select(DB::raw('count(distinct user_id)')),
            ])
            ->get();

        $contents = [];

        foreach ($courses as $course) {
            foreach ($course->cargos as $cargo) {
                $contents[$course->announcement_id][Announcement::normalize(trim($cargo->name))] = [
                    'courseId' => $course->id,
                    'examBoard' => $course->exam_board,
                    'subjects' => $course->subjects_count,
                    'topics' => $course->topics_count,
                    'students' => $course->students_count,
                ];
            }
        }

        return $contents;
    }
}
