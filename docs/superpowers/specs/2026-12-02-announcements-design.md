# Provas e Concursos (/announcements)

## Intenção
Aluno explora editais abertos e vê os cargos de cada um, com dados da PCI Concursos.

## Fora do escopo
- Percentual estudado por cargo.
- "Alunos estudando" e selo "Em Alta" (a PCI não fornece).
- Seleção de cargo (os círculos do exemplo), até existir uma ação para ela.
- Pesquisa de provas anteriores.

## Abordagens
- A (escolhida): backend consulta a PCI na hora, com cache. Sem tabelas novas.
- B: importar editais para o banco. Exige migrations e agendamento.
- Navegador chamando a PCI: descartada, respostas grandes e sem cache.

## Desenho
- Rota `GET /announcements`, autenticada. Item "Provas e Concursos" na barra lateral.
- Título "Provas e Concursos". Subtítulo "Explore editais abertos e veja os cargos de cada um".
- Service Laravel chama `https://mcp.pciconcursos.com.br/mcp` (JSON-RPC `tools/call`, sem login), com timeout e cache de 1 hora.
- Sem termo: `listar_concursos` (até 30). Com termo: `pesquisar_concursos`. Com UF e sem termo: o filtro usa a UF sobre a lista, que é parcial.
- Busca por texto e filtro por UF (no lugar de "Filtros avançados"). Botão "Buscar".
- 10 editais por página, paginados no servidor.
- Card: logo, título, UF, vagas e salário, período de inscrição, link da notícia.
- Cargos: card abre e fecha; mostra 3 e "Ver todos os cargos". Se `cargos_total` passar dos recebidos, link para a notícia.
- "Não encontrou seu edital? Criar plano personalizado" leva ao onboarding.
- PCI indisponível: aviso na página, sem erro 500 e sem guardar a falha no cache.
- Estado vazio quando não houver resultado.

## Testes
Feature tests com HTTP simulado: lista, busca, paginação, falha da PCI e acesso sem login.

## A critério de quem implementa
Nomes de classes e componentes, e o visual seguindo `docs/design-system.md`.
