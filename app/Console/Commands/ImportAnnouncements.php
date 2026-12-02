<?php

namespace App\Console\Commands;

use App\Models\Announcement;
use App\Services\PciConcursosService;
use Illuminate\Console\Command;
use Illuminate\Support\Sleep;
use RuntimeException;

/**
 * PCI has no call that lists everything, so this combines many narrower
 * queries and merges what they return. Coverage is broad, not guaranteed.
 */
class ImportAnnouncements extends Command
{
    protected $signature = 'announcements:import';

    protected $description = 'Importa os editais abertos da PCI Concursos';

    private const REGIONS = ['norte', 'nordeste', 'centro-oeste', 'sudeste', 'sul'];

    // uf => [state name, capital]
    private const STATES = [
        'ac' => ['Acre', 'Rio Branco'],
        'al' => ['Alagoas', 'Maceió'],
        'am' => ['Amazonas', 'Manaus'],
        'ap' => ['Amapá', 'Macapá'],
        'ba' => ['Bahia', 'Salvador'],
        'ce' => ['Ceará', 'Fortaleza'],
        'df' => ['Distrito Federal', 'Brasília'],
        'es' => ['Espírito Santo', 'Vitória'],
        'go' => ['Goiás', 'Goiânia'],
        'ma' => ['Maranhão', 'São Luís'],
        'mg' => ['Minas Gerais', 'Belo Horizonte'],
        'ms' => ['Mato Grosso do Sul', 'Campo Grande'],
        'mt' => ['Mato Grosso', 'Cuiabá'],
        'pa' => ['Pará', 'Belém'],
        'pb' => ['Paraíba', 'João Pessoa'],
        'pe' => ['Pernambuco', 'Recife'],
        'pi' => ['Piauí', 'Teresina'],
        'pr' => ['Paraná', 'Curitiba'],
        'rj' => ['Rio de Janeiro', 'Rio de Janeiro'],
        'rn' => ['Rio Grande do Norte', 'Natal'],
        'ro' => ['Rondônia', 'Porto Velho'],
        'rr' => ['Roraima', 'Boa Vista'],
        'rs' => ['Rio Grande do Sul', 'Porto Alegre'],
        'sc' => ['Santa Catarina', 'Florianópolis'],
        'se' => ['Sergipe', 'Aracaju'],
        'sp' => ['São Paulo', 'São Paulo'],
        'to' => ['Tocantins', 'Palmas'],
    ];

    private const POSITIONS = [
        'professor', 'assistente', 'auxiliar', 'analista', 'técnico', 'enfermeiro', 'motorista', 'médico', 'agente',
    ];

    // Closed editais stay listed this long, so students can still find them before the exam.
    public const RETENTION_DAYS = 180;

    // Manual ids live far above PCI's (around 300 000) so they never collide.
    private const MANUAL_ID_MIN = 900_000_000;

    public function handle(PciConcursosService $pci): int
    {
        if (! $this->syncManual()) {
            return self::FAILURE;
        }

        $found = [];
        $failures = 0;
        $queries = $this->queries();

        foreach ($queries as [$tool, $arguments]) {
            try {
                foreach ($pci->call($tool, $arguments) as $item) {
                    if ($item['id'] > 0) {
                        $found[$item['id']] = $this->merge($found[$item['id']] ?? null, $item);
                    }
                }
            } catch (RuntimeException $e) {
                $failures++;
                $this->warn($tool.' '.json_encode($arguments, JSON_UNESCAPED_UNICODE).': '.$e->getMessage());
            }

            // Be gentle with a free public service.
            Sleep::for(200)->milliseconds();
        }

        if ($found === []) {
            $this->error('Nenhum edital recebido; os dados atuais foram mantidos.');

            return self::FAILURE;
        }

        foreach ($found as $id => $item) {
            if (count($item['positions']) < $item['positions_total']) {
                $item['positions'] = $this->allPositions($pci, $id, $item);
            }

            $item['search_text'] = Announcement::normalize(implode(' ', [$item['title'], ...$item['positions']]));
            // touch() marks it as seen today even when nothing changed.
            Announcement::updateOrCreate(['id' => $id], $item)->touch();
        }

        // Long closed ones, plus undated ones that stopped showing up.
        Announcement::where('source', 'pci')
            ->where(fn ($query) => $query
                ->whereDate('ends_at', '<', today()->subDays(self::RETENTION_DAYS))
                ->orWhere(fn ($undated) => $undated->whereNull('ends_at')->where('updated_at', '<', now()->subWeek())))
            ->delete();

        $this->info(count($found)." editais importados; {$failures} de ".count($queries).' consultas falharam.');

        return self::SUCCESS;
    }

