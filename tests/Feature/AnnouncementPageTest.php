<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AnnouncementPageTest extends TestCase
{
    use RefreshDatabase;

    private function fakePci(int $count): void
    {
        $data = array_map(fn ($i) => ['id' => $i, 'titulo' => "Edital {$i}", 'uf' => 'MT'], range(1, $count));

        Http::fake(['*' => Http::response([
            'result' => ['content' => [['type' => 'text', 'text' => json_encode(['data' => $data])]]],
        ])]);
    }

    private function visit(string $query = '')
    {
        return $this->actingAs(User::factory()->create())->get('/announcements'.$query)->assertOk();
    }

    public function test_guest_is_redirected_to_login(): void
    {
        $this->get('/announcements')->assertRedirect('/login');
    }

    public function test_paginates_ten_per_page(): void
    {
        $this->fakePci(23);

        $this->visit('?page=3')->assertInertia(fn (Assert $page) => $page
            ->component('Announcements')
            ->has('announcements', 3)
            ->where('pagination.lastPage', 3)
            ->where('pagination.total', 23)
            ->where('unavailable', false));
    }

    public function test_out_of_range_page_falls_back_to_a_valid_one(): void
    {
        $this->fakePci(23);

        $this->visit('?page=99')->assertInertia(fn (Assert $page) => $page->where('pagination.page', 3));
        $this->visit('?page=abc')->assertInertia(fn (Assert $page) => $page->where('pagination.page', 1));
    }

    public function test_invalid_filters_are_ignored(): void
    {
        $this->fakePci(1);

        foreach (['?q=%20%20&uf=zz', '?q[]=a&uf[]=b'] as $query) {
            $this->visit($query)->assertInertia(fn (Assert $page) => $page
                ->where('filters.q', '')
                ->where('filters.uf', ''));
        }

        Http::assertSent(fn ($r) => $r['params']['name'] === 'listar_concursos');
        Http::assertNotSent(fn ($r) => $r['params']['name'] === 'pesquisar_concursos');
    }

    public function test_warns_when_the_list_without_term_is_partial(): void
    {
        $data = [['id' => 1, 'titulo' => 'X', 'uf' => 'MT']];
        $meta = ['total_encontrado' => 457, 'link_lista' => 'https://example.com/todos'];

        Http::fake(['*' => Http::response([
            'result' => ['content' => [['type' => 'text', 'text' => json_encode(['meta' => $meta, 'data' => $data])]]],
        ])]);

        $this->visit('?uf=sp')->assertInertia(fn (Assert $page) => $page
            ->where('coverage.shown', 1)
            ->where('coverage.total', 457)
            ->where('coverage.url', 'https://example.com/todos'));

        $this->visit('?q=inss')->assertInertia(fn (Assert $page) => $page->where('coverage', null));
    }

    public function test_shows_notice_when_pci_is_unavailable(): void
    {
        Http::fake(['*' => Http::response('', 500)]);

        $this->visit()->assertInertia(fn (Assert $page) => $page
            ->where('unavailable', true)
            ->has('announcements', 0));
    }
}
