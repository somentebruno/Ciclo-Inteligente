<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\Course;
use App\Models\StudyCycle;
use App\Models\Subject;
use App\Models\User;
use App\Services\EditalPdfParserService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class EditalPdfParserTest extends TestCase
{
    use RefreshDatabase;

    public function test_parses_subjects_topics_and_weights_from_edital_text(): void
    {
        $text = <<<'TEXT'
MINISTÉRIO DA SAÚDE
QUADRO DE PROVAS
Língua Portuguesa - 10 questões - Peso 2
Conhecimentos Específicos - 30 questões - Peso 4

ANEXO I - CONTEÚDO PROGRAMÁTICO
CONHECIMENTOS BÁSICOS
1. LÍNGUA PORTUGUESA: Compreensão e interpretação de textos; Ortografia oficial; Crase.
2. NOÇÕES DE INFORMÁTICA: Conceitos de redes; Segurança da informação; Planilhas eletrônicas.

CARGO: ANALISTA DE DADOS E CONTROLE DE QUALIDADE
CONHECIMENTOS ESPECÍFICOS
BANCO DE DADOS:
1.1 Modelagem relacional e normalização.
1.2 Linguagem SQL e otimização de consultas.
TEXT;

        $result = app(EditalPdfParserService::class)->parseText(
            $text,
            'ANALISTA DE DADOS E CONTROLE DE QUALIDADE'
        );

        $subjects = collect($result['subjects'])->keyBy('name');

        $this->assertTrue($subjects->has('Língua Portuguesa'));
        $this->assertSame(2, $subjects['Língua Portuguesa']['weight']);
        $this->assertContains('Crase', $subjects['Língua Portuguesa']['topics']);

        $this->assertTrue($subjects->has('Noções De Informática'));
        $this->assertSame(3, $subjects['Noções De Informática']['weight']);
        $this->assertCount(3, $subjects['Noções De Informática']['topics']);

        $this->assertTrue($subjects->has('Banco De Dados'));
        $this->assertContains('Modelagem relacional e normalização', $subjects['Banco De Dados']['topics']);
    }

    public function test_ignores_vacancy_tables_and_toc_before_conteudo_programatico(): void
    {
        $text = <<<'TEXT'
SUMÁRIO
ANEXO I - CONTEÚDO PROGRAMÁTICO ........................................ 28

TABELA 13.1
ANALISTA DE REQUISITOS PROCESSUAIS, NORMATIVOS, ECONÔMICOS, FINANCEIROS E POLÍTICAS DE SAÚDE
CONTROLE DE QUALIDADE
32ª 8ª 32ª 8ª 8ª 8ª
401TÉCNICO ADMINISTRATIVO128ª 16ª 56ª 8ª 8ª 8ª
DE SAÚDE
Quilombola
Trans

ANEXO I - CONTEÚDO PROGRAMÁTICO
CONHECIMENTOS BÁSICOS
LÍNGUA PORTUGUESA: Interpretação de texto; Coesão e coerência.
LEGISLAÇÃO DO SUS: Lei nº 8.080/1990; Lei nº 8.142/1990.
TEXT;

        $result = app(EditalPdfParserService::class)->parseText(
            $text,
            'ANALISTA DE REQUISITOS PROCESSUAIS, NORMATIVOS, ECONÔMICOS, FINANCEIROS E POLÍTICAS DE SAÚDE'
        );

        $subjects = collect($result['subjects'])->keyBy('name');

        $this->assertFalse($subjects->has('Tabela 13.1'));
        $this->assertFalse($subjects->has('Controle De Qualidade'));
        $this->assertFalse($subjects->has('De Saúde'));
        $this->assertTrue($subjects->has('Língua Portuguesa'));
        $this->assertTrue($subjects->has('Legislação Do Sus'));
    }

    public function test_joins_wrapped_lines_splits_numbered_topics_and_stops_at_cronograma(): void
    {
        $text = <<<'TEXT'
ANEXO I - CONTEÚDO PROGRAMÁTICO
POLÍTICAS PÚBLICAS: A Política de Saúde e o Sistema Único de Saúde (SUS). 2. Estrutura e organização
do Sistema Único de Saúde. 3. Financiamento e critérios de alocação de Recursos no SUS.
PUBLICAÇÃO DO EDITAL DE ABERTURA12/11/2026
ISENÇÃO DA TAXA DE INSCRIÇÃO DATA
12/11 a 16/11/2026
TEXT;

        $result = app(EditalPdfParserService::class)->parseText($text);
        $subjects = collect($result['subjects'])->keyBy('name');

        $this->assertTrue($subjects->has('Políticas Públicas'));
        $topics = $subjects['Políticas Públicas']['topics'];
        $this->assertSame([
            'A Política de Saúde e o Sistema Único de Saúde (SUS)',
            'Estrutura e organização do Sistema Único de Saúde',
            'Financiamento e critérios de alocação de Recursos no SUS',
        ], $topics);
    }

    public function test_onboarding_prefills_from_announcement_and_cargo(): void
    {
        $announcement = Announcement::create([
            'id' => 999001,
            'title' => 'Ministério da Saúde',
            'uf' => 'DF',
            'positions' => ['ANALISTA DE DADOS', 'ENFERMEIRO'],
            'positions_total' => 2,
            'search_text' => 'ministerio da saude',
        ]);

        $this->actingAs(User::factory()->create())
            ->get('/onboarding?announcement='.$announcement->id.'&cargo='.urlencode('ANALISTA DE DADOS'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Onboarding/Wizard')
                ->where('startPersonalizado', true)
                ->where('prefillAnnouncement.id', 999001)
                ->where('prefillAnnouncement.selectedCargo', 'ANALISTA DE DADOS'));
    }

    public function test_store_custom_persists_orgao_and_subject_weights(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post('/onboarding/custom', [
                'name' => 'Ministério da Saúde — ANALISTA DE DADOS',
                'orgao' => 'Ministério da Saúde',
                'subjects' => [
                    [
                        'name' => 'Língua Portuguesa',
                        'weight' => 2,
                        'topics' => ['Crase', 'Pontuação'],
                    ],
                    [
                        'name' => 'Banco de Dados',
                        'weight' => 5,
                        'topics' => ['SQL'],
                    ],
                ],
            ])
            ->assertRedirect();

        $course = Course::where('user_id', $user->id)->firstOrFail();
        $this->assertSame('Ministério da Saúde', $course->orgao);

        $portugues = Subject::where('course_id', $course->id)->where('name', 'Língua Portuguesa')->firstOrFail();
        $bd = Subject::where('course_id', $course->id)->where('name', 'Banco de Dados')->firstOrFail();
        $this->assertSame(2, (int) $portugues->weight);
        $this->assertSame(5, (int) $bd->weight);
    }

    public function test_parse_pdf_validates_uploaded_file(): void
    {
        $this->actingAs(User::factory()->create())
            ->postJson('/onboarding/parse-pdf', [
                'pdf' => UploadedFile::fake()->create('not-a-pdf.txt', 10, 'text/plain'),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['pdf']);
    }

    public function test_store_from_announcement_creates_course_subjects_topics_and_plan(): void
    {
        $user = User::factory()->create();
        $announcement = Announcement::create([
            'id' => 999002,
            'title' => 'Ministério da Saúde',
            'uf' => 'DF',
            'positions' => ['ANALISTA DE DADOS'],
            'positions_total' => 1,
            'search_text' => 'ministerio da saude',
        ]);

        $response = $this->actingAs($user)
            ->post('/planos/edital', [
                'name' => 'Plano Analista de Dados',
                'announcement_id' => $announcement->id,
                'orgao' => 'Ministério da Saúde',
                'cargo' => 'ANALISTA DE DADOS',
                'subjects' => [
                    [
                        'name' => 'Língua Portuguesa',
                        'weight' => 2,
                        'topics' => ['Interpretação de textos', 'Crase'],
                    ],
                    [
                        'name' => 'Banco de Dados',
                        'weight' => 5,
                        'topics' => ['SQL'],
                    ],
                ],
            ]);

        $cycle = StudyCycle::where('user_id', $user->id)->firstOrFail();
        $response->assertRedirect(route('planos.show', $cycle));

        $course = $cycle->course;
        $this->assertSame($announcement->id, $course->announcement_id);
        $this->assertSame('Ministério da Saúde', $course->orgao);
        $this->assertSame(2, $course->subjects()->count());
        $this->assertSame(3, $course->topics()->count());
    }
}
