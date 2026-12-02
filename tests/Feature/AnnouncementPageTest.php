<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\Cargo;
use App\Models\Course;
use App\Models\StudyCycle;
use App\Models\Subject;
use App\Models\Topic;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AnnouncementPageTest extends TestCase
{
    use RefreshDatabase;

    private function seedRows(int $count, array $attributes = [], int $from = 1): void
    {
        foreach (range($from, $from + $count - 1) as $id) {
            Announcement::create($attributes + [
                'id' => $id, 'title' => "Edital {$id}", 'uf' => 'MT', 'positions' => [],
                'search_text' => "edital {$id}", 'ends_at' => now()->addDays(10),
            ]);
        }
    }

    private function visit(string $query = '')
    {
        return $this->actingAs(User::factory()->create())->get('/announcements'.$query)->assertOk();
    }

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get('/announcements')->assertRedirect('/login');
    }

    public function test_paginates_and_clamps_the_page(): void
    {
        $this->seedRows(23);

        $this->visit('?page=99')->assertInertia(fn (Assert $page) => $page
            ->component('Announcements')
            ->has('announcements', 3)
            ->where('pagination.page', 3)
            ->where('pagination.total', 23));
        $this->visit('?page=abc')->assertInertia(fn (Assert $page) => $page->where('pagination.page', 1));
    }

    public function test_filters_by_state_over_every_stored_announcement(): void
    {
        $this->seedRows(35);
        $this->seedRows(1, ['uf' => 'DF'], 100);

        $this->visit('?uf=df')->assertInertia(fn (Assert $page) => $page
            ->has('announcements', 1)
            ->where('announcements.0.id', 100));
    }

    public function test_searches_ignoring_accents_and_lists_closed_ones_after_open_ones(): void
    {
        $this->seedRows(1, ['search_text' => 'secretaria de saude medico', 'ends_at' => now()->subDay()], 2);
        $this->seedRows(1, ['search_text' => 'secretaria de saude medico']);
        $this->seedRows(1, ['search_text' => 'secretaria de saude medico', 'ends_at' => now()->subDays(200)], 3);

        $this->visit('?q='.urlencode('Médico SAÚDE'))->assertInertia(fn (Assert $page) => $page
            ->has('announcements', 2)
            ->where('announcements.0.id', 1)
            ->where('announcements.0.closed', false)
            ->where('announcements.1.id', 2)
            ->where('announcements.1.closed', true));
        $this->visit('?q=%25')->assertInertia(fn (Assert $page) => $page->has('announcements', 0));
    }

    public function test_invalid_filters_are_ignored(): void
    {
        $this->seedRows(1);

        foreach (['?q=%20%20&uf=zz', '?q[]=a&uf[]=b'] as $query) {
            $this->visit($query)->assertInertia(fn (Assert $page) => $page
                ->where('filters.q', '')
                ->where('filters.uf', '')
                ->has('announcements', 1));
        }
    }

    private function linkedCourse(array $attributes = []): Course
    {
        $course = Course::create($attributes + [
            'name' => 'Receita', 'slug' => 'receita', 'exam_board' => 'FGV', 'announcement_id' => 1, 'is_active' => true,
        ]);
        Cargo::create(['course_id' => $course->id, 'name' => 'Analista Tributário']);
        $subject = Subject::create(['course_id' => $course->id, 'name' => 'Português', 'slug' => 'portugues']);
        Topic::create(['subject_id' => $subject->id, 'name' => 'Crase', 'order' => 2]);
        Topic::create(['subject_id' => $subject->id, 'name' => 'Concordância', 'order' => 1]);

        return $course;
    }

    public function test_announcements_carry_the_content_linked_to_each_position(): void
    {
        $this->seedRows(1, ['positions' => ['ANALISTA TRIBUTARIO', 'AUDITOR']]);
        $course = $this->linkedCourse();
        foreach (range(1, 2) as $i) {
            StudyCycle::create(['user_id' => User::factory()->create()->id, 'course_id' => $course->id, 'name' => "Plano {$i}"]);
        }
        $this->linkedCourse(['slug' => 'privado', 'user_id' => User::factory()->create()->id]);

        $this->visit()->assertInertia(fn (Assert $page) => $page
            ->where('announcements.0.contents', ['analista tributario' => [
                'courseId' => $course->id, 'examBoard' => 'FGV', 'subjects' => 1, 'topics' => 2, 'students' => 2,
            ]]));
    }

    public function test_lists_subjects_and_topics_of_a_catalog_course(): void
    {
        $course = $this->linkedCourse();
        $user = User::factory()->create();

        $this->actingAs($user)->getJson("/announcements/courses/{$course->id}/subjects")
            ->assertOk()
            ->assertExactJson([['name' => 'Português', 'topics' => ['Concordância', 'Crase']]]);

        $private = $this->linkedCourse(['slug' => 'privado', 'user_id' => $user->id]);
        $this->getJson("/announcements/courses/{$private->id}/subjects")->assertNotFound();
    }
}