    /**
     * Mirror the manual file into the table: upsert every entry, drop manual
     * rows that were removed from it. Nothing changes if the file is invalid.
     */
    private function syncManual(): bool
    {
        $path = config('services.pci.manual_file');
        $entries = is_file($path) ? json_decode(file_get_contents($path), true) : [];

        if (! is_array($entries)) {
            $this->error("Arquivo de editais manuais inválido: {$path}");

            return false;
        }

        foreach ($entries as $index => $entry) {
            $valid = is_array($entry)
                && is_int($entry['id'] ?? null) && $entry['id'] >= self::MANUAL_ID_MIN
                && is_string($entry['title'] ?? null) && $entry['title'] !== ''
                && is_array($entry['positions'] ?? null)
                && array_filter($entry['positions'], fn ($p) => ! is_string($p)) === [];

            if (! $valid) {
                $this->error("Edital manual #{$index} inválido: precisa de id >= ".self::MANUAL_ID_MIN.', title e positions (textos).');

                return false;
            }
        }

        foreach ($entries as $entry) {
            $positions = array_values($entry['positions']);

            Announcement::updateOrCreate(['id' => $entry['id']], [
                'source' => 'manual',
                'title' => $entry['title'],
                'uf' => $entry['uf'] ?? null,
                'summary' => $entry['summary'] ?? null,
                'starts_at' => $entry['starts_at'] ?? null,
                'ends_at' => $entry['ends_at'] ?? null,
                'positions' => $positions,
                'positions_total' => count($positions),
                'url' => $entry['url'] ?? null,
                'image' => $entry['image'] ?? null,
                'search_text' => Announcement::normalize(implode(' ', [$entry['title'], ...$positions])),
            ]);
        }

        Announcement::where('source', 'manual')->whereNotIn('id', array_column($entries, 'id'))->delete();

        return true;
    }

    // Only the title search returns the complete list of positions.
    private function allPositions(PciConcursosService $pci, int $id, array $item): array
    {
        $arguments = ['termo' => $item['title']];

        if (preg_match('/^[A-Z]{2}$/', (string) $item['uf'])) {
            $arguments['uf'] = strtolower($item['uf']);
        }

        try {
            foreach ($pci->call('pesquisar_concursos', $arguments) as $match) {
                if ($match['id'] === $id && count($match['positions']) > count($item['positions'])) {
                    return $match['positions'];
                }
            }
        } catch (RuntimeException $e) {
            $this->warn("Cargos de {$item['title']}: {$e->getMessage()}");
        }

        Sleep::for(200)->milliseconds();

        return $item['positions'];
    }

    /**
     * @return array<int, array{0: string, 1: array<string, string>}>
     */
    private function queries(): array
    {
        $queries = [];

        foreach (self::REGIONS as $region) {
            $queries[] = ['listar_concursos', ['regiao' => $region]];
        }

        foreach (self::STATES as $uf => [$state, $capital]) {
            $queries[] = ['pesquisar_concursos', ['termo' => $state, 'uf' => $uf]];
            $queries[] = ['buscar_por_cidade', ['uf' => $uf, 'cidade' => $capital]];

            foreach (self::POSITIONS as $position) {
                $queries[] = ['buscar_por_cargo', ['cargo' => $position, 'uf' => $uf]];
            }
        }

        return $queries;
    }

    // Position searches only return the matching positions, so they add up.
    private function merge(?array $current, array $item): array
    {
        unset($item['id']);

        if ($current === null) {
            return $item;
        }

        $current['positions'] = array_values(array_unique([...$current['positions'], ...$item['positions']]));
        $current['positions_total'] = max($current['positions_total'], $item['positions_total'], count($current['positions']));

        return $current;
    }
}
