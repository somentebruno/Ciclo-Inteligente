<?php

namespace App\Services;

use Illuminate\Support\Str;
use RuntimeException;
use Smalot\PdfParser\Parser;
use Throwable;

/**
 * Extracts subjects, topics, and approximate importance weights (1..5) from
 * Brazilian concurso edital PDFs.
 */
class EditalPdfParserService
{
    /**
     * Common section headers in Brazilian editais that introduce the syllabus
     * rather than a study subject by themselves.
     */
    private const SECTION_HEADERS = [
        'conteudo programatico',
        'conteudos programaticos',
        'conhecimentos basicos',
        'conhecimentos gerais',
        'conhecimentos especificos',
        'conhecimentos complementares',
        'programa das provas',
        'objetos de conhecimento',
        'anexo',
    ];

    /**
     * Common subject keywords used to distinguish real subjects from random
     * uppercase headings in an edital.
     */
    private const SUBJECT_HINTS = [
        'lingua portuguesa', 'portugues', 'matematica', 'raciocinio logico',
        'informatica', 'atualidades', 'legislacao', 'direito', 'etica',
        'administracao', 'contabilidade', 'economia', 'estatistica',
        'conhecimentos especificos', 'conhecimentos gerais', 'sus',
        'saude publica', 'politicas publicas', 'arquivologia', 'afo',
        'gestao de pessoas', 'tecnologia da informacao', 'engenharia',
        'banco de dados', 'redes', 'seguranca da informacao', 'geografia',
        'historia', 'fisica', 'quimica', 'biologia', 'pedagogia', 'didatica',
        'ingles', 'espanhol', 'redacao',
    ];

    public function parseFile(string $path, ?string $targetCargo = null): array
    {
        try {
            $parser = new Parser();
            $pdf = $parser->parseFile($path);
            $text = $pdf->getText();
            $pages = count($pdf->getPages());
        } catch (Throwable $e) {
            throw new RuntimeException('Não foi possível ler este arquivo PDF.', 0, $e);
        }

        $trimmed = trim($text);
        if (mb_strlen($trimmed) < 40) {
            throw new RuntimeException(
                'O PDF não possui texto selecionável (pode ser um documento escaneado como imagem). '
                .'Você pode adicionar as disciplinas manualmente abaixo.'
            );
        }

        $result = $this->parseText($trimmed, $targetCargo);
        $result['meta']['pages'] = $pages;
        $result['meta']['chars'] = mb_strlen($trimmed);

        return $result;
    }

    /**
     * Parse raw edital text into structured subjects with weights (1..5) and topics.
     *
     * @return array{
     *   subjects: array<int, array{name: string, weight: float, topics: array<int, string>}>,
     *   meta: array{matchedCargo: ?string, pages?: int, chars?: int}
     * }
     */
    public function parseText(string $text, ?string $targetCargo = null): array
    {
        $text = str_replace(["\r\n", "\r"], "\n", $text);
        $weightHints = $this->extractWeightHints($text);

        $syllabus = $this->sliceSyllabus($text, $targetCargo, $matchedCargo);
        $subjects = $this->extractSubjects($syllabus, $weightHints);

        // If slicing to the syllabus/cargo yielded nothing, fall back to full text once.
        if ($subjects === [] && $syllabus !== $text) {
            $subjects = $this->extractSubjects($text, $weightHints);
        }

        return [
            'subjects' => $subjects,
            'meta' => [
                'matchedCargo' => $matchedCargo,
            ],
        ];
    }

