# ARQUITETURA — FASE 2
## Busca de modelos ao vivo, por caso concreto
**31/07/2026 · corrige a premissa da Fase 1**

---

## 1. A correção que muda tudo

A Fase 1 assumiu que seria preciso **baixar o acervo** para montar uma biblioteca local de modelos.
Está errado. O desenho correto é **consulta ao vivo**: quando o processo entra, o sistema pesquisa
no Projudi a peça mais adequada **àquele caso**, e baixa apenas os poucos candidatos finais.

| | Biblioteca local (descartado) | **Consulta ao vivo (adotado)** |
|---|---|---|
| Downloads | 11.280 | **3 a 5 por processo** |
| Frescor | congela na data da varredura | **sempre atual** |
| Armazenamento | dezenas de GB | marginal |
| Risco de bloqueio | alto — varredura em massa | **baixo — uso equivalente ao humano** |
| Cobertura | só o que foi varrido | **todo o acervo do magistrado** |

O acervo de 500 trechos deixa de ser candidato a biblioteca e passa a ter uma função só, que já
cumpre bem: **alimentar o DNA redacional**.

---

## 2. O motor

```
Análise aprovada pelo assessor  (checkpoint 1)
        │
        ▼
┌─────────────────────────────────────────────┐
│  ConstrutorDeConsulta                       │
│  análise jurídica → query com operadores    │
│  + filtros (magistrado, serventia, tipo)    │
└─────────────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────────────┐
│  ConectorProjudi.buscar()                   │
│  devolve N trechos com destaque             │
└─────────────────────────────────────────────┘
        │
        ▼
   Triagem barata  ── pontua os trechos, sem baixar nada
        │
        ▼  top 3–5
┌─────────────────────────────────────────────┐
│  ConectorProjudi.baixar(Id_Arquivo)         │
│  só os finalistas, íntegros                 │
└─────────────────────────────────────────────┘
        │
        ▼
   Reclassificação profunda  ── compara texto completo (§6.2)
        │
        ▼
   Apresentação com justificativa  (checkpoint 2)
```

**Duas fases de ranqueamento** porque o trecho é barato e o íntegro é caro. Pontuar 40 trechos
custa quase nada; baixar 40 documentos custa tempo e incomoda o servidor.

---

## 3. O construtor de consulta — a peça que decide a qualidade

A busca do Projudi aceita operadores:

| Operador | Efeito |
|---|---|
| `E` | conjunção |
| `OU` | disjunção |
| `NAO` | exclusão |
| `ADJ` | termos adjacentes |
| `PROX` | termos próximos |
| `$` | truncamento (radical) |

E filtros estruturados:

| Campo | Uso |
|---|---|
| `Id_Usuario` | **magistrado** — garante que o modelo é dele |
| `Id_Serventia` | vara |
| `Id_ArquivoTipo` | tipo de ato (Sentença = 14; demais a descobrir em runtime) |
| `DataInicial` / `DataFinal` | recorte temporal, para priorizar o recente |
| `ProcessoNumero` | busca direta por processo |

**Exemplo.** Análise aprovada indica: ação declaratória de inexistência de débito, negativação
indevida, ausência de notificação prévia, pedido de tutela de urgência, sentença de procedência.

```
Texto:            (declarat$ ADJ inexist$) E (negativa$ OU inscri$) E notifica$ NAO revelia
Id_Usuario:       9323          → Danilo
Id_ArquivoTipo:   14            → Sentença
DataInicial:      01/01/2024    → prioriza entendimento atual
```

A construção é híbrida: **regras** derivam classe, tipo de ato e recorte temporal da análise
estruturada; a **IA** propõe os termos de conteúdo. Nunca o contrário — deixar o modelo inventar
filtros produz consulta imprevisível.

Toda consulta executada fica registrada com seus resultados, para auditoria (§18) e para medir
qualidade (§22: taxa de aprovação do primeiro modelo).

---

## 3-A. CORREÇÃO — Turnstile protege a busca (31/07/2026)

Verificado ao vivo, contra o portal real. **Invalida a premissa do Modo A automático.**

O HAR mostra um POST sem `g-recaptcha-response`, sem cookies, devolvendo 29 resultados. Isso
levou à conclusão de que a busca era aberta. **A captura está desatualizada.** A página em
produção hoje carrega:

```html
<!-- inclua esse arquivo dentro do form que será submetido
     utilize o RecaptchaService para validar do lado do servidor -->
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTurnstileLoad"></script>
<div id="widget-container"></div>
<input id="g-recaptcha-response" type="hidden" name="g-recaptcha-response" value="" />
```

O Turnstile é substituto drop-in do reCAPTCHA: grava o token no campo de nome
`g-recaptcha-response`, validado no servidor por `RecaptchaService`. Seis POSTs sem token
devolveram HTTP 200 com a **página do formulário**, nunca resultados — falha silenciosa, sem
erro explícito.

O desafio é interativo (exige clique). Portanto:

| | Antes | Agora |
|---|---|---|
| Busca por HTTP direto | viável | ❌ **impossível sem burlar o desafio** |
| Modo A headless | previsto | ❌ **descartado** |
| Origem do token | — | **clique humano, sempre** |

Automatizar a resolução do desafio — resolvedor, forja de token, perfil que finge ser humano —
está vedado pelo §4.2 do escopo e não será implementado. A restrição é de projeto, não técnica.

### O que a verificação revelou de bom

O bloco `div.search-result` do HAR contém **8.517 caracteres**, terminando em *"Publique-se.
Registre-se. Intimem-se. Danilo Luiz Meireles dos Santos, Juiz de Direito"*. **A busca devolve o
ato inteiro, não um trecho.** Daí:

