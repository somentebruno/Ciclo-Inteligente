<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\Course;
use App\Models\StudyCycle;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PlanSwitcherTest extends TestCase
{
    use RefreshDatabase;

    public function test_shares_every_plan_with_logo_date_and_archived_flag(): void
    {
        $user = User::factory()->create();
        Announcement::create(['id' => 5, 'title' => 'IBGE', 'image' => 'https://example.com/ibge.png', 'positions' => [], 'search_text' => 'ibge']);
        $linked = Course::create(['name' => 'IBGE', 'slug' => 'ibge', 'announcement_id' => 5, 'is_active' => true]);
        $plain = Course::create(['name' => 'Outro', 'slug' => 'outro', 'is_active' => true]);
        $archived = StudyCycle::create(['user_id' => $user->id, 'course_id' => $linked->id, 'name' => 'Plano IBGE', 'status' => 'archived']);
        $active = StudyCycle::create(['user_id' => $user->id, 'course_id' => $plain->id, 'name' => 'Plano CD']);

        $this->actingAs($user)->get('/announcements')->assertInertia(fn (Assert $page) => $page
            ->where('userPlans', [
                ['id' => $active->id, 'name' => 'Plano CD', 'created_at' => $active->created_at->format('d/m/Y'), 'archived' => false, 'image' => null],
                ['id' => $archived->id, 'name' => 'Plano IBGE', 'created_at' => $archived->created_at->format('d/m/Y'), 'archived' => true, 'image' => 'https://example.com/ibge.png'],
            ]));
    }
}