    private function sliceSyllabus(string $text, ?string $targetCargo, ?string &$matchedCargo = null): string
    {
        $matchedCargo = null;
        $lines = explode("\n", $text);

        // 1. Find the real start of the syllabus (preferring the last match so a
        // table of contents / Sumário at the top of the PDF doesn't win).
        $startIdx = 0;
        foreach ($lines as $i => $line) {
            $norm = $this->normalize($line);
            // Skip TOC lines that end with page numbers like "... 42"
            if (preg_match('/\.{2,}\s*\d+\s*$/', $line)) {
                continue;
            }
            if (preg_match('/^(anexo\s+[ivx0-9]+\s*[-–—:]\s*)?(conteudo\s+programatico|conteudos\s+programaticos|programa\s+das\s+provas|objetos\s+de\s+conhecimento)\b/', $norm)) {
                $startIdx = $i;
            }
        }

        // Fallback: if no "Conteúdo Programático" header was found, look for the
        // last "CONHECIMENTOS BÁSICOS" / "CONHECIMENTOS GERAIS" heading.
        if ($startIdx === 0) {
            foreach ($lines as $i => $line) {
                $norm = $this->normalize($line);
                if (preg_match('/^(?:\d+\s*[-.)]?\s*)?(conhecimentos\s+basicos|conhecimentos\s+gerais)\b/', $norm)) {
                    $startIdx = $i;
                }
            }
        }

        $slice = array_slice($lines, $startIdx);

        // 2. If a target cargo is given, look for it ONLY inside the syllabus
        // slice (never in earlier vacancy tables like "Tabela 13.1").
        if ($targetCargo !== null && trim($targetCargo) !== '') {
            $cargoNorm = $this->normalize($targetCargo);
            $cargoWords = array_values(array_filter(
                explode(' ', $cargoNorm),
                fn ($w) => mb_strlen($w) >= 3 && ! in_array($w, ['para', 'com', 'dos', 'das', 'em', 'de', 'da', 'do'], true)
            ));

            if ($cargoWords !== []) {
                $cargoIdx = null;
                foreach ($slice as $i => $line) {
                    $lineNorm = $this->normalize($line);
                    if (mb_strlen($lineNorm) > 140 || preg_match('/\b\d+[ªº]\b/u', $line)) {
                        continue;
                    }
                    $hits = 0;
                    foreach ($cargoWords as $w) {
                        if (str_contains($lineNorm, $w)) {
                            $hits++;
                        }
                    }
                    if ($hits >= max(1, (int) ceil(count($cargoWords) * 0.6))) {
                        $cargoIdx = $i;
                        $matchedCargo = trim($line);
                        break;
                    }
                }

                if ($cargoIdx !== null) {
                    // Keep up to 150 lines before cargoIdx (for Conhecimentos Básicos) + cargo block.
                    $from = max(0, $cargoIdx - 150);
                    $slice = array_slice($slice, $from, 450);
                }
            }
        }

        return implode("\n", $slice);
    }

    /**
     * Scan the edital for weight or question-count hints per subject name.
     *
     * @return array<string, float> normalized subject name => weight (1..5)
     */
    private function extractWeightHints(string $text): array
    {
        $hints = [];
        $lines = explode("\n", $text);

        foreach ($lines as $line) {
            $line = trim($line);
            if ($line === '' || mb_strlen($line) > 160) {
                continue;
            }

            // Match e.g. "Língua Portuguesa - 10 questões - Peso 2" or "Conhecimentos Específicos (Peso 3)"
            if (preg_match('/peso\s*[:=]?\s*(\d+(?:[.,]\d+)?)/iu', $line, $m)) {
                $rawWeight = (float) str_replace(',', '.', $m[1]);
                $mapped = $this->clampHalfStep(min(5.0, max(1.0, $rawWeight)));
                $namePart = trim(preg_replace('/[\(\[]?\s*peso.*$/iu', '', $line));
                $norm = $this->normalize($namePart);
                if ($norm !== '') {
                    $hints[$norm] = $mapped;
                }
            } elseif (preg_match('/^(.{3,60}?)\s+[-–—:]?\s*(\d{1,3})\s+quest[õo]es/iu', $line, $m)) {
                $questions = (int) $m[2];
                // Map question count roughly: <=5 -> 2, 6-10 -> 3, 11-20 -> 4, >20 -> 5
                $mapped = match (true) {
                    $questions <= 5 => 2,
                    $questions <= 10 => 3,
                    $questions <= 20 => 4,
                    default => 5,
                };
                $norm = $this->normalize($m[1]);
                if ($norm !== '' && ! isset($hints[$norm])) {
                    $hints[$norm] = $mapped;
                }
            }
        }

        return $hints;
    }

