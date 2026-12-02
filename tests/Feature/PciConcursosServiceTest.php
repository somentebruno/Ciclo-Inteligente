<?php

namespace Tests\Feature;

use App\Services\PciConcursosService;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

class PciConcursosServiceTest extends TestCase
{
    private function rpc(array $data): array
    {
        $text = json_encode(['data' => $data]);

        return ['result' => ['content' => [['type' => 'text', 'text' => $text]]]];
    }

    private function fetch(): array
    {
        return app(PciConcursosService::class)->call('listar_concursos');
    }

    public function test_maps_the_response_and_drops_unsafe_urls(): void
    {
        Http::fake(['*' => Http::response($this->rpc([[
            'id' => 1,
            'titulo' => 'SEMA',
            'uf' => 'MT',
            'vagas_salario' => '10 vagas',
            'cargos' => ['ANALISTA'],
            'cargos_total' => 20,
            'datas' => ['inicio' => '2026-12-01', 'fim' => '2026-12-30'],
            'noticia' => ['link' => 'javascript:alert(1)', 'imagem' => 'https://example.com/i.png'],
        ]]))]);

        $this->assertSame([[
            'id' => 1,
            'title' => 'SEMA',
            'uf' => 'MT',
            'summary' => '10 vagas',
            'starts_at' => '2026-12-01',
            'ends_at' => '2026-12-30',
            'positions' => ['ANALISTA'],
            'positions_total' => 20,
            'url' => null,
            'image' => 'https://example.com/i.png',
        ]], $this->fetch());

        Http::assertSent(fn ($r) => $r['method'] === 'tools/call' && $r['params']['name'] === 'listar_concursos');
    }

    public function test_every_kind_of_failure_throws(): void
    {
        Http::fake(['*' => Http::sequence()
            ->push('', 500)
            ->push(['result' => ['isError' => true, 'content' => [['type' => 'text', 'text' => '{"data":[]}']]]])
            ->push(['error' => ['code' => -32000]])
            ->push(['result' => ['content' => [['type' => 'text', 'text' => 'nope']]]])]);

        for ($i = 0; $i < 4; $i++) {
            try {
                $this->fetch();
                $this->fail('Expected RuntimeException');
            } catch (RuntimeException $e) {
                $this->assertStringContainsString('PCI Concursos', $e->getMessage());
            }
        }
    }
}
