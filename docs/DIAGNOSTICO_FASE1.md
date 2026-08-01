# DIAGNÓSTICO — FASE 1
## Actus Rect · reconstrução do fluxo de apoio decisório
**31/07/2026 · somente leitura, nenhum código alterado**

---

## 1. O que existe e está bom

**Codebase** — `333liseu/Actus-Rect`, branch `main` (após o merge de hoje).

| | |
|---|---|
| Stack | Vite · React 18 · TypeScript · react-router-dom · Zustand · Tailwind · lucide-react · motion |
| Backend | Express (`server.ts`) + Prisma/SQLite |
| Tamanho | 6.427 linhas em `src/`, 31 arquivos |
| Telas | 10, todas funcionais e testadas hoje |
| IA | Camada de provedor já abstraída (`server/ai/provider.ts`), com dois adaptadores |

**Reaproveitar integralmente:** o layout aninhado (`CaseLayout`), o store Zustand, os componentes (`PhaseHeader`, `Toasts`, `EmptyState`, `FallbackBanner`), o `api/client.ts`, o `lib/domain/phases.ts`, o schema Prisma e — importante — a abstração de IA, que já atende ao §13 do escopo (interface por tarefa, troca de provedor sem tocar no núcleo).

**As telas do handoff já cobrem** boa parte das etapas 2 e 3 do fluxo desejado: Triagem faz a separação documental, Leitura Guiada faz a análise por peça, Consolidação sintetiza, Mapa de Fatos cruza fato × prova.

---

## 2. O problema central do acervo

> ### ⚠️ O corpus de 500 sentenças está truncado. Não são sentenças — são *trechos* de resultado de busca.

`sentencas_DANILO_20260420_2216.xlsx` · 500 linhas × 7 colunas

| Métrica | Valor |
|---|---|
| Comprimento médio do texto | **2.647 caracteres** |
| Linhas com mais de 3.000 caracteres | **0** |
| Coluna `URL` preenchida | **0 de 500** |
| Coluna `Comarca / Vara` preenchida | 10 de 500 |
| Coluna `Data Publicacao` preenchida | 440 de 500 |
| Linhas com resíduo de HTML da página de busca | 41 |

O próprio texto capturado contém a interface da busca — *"11280 resultados encontrados para o filtro da pesquisa · Tempo de resposta: (9 milissegundos)"*. Ou seja: a exportação pegou a **página de resultados**, com os trechos destacados, e não os documentos.

**Consequências:**

1. **Serve para extrair estilo.** Fórmulas de abertura, transição, dispositivo e léxico aparecem nos trechos — e o DNA já produzido comprova isso.
2. **Não serve como biblioteca de modelos.** O §6 do escopo exige recuperar *o modelo mais adequado* e permitir que o assessor abra o documento íntegro, compare estruturas e aproveite o dispositivo. Não se pode reaproveitar um trecho de 2.600 caracteres como modelo de sentença.
3. **Sem URL não há como buscar o íntegro depois.** A coluna existe mas está vazia em 100% das linhas.

**O acervo real é maior:** a própria busca informa **11.280 resultados** para o filtro usado. Foram capturados 500.

---

## 3. O DNA redacional — pronto e bom, com uma ressalva

Dois relatórios, ambos bem construídos:

**`DNA_Redacional_Danilo_Actus_Rect.md`** (42 KB) — estrutura da sentença em 10 subseções, fórmulas de abertura/transição/fechamento, léxico preferencial, expressões estereotípicas. Achados fortes e verificáveis:

- 92% abrem com *"Cuidam os autos de"* ou *"Trata-se de"*
- 97% transitam para a fundamentação com *"DECIDO"*
- 249 sentenças usam ***"Ex positis"* como marcador dispositivo — e nenhuma usa alternativa**
- Encerramento invariável: *"É a decisão. Publique-se. Registre-se. Intimem-se."*

**`# DNA VISUAL E DE FORMATAÇÃO DO MAG.txt`** (37 KB) — 8 zonas visuais mapeadas, do cabeçalho institucional à assinatura e rodapé do sistema. Base: 6 PDFs.

**Ressalva:** o DNA declara *"1.323.616 caracteres analisados"* — que é exatamente 500 × 2.647, o corpus truncado. As conclusões sobre **fórmulas e léxico são sólidas** (aparecem nos trechos). As conclusões sobre **extensão e proporção entre seções** são inferências sobre material incompleto — o relatório afirma sentenças de 3.000 a 5.000 caracteres, faixa que não existe no arquivo.

*Todos os arquivos estão duplicados (`X` e `X (1)`), com hashes idênticos.*

---

## 4. A integração com o Projudi

`projudi.tjgo.jus.br.har` · 32 requisições · **uma única chamada relevante**:

```
POST https://projudi.tjgo.jus.br/ConsultaPublicacao
resposta: 200 · text/html · iso-8859-1 · 54 KB · 173 ms
sem cookies de sessão na captura
```

