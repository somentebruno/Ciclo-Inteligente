<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\Course;
use App\Models\StudyCycle;
use App\Models\StudySession;
use App\Models\Subject;
use App\Models\Topic;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PlanFromAnnouncementTest extends TestCase
{
    use RefreshDatabase;

    private function catalogCourse(array $attributes = []): Course
    {
        return Course::create($attributes + [
            'name' => 'Receita', 'orgao' => 'Receita Federal', 'slug' => 'receita-'.uniqid(), 'exam_board' => 'FGV', 'is_active' => true,
        ]);
    }

    public function test_creates_the_plan_and_makes_it_active(): void
    {
        $user = User::factory()->create();
        $course = $this->catalogCourse();

        $response = $this->actingAs($user)->post('/planos', ['course_id' => $course->id, 'name' => '  Plano RFB ']);

        $cycle = StudyCycle::sole();
        $response->assertRedirect("/planos/{$cycle->id}")->assertSessionHas('active_cycle_id', $cycle->id);
        $this->assertSame([$user->id, $course->id, 'Plano RFB', 'active'], [$cycle->user_id, $cycle->course_id, $cycle->name, $cycle->status]);
    }

    public function test_rejects_a_second_plan_for_the_same_course_and_private_courses(): void
    {
        $user = User::factory()->create();
        $course = $this->catalogCourse();
        StudyCycle::create(['user_id' => $user->id, 'course_id' => $course->id, 'name' => 'Primeiro']);
        $private = $this->catalogCourse(['user_id' => User::factory()->create()->id]);

        $this->actingAs($user)->post('/planos', ['course_id' => $course->id, 'name' => 'Outro'])->assertSessionHasErrors('course_id');
        $this->post('/planos', ['course_id' => $private->id, 'name' => 'Outro'])->assertSessionHasErrors('course_id');
        $this->post('/planos', ['course_id' => $course->id, 'name' => ' '])->assertSessionHasErrors('name');

        $this->assertSame(1, StudyCycle::count());
    }

    public function test_plan_page_shows_progress_hours_and_accuracy_per_subject(): void
    {
        $user = User::factory()->create();
        Announcement::create(['id' => 9, 'title' => 'Receita Federal', 'image' => 'https://example.com/rf.png', 'positions' => [], 'search_text' => 'rf']);
        $course = $this->catalogCourse(['announcement_id' => 9]);
        $subject = Subject::create(['course_id' => $course->id, 'name' => 'Português', 'slug' => 'pt']);
        $topics = collect(['Crase', 'Concordância', 'Regência', 'Pontuação'])
            ->map(fn ($name, $i) => Topic::create(['subject_id' => $subject->id, 'name' => $name, 'order' => $i]));
        $cycle = StudyCycle::create(['user_id' => $user->id, 'course_id' => $course->id, 'name' => 'Plano RFB']);
        $cycle->studiedTopics()->attach($topics[0]->id);
        StudySession::create([
            'user_id' => $user->id, 'study_cycle_id' => $cycle->id, 'topic_id' => $topics[1]->id,
            'studied_at' => now(), 'duration_minutes' => 90, 'questions_total' => 10, 'questions_correct' => 7,
        ]);

        $this->actingAs($user)->get("/planos/{$cycle->id}")->assertOk()->assertInertia(fn (Assert $page) => $page
            ->where('plan.image', 'https://example.com/rf.png')
            ->where('plan.orgao', 'Receita Federal')
            ->where('plan.progress', 25)
            ->where('subjects.0.progress', 25)
            ->where('subjects.0.study_time', '1h30min')
            ->where('subjects.0.accuracy', 70));
    }
}
