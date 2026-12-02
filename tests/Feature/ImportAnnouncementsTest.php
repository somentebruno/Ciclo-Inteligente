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

    private string $manualFile;

    protected function setUp(): void
    {
        parent::setUp();
        Sleep::fake();
        $this->manualFile = tempnam(sys_get_temp_dir(), 'manual');
        file_put_contents($this->manualFile, '[]');
        config(['services.pci.manual_file' => $this->manualFile]);
    }

    protected function tearDown(): void
    {
        @unlink($this->manualFile);
        parent::tearDown();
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

    private function expiredRow(int $id = 1, int $daysAgo = 200): void
    {
        Announcement::create([
            'id' => $id, 'title' => 'Velho', 'ends_at' => now()->subDays($daysAgo), 'positions' => [], 'search_text' => 'velho',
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

    public function test_a_failing_query_does_not_stop_the_import_and_old_closed_rows_are_removed(): void
    {
        $this->expiredRow(1, 200);
        $this->expiredRow(2, 30);
        Http::fake(fn ($r) => $r['params']['name'] === 'listar_concursos'
            ? $this->rpc([$this->item([])])
            : Http::response('', 500));

        $this->artisan('announcements:import')->assertSuccessful();

        // Closed for 30 days is kept until the exam; 200 days is gone.
        $this->assertSame([2, 7], Announcement::orderBy('id')->pluck('id')->all());
    }

    public function test_syncs_manual_announcements_and_never_expires_them(): void
    {
        $manual = fn (array $extra = []) => $extra + [
            'id' => 900000001, 'title' => 'SEMA - Secretaria de Estado de Meio Ambiente', 'uf' => 'MT',
            'summary' => 'Cadastro de reserva', 'starts_at' => '2026-09-17', 'ends_at' => now()->subDays(400)->toDateString(),
            'positions' => ['Analista de Meio Ambiente'], 'url' => 'https://www.cesgranrio.org.br', 'image' => null,
        ];
        file_put_contents($this->manualFile, json_encode([$manual(), $manual(['id' => 900000002, 'title' => 'Câmara de Cuiabá'])]));
        Announcement::create(['id' => 900000003, 'title' => 'Removido do arquivo', 'source' => 'manual', 'positions' => [], 'search_text' => 'x']);
        Http::fake(fn () => $this->rpc([$this->item([])]));

        $this->artisan('announcements:import')->assertSuccessful();

        $this->assertSame([7, 900000001, 900000002], Announcement::orderBy('id')->pluck('id')->all());
        $sema = Announcement::find(900000001);
        $this->assertSame(['manual', 1], [$sema->source, $sema->positions_total]);
        $this->assertStringContainsString('sema - secretaria de estado de meio ambiente analista de meio ambiente', $sema->search_text);
    }

    public function test_rejects_a_manual_file_with_a_pci_sized_id(): void
    {
        file_put_contents($this->manualFile, json_encode([['id' => 297000, 'title' => 'X', 'positions' => []]]));
        Http::fake(fn () => $this->rpc([$this->item([])]));

        $this->artisan('announcements:import')->assertFailed();
    }

    public function test_fails_and_keeps_data_when_pci_is_down(): void
    {
        $this->expiredRow();
        Http::fake(['*' => Http::response('', 500)]);

        $this->artisan('announcements:import')->assertFailed();

        $this->assertSame(1, Announcement::count());
    }
}
