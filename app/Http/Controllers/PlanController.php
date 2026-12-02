<?php

namespace App\Http\Controllers;

use App\Concerns\ResolvesCurrentUser;
use App\Models\Announcement;
use App\Models\Course;
use App\Models\StudyCycle;
use App\Models\StudySession;
use App\Models\Subject;
use App\Models\Topic;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PlanController extends Controller
{
    use ResolvesCurrentUser;

    /** Título do card de catálogo por órgão. */
    private const CATALOG_TITLES = [
        'IBGE' => 'IBGE — Temporário 2026 (Pós-edital)',
    ];

    /**
     * The student's plans, newest first, each with its edital, logo and the
     * same progress/hours/questions/desempenho figures as the plan page.
     * New plans are created from "Provas e Concursos".
     */
    public function index(Request $request): Response
    {
        $user = $this->currentUser($request);
        $activeId = $this->activePlan($request)?->id;

        $plans = $user->studyCycles()
            ->with(['course' => fn ($q) => $q->with('cargos:id,course_id,name,code')])
            ->latest('id')
            ->get(['id', 'name', 'course_id', 'status', 'created_at']);

        $announcements = Announcement::whereIn('id', $plans->pluck('course.announcement_id')->filter())
            ->get(['id', 'title', 'image'])
            ->keyBy('id');

        $myPlans = $plans->map(function (StudyCycle $c) use ($activeId, $announcements) {
            $course = $c->course;
            $announcement = $announcements[$course?->announcement_id] ?? null;
            $stats = $this->planStats($c);

            return [
                'id' => $c->id,
                'name' => $c->name,
                'is_active' => $c->id === $activeId,
                'is_archived' => $c->status === 'archived',
                'edital' => $course?->user_id !== null
                    ? 'Plano personalizado'
                    : ($announcement?->title ?? ($course ? $this->editalLabel($course) : null)),
                'image' => $announcement?->image,
                'cargo_name' => $course?->cargos->first()?->name,
                'created_at' => $c->created_at->format('d/m/Y'),
                ...$stats,
            ];
        });

        return Inertia::render('Planos/Index', ['myPlans' => $myPlans]);
    }

    /**
     * Topics studied over the course's studyable topics, plus the study
     * sessions logged in the plan. Hours and accuracy are null when nothing
     * was logged yet, so the UI can show a dash.
     *
     * @return array{progress: int, study_time: ?string, questions: int, accuracy: ?int}
     */
    private function planStats(StudyCycle $cycle): array
    {
        $studyable = Topic::query()
            ->studyable()
            ->whereHas('subject', fn ($q) => $q->where('course_id', $cycle->course_id));

        $total = (clone $studyable)->count();
        $studied = (clone $studyable)->whereIn('id', $cycle->studiedTopics()->pluck('topics.id'))->count();

        $totals = StudySession::query()
            ->where('study_cycle_id', $cycle->id)
            ->selectRaw('COALESCE(SUM(duration_minutes), 0) as minutes, COALESCE(SUM(questions_total), 0) as qt, COALESCE(SUM(questions_correct), 0) as qc')
            ->first();

        return [
            'progress' => $this->percent($studied, $total),
            'study_time' => $totals->minutes > 0 ? $this->formatHoursMinutes((int) $totals->minutes) : null,
            'questions' => (int) $totals->qt,
            'accuracy' => $totals->qt > 0 ? $this->percent($totals->qc, $totals->qt) : null,
        ];
    }

    /**
     * "Criar novo plano" page: search + personalized
     * plan + catalog of upcoming concursos (empty for now).
     */
    public function create(): Response
    {
        return Inertia::render('Planos/Novo', [
            // Catalog of upcoming concursos, grouped by órgão. Empty for now.
            'upcoming' => [],
        ]);
    }

    /**
     * Create a plan straight from a catalog course ("Provas e Concursos").
     * Only the name is asked for; the study cycle itself is set up later in
     * Planejamento.
     */
    public function store(Request $request): RedirectResponse
    {
        $user = $this->currentUser($request);

        $request->merge(['name' => trim((string) $request->input('name'))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'course_id' => [
                'required',
                'integer',
                Rule::exists('courses', 'id')->whereNull('user_id'),
                Rule::unique('study_cycles', 'course_id')->where('user_id', $user->id),
            ],
        ], [
            'course_id.unique' => 'Você já tem um plano para este cargo.',
        ]);

        $cycle = StudyCycle::create([
            'user_id' => $user->id,
            'course_id' => $data['course_id'],
            'name' => $data['name'],
            'status' => 'active',
        ]);

        $request->session()->put('active_cycle_id', $cycle->id);

        return redirect()->route('planos.show', $cycle)->with('success', 'Plano criado.');
    }

    /**
     * Create a private course + subjects/topics (optionally extracted from an
     * edital PDF) + plan directly from an announcement in "Provas e Concursos".
     */
    public function storeFromAnnouncement(Request $request): RedirectResponse
    {
        $user = $this->currentUser($request);

        $request->merge(['name' => trim((string) $request->input('name'))]);
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'announcement_id' => ['nullable', 'integer', 'exists:announcements,id'],
            'orgao' => ['nullable', 'string', 'max:255'],
            'cargo' => ['nullable', 'string', 'max:255'],
            'subjects' => ['required', 'array', 'min:1'],
            'subjects.*.name' => ['required', 'string', 'max:255'],
            'subjects.*.weight' => ['nullable', 'integer', 'between:1,5'],
            'subjects.*.topics' => ['array'],
            'subjects.*.topics.*' => ['string', 'max:1000'],
        ]);

        $palette = [
            '#fecaca', '#fed7aa', '#fef08a', '#d9f99d', '#bbf7d0',
            '#a7f3d0', '#99f6e4', '#a5f3fc', '#bae6fd', '#bfdbfe',
            '#c7d2fe', '#ddd6fe', '#e9d5ff', '#f5d0fe', '#fbcfe8',
        ];

        $cycle = DB::transaction(function () use ($data, $user, $palette) {
            $courseName = trim((string) ($data['cargo'] ?? '')) ?: $data['name'];
            $baseSlug = Str::slug($courseName) ?: 'plano-edital';
            do {
                $courseSlug = $baseSlug.'-'.Str::lower(Str::random(6));
            } while (Course::where('slug', $courseSlug)->exists());

            $course = Course::create([
                'user_id' => $user->id,
                'announcement_id' => $data['announcement_id'] ?? null,
                'name' => $courseName,
                'orgao' => $data['orgao'] ?? null,
                'slug' => $courseSlug,
                'is_active' => true,
            ]);

            $subjectIndex = 0;
            foreach ($data['subjects'] as $subjectData) {
                $subjectName = trim($subjectData['name']);
                if ($subjectName === '') {
                    continue;
                }

                $subBase = Str::slug($subjectName) ?: 'disciplina';
                $subSlug = $subBase;
                $suffix = 2;
                while (Subject::where('course_id', $course->id)->where('slug', $subSlug)->exists()) {
                    $subSlug = $subBase.'-'.$suffix++;
                }

                $subject = Subject::create([
                    'course_id' => $course->id,
                    'name' => $subjectName,
                    'slug' => $subSlug,
                    'weight' => (int) ($subjectData['weight'] ?? 3),
                    'difficulty' => 3,
                    'color' => $palette[$subjectIndex % count($palette)],
                ]);
                $subjectIndex++;

                $topics = collect($subjectData['topics'] ?? [])
                    ->map(fn ($t) => trim((string) $t))
                    ->filter(fn ($t) => $t !== '')
                    ->values();

                foreach ($topics as $topicIndex => $topicName) {
                    Topic::create([
                        'subject_id' => $subject->id,
                        'parent_id' => null,
                        'name' => $topicName,
                        'order' => $topicIndex,
                        'estimated_minutes' => 30,
                    ]);
                }
            }

            return StudyCycle::create([
                'user_id' => $user->id,
                'course_id' => $course->id,
                'name' => $data['name'],
                'status' => 'active',
            ]);
        });

        $request->session()->put('active_cycle_id', $cycle->id);

        return redirect()->route('planos.show', $cycle)->with('success', 'Plano criado.');
    }

    /**
     * Plan detail: the plan's own card (edital/cargo/disciplinas/tópicos/
     * observações), the study-time/questions/desempenho summary, and a card
     * per subject with topics-studied/total and questions resolved — same
     * "visto" signal as the edital verticalizado checklist and the
     * Disciplinas overview, but scoped to this specific plan rather than
     * whichever one is currently active.
     */
    public function show(Request $request, StudyCycle $cycle): Response
    {
        $user = $this->currentUser($request);

        abort_unless($cycle->user_id === $user->id, 403);

        // Opening a plan makes it the active one, so the sidebar switcher,
        // "Disciplinas" and the other pages all follow the plan on screen.
        $request->session()->put('active_cycle_id', $cycle->id);

        $cycle->loadMissing([
            'course' => fn ($q) => $q->withCount(['subjects', 'topics'])->with('cargos:id,course_id,name,code'),
        ]);

        $course = $cycle->course;

        $subjects = $course->subjects()->orderBy('id')->get(['id', 'name', 'color']);
        $subjectIds = $subjects->pluck('id');

        $studiedTopicIds = $cycle->studiedTopics()->pluck('topics.id')->all();

        $topicsTotalBySubject = Topic::query()
            ->studyable()
            ->whereIn('subject_id', $subjectIds)
            ->groupBy('subject_id')
            ->selectRaw('subject_id, COUNT(*) as total')
            ->pluck('total', 'subject_id');

        $topicsStudiedBySubject = Topic::query()
            ->studyable()
            ->whereIn('subject_id', $subjectIds)
            ->whereIn('id', $studiedTopicIds)
            ->groupBy('subject_id')
            ->selectRaw('subject_id, COUNT(*) as total')
            ->pluck('total', 'subject_id');

        $sessionsBySubject = StudySession::query()
            ->where('study_sessions.study_cycle_id', $cycle->id)
            ->leftJoin('topics', 'study_sessions.topic_id', '=', 'topics.id')
            ->leftJoin('study_cycle_items', 'study_sessions.study_cycle_item_id', '=', 'study_cycle_items.id')
            ->groupByRaw('COALESCE(topics.subject_id, study_cycle_items.subject_id)')
            ->selectRaw('COALESCE(topics.subject_id, study_cycle_items.subject_id) as subject_id')
            ->selectRaw('COALESCE(SUM(study_sessions.questions_total), 0) as questions')
            ->selectRaw('COALESCE(SUM(study_sessions.questions_correct), 0) as correct')
            ->selectRaw('COALESCE(SUM(study_sessions.duration_minutes), 0) as minutes')
            ->get()
            ->keyBy('subject_id');
        $questionsBySubject = $sessionsBySubject->map(fn ($row) => $row->questions);

        // Top-level topics only — the "Editar" popup's flat topics list.
        $topicsBySubject = Topic::query()
            ->whereNull('parent_id')
            ->whereIn('subject_id', $subjectIds)
            ->orderBy('order')
            ->get(['id', 'subject_id', 'name'])
            ->groupBy('subject_id');

        $subjectsPayload = $subjects->map(fn ($s) => [
            'id' => $s->id,
            'name' => $s->name,
            'color' => $s->color ?? '#94a3b8',
            'topics_studied' => (int) ($topicsStudiedBySubject[$s->id] ?? 0),
            'topics_total' => (int) ($topicsTotalBySubject[$s->id] ?? 0),
            'questions_resolved' => (int) ($questionsBySubject[$s->id] ?? 0),
            'progress' => $this->percent($topicsStudiedBySubject[$s->id] ?? 0, $topicsTotalBySubject[$s->id] ?? 0),
            'study_time' => isset($sessionsBySubject[$s->id]) && $sessionsBySubject[$s->id]->minutes > 0
                ? $this->formatHoursMinutes((int) $sessionsBySubject[$s->id]->minutes)
                : null,
            'accuracy' => isset($sessionsBySubject[$s->id]) && $sessionsBySubject[$s->id]->questions > 0
                ? $this->percent($sessionsBySubject[$s->id]->correct, $sessionsBySubject[$s->id]->questions)
                : null,
            'topics' => ($topicsBySubject[$s->id] ?? collect())
                ->map(fn ($t) => ['id' => $t->id, 'name' => $t->name])
                ->values(),
        ])->values();

        $totals = StudySession::query()
            ->where('study_cycle_id', $cycle->id)
            ->selectRaw('COALESCE(SUM(duration_minutes), 0) as minutes, COALESCE(SUM(questions_total), 0) as qt, COALESCE(SUM(questions_correct), 0) as qc')
            ->first();
        $accuracy = $totals->qt > 0 ? (int) round($totals->qc / $totals->qt * 100) : 0;

        $announcement = $course->announcement_id
            ? Announcement::find($course->announcement_id, ['id', 'title', 'image'])
            : null;

        return Inertia::render('Planos/Show', [
            'plan' => [
                'id' => $cycle->id,
                'name' => $cycle->name,
                'observacoes' => $cycle->observacoes,
                'is_archived' => $cycle->status === 'archived',
                'edital' => $this->editalLabel($course),
                'cargo_name' => $course->cargos->first()?->name,
                'subjects_count' => $course->subjects_count,
                'topics_count' => $course->topics_count,
                'created_at' => $cycle->created_at->format('d/m/Y'),
                // The edital's own title and logo when the course is linked to one.
                'orgao' => $announcement?->title ?? $course->orgao,
                'exam_board' => $course->exam_board,
                'image' => $announcement?->image,
                'progress' => $this->percent($topicsStudiedBySubject->sum(), $topicsTotalBySubject->sum()),
            ],
            'stats' => [
                'study_time' => $this->formatHoursMinutes((int) $totals->minutes),
                'questions_total' => (int) $totals->qt,
                'accuracy' => $accuracy,
            ],
            'subjects' => $subjectsPayload,
        ]);
    }

    /**
     * Rename the plan and/or update its free-text notes.
     */
    public function update(Request $request, StudyCycle $cycle): RedirectResponse
    {
        $user = $this->currentUser($request);

        abort_unless($cycle->user_id === $user->id, 403);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'observacoes' => ['nullable', 'string', 'max:2000'],
        ]);

        $cycle->update($data);

        return back()->with('success', 'Plano atualizado.');
    }

    /**
     * Toggle the plan between active and archived. Archived plans stay
     * visible on /planos (tagged "Arquivado") rather than disappearing.
     */
    public function archive(Request $request, StudyCycle $cycle): RedirectResponse
    {
        $user = $this->currentUser($request);

        abort_unless($cycle->user_id === $user->id, 403);

        $archiving = $cycle->status !== 'archived';
        $cycle->update(['status' => $archiving ? 'archived' : 'active']);

        return back()->with('success', $archiving ? 'Plano arquivado.' : 'Plano reativado.');
    }

    /**
     * Add a new subject to the plan's course from the "Nova Disciplina" button.
     */
    public function storeSubject(Request $request, StudyCycle $cycle): RedirectResponse
    {
        $user = $this->currentUser($request);

        abort_unless($cycle->user_id === $user->id, 403);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'color' => ['nullable', 'string', 'max:7'],
        ]);

        Subject::create([
            'course_id' => $cycle->course_id,
            'name' => $data['name'],
            'slug' => $this->uniqueSubjectSlug($cycle->course_id, $data['name']),
            'weight' => 1,
            'difficulty' => 3,
            'color' => $data['color'] ?? null,
        ]);

        return back()->with('success', 'Disciplina criada.');
    }

    /**
     * The label shown for "Editais" on the plan card: the catalog concurso
     * title for a plan built from an edital, or "Personalizado" for a
     * private course the student built from scratch (see Course::scopeCatalog()).
     */
    private function editalLabel(Course $course): string
    {
        if ($course->user_id !== null) {
            return 'Personalizado';
        }

        return self::CATALOG_TITLES[$course->orgao] ?? $course->orgao ?? $course->name;
    }

    private function percent(int|float|string $part, int|float|string $total): int
    {
        return $total > 0 ? (int) round($part / $total * 100) : 0;
    }

    private function formatHoursMinutes(int $minutes): string
    {
        $h = intdiv($minutes, 60);
        $m = $minutes % 60;

        return "{$h}h".str_pad((string) $m, 2, '0', STR_PAD_LEFT).'min';
    }

    /**
     * Unique-ify a subject slug within its course (unique(['course_id','slug'])).
     */
    private function uniqueSubjectSlug(int $courseId, string $name): string
    {
        $base = Str::slug($name) ?: 'disciplina';
        $slug = $base;
        $suffix = 2;

        while (Subject::where('course_id', $courseId)->where('slug', $slug)->exists()) {
            $slug = $base.'-'.$suffix++;
        }

        return $slug;
    }

    /**
     * Make the given plan the one the user is currently viewing.
     */
    /**
     * Set or clear the date of the plan's exam (Home countdown card).
     */
    public function updateExamDate(Request $request, StudyCycle $cycle): RedirectResponse
    {
        abort_unless($cycle->user_id === $this->currentUser($request)->id, 403);

        $data = $request->validate(['exam_date' => ['nullable', 'date_format:Y-m-d']]);

        $cycle->update(['exam_date' => $data['exam_date'] ?? null]);

        return back()->with('success', $cycle->exam_date ? 'Data da prova salva.' : 'Data da prova removida.');
    }

    public function activate(Request $request, StudyCycle $cycle): RedirectResponse
    {
        $user = $this->currentUser($request);

        abort_unless($cycle->user_id === $user->id, 403);

        $request->session()->put('active_cycle_id', $cycle->id);

        // From a plan's own page, staying "back" would keep showing the old plan.
        if ($request->boolean('open')) {
            return redirect()->route('planos.show', $cycle)->with('success', 'Plano ativo atualizado.');
        }

        return back()->with('success', 'Plano ativo atualizado.');
    }

    /**
     * Delete one of the student's plans (study cycle). Cascades to its items,
     * tasks and pivots; study sessions are preserved (FK set to null). This is
     * what frees the cargo so a new plan can be created for it.
     *
     * When the plan was built on a private "plano personalizado" course (never
     * shared with anyone else), delete that Course instead — it cascades down
     * to the cycle anyway, and also cleans up the ad-hoc subjects/topics
     * instead of leaving them orphaned.
     */
    public function destroy(Request $request, StudyCycle $cycle): RedirectResponse
    {
        $user = $this->currentUser($request);

        abort_unless($cycle->user_id === $user->id, 403);

        $cycle->loadMissing('course');

        if ($cycle->course && $cycle->course->user_id === $user->id) {
            $cycle->course->delete();
        } else {
            $cycle->delete();
        }

        return redirect()->route('planos')->with('success', 'Plano apagado.');
    }
}
