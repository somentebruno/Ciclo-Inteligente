<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\Cargo;
use App\Models\Course;
use App\Models\StudyCycle;
use App\Models\StudySession;
use App\Models\StudyTask;
use App\Models\Subject;
use App\Models\Topic;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PlanTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->actingAs($this->user);
    }

    private function makeCycle(?User $owner = null): StudyCycle
    {
        $owner ??= $this->user;
        $course = Course::create(['name' => 'C', 'slug' => 'c-'.uniqid(), 'is_active' => true]);

        return StudyCycle::create([
            'user_id' => $owner->id,
            'course_id' => $course->id,
            'name' => 'Plano — Agente',
            'weekly_tasks' => 7,
            'status' => 'active',
        ]);
    }

    public function test_plans_index_lists_each_plan_with_its_progress_and_stats(): void
    {
        Announcement::create(['id' => 4, 'title' => 'Instituto Brasileiro de Geografia e Estatística', 'image' => 'https://example.com/ibge.png', 'positions' => [], 'search_text' => 'ibge']);
        $course = Course::create(['name' => 'Concurso X', 'orgao' => 'IBGE', 'slug' => 'x', 'announcement_id' => 4, 'is_active' => true]);
        $subject = Subject::create(['course_id' => $course->id, 'name' => 'Port', 'slug' => 'port']);
        $topics = collect(['Crase', 'Regência', 'Concordância', 'Pontuação'])
            ->map(fn ($name, $i) => Topic::create(['subject_id' => $subject->id, 'name' => $name, 'order' => $i]));
        Cargo::create(['course_id' => $course->id, 'name' => 'Agente', 'code' => 'ACA']);
        $plan = StudyCycle::create(['user_id' => $this->user->id, 'course_id' => $course->id, 'name' => 'Plano IBGE']);
        $plan->studiedTopics()->attach($topics[0]->id);
        StudySession::create([
            'user_id' => $this->user->id, 'study_cycle_id' => $plan->id, 'topic_id' => $topics[1]->id,
            'studied_at' => now(), 'duration_minutes' => 574, 'questions_total' => 174, 'questions_correct' => 110,
        ]);
        $custom = Course::create(['name' => 'Meu', 'slug' => 'meu', 'user_id' => $this->user->id, 'is_active' => true]);
        StudyCycle::create(['user_id' => $this->user->id, 'course_id' => $custom->id, 'name' => 'Pessoal', 'status' => 'archived']);

        $this->get('/planos')->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('Planos/Index')
            ->has('myPlans', 2)
            ->where('myPlans.0.name', 'Pessoal')
            ->where('myPlans.0.edital', 'Plano personalizado')
            ->where('myPlans.0.is_archived', true)
            ->where('myPlans.0.study_time', null)
            ->where('myPlans.0.accuracy', null)
            ->where('myPlans.1.edital', 'Instituto Brasileiro de Geografia e Estatística')
            ->where('myPlans.1.image', 'https://example.com/ibge.png')
            ->where('myPlans.1.cargo_name', 'Agente')
            ->where('myPlans.1.progress', 25)
            ->where('myPlans.1.study_time', '9h34min')
            ->where('myPlans.1.questions', 174)
            ->where('myPlans.1.accuracy', 63));
    }

    public function test_create_plan_page_renders(): void
    {
        $this->get('/planos/novo')->assertOk()->assertInertia(
            fn (Assert $page) => $page->component('Planos/Novo')->has('upcoming', 0)
        );
    }

    public function test_index_exposes_the_current_plan(): void
    {
        // No plan yet.
        $this->get('/planos')->assertInertia(
            fn (Assert $page) => $page->where('currentPlan', null)
        );

        $cycle = $this->makeCycle();

        $this->get('/planos')->assertInertia(
            fn (Assert $page) => $page
                ->where('currentPlan.id', $cycle->id)
                ->where('currentPlan.name', 'Plano — Agente')
        );
    }

    public function test_destroy_deletes_the_plan_and_its_tasks(): void
    {
        $cycle = $this->makeCycle();
        $subject = Subject::create(['course_id' => $cycle->course_id, 'name' => 'Port', 'slug' => 'p']);
        StudyTask::create([
            'user_id' => $this->user->id,
            'study_cycle_id' => $cycle->id,
            'subject_id' => $subject->id,
            'title' => 'Aula',
            'type' => 'theory',
            'format' => 'pdf',
            'planned_minutes' => 90,
            'scheduled_for' => now()->toDateString(),
            'position' => 0,
            'status' => 'pending',
        ]);

        $this->delete("/planos/{$cycle->id}")->assertRedirect();

        $this->assertDatabaseMissing('study_cycles', ['id' => $cycle->id]);
        $this->assertDatabaseMissing('study_tasks', ['study_cycle_id' => $cycle->id]);
    }

    public function test_cannot_delete_another_users_plan(): void
    {
        $cycle = $this->makeCycle(User::factory()->create());

        $this->delete("/planos/{$cycle->id}")->assertForbidden();

        $this->assertDatabaseHas('study_cycles', ['id' => $cycle->id]);
    }

    public function test_index_lists_all_user_plans_with_the_active_one_flagged(): void
    {
        $a = $this->makeCycle(); // older
        $b = $this->makeCycle(); // newer -> active by default (latest)

        $this->get('/planos')->assertInertia(
            fn (Assert $page) => $page
                ->has('myPlans', 2)
                ->where('currentPlan.id', $b->id)
                // newest first
                ->where('myPlans.0.id', $b->id)
                ->where('myPlans.0.is_active', true)
                ->where('myPlans.1.id', $a->id)
                ->where('myPlans.1.is_active', false)
        );
    }

    public function test_activate_switches_the_active_plan(): void
    {
        $a = $this->makeCycle();
        $b = $this->makeCycle(); // default active (latest)

        $this->post("/planos/{$a->id}/ativar")->assertRedirect();

        $this->get('/planos')->assertInertia(
            fn (Assert $page) => $page->where('currentPlan.id', $a->id)
        );
    }

    public function test_cannot_activate_another_users_plan(): void
    {
        $cycle = $this->makeCycle(User::factory()->create());

        $this->post("/planos/{$cycle->id}/ativar")->assertForbidden();
    }
}
