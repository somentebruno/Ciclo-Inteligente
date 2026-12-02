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

    private function twoPlans(User $user): array
    {
        return collect(['SEMA', 'IBGE'])->map(fn ($name) => StudyCycle::create([
            'user_id' => $user->id,
            'course_id' => Course::create(['name' => $name, 'slug' => strtolower($name), 'is_active' => true])->id,
            'name' => "Plano {$name}",
        ]))->all();
    }

    public function test_switching_from_a_plan_page_opens_the_chosen_plan(): void
    {
        $user = User::factory()->create();
        [$sema, $ibge] = $this->twoPlans($user);

        $this->actingAs($user)->from("/planos/{$sema->id}")
            ->post("/planos/{$ibge->id}/ativar", ['open' => true])
            ->assertRedirect("/planos/{$ibge->id}")
            ->assertSessionHas('active_cycle_id', $ibge->id);

        $this->from('/home')->post("/planos/{$sema->id}/ativar")->assertRedirect('/home');
    }

    public function test_opening_a_plan_page_makes_it_the_active_plan(): void
    {
        $user = User::factory()->create();
        [$sema, $ibge] = $this->twoPlans($user);

        $this->actingAs($user)->withSession(['active_cycle_id' => $sema->id])
            ->get("/planos/{$ibge->id}")
            ->assertSessionHas('active_cycle_id', $ibge->id)
            ->assertInertia(fn (Assert $page) => $page->where('currentPlan.id', $ibge->id));
    }
}
