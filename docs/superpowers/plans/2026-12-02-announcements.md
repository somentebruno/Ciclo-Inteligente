# Provas e Concursos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Página autenticada `/announcements` que lista e busca editais da PCI Concursos.

**Architecture:** Um service Laravel chama o endpoint MCP da PCI por HTTP e guarda a resposta em cache. Um controller filtra, pagina e entrega a uma página Inertia.

**Tech Stack:** Laravel, Inertia, React, Tailwind, @heroicons/react.

**Spec:** `docs/superpowers/specs/2026-12-02-announcements-design.md`

## Global Constraints
- Sem dependências novas e sem migrations.
- Endpoint: `https://mcp.pciconcursos.com.br/mcp`. Cache de 1 hora. 10 editais por página.
- Título: `Provas e Concursos`. Subtítulo: `Explore editais abertos e veja os cargos de cada um`.
- Linha de base: `php artisan test` já tem 5 falhas (4 em `OnboardingTest`, 1 em `TaskTest`). Não corrigir aqui; não aumentar.

## Review Focus
- PCI responde 200 com `error` ou `isError`: mostrar aviso e não guardar no cache.
- `page` fora do intervalo ou não numérico: cair numa página válida.
- `q` só com espaços, ou `q`/`uf` enviados como array ou inválidos: tratar como vazio.
- Link ou imagem que não comece com `https://`: descartar.
- Campos ausentes num edital: o card aparece sem eles, sem erro.

---

### Task 1: Service da PCI

**Files:** Create `app/Services/PciConcursosService.php`; Modify `config/services.php`; Test `tests/Feature/PciConcursosServiceTest.php`

**Interfaces:**
- Produces: `PciConcursosService::announcements(?string $term, ?string $uf): array`, lista de `['id'=>int,'title'=>string,'uf'=>?string,'summary'=>?string,'startsAt'=>?string,'endsAt'=>?string,'open'=>bool,'positions'=>string[],'positionsTotal'=>int,'url'=>?string,'image'=>?string]`. Lança `RuntimeException` em qualquer falha.

- [ ] **Step 1: Testes** com `Http::fake`. Resposta simulada: `{"jsonrpc":"2.0","id":1,"result":{"content":[{"type":"text","text":"<JSON {meta,data,errors}>"}]}}`.
  - `test_lists_without_term`: corpo enviado tem `method=tools/call`, `params.name=listar_concursos`; campos mapeados de `titulo`, `uf`, `vagas_salario`, `datas.inicio`, `datas.fim`, `datas.aberto`, `cargos`, `cargos_total`, `noticia.link`, `noticia.imagem`.
  - `test_searches_with_term_and_uf`: `params.name=pesquisar_concursos`, `arguments={termo:"inss",uf:"mt"}`.
  - `test_filters_list_by_uf_without_term`: só itens da UF.
  - `test_caches_success`: duas chamadas, `Http::assertSentCount(1)`.
  - `test_failure_throws_and_is_not_cached`: sequência HTTP 500, `result.isError=true`, `error` JSON-RPC, texto não JSON; cada um lança `RuntimeException`; a chamada seguinte com sucesso retorna dados.
  - `test_drops_unsafe_urls_and_tolerates_missing_fields`: `javascript:alert(1)` vira `null`; item só com `id` e `titulo` não quebra.
- [ ] **Step 2:** `php artisan test --filter=PciConcursosServiceTest` falha (classe inexistente).
- [ ] **Step 3: Implementar.** URL em `config('services.pci.url')` (env `PCI_MCP_URL`, padrão acima). Header `Accept: application/json, text/event-stream`, timeout 15 s. `Cache::remember` por ferramenta e argumentos, 3600 s, guardando o resultado mapeado.
- [ ] **Step 4:** o mesmo comando passa.
- [ ] **Step 5:** commit `feat(announcements): service da PCI Concursos`.

### Task 2: Rota, controller e página

**Files:** Create `app/Http/Controllers/AnnouncementController.php`, `resources/js/Pages/Announcements.jsx`; Modify `routes/web.php`, `resources/js/Layouts/AppLayout.jsx`; Test `tests/Feature/AnnouncementPageTest.php`

**Interfaces:**
- Consumes: `PciConcursosService::announcements`.
- Produces: rota `announcements` (`GET /announcements`, grupo `auth`), props Inertia `announcements` (array da página), `filters {q,uf}`, `pagination {page,lastPage,total}`, `unavailable` (bool).

- [ ] **Step 1: Testes** com `Http::fake`, `RefreshDatabase`.
  - visitante redireciona para `/login`.
  - usuário recebe componente `Announcements`; com 23 itens, `?page=3` traz 3, `lastPage=3`.
  - `?page=99` traz a página 3; `?page=abc` traz a página 1.
  - `?q=%20%20&uf=zz` e `?q[]=a&uf[]=b` retornam 200 com filtros vazios e usam `listar_concursos`.
  - PCI com HTTP 500: status 200, `unavailable=true`, lista vazia.
- [ ] **Step 2:** `php artisan test --filter=AnnouncementPageTest` falha (404).
- [ ] **Step 3: Controller e rota.** `q` aparado, máximo 100 caracteres; `uf` apenas uma das 27 siglas, minúscula. Capturar `RuntimeException`, chamar `report()`.
- [ ] **Step 4: Página.** `Announcements.layout` com `AppLayout` (título e subtítulo acima).
  - Formulário: campo `Busque por edital, cargo, órgão ou palavra-chave`, seletor de UF, botão `Buscar`; envia com `router.get`.
  - `Não encontrou seu edital?` + link `Criar plano personalizado →` para `/onboarding`.
  - Card: imagem, título, UF, vagas e salário, período (`dd/mm/aaaa`, sem conversão de fuso), `Ver edital` em nova aba; abre e fecha, começa aberto; 3 cargos e `Ver todos os cargos (N)`; se `positionsTotal` passar de `positions.length`, link `Ver os demais na notícia`.
  - Avisos: `Não foi possível consultar os editais agora. Tente novamente em instantes.` e `Nenhum edital encontrado.`
  - Paginação anterior/próxima preservando `q` e `uf`. Classes `dark:` como no layout.
- [ ] **Step 5:** menu: `{ name: 'Provas e Concursos', href: '/announcements', icon: BuildingLibraryIcon }` depois de `Disciplinas`.
- [ ] **Step 6:** `php artisan test` (somente as 5 falhas da linha de base) e `npm run build` sem erro.
- [ ] **Step 7:** conferir no navegador: lista, busca, abrir e fechar, tema escuro.
- [ ] **Step 8:** commit `feat(announcements): pagina de provas e concursos`.
