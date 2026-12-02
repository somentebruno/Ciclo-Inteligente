<?php

namespace Tests\Feature;

use App\Models\Announcement;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;
use Tests\TestCase;

class ImportAnnouncementsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Sleep::fake();
    }

    private function rpc(array $data)
    {
        return Http::response(['result' => ['content' => [['type' => 'text', 'text' => json_encode(['data' => $data])]]]]);
    }

    private function item(array $positions): array
    {
        return [
            'id' => 7, 'titulo' => 'Secretaria de Saúde', 'uf' => 'DF', 'cargos' => $positions,
            'cargos_total' => 40, 'datas' => ['fim' => now()->addDays(5)->toDateString()],
        ];
    }

    private function expiredRow(): void
    {
        Announcement::create([
            'id' => 1, 'title' => 'Velho', 'ends_at' => now()->subDay(), 'positions' => [], 'search_text' => 'velho',
        ]);
    }

    public function test_merges_the_same_announcement_found_by_different_queries(): void
    {
        Http::fake(fn ($r) => $this->rpc(match ($r['params']['name']) {
            'listar_concursos' => [$this->item(['MOTORISTA'])],
            'buscar_por_cargo' => [$this->item(['MÉDICO'])],
            default => [],
        }));

        $this->artisan('announcements:import')->assertSuccessful();

        $this->assertSame(1, Announcement::count());
        $announcement = Announcement::first();
        $this->assertSame(['MOTORISTA', 'MÉDICO'], $announcement->positions);
        $this->assertSame(40, $announcement->positions_total);
        $this->assertStringContainsString('medico', $announcement->search_text);
        Http::assertSent(fn ($r) => $r['params']['name'] === 'buscar_por_cidade'
            && $r['params']['arguments'] === ['uf' => 'df', 'cidade' => 'Brasília']);
    }

    public function test_fetches_every_position_by_title_when_the_list_is_cut_short(): void
    {
        $full = array_map(fn ($i) => "CARGO {$i}", range(1, 40));

        Http::fake(fn ($r) => $this->rpc(match (true) {
            $r['params']['name'] === 'listar_concursos' => [$this->item(['CARGO 1'])],
            ($r['params']['arguments']['termo'] ?? '') === 'Secretaria de Saúde' => [$this->item($full)],
            default => [],
        }));

        $this->artisan('announcements:import')->assertSuccessful();

        $this->assertSame($full, Announcement::first()->positions);
        $this->assertStringContainsString('cargo 40', Announcement::first()->search_text);
    }

    public function test_a_failing_query_does_not_stop_the_import_and_expired_rows_are_removed(): void
    {
        $this->expiredRow();
        Http::fake(fn ($r) => $r['params']['name'] === 'listar_concursos'
            ? $this->rpc([$this->item([])])
            : Http::response('', 500));

        $this->artisan('announcements:import')->assertSuccessful();

        $this->assertSame([7], Announcement::pluck('id')->all());
    }

    public function test_fails_and_keeps_data_when_pci_is_down(): void
    {
        $this->expiredRow();
        Http::fake(['*' => Http::response('', 500)]);

        $this->artisan('announcements:import')->assertFailed();

        $this->assertSame(1, Announcement::count());
    }
}
