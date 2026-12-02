<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\Course;
use App\Models\StudyCycle;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ExamCountdownTest extends TestCase
{
    use RefreshDatabase;

    private function plan(User $user, array $course = []): StudyCycle
    {
        $course = Course::create($course + ['name' => 'C', 'slug' => 'c-'.uniqid(), 'is_active' => true]);

        return StudyCycle::create(['user_id' => $user->id, 'course_id' => $course->id, 'name' => 'Plano SEMA']);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_saves_and_clears_the_exam_date_of_own_plans_only(): void
    {
        $user = User::factory()->create();
        $plan = $this->plan($user);

        $this->actingAs($user)->patch("/planos/{$plan->id}/prova", ['exam_date' => '2026-12-13'])->assertRedirect();
        $this->assertSame('2026-12-13', $plan->fresh()->exam_date->toDateString());

        $this->patch("/planos/{$plan->id}/prova", ['exam_date' => null])->assertRedirect();
        $this->assertNull($plan->fresh()->exam_date);

        $this->patch("/planos/{$plan->id}/prova", ['exam_date' => 'amanhã'])->assertSessionHasErrors('exam_date');

        $other = $this->plan(User::factory()->create());
        $this->patch("/planos/{$other->id}/prova", ['exam_date' => '2026-12-13'])->assertForbidden();
    }

    public function test_home_counts_the_days_left_for_the_active_plan(): void
    {
        Carbon::setTestNow('2026-12-02 22:00:00');
        $user = User::factory()->create();
        Announcement::create(['id' => 9, 'title' => 'SEMA MT', 'positions' => [], 'search_text' => 'sema']);
        $plan = $this->plan($user, ['announcement_id' => 9]);
        $plan->update(['exam_date' => '2026-12-13']);

        $this->actingAs($user)->get('/home')->assertInertia(fn (Assert $page) => $page
            ->where('exam', ['plan_id' => $plan->id, 'title' => 'SEMA MT', 'date' => '2026-12-13', 'days_left' => 11]));
    }

    public function test_home_has_no_countdown_without_a_plan(): void
    {
        $this->actingAs(User::factory()->create())->get('/home')
            ->assertInertia(fn (Assert $page) => $page->where('exam', null));
    }
}