- `baixar()` deixa de ser necessário. O download só produz o PDF formatado, e o documento final é
  gerado pelo template do gabinete.
- O ranqueamento em duas fases (§2) perde a razão de ser: não há triagem barata *versus*
  reclassificação cara quando o texto completo já chegou na primeira resposta.
- Um único clique humano rende documentos completos.

### Estrutura do resultado (confirmada)

```html
<div class="search-result">
  <p><h4> 5041194-36.2025.8.09.0051
    <a onclick="abrirArquivo('ConsultaPublicacao', '543823046')"><i class="fa fa-download"></i></a>
  </h4></p>
  <p><b>Goiânia - 18ª Vara Cível e Ambiental</b></p>
  <p><b><i>DANILO LUIZ MEIRELES DOS SANTOS - (JUIZ 1º GRAU)</i></b></p>
  <p><b>Sentença</b></p>
  <p><b><i>Publicado em 16/07/2026 18:28:57</i></b></p>
  <p style="text-align:justify">…texto integral, destaques em &lt;em class="hlt1"&gt;…</p>
</div>
```

Contagem total em `<legend class="formLocalizarLegenda">N resultados encontrados</legend>`.
Codificação **ISO-8859-1** — decodificar como latin-1, nunca UTF-8.

### Pendência que só um humano resolve

A paginação traz **1 resultado por página** (29 resultados = 29 POSTs). Se cada POST exigir token
novo, é um clique por página — inviável. Se o servidor emitir cookie de sessão após o primeiro
desafio validado, o custo é um clique por sessão de trabalho — plenamente viável.

Só uma busca real, feita por pessoa autorizada, responde. É o próximo passo, e ele bloqueia o
desenho definitivo do conector.

---

## 4. Contrato do conector

```typescript
export interface ConectorAcervo {
  readonly modo: "projudi-navegador" | "importacao-assistida" | "base-interna";
  buscar(consulta: ConsultaModelo): Promise<TrechoResultado[]>;
  baixar(idArquivo: string): Promise<DocumentoIntegro>;
  disponivel(): Promise<boolean>;
}
```

Implementações previstas, todas satisfazendo o mesmo contrato (§4.2 do escopo):

- ~~**Modo A · navegador headless**~~ — **descartado** pelo §3-A: a busca exige token de desafio
  interativo. Automatizá-lo seria burlar CAPTCHA.
- **Modo A′ · clique assistido** — o sistema abre um navegador **visível** na máquina do assessor
  com os filtros fixos e a consulta já preenchidos; **a pessoa clica na verificação e em
  Consultar**; o sistema lê os resultados da mesma página. O humano está no circuito e resolve o
  desafio de fato — nada é contornado. Se o desafio reaparecer, o sistema **para** e pede novo
  clique, nunca tenta resolver sozinho.
- **Modo B · importação assistida** — o assessor exporta e o sistema indexa. Rede de segurança se
  o TJGO endurecer o acesso.
- **Modo D · base interna** — só o que já foi baixado antes.

Trocar de modo não toca no núcleo.

---

## 5. Cache: a biblioteca que se monta sozinha

Todo documento baixado é guardado com seus metadados e texto extraído.

Consequência: a cada processo trabalhado, o acervo local cresce **um pouco**, com material que
comprovadamente interessou. Em alguns meses há uma biblioteca real — construída pelo uso, sem
varredura, sem abuso e sem armazenar o que ninguém pediu.

Antes de ir ao Projudi, o sistema consulta o cache. Se já há modelo aderente e recente, nem sai
para a rede.

---

## 6. Limites de convivência

Mesmo com consulta ao vivo, o sistema conversa com um serviço público de terceiro:

- no máximo **uma busca + 5 downloads** por processo;
- **uma requisição por vez**, com intervalo entre elas;
- reaproveitar sessão do navegador entre chamadas do mesmo caso;
- cache antes de rede;
- se o TJGO passar a exigir reCAPTCHA de verdade, **parar** e migrar para o Modo B — nunca tentar
  contornar.

---

## 7. O que muda no diagnóstico da Fase 1

| Item da Fase 1 | Situação |
|---|---|
| "Biblioteca de modelos inviável" — risco **crítico** | ❌ **Removido.** A consulta ao vivo dispensa a biblioteca prévia |
| "Acervo truncado bloqueia o §6" | ❌ **Superado.** O acervo serve ao DNA; os modelos vêm ao vivo |
| "Sem URL não há como buscar o íntegro" | ❌ **Superado.** O `Id_Arquivo` vem em cada resultado da busca |
| Templates institucionais ausentes | ✅ **Resolvido** com o DOCX recebido |
| Falta base de despachos | ⚠️ **Deixa de importar** — despacho será buscado ao vivo como qualquer outro ato |

Restam como pendências reais: descobrir os `Id_ArquivoTipo` de Despacho e Decisão (autocomplete em
runtime) e implementar §17 (prompt injection).

---

## 8. Ordem de construção

1. **ConectorProjudi (Modo A)** — buscar e baixar. É o que destrava tudo. Validável isoladamente.
2. **ConstrutorDeConsulta** — análise → query. Determina a qualidade do resultado.
3. **Ranqueador em duas fases** — triagem por trecho, reclassificação por íntegro.
4. **Tela de modelos** (checkpoint 2) — comparação, justificativa, aprovação.
5. **Motor de template** sobre o DOCX recebido.
6. **Segurança e auditoria** antes de qualquer processo real.

O passo 1 é verificável em poucas horas e prova a viabilidade do conjunto.
