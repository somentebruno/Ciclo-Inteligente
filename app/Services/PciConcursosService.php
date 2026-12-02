<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Calls the public PCI Concursos MCP endpoint.
 */
class PciConcursosService
{
    /**
     * @return array<int, array<string, mixed>>
     *
     * @throws RuntimeException when PCI is unreachable or answers with an error
     */
    public function call(string $tool, array $arguments = []): array
    {
        try {
            $response = Http::timeout(30)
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

        return array_map($this->present(...), array_values(array_filter($payload['data'], 'is_array')));
    }

    private function present(array $item): array
    {
        $positions = array_values(array_filter((array) ($item['cargos'] ?? []), 'is_string'));

        return [
            'id' => (int) ($item['id'] ?? 0),
            'title' => (string) ($item['titulo'] ?? ''),
            'uf' => $item['uf'] ?? null,
            'summary' => $item['vagas_salario'] ?? null,
            'starts_at' => ($item['datas']['inicio'] ?? null) ?: null,
            'ends_at' => ($item['datas']['fim'] ?? null) ?: null,
            'positions' => $positions,
            'positions_total' => (int) ($item['cargos_total'] ?? count($positions)),
            'url' => $this->httpsOnly($item['noticia']['link'] ?? null),
            'image' => $this->httpsOnly($item['noticia']['imagem'] ?? null),
        ];
    }

    private function httpsOnly(mixed $url): ?string
    {
        return is_string($url) && str_starts_with($url, 'https://') ? $url : null;
    }
}
