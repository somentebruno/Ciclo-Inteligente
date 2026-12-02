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
        $text = json_encode(['meta' => [], 'data' => $data, 'errors' => []]);

        return ['jsonrpc' => '2.0', 'id' => 1, 'result' => ['content' => [['type' => 'text', 'text' => $text]]]];
    }

    private function item(int $id = 1, string $uf = 'MT'): array
    {
        return [
            'id' => $id,
            'titulo' => 'SEMA',
            'uf' => $uf,
            'vagas_salario' => '10 vagas',
            'cargos' => ['ANALISTA'],
            'cargos_total' => 20,
            'datas' => ['inicio' => '2026-12-01', 'fim' => '2026-12-30', 'aberto' => true],
            'noticia' => ['link' => 'https://example.com/n', 'imagem' => 'https://example.com/i.png'],
        ];
    }

    private function service(): PciConcursosService
    {
        return app(PciConcursosService::class);
    }

    public function test_lists_without_term(): void
    {
        Http::fake(['*' => Http::response($this->rpc([$this->item()]))]);

        $this->assertSame([[
            'id' => 1,
            'title' => 'SEMA',
            'uf' => 'MT',
            'summary' => '10 vagas',
            'startsAt' => '2026-12-01',
            'endsAt' => '2026-12-30',
            'open' => true,
            'positions' => ['ANALISTA'],
            'positionsTotal' => 20,
            'url' => 'https://example.com/n',
            'image' => 'https://example.com/i.png',
        ]], $this->service()->announcements(null, null));

        Http::assertSent(fn ($r) => $r['method'] === 'tools/call' && $r['params']['name'] === 'listar_concursos');
    }

    public function test_searches_with_term_and_uf(): void
    {
        Http::fake(['*' => Http::response($this->rpc([]))]);

        $this->service()->announcements('inss', 'mt');

        Http::assertSent(fn ($r) => $r['params']['name'] === 'pesquisar_concursos'
            && $r['params']['arguments'] === ['termo' => 'inss', 'uf' => 'mt']);
    }

    public function test_filters_list_by_uf_without_term(): void
    {
        Http::fake(['*' => Http::response($this->rpc([$this->item(1, 'MT'), $this->item(2, 'SP')]))]);

        $this->assertSame([2], array_column($this->service()->announcements(null, 'sp'), 'id'));
    }

    public function test_caches_success(): void
    {
        Http::fake(['*' => Http::response($this->rpc([$this->item()]))]);

        $this->service()->announcements(null, null);
        $this->service()->announcements(null, null);

        Http::assertSentCount(1);
    }

    public function test_failure_throws_and_is_not_cached(): void
    {
        Http::fake(['*' => Http::sequence()
            ->push('', 500)
            ->push(['result' => ['isError' => true, 'content' => [['type' => 'text', 'text' => '{"data":[]}']]]])
            ->push(['error' => ['code' => -32000, 'message' => 'x']])
            ->push(['result' => ['content' => [['type' => 'text', 'text' => 'nope']]]])
            ->push($this->rpc([$this->item()]))]);

        for ($i = 0; $i < 4; $i++) {
            try {
                $this->service()->announcements(null, null);
                $this->fail('Expected RuntimeException');
            } catch (RuntimeException $e) {
                $this->assertStringContainsString('PCI Concursos', $e->getMessage());
            }
        }

        $this->assertCount(1, $this->service()->announcements(null, null));
    }

    public function test_drops_unsafe_urls_and_tolerates_missing_fields(): void
    {
        Http::fake(['*' => Http::response($this->rpc([
            ['id' => 5, 'titulo' => 'X', 'noticia' => ['link' => 'javascript:alert(1)']],
        ]))]);

        $result = $this->service()->announcements(null, null)[0];

        $this->assertNull($result['url']);
        $this->assertNull($result['image']);
        $this->assertNull($result['uf']);
        $this->assertSame([], $result['positions']);
        $this->assertSame(0, $result['positionsTotal']);
    }
}