**Parâmetros (12):**

| Parâmetro | Exemplo | Função |
|---|---|---|
| `tipoConsulta` | `campo` | modo de busca |
| `Texto` | `ação declaratória scr` | termos, com suporte a operadores |
| `Id_Serventia` | `609` | 18ª Vara Cível e Ambiental de Goiânia |
| `Id_Usuario` | `9323` | magistrado (Danilo) |
| `Id_ArquivoTipo` | `14` | Sentença |
| `PaginaAtual`, `PosicaoPaginaAtual`, `CaixaTextoPosicionar` | | paginação |

**Leitura técnica:**

- É a **Consulta Pública de Publicações** — dados públicos, sem autenticação na captura. Usar é legítimo.
- A resposta é **HTML em iso-8859-1**, com `.search-result` e destaques `.hlt1`. Exige parser e conversão de encoding.
- **É exatamente a origem da planilha** — e explica a truncagem: este endpoint devolve trechos, não documentos.
- A captura **não contém** o download do íntegro. O HAR anterior (`...br78.har`) mostrava `GET /MovimentacaoArquivo?AJAX=ajax&Id_Movimentacao=...`, que parece ser o caminho para o documento — mas veio com 342 bytes de JSON, insuficiente para confirmar.

**Falta capturar:** a navegação de um resultado até o PDF da sentença. Sem isso, não há como montar a biblioteca de modelos íntegros.

---

## 5. O que não foi fornecido

| Item exigido pelo escopo | Situação |
|---|---|
| **Templates institucionais** (timbre, logomarca, DOCX modelo) | ❌ Não localizados em lugar nenhum |
| Acervo de decisões **íntegras** | ❌ Só trechos |
| Captura do download do documento no Projudi | ❌ Ausente |
| Modelos de despacho e decisão interlocutória | ❌ Só sentenças (500/500 do tipo `Sentenca`) |

O §10 exige que a saída preserve fonte, margens, recuos, cabeçalho, rodapé, logomarca e assinatura — "templates reais, não referência visual". O DNA visual descreve as 8 zonas, o que permite **reconstruir** o layout, mas não substitui o arquivo original do gabinete.

---

## 6. Riscos identificados

| Risco | Gravidade | Observação |
|---|---|---|
| Biblioteca de modelos inviável com o acervo atual | **Crítico** | É o núcleo estratégico do sistema (§6) |
| `prisma/dev.db` versionado no git | Alto | Já causou perda do banco no merge de hoje |
| Repositório `Actus-` público com `.env` commitado | Alto | Verificar e revogar credenciais |
| Sem templates institucionais | Alto | Bloqueia o §10 |
| Parser de HTML iso-8859-1 frágil a mudanças no Projudi | Médio | Mitigar com a camada adaptadora do §4.2 |
| Prompt injection via documentos processuais | Médio | §17 ainda não implementado |
| Chunk único de 683 KB no build | Baixo | Otimização, não bloqueio |

---

## 7. Proposta de sequência

A ordem do §25 é boa, com uma inversão necessária: **resolver o acervo antes de construir a busca de modelos**, porque a busca é o núcleo e depende dele.

**Passo 0 — desbloquear o acervo** *(pré-requisito de tudo)*
Capturar no Projudi a navegação de um resultado até o documento íntegro, e a partir daí construir o coletor. Sem isso, o §6 não sai do papel.

**Passo 1 — MVP do fluxo, com o que já existe**
Importação → análise → validação → geração → exportação, usando as telas atuais e o DNA já produzido. A busca de modelos entra com o acervo que houver, mesmo parcial.

**Passo 2 — DNA como estrutura versionada**
Hoje é documento em Markdown. O §8 pede estrutura configurável, versionada e auditável — migrar para tabela com versões.

**Passo 3 — motor de templates**
Depende dos arquivos do gabinete. Enquanto não vierem, reconstruir a partir do DNA visual e marcar como provisório.

**Passo 4 — segurança e auditoria** *(§16, §17, §18)*
Antes de qualquer uso com processo real.

---

## 8. Três perguntas que mudam o plano

1. **Dá para capturar o download do documento íntegro no Projudi?** É o que desbloqueia a biblioteca de modelos. Se não for possível, o Modo B do §4.2 (importação assistida) vira o caminho principal e o assessor precisará exportar os documentos.

2. **Existem os arquivos institucionais do gabinete** — um DOCX com timbre, cabeçalho e assinatura? Sem eles o §10 fica em reconstrução aproximada.

3. **O escopo inclui despachos e decisões interlocutórias?** O acervo tem apenas sentenças. Se o assessor precisa de modelo de despacho, não há base.

---

*Nenhum arquivo do projeto foi alterado nesta fase.*

---

# ADENDO — 31/07/2026, após novos materiais