    /**
     * @return array<int, array{name: string, weight: float, topics: array<int, string>}>
     */
    private function extractSubjects(string $text, array $weightHints): array
    {
        $lines = explode("\n", $text);
        $subjects = [];
        $current = null;

        $flush = function () use (&$current, &$subjects, $weightHints): void {
            if ($current === null) {
                return;
            }

            $name = $this->cleanSubjectName($current['name']);
            $topics = $this->splitTopics(implode("\n", $current['buffer']));

            if ($name !== '' && $topics !== []) {
                $weight = $current['weight'] ?? $this->lookupWeight($name, $weightHints);
                $subjects[] = [
                    'name' => $name,
                    'weight' => $weight,
                    'topics' => $topics,
                ];
            }

            $current = null;
        };

        foreach ($lines as $rawLine) {
            $line = trim(preg_replace('/\s+/', ' ', $rawLine));
            if ($line === '' || $this->isNoiseLine($line)) {
                continue;
            }

            // Stop if a new non-syllabus Anexo or Cronograma section starts after we already found subjects.
            $norm = $this->normalize($line);
            if (($current !== null || $subjects !== []) && $this->isEndOfSyllabus($norm)) {
                $flush();
                break;
            }

            // Skip pure section headers (e.g. "CONHECIMENTOS BÁSICOS")
            if ($this->isSectionHeader($norm)) {
                continue;
            }

            // Case A: Inline "Subject Name: topic 1; topic 2..."
            if (preg_match('/^([A-ZÀ-Ú0-9][^:]{2,70}?)\s*:\s+(.{8,})$/u', $line, $m)) {
                $candidateName = $this->cleanSubjectName($m[1]);
                if ($this->looksLikeSubjectHeading($candidateName, true)) {
                    $flush();
                    $current = [
                        'name' => $candidateName,
                        'weight' => $this->inlineWeight($m[1]),
                        'buffer' => [$m[2]],
                    ];
                    continue;
                }
            }

            // Case B: Standalone heading "1. LÍNGUA PORTUGUESA" or "LÍNGUA PORTUGUESA:"
            $headingCandidate = rtrim($line, ':');
            if ($this->looksLikeSubjectHeading($headingCandidate, false)) {
                $flush();
                $current = [
                    'name' => $this->cleanSubjectName($headingCandidate),
                    'weight' => $this->inlineWeight($headingCandidate),
                    'buffer' => [],
                ];
                continue;
            }

            if ($current !== null) {
                $current['buffer'][] = $line;
            }
        }

        $flush();

        return $this->mergeDuplicateSubjects($subjects);
    }

    private function looksLikeSubjectHeading(string $candidate, bool $hasInlineTopics): bool
    {
        $clean = trim($candidate);
        $len = mb_strlen($clean);

        if ($len < 4 || $len > 75) {
            return false;
        }

        // Reject lines that look like full sentences, numbered subtopics ("1.1 Crase"),
        // table labels ("Tabela 13.1"), or vacancy counts ("32ª 8ª").
        if (preg_match('/^\d+\.\d+/', $clean) || str_ends_with($clean, '.')) {
            return false;
        }
        if (preg_match('/\b\d+[ªº]\b/u', $clean)) {
            return false;
        }

        $norm = $this->normalize($clean);
        if ($this->isSectionHeader($norm)) {
            return false;
        }
        if (preg_match('/^(?:tabela|quadro|anexo|capitulo|secao|art\.?|item|de|da|do|dos|das|em|para)\b/', $norm)) {
            return false;
        }

        foreach (self::SUBJECT_HINTS as $hint) {
            if (str_contains($norm, $hint)) {
                return true;
            }
        }

        // Numbered heading like "1. Direito Administrativo" or "I - Informática"
        if (preg_match('/^(?:\d+|[IVX]+)\s*[-.)–]\s*[A-ZÀ-Ú]/u', $clean)) {
            return true;
        }

        // All-uppercase heading only when it has inline topics (e.g. "SAÚDE DIGITAL: ...").
        if ($hasInlineTopics && $clean === mb_strtoupper($clean, 'UTF-8') && preg_match('/[A-ZÀ-Ú]{3,}/u', $clean)) {
            return true;
        }

        return false;
    }

    private function isSectionHeader(string $norm): bool
    {
        $norm = trim(preg_replace('/^(?:\d+|[ivx]+)\s*[-.)–]\s*/', '', $norm));
        foreach (self::SECTION_HEADERS as $header) {
            if ($norm === $header || str_starts_with($norm, $header.' ')) {
                return true;
            }
        }

        return false;
    }

    private function isEndOfSyllabus(string $norm): bool
    {
        if (preg_match('/^(?:anexo\s+[ivx0-9]+|cronograma\s+(?:previsto|de\s+execucao|do\s+concurso)|publicacao\s+do\s+edital|isencao\s+da\s+taxa)\b/', $norm)) {
            return ! str_contains($norm, 'conteudo programatico')
                && ! str_contains($norm, 'objetos de conhecimento')
                && ! str_contains($norm, 'programa das provas');
        }

        return false;
    }

    private function isNoiseLine(string $line): bool
    {
        if (preg_match('/^(?:p[áa]gina|pág\.?)\s*\d+/iu', $line)) {
            return true;
        }
        if (preg_match('/^\d{1,3}$/', $line)) {
            return true;
        }
        if (preg_match('/^https?:\/\//i', $line)) {
            return true;
        }
        if (preg_match('/^(?:cargo|vaga|especialidade|perfil|fun[çc][ãa]o)\s*:/iu', $line)) {
            return true;
        }
        if (preg_match('/^(?:tabela|quadro)\s+\d+/iu', $line)) {
            return true;
        }
        // Skip vacancy-table rows with ordinal numbers like "32ª 8ª 32ª" or "401TÉCNICO...128ª".
        if (preg_match('/(?:\d+[ªº]\s*){2,}/u', $line)) {
            return true;
        }

        return false;
    }

