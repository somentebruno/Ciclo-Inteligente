<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Reads open concursos from the public PCI Concursos MCP endpoint.
 */
class PciConcursosService
{
    private const CACHE_SECONDS = 3600;

    /**
     * @return array<int, array<string, mixed>>
     *
     * @throws RuntimeException when PCI is unreachable or answers with an error
     */
    public function announcements(?string $term, ?string $uf): array
    {
        if ($term !== null && $term !== '') {
            return $this->fetch('pesquisar_concursos', array_filter(['termo' => $term, 'uf' => $uf]))['items'];
        }

        $items = $this->fetch('listar_concursos', [])['items'];

        if (! $uf) {
            return $items;
        }

        return array_values(array_filter($items, fn ($item) => strtolower((string) $item['uf']) === $uf));
    }

    /**
     * PCI only returns part of the list when there is no search term.
     *
     * @return array{shown: int, total: int, url: ?string}|null null when the list is complete
     */
    public function listCoverage(): ?array
    {
        $list = $this->fetch('listar_concursos', []);
        $shown = count($list['items']);

        return $list['total'] > $shown ? ['shown' => $shown, 'total' => $list['total'], 'url' => $list['url']] : null;
    }

    private function fetch(string $tool, array $arguments): array
    {
        $key = 'pci:'.md5($tool.json_encode($arguments));

        // An exception inside remember() leaves nothing cached.
        return Cache::remember($key, self::CACHE_SECONDS, fn () => $this->call($tool, $arguments));
    }

    private function call(string $tool, array $arguments): array
    {
        try {
            $response = Http::timeout(15)
                ->withHeaders(['Accept' => 'application/json, text/event-stream'])
                ->post(config('services.pci.url'), [
                    'jsonrpc' => '2.0',
                    'id' => 1,
                    'method' => 'tools/call',
                    'params' => ['name' => $tool, 'arguments' => $arguments ?: (object) []],
                ]);
        } catch (ConnectionException $e) {
            throw new RuntimeException('PCI Concursos unreachable', 0, $e);
        }

        $text = $response->json('result.content.0.text');
        $payload = is_string($text) ? json_decode($text, true) : null;

        if ($response->failed() || $response->json('error') || $response->json('result.isError')
            || ! is_array($payload['data'] ?? null)) {
            throw new RuntimeException("PCI Concursos returned an invalid response (HTTP {$response->status()})");
        }

        return [
            'items' => array_map($this->present(...), $payload['data']),
            'total' => (int) ($payload['meta']['total_encontrado'] ?? 0),
            'url' => $this->httpsOnly($payload['meta']['link_lista'] ?? null),
        ];
    }

    private function present(array $item): array
    {
        $positions = array_values($item['cargos'] ?? []);

        return [
            'id' => (int) ($item['id'] ?? 0),
            'title' => (string) ($item['titulo'] ?? ''),
            'uf' => $item['uf'] ?? null,
            'summary' => $item['vagas_salario'] ?? null,
            'startsAt' => ($item['datas']['inicio'] ?? null) ?: null,
            'endsAt' => ($item['datas']['fim'] ?? null) ?: null,
            'open' => (bool) ($item['datas']['aberto'] ?? false),
            'positions' => $positions,
            'positionsTotal' => (int) ($item['cargos_total'] ?? count($positions)),
            'url' => $this->httpsOnly($item['noticia']['link'] ?? null),
            'image' => $this->httpsOnly($item['noticia']['imagem'] ?? null),
        ];
    }

    private function httpsOnly(mixed $url): ?string
    {
        return is_string($url) && str_starts_with($url, 'https://') ? $url : null;
    }
}