## A. Template institucional — RECEBIDO ✅

`Modelo Timbre e Formatação.docx` · 20 KB · uma **DECISÃO** real, completa.

| Atributo | Valor |
|---|---|
| **Papel** | **23,25 × 32,67 cm — formato Ofício, não A4** |
| Margens | sup 1,73 · inf 1,48 · esq 2,00 · dir 2,50 cm |
| Rodapé | a 1,15 cm da borda |
| Fonte | **Arial MT**, corpo a **10,5 pt** |
| Recuo de 1ª linha | **1,85 cm** |
| Entrelinha | **1,1875** no corpo · **2,1875** nos blocos institucionais |
| Imagens | 2 · brasão 37×37 px no corpo, selo 40×54 px no **rodapé** |

**Estrutura confirmada, e bate com o DNA:**

```
[Heading 1, centralizado]  ESTADO DE GOIÁS / PODER JUDICIÁRIO / COMARCA DE GOIÂNIA
[Normal, negrito, 10,5]    18ª VARA CÍVEL E AMBIENTAL    AUTOS Nº ...
[Heading 1]                D E C I S Ã O
[Normal, justificado]      Cuidam os autos de ...
[Body Text, justificado]   Na inicial, a parte autora alega ...
[Body Text]                Foram acostados documentos. É o que consta.
[Heading 1]                DECIDO.
[Body Text]                Inicialmente, verifica-se ...
[Heading 2]                "Art. 300. A tutela de urgência ..."   ← citações
[...]                      É a decisão. / Intimem-se.
[Centralizado]             Danilo Luiz Meireles dos Santos — Juiz de Direito
[Justificado]              1 EMENTA: ...                          ← notas de rodapé
```

> Isto **desbloqueia o §10**. Há template real, com estilos nomeados (`Heading 1`, `Heading 2`, `Body Text`),
> o que permite gerar por substituição de conteúdo preservando a formatação — sem reconstruir do zero.

**Nota:** o acervo só tinha `Sentenca`; este modelo é uma **decisão interlocutória**. Amplia a cobertura
de tipos de ato, mas ainda falta base para despachos.

---

## B. Download no Projudi — mecanismo mapeado ⚠️

Cada resultado da busca traz:

```html
<a href="#" title="Clique aqui para fazer o download do arquivo completo"
   onclick="abrirArquivo('ConsultaPublicacao', '543823046')">
```

E a função, definida na própria página:

```javascript
function abrirArquivo(action, id){
  var token = $('#g-recaptcha-response').val();
  $('<form action="'+ encodeURI(action + '?PaginaAtual=1&Id_Arquivo=' + id +
    '&g-recaptcha-response=' + token) +'" method="post"></form>')
    .appendTo('body').submit().remove();
}
```

### Sobre o reCAPTCHA

O código lê `#g-recaptcha-response`, **mas o widget não é renderizado nesta página**: não há
`recaptcha/api.js`, não há `data-sitekey`, não há nenhuma requisição ao Google no HAR. O campo
existe no código e vai vazio.

**Não há captcha a contornar** — o §4.2 do escopo é respeitado. Mas é dependência frágil: se o
TJGO ativar o widget, o fluxo quebra e aí **não se deve** tentar burlar.

### Teste realizado (uma requisição)

```
POST /ConsultaPublicacao?PaginaAtual=1&Id_Arquivo=543823046&g-recaptcha-response=
→ 200 · text/html · 43.795 bytes · devolveu a página de busca, não o PDF
```

**O download exige o contexto de sessão do formulário.** Não é um GET sem estado.

### Caminho recomendado

**Navegador headless (Playwright)** replicando o que o usuário faz: abrir a consulta, submeter a
busca, clicar no botão de download, capturar o arquivo. Não burla nada — é a mesma sequência de um
humano, apenas automatizada, sobre dado público.

Encaixa no **Modo A** do §4.2 com implementação por automação de navegador. Mantém o adaptador
isolado, como o escopo exige, permitindo trocar por Modo B (importação assistida) se o TJGO
endurecer o acesso.

**Ritmo:** limitar concorrência e inserir intervalo entre requisições. São 11.280 documentos;
baixar em rajada é abuso e convida bloqueio.

---

## C. Situação das três perguntas

| # | Pergunta | Resposta |
|---|---|---|
| 1 | Dá para baixar o íntegro? | **Sim**, mas requer sessão de navegador. Mecanismo mapeado. |
| 2 | Há template institucional? | **Sim**, recebido e dissecado. §10 desbloqueado. |
| 3 | Cobre despachos e interlocutórias? | **Parcial** — agora há modelo de decisão; falta base de despachos. |

**O bloqueio crítico do §2 deixa de ser bloqueio:** com o coletor por navegador, dá para montar a
biblioteca de modelos íntegros a partir dos 11.280 resultados.