    private function cleanSubjectName(string $name): string
    {
        $name = preg_replace('/^(?:\d+|[IVX]+)\s*[-.)–]\s*/u', '', trim($name));
        $name = preg_replace('/[\(\[]\s*peso\s*[:=]?\s*\d+(?:[.,]\d+)?\s*[\)\]]/iu', '', $name);
        $name = trim($name, " \t\n\r\0\x0B:-–—");

        // Convert ALL CAPS headings to Title Case for readability.
        if ($name !== '' && $name === mb_strtoupper($name, 'UTF-8')) {
            $name = Str::title(mb_strtolower($name, 'UTF-8'));
        }

        return mb_substr($name, 0, 255);
    }

    private function inlineWeight(string $text): ?float
    {
        if (preg_match('/peso\s*[:=]?\s*(\d+(?:[.,]\d+)?)/iu', $text, $m)) {
            return $this->clampHalfStep(min(5.0, max(1.0, (float) str_replace(',', '.', $m[1]))));
        }

        return null;
    }

    private function lookupWeight(string $subjectName, array $weightHints): int
    {
        $norm = $this->normalize($subjectName);
        if (isset($weightHints[$norm])) {
            return (int) $weightHints[$norm];
        }

        foreach ($weightHints as $hintName => $weight) {
            if (str_contains($hintName, $norm) || str_contains($norm, $hintName)) {
                return (int) $weight;
            }
        }

        return 3;
    }

    /**
     * @return array<int, string>
     */
    private function splitTopics(string $block): array
    {
        // Rejoin soft line-wraps from PDF extraction while preserving explicit bullets/numbered items.
        $block = preg_replace('/\n+(?!(?:[•▪●◦]|\d+(?:\.\d+)*\s*[-.)]?)\s)/u', ' ', $block);
        $block = preg_replace('/\s+/', ' ', $block);

        // Normalize bullet points and inline numbered items ("2. Estrutura...", "1.1 ...") into breaks.
        $block = preg_replace('/[•▪●◦]/u', "\n", $block);
        $block = preg_replace('/\s+(?=\d+\.\d+\s)/', "\n", $block);
        $block = preg_replace('/(?<=[.!?])\s+(?=\d{1,2}\.\s+[A-ZÀ-Ú])/u', "\n", $block);
        $block = preg_replace('/\s+(?=\d{1,2}\.\s+[A-ZÀ-Ú])/u', "\n", $block);

        $parts = preg_split('/[;\n]+/', $block) ?: [];
        $topics = [];
        $seen = [];

        foreach ($parts as $part) {
            $topic = trim($part);
            $topic = preg_replace('/^(?:\d+(?:\.\d+)+\s*[-.)]?|\d+\s*[-.)]|[a-z]\s*[.)])\s*/iu', '', $topic);
            $topic = trim($topic, " \t\n\r\0\x0B.;:-–—");

            if (mb_strlen($topic) < 3 || mb_strlen($topic) > 350) {
                continue;
            }

            $key = $this->normalize($topic);
            if ($key === '' || isset($seen[$key])) {
                continue;
            }

            $seen[$key] = true;
            $topics[] = $topic;
        }

        return array_slice($topics, 0, 80);
    }

    private function mergeDuplicateSubjects(array $subjects): array
    {
        $merged = [];
        foreach ($subjects as $subject) {
            $key = $this->normalize($subject['name']);
            if (! isset($merged[$key])) {
                $merged[$key] = $subject;
                continue;
            }

            $existingTopics = $merged[$key]['topics'];
            $seen = array_flip(array_map($this->normalize(...), $existingTopics));
            foreach ($subject['topics'] as $topic) {
                $tKey = $this->normalize($topic);
                if (! isset($seen[$tKey])) {
                    $existingTopics[] = $topic;
                    $seen[$tKey] = true;
                }
            }
            $merged[$key]['topics'] = $existingTopics;
        }

        return array_values($merged);
    }

    private function clampHalfStep(float $value): int
    {
        return (int) round(min(5.0, max(1.0, $value)));
    }

    private function normalize(string $value): string
    {
        return trim(preg_replace('/\s+/', ' ', Str::ascii(mb_strtolower($value, 'UTF-8'))));
    }
}
