# AUDITORIA DO FRONT-END — Actus Rect → DECISIUM
**Fase 1 do plano de reconstrução · 31/07/2026**

Levantamento do estado atual antes de qualquer alteração, conforme §44 e §48.

---

## 1. Stack

| Camada | Tecnologia | Situação |
|---|---|---|
| Build | **Vite 6** | manter — §35 pede Next.js *"caso compatível"*, e não é |
| UI | React 19 + TypeScript 5.7 | manter |
| Estilo | **Tailwind 4** (`@theme`) | manter, reescrever tokens |
| Rotas | react-router-dom 7 | manter |
| Estado | Zustand 5 | manter |
| Formulários | react-hook-form + zod | manter |
| Tabelas | @tanstack/react-table | manter |
| Ícones | lucide-react | manter |
| Animação | motion 12 | manter, restringir a microinterações |
| Servidor | Express 4 + Prisma 5 + SQLite | **não tocar** |
| IA | provider (Gemini \| claude-cli) | **não tocar** |

**Decisão sobre a stack.** O §35 sugere Next.js, mas o projeto é uma SPA Vite servida pelo
próprio Express, que também expõe a API e o Prisma. Migrar para Next significaria reescrever o
servidor, o roteamento e o deploy — sem ganho para o produto. O §35 admite a exceção
(*"não migre stack sem justificativa"*), e a justificativa é essa. **Vite fica.**

Ausentes e necessários: `@tanstack/react-query`, `@radix-ui/*`, editor (`tiptap`), `pdfjs-dist`,
`vitest`, `@playwright/test`, `storybook`.

---

## 2. Rotas

**Nível raiz** (`ShellLayout`)

| Rota | Página | Linhas |
|---|---|---|
| `/` | Landing | 109 |
| `/dashboard` | Dashboard | 307 |
| `/case/new` | NewCase | 292 |
| `/settings` | Settings | 186 |

**Nível processo** (`CaseLayout`, `/case/:id`)

| Rota | Página | Linhas |
|---|---|---|
| `(index)` | PhaseAuditor | 224 |
| `overview` | Workspace | 217 |
| `triage` | Triage | 432 |
| `reading` | **Reading** | **1.103** |
| `consolidation` | Consolidation | 485 |
| `factsmap` | FactsMap | 475 |
| `matrix` | PhaseMatrix | 116 |
| `draft` | PhaseDraft | 156 |
| `shield` | PhaseShield | 166 |
| `export` | PhaseExport | 197 |
| `chat` | CopilotChat | 234 |
| `report` | InteractiveReport | 378 |
| `comparison` | Comparison | 255 |

**17 páginas, 4.032 linhas.** Nenhuma rota de autenticação.

---

## 3. O problema central

```
17 páginas   ·   6 componentes compartilhados
```

`Brand` (57), `Toasts` (76), `PhaseHeader` (31), `EmptyState` (26), `FallbackBanner` (17),
`Spinner` (14) — **221 linhas de componente para 4.032 de página**.

Não existe design system. Cada página repete classes Tailwind inline: botões, cartões, campos e
tabelas foram escritos de novo em cada arquivo. Consequência prática: mudar a identidade exige
editar as 17 páginas, e qualquer divergência de espaçamento ou cor é invisível até alguém
comparar duas telas lado a lado.

Isto é o que torna a §7 (design system) a primeira etapa obrigatória, e não um refinamento.

---

## 4. Lacunas frente à especificação

| §  | Exigência | Estado |
|---|---|---|
| 7 | ~45 componentes de design system | **6 existem** |
| 9 | Tela de login, 2FA, recuperação | **não existe** |
| 14 | Visualizador de PDF | **não existe** |
| 20 | Editor de minuta | **não existe** (só exibição) |
| 22 | Revisão pré-assinatura | parcial (`PhaseShield`) |
| 24 | Biblioteca de modelos | **não existe** |
| 21 | DNA redacional | **não existe** na UI |
| 17 | Busca e comparação de modelos | `Comparison` compara *casos*, não modelos |
| 28 | Dark mode | **zero** ocorrências de `dark:` |
| 30 | Acessibilidade WCAG 2.2 AA | não verificada |
| 41 | Testes | **nenhum** — sem vitest, sem playwright |
| 42 | Storybook | **não existe** |

---

## 5. Contratos com o backend — preservar integralmente

```
GET    /api/system/status

GET    /api/cases                       POST   /api/cases
GET    /api/cases/:id                   PATCH  /api/cases/:id
DELETE /api/cases/:id                   POST   /api/cases/:id/duplicate
POST   /api/cases/:id/files             DELETE /api/cases/:id/files/:fileId

POST   /api/cases/:id/phases/:n         PATCH  /api/cases/:id/phases/:n/approve
POST   /api/cases/:id/phases/:n/regenerate
POST   /api/cases/:id/pipeline

GET    /api/cases/:id/chat              POST   /api/cases/:id/chat
DELETE /api/cases/:id/chat

POST   /api/comparisons                 GET    /api/comparisons
GET    /api/comparisons/:id             DELETE /api/comparisons/:id

GET    /api/cases/:id/report.html        GET    /api/cases/:id/sentence.txt
GET    /api/cases/:id/sentence.docx-mock GET    /api/cases/:id/artifacts

POST   /api/demo/seed                   POST   /api/demo/reset
```

O §37 e o §45 proíbem quebrar esses contratos. **O backend continua falando "fases 1 a 5".**

### A ponte de vocabulário

O domínio atual organiza tudo em cinco fases numeradas. A especificação nova descreve um fluxo em
linguagem de produto. Os dois convivem por meio de uma camada de tradução no front — o backend
não muda:

| Backend | Fase atual | Vocabulário DECISIUM |
|---|---|---|
| `phases/1` | Auditoria Probatória | Análise do processo |
| `phases/2` | Matriz da Decisão | Linha jurídica |
| `phases/3` | Redação da Minuta | Minuta |
| `phases/4` | Blindagem | Revisão |
| `phases/5` | Exportação | Exportação |

A busca de modelos (§17, §18) **não tem correspondente no backend** — é funcionalidade nova,
sustentada pelo acervo local em construção (`server/acervo/`).

---

## 6. O que se aproveita

**Aproveitar com reescrita visual:** `Dashboard`, `NewCase`, `Triage`, `Reading`, `FactsMap`,
`Consolidation`, `PhaseShield`, `PhaseExport`. A lógica de dados e o consumo da API estão
corretos; o que muda é a apresentação.

**Aproveitar como está:** `src/api/client.ts`, `src/store.ts`, `src/lib/usePhaseData.ts`,
`src/lib/domain/phases.ts` (com renomeação dos rótulos).

**Substituir:** `Landing` (vira tela de login), `Brand` (nova identidade), `PhaseHeader`,
`Spinner`, `EmptyState`, `FallbackBanner` — todos absorvidos pelo design system.

**Criar:** login, visualizador de documentos, editor de minuta, busca e comparação de modelos,
biblioteca, DNA redacional, auditoria, custos.

---

## 7. Pendências de identidade

- `index.html` tem `<title>My Google AI Studio App</title>` e `lang="en"` — sobra do andaime
  original, visível na aba do navegador
- "Actus" aparece em **12 arquivos**
- Sem favicon, sem manifest, sem meta tags
- Fontes atuais: Inter + Playfair Display + JetBrains Mono

---

## 8. Ordem de execução

1. **Design system** — tokens, tipografia, dark mode, componentes base
2. **Identidade** — marca, favicon, títulos, substituição de "Actus Rect"
3. **Shell** — sidebar, cabeçalho contextual, layout
4. **Login**
5. **Fluxo principal** — novo processo → análise → aprovação → modelos → minuta → revisão → exportação
6. **Áreas secundárias** — biblioteca, DNA, configurações, auditoria
7. **Testes, Storybook, acessibilidade**

O passo 1 destrava todos os outros: sem ele, cada tela seria reescrita à mão e divergiria de novo.
