"""
Coletor de acervo — Projudi/TJGO
=================================

Reescrita do `coletar_sentencas_projudi.py`. Mesma estratégia de acesso, que é
a correta: conecta ao **seu Chrome já aberto**, você faz a busca e resolve o
Cloudflare, e o script apenas lê os resultados e avança a paginação. O script
não toca no desafio e não abre navegador próprio.

O que mudou é a qualidade do que sai.

    Antes                                  Agora
    texto cortado em 3000 chars            texto integral (~8.500 chars)
    janela fixa de HTML ao redor do nº     bloco <div class="search-result">
    nº de processo por regex global        nº do <h4> do próprio bloco
    Id_Arquivo descartado                  capturado
    data/vara vazias                       extraídas dos <p> certos
    xlsx reescrito a cada 50 registros     JSONL append, à prova de queda
    recomeçar = perder tudo                retoma de onde parou
    paginação por texto do link            função submitForm() da própria página

PRÉ-REQUISITOS
--------------
    pip install playwright openpyxl
    playwright install chromium      (só se for usar navegador próprio; aqui não é)

COMO RODAR
----------
1. Feche o Chrome. Reabra com depuração remota:

   "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" ^
       --remote-debugging-port=9222 ^
       --user-data-dir="C:\\Users\\penae\\AppData\\Local\\Google\\Chrome\\User Data"

2. No Chrome, vá em projudi.tjgo.jus.br/ConsultaPublicacao, monte a busca
   (magistrado + tipo de arquivo), resolva o Cloudflare e clique em Consultar.

3. Com os resultados na tela:

       python coletar_acervo_projudi.py

   Pode interromper com Ctrl-C a qualquer momento. Rodar de novo continua de
   onde parou, contanto que a busca na tela seja a mesma.


COLETA EM FATIAS  (recomendado acima de ~5.000 documentos)
----------------------------------------------------------
Um acervo de 90 mil páginas não sobrevive a uma corrida única: o desafio
interrompe, a máquina dorme, a sessão cai. Divida por período, usando os campos
Data Inicial / Data Final da própria busca.

O script identifica a fatia pelos filtros que estão no formulário e guarda o
progresso de cada uma em `acervo_estado.json`. Terminar uma fatia não interfere
nas outras, e reabrir uma já concluída ele avisa e sai.

Vá do mais recente para o mais antigo:

    01/01/2026 – 31/12/2026     ← comece por aqui
    01/01/2025 – 31/12/2025
    01/01/2024 – 31/12/2024
    ...

Assim, se a coleta parar no meio do caminho, o que você já tem é a parte que
mais serve como modelo: mesmo CPC, mesma jurisprudência, mesmo estilo atual do
magistrado. Uma sentença de 2011 é um modelo pior por definição.

Rode uma fatia por vez, para cada tipo de ato (Sentença, Decisão, Despacho).
Tudo cai no mesmo arquivo de saída, sem duplicar: a identidade é o Id_Arquivo.
"""

import asyncio
import json
import os
import re
import sys
from datetime import datetime
from html import unescape

try:
    from playwright.async_api import async_playwright
except ImportError:
    sys.exit("Falta o Playwright:  pip install playwright")


# ─────────────────────────── configuração ───────────────────────────

TIPO_ATO = os.environ.get("TIPO_ATO", "Sentenca")   # só rotula a saída
SAIDA = f"acervo_{TIPO_ATO.lower()}.jsonl"          # um JSON por linha
LIMITE = int(os.environ.get("LIMITE", "0"))          # 0 = sem limite
DELAY = float(os.environ.get("DELAY", "5"))          # segundos entre páginas
# `localhost` pode resolver para IPv6 (::1) antes de IPv4, e o Chrome escuta a
# porta de depuração só em 127.0.0.1 — daí o ECONNREFUSED ::1:9222. Tenta os
# endereços em ordem, começando pelo que funciona sempre.
CDP_CANDIDATOS = [
    os.environ.get("CDP", ""),
    "http://127.0.0.1:9222",
    "http://localhost:9222",
    "http://[::1]:9222",
]

# Recorte temporal. O filtro principal é o do formulário (Data Inicial/Final);
# este aqui é rede de segurança, para o caso de a busca vir sem data ou com
# data errada. Documento fora da faixa não entra no acervo.
ANO_MIN = int(os.environ.get("ANO_MIN", "2025"))
ANO_MAX = int(os.environ.get("ANO_MAX", "2026"))
# Sem filtro de data na busca, a coleta caminha do recente para o antigo.
# Encerra depois desta sequencia de documentos anteriores a ANO_MIN.
PARAR_APOS_ANTIGOS = int(os.environ.get("PARAR_APOS_ANTIGOS", "30"))


ESTADO = "acervo_estado.json"
LOG = "acervo_coleta.log"


def log(msg):
    linha = f"[{datetime.now():%d/%m %H:%M:%S}] {msg}"
    print(linha, flush=True)
    try:
        with open(LOG, "a", encoding="utf-8") as f:
            f.write(linha + "\n")
    except Exception:
        pass


# ─────────────────────────── estado entre execuções ───────────────────────────
#
# Numa coleta de 91 mil páginas, "quantos eu já peguei" não serve como marcador:
# qualquer interrupção, página repetida ou resultado sem bloco desalinha a conta.
# O marcador confiável é a posição que o próprio formulário do Projudi carrega,
# guardada por fatia de busca.

def carregar_estado():
    if os.path.exists(ESTADO):
        try:
            with open(ESTADO, encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            log("estado ilegível — recomeçando o controle de fatias")
    return {"fatias": {}}


def salvar_estado(estado):
    tmp = ESTADO + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(estado, f, ensure_ascii=False, indent=2)
    os.replace(tmp, ESTADO)   # troca atômica: nunca deixa estado pela metade


# ─────────────────────────── extração ───────────────────────────

# O bloco de resultado tem forma estável:
#   <div class="search-result">
#     <p><h4> NUMERO <a onclick="...abrirArquivo('ConsultaPublicacao','ID')..."></a></h4></p>
#     <p><b>VARA</b></p>
#     <p><b><i>MAGISTRADO - (JUIZ 1º GRAU)</i></b></p>
#     <p><b>TIPO</b></p>
#     <p><b><i>Publicado em DD/MM/AAAA HH:MM:SS</i></b></p>
#     <p style="text-align:justify">TEXTO INTEGRAL</p>
#   </div>

RE_BLOCO = re.compile(
    r'<div class="search-result">(.*?)(?=<div class="search-result">|<div class="paginacao|</form>)',
    re.S | re.I,
)
RE_ID = re.compile(r"abrirArquivo\(\s*'[^']*'\s*,\s*'(\d+)'\s*\)")
RE_NUM = re.compile(r"<h4>\s*([\d.\-]{20,30})")
RE_TEXTO = re.compile(r'<p style="text-align:justify">(.*?)</p>', re.S | re.I)
RE_PS = re.compile(r"<p>(.*?)</p>", re.S | re.I)
RE_DATA = re.compile(r"Publicado em\s+(\d{2}/\d{2}/\d{4})(?:\s+([\d:]{5,8}))?")
RE_TOTAL = re.compile(r"(\d+)\s+resultados?\s+encontrados")
RE_TAGS = re.compile(r"<[^>]+>")


def limpar(html_frag):
    """Remove marcação e normaliza espaços, preservando o texto."""
    txt = RE_TAGS.sub(" ", html_frag)
    return re.sub(r"\s+", " ", unescape(txt)).strip()


def extrair_blocos(html):
    """Devolve um registro por div.search-result. Nada fora do bloco entra."""
    achados = []
    for bruto in RE_BLOCO.findall(html):
        m_id = RE_ID.search(bruto)
        m_num = RE_NUM.search(bruto)
        m_txt = RE_TEXTO.search(bruto)
        if not m_id or not m_txt:
            continue

        # Os <p> simples carregam vara, magistrado e tipo, nessa ordem.
        campos = [limpar(p) for p in RE_PS.findall(bruto)]
        campos = [c for c in campos if c and not c.startswith(m_num.group(1) if m_num else "\0")]

        vara = campos[0] if len(campos) > 0 else ""
        magistrado = campos[1] if len(campos) > 1 else ""
        tipo = campos[2] if len(campos) > 2 else ""

        data = hora = ""
        m_data = RE_DATA.search(bruto if "Publicado em" in bruto else "")
        if m_data:
            data, hora = m_data.group(1), (m_data.group(2) or "")

        achados.append(
            {
                "id_arquivo": m_id.group(1),
                "numero_processo": m_num.group(1).strip() if m_num else "",
                "vara": vara,
                "magistrado": re.sub(r"\s*-\s*\(.*?\)\s*$", "", magistrado).strip(),
                "tipo": tipo,
                "data_publicacao": data,
                "hora_publicacao": hora,
                "texto": limpar(m_txt.group(1)),   # íntegro, sem truncar
                "coletado_em": datetime.now().isoformat(timespec="seconds"),
            }
        )
    return achados


# ─────────────────────────── persistência ───────────────────────────

def ids_ja_coletados(caminho):
    """Lê o que já existe para permitir retomada. Ignora linhas corrompidas."""
    vistos = set()
    if not os.path.exists(caminho):
        return vistos
    with open(caminho, encoding="utf-8") as f:
        for linha in f:
            try:
                vistos.add(json.loads(linha)["id_arquivo"])
            except Exception:
                continue
    return vistos


def gravar(caminho, registros):
    """Append imediato: uma queda perde no máximo a página corrente."""
    with open(caminho, "a", encoding="utf-8") as f:
        for r in registros:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")


# ─────────────────────────── navegação ───────────────────────────

async def html_da_pagina(page, tentativas=5):
    for _ in range(tentativas):
        try:
            h = await page.content()
            if h and len(h) > 1000:
                return h
        except Exception:
            pass
        await asyncio.sleep(1.5)
    return ""


async def ler_formulario(page):
    """
    Lê os campos do formulário direto do DOM. Duas coisas vêm daqui:

    - `posicao`: onde a paginação realmente está, sem depender de contagem;
    - a identidade da fatia (tipo de ato + intervalo de datas), que permite
      drenar o acervo em pedaços e saber quais já terminaram.
    """
    try:
        return await page.evaluate(
            """() => {
                const v = id => (document.getElementById(id) || {}).value || "";
                return {
                    posicao: parseInt(v('PosicaoPaginaAtual') || '0', 10) || 0,
                    tipo: v('ArquivoTipo'),
                    id_tipo: v('Id_ArquivoTipo'),
                    data_ini: v('DataInicial'),
                    data_fim: v('DataFinal'),
                    magistrado: v('Usuario'),
                    texto: v('Texto'),
                };
            }"""
        )
    except Exception:
        return None


def chave_fatia(form):
    """Identifica a busca corrente. Fatias diferentes têm progresso separado."""
    if not form:
        return "desconhecida"
    periodo = f"{form.get('data_ini') or 'inicio'}_{form.get('data_fim') or 'fim'}"
    return f"{form.get('tipo') or 'todos'}|{periodo}|{form.get('texto') or ''}".strip()


async def ir_para_posicao(page, pos):
    """
    Usa a função que a própria página define para paginar:

        function submitForm(pos){
            AlterarValue('PaginaAtual','2');
            AlterarValue('PosicaoPaginaAtual', pos);
            FormSubmit('Formulario');
        }

    É o mesmo caminho do clique, e funciona em qualquer posição — ao contrário
    de procurar um link com o texto do número da página, que não existe quando
    há milhares de resultados.
    """
    try:
        await page.evaluate(f"submitForm({int(pos)})")
        return True
    except Exception:
        pass
    # Recurso alternativo: link "Próxima"
    for rotulo in ("Próxima", "Proxima", ">>", ">"):
        try:
            link = page.locator(f"a:has-text('{rotulo}')").first
            if await link.is_visible():
                await link.click()
                return True
        except Exception:
            continue
    return False


def situacao_temporal(registro):
    """
    -1 = anterior à faixa · 0 = dentro · 1 = posterior · None = sem data legível

    Sem data não descarta: a ausência é falha de extração, e jogar fora por
    isso perderia documento bom. O filtro barra o que comprovadamente está
    fora, não o que é duvidoso.
    """
    d = registro.get("data_publicacao") or ""
    m = re.search(r"/(\d{4})$", d)
    if not m:
        return None
    ano = int(m.group(1))
    if ano < ANO_MIN:
        return -1
    if ano > ANO_MAX:
        return 1
    return 0


def no_periodo(registro):
    return situacao_temporal(registro) in (0, None)


def parece_bloqueado(html):
    """A busca voltou ao formulário? Sinal de desafio pendente ou sessão perdida."""
    return "search-result" not in html and ("turnstile" in html.lower() or "Consultar" in html)


# ─────────────────────────── laço principal ───────────────────────────

async def coletar():
    log("=" * 60)
    log(f"COLETOR DE ACERVO — PROJUDI/TJGO   ({TIPO_ATO})")
    log("=" * 60)
    log(f"saída  : {SAIDA}")
    log(f"limite : {LIMITE or 'sem limite'}")
    log(f"pausa  : {DELAY}s entre páginas")

    vistos = ids_ja_coletados(SAIDA)
    if vistos:
        log(f"retomando: {len(vistos)} registros já coletados serão pulados")

    async with async_playwright() as p:
        browser = None
        erros = []
        for alvo in [c for c in CDP_CANDIDATOS if c]:
            try:
                browser = await p.chromium.connect_over_cdp(alvo)
                log(f"conectado ao Chrome em {alvo}")
                break
            except Exception as e:
                erros.append(f"{alvo}: {str(e).splitlines()[0][:70]}")

        if browser is None:
            log("não consegui conectar ao Chrome:")
            for e in erros:
                log(f"   {e}")
            log("")
            log("Causas comuns, em ordem de frequência:")
            log("  1. o Chrome foi aberto SEM --remote-debugging-port=9222")
            log("  2. havia um Chrome já rodando, e a nova janela apenas se")
            log("     anexou a ele — nesse caso a porta não abre. Feche TODAS")
            log("     as janelas (confira no Gerenciador de Tarefas) e reabra")
            log("  3. o Chrome está aberto num perfil diferente do informado")
            log("")
            log("Para testar se a porta está de pé, abra no navegador:")
            log("  http://127.0.0.1:9222/json/version")
            log("Se aparecer um JSON, a porta está certa. Se der erro, é a causa.")
            return

        # Todas as abas do Projudi, não só a primeira.
        #
        # Com mais de uma aberta, pegar a primeira é loteria: costuma cair na
        # busca antiga enquanto a pessoa olha a nova. Aqui elas são listadas
        # com o que cada uma tem na tela, e quem escolhe é o operador.
        abas = []
        for ctx in browser.contexts:
            for pg in ctx.pages:
                if "projudi" in pg.url.lower():
                    abas.append(pg)

        if not abas:
            log("nenhuma aba do Projudi aberta. Abra a consulta e rode de novo.")
            return

        async def resumo(pg):
            try:
                h = await pg.content()
            except Exception:
                return "(não consegui ler)"
            m = RE_TOTAL.search(h)
            n = len(re.findall(r'<div class="search-result"', h))
            f = await ler_formulario(pg)
            filtros = chave_fatia(f) if f else "?"
            return f"{m.group(1) + ' resultados' if m else 'sem resultados na tela'} · {n} bloco(s) · {filtros}"

        if len(abas) == 1:
            page = abas[0]
            log(f"aba: {await resumo(page)}")
        else:
            log(f"há {len(abas)} abas do Projudi abertas:")
            for i, pg in enumerate(abas, 1):
                log(f"   [{i}] {await resumo(pg)}")
            log("")
            log("Escolha a que está com a busca CERTA — confira o total e os filtros.")
            escolha = input(f">>> número da aba [1-{len(abas)}], ENTER para 1: ").strip()
            idx = int(escolha) - 1 if escolha.isdigit() and 1 <= int(escolha) <= len(abas) else 0
            page = abas[idx]
            log(f"usando a aba [{idx + 1}]")

        html = await html_da_pagina(page)
        if "search-result" not in html:
            log("")
            log("Não há resultados na tela. No Chrome:")
            log("   1. Pesquisa por Campo Específico")
            log("   2. preencha Magistrado e Tipo de Arquivo")
            log("   3. resolva o Cloudflare, se aparecer")
            log("   4. clique em Consultar")
            input(">>> ENTER quando os resultados estiverem na tela: ")
            html = await html_da_pagina(page)

        m_total = RE_TOTAL.search(html)
        total = int(m_total.group(1)) if m_total else None
        if total:
            log(f"a busca declara {total} resultados")
            if total > 5000:
                horas = total * DELAY / 3600
                log(f"a {DELAY}s por página, a coleta completa leva ~{horas:.1f} h")
                log("dá para interromper com Ctrl-C e retomar depois")

        # Identifica a fatia pela busca que está na tela.
        form = await ler_formulario(page)
        fatia = chave_fatia(form)
        estado = carregar_estado()
        anterior = estado["fatias"].get(fatia, {})
        log(f"fatia: {fatia}")

        # A busca na tela confere com o que foi pedido?
        #
        # O atalho configura o script, mas quem preenche o formulário é a
        # pessoa. Sem esta conferência, reabrir o coletor com resultados
        # antigos na tela faz ele continuar a coleta errada em silêncio --
        # foi exatamente o que aconteceu na primeira tentativa.
        if form:
            divergencias = []
            tipo_tela = (form.get("tipo") or "").strip()
            esperado = TIPO_ATO.lower().replace("ç", "c").replace("ã", "a").replace("õ", "o")
            visto = tipo_tela.lower().replace("ç", "c").replace("ã", "a").replace("õ", "o")
            if not tipo_tela:
                divergencias.append(f"Tipo de Arquivo está VAZIO na tela (esperado: {TIPO_ATO})")
            elif visto != esperado:
                divergencias.append(f"Tipo de Arquivo na tela é '{tipo_tela}', mas foi pedido '{TIPO_ATO}'")
            if not form.get("data_ini") and not form.get("data_fim"):
                divergencias.append("Data Inicial e Data Final estão VAZIAS — a busca abrange o acervo inteiro")

            if divergencias:
                log("")
                log("=" * 62)
                log("  A BUSCA NA TELA NÃO É A QUE VOCÊ PEDIU")
                log("=" * 62)
                for d in divergencias:
                    log(f"  · {d}")
                log("")
                log("  Provavelmente a janela do Chrome ainda mostra o resultado")
                log("  de uma busca anterior. Refaça a busca com os filtros certos.")
                log("")
                log(f"  Tipo de Arquivo : {TIPO_ATO}")
                log(f"  Data Inicial    : {os.environ.get('DATA_INI', '(veja o atalho)')}")
                log(f"  Data Final      : {os.environ.get('DATA_FIM', '(veja o atalho)')}")
                log("")
                resp = input(">>> ENTER para refazer a busca, ou digite 'continuar': ").strip().lower()
                if resp != "continuar":
                    log("coleta cancelada — refaça a busca no Chrome e rode de novo")
                    return
                log("prosseguindo assim mesmo, a pedido do usuário")

        posicao = int(form.get("posicao", 0)) if form else 0
        if anterior.get("concluida"):
            log("esta fatia já foi concluída numa execução anterior")
            log("monte outra busca no Chrome (outro período ou tipo) e rode de novo")
            return
        if anterior.get("posicao", 0) > posicao:
            posicao = anterior["posicao"]
            log(f"retomando na posição {posicao}")
            if not await ir_para_posicao(page, posicao):
                log("não consegui pular para a posição salva — seguindo da atual")
            await asyncio.sleep(DELAY)

        coletados = len(vistos)
        inicio_run = coletados
        vazias = 0
        fora_periodo = 0
        ja_tinha = 0
        antigos_seguidos = 0
        t0 = datetime.now()
        log(f"recorte: apenas documentos de {ANO_MIN} a {ANO_MAX}")

        while True:
            if LIMITE and coletados - inicio_run >= LIMITE:
                log(f"limite de {LIMITE} desta execução atingido")
                break

            html = await html_da_pagina(page)
            if not html:
                vazias += 1
                if vazias >= 3:
                    log("três leituras falhas seguidas — encerrando")
                    break
                await asyncio.sleep(3)
                continue

            if parece_bloqueado(html):
                log("")
                log("a página voltou ao formulário — desafio pendente ou sessão perdida")
                log(f"refaça a MESMA busca no Chrome e o script retoma da posição {posicao}")
                input(">>> ENTER quando os resultados voltarem à tela: ")
                await ir_para_posicao(page, posicao)
                await asyncio.sleep(DELAY)
                vazias = 0
                continue

            # A posição real vem do formulário, não de contagem acumulada.
            form = await ler_formulario(page)
            if form:
                posicao = int(form.get("posicao", posicao))

            # Distingue "página sem resultado" de "resultado que já tenho".
            #
            # Só a primeira significa fim da lista. Confundir as duas faz a
            # coleta encerrar assim que atravessa uma faixa já coletada — que
            # é exatamente o que acontece ao retomar com outro filtro sobre um
            # período em comum.
            blocos = extrair_blocos(html)
            if not blocos:
                vazias += 1
                log(f"pos {posicao:>6} | página sem resultado ({vazias})")
                if vazias >= 8:
                    log("oito páginas seguidas sem resultado nenhum — fim da fatia")
                    estado["fatias"][fatia] = {"posicao": posicao, "concluida": True,
                                               "coletados": coletados}
                    salvar_estado(estado)
                    break
                posicao += 1
                await asyncio.sleep(DELAY)
                if not await ir_para_posicao(page, posicao):
                    log("não consegui avançar a paginação — encerrando esta fatia")
                    break
                continue

            vazias = 0   # havia documento na página, mesmo que já conhecido
            candidatos = [r for r in blocos if r["id_arquivo"] not in vistos]
            if not candidatos:
                ja_tinha += 1
                if ja_tinha in (10, 50, 100) or ja_tinha % 250 == 0:
                    log(f"pos {posicao:>6} | {ja_tinha} já estavam no acervo, seguindo")
            novos = []
            for r in candidatos:
                sit = situacao_temporal(r)
                if sit in (0, None):
                    novos.append(r)
                    antigos_seguidos = 0          # voltou à faixa: zera a contagem
                else:
                    vistos.add(r["id_arquivo"])   # não reprocessa nas próximas voltas
                    fora_periodo += 1
                    if sit == -1:
                        antigos_seguidos += 1

            if fora_periodo and (fora_periodo in (10, 50) or fora_periodo % 200 == 0):
                log(f"  {fora_periodo} fora de {ANO_MIN}-{ANO_MAX} descartados"
                    f" ({antigos_seguidos} antigos seguidos)")

            # Quando a busca não tem filtro de data, a coleta caminha do mais
            # recente para o mais antigo e uma hora sai da faixa. Encerrar na
            # primeira antiga seria frágil: já vimos resultado fora de ordem no
            # acervo. Só encerra depois de uma sequência longa o bastante para
            # não ser exceção.
            if antigos_seguidos >= PARAR_APOS_ANTIGOS:
                log("")
                log(f"{antigos_seguidos} documentos seguidos anteriores a {ANO_MIN}")
                log("a coleta passou da faixa de interesse — encerrando esta fatia")
                estado["fatias"][fatia] = {"posicao": posicao, "concluida": True,
                                           "coletados": coletados}
                salvar_estado(estado)
                break

            if novos:
                vazias = 0
                for r in novos:
                    vistos.add(r["id_arquivo"])
                gravar(SAIDA, novos)
                coletados += len(novos)
                r0 = novos[0]
                feitos = coletados - inicio_run
                ritmo = feitos / max((datetime.now() - t0).total_seconds() / 3600, 0.001)
                falta = ""
                if total and ritmo > 0:
                    restantes = max(total - posicao, 0)
                    falta = f" | faltam ~{restantes / ritmo:.1f} h"
                log(
                    f"pos {posicao:>6}/{total or '?'} | +{len(novos)} | acervo {coletados}"
                    f" | {r0['data_publicacao']} | {len(r0['texto'])} chars{falta}"
                )
            # Sem `else` aqui de propósito: página que trouxe documento já
            # conhecido não é sinal de fim, é sinal de sobreposição. A parada
            # depende só de página sem resultado nenhum, tratada acima.

            estado["fatias"][fatia] = {"posicao": posicao, "concluida": False,
                                       "coletados": coletados}
            salvar_estado(estado)

            if total and posicao + 1 >= total:
                log("última posição da fatia alcançada")
                estado["fatias"][fatia] = {"posicao": posicao, "concluida": True,
                                           "coletados": coletados}
                salvar_estado(estado)
                break

            posicao += 1
            await asyncio.sleep(DELAY)
            if not await ir_para_posicao(page, posicao):
                log("não consegui avançar a paginação — encerrando esta fatia")
                break

        dur = (datetime.now() - t0).total_seconds() / 60
        log("")
        log(f"esta execução: +{coletados - inicio_run} registros em {dur:.0f} min")
        log(f"acervo total : {coletados} documentos em {SAIDA}")
        log("planilha     : python coletar_acervo_projudi.py --excel")


# ─────────────────────────── exportação opcional ───────────────────────────

def exportar_excel():
    try:
        import openpyxl
    except ImportError:
        sys.exit("Falta o openpyxl:  pip install openpyxl")
    if not os.path.exists(SAIDA):
        sys.exit(f"não encontrei {SAIDA}")

    regs = []
    with open(SAIDA, encoding="utf-8") as f:
        for linha in f:
            try:
                regs.append(json.loads(linha))
            except Exception:
                continue

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = TIPO_ATO
    colunas = ["id_arquivo", "numero_processo", "data_publicacao", "magistrado",
               "vara", "tipo", "texto"]
    ws.append(colunas)
    for r in regs:
        # O Excel corta células acima de 32.767 caracteres; avisa em vez de truncar calado.
        texto = r.get("texto", "")
        if len(texto) > 32000:
            texto = texto[:32000] + f"  [...truncado no Excel; íntegro em {SAIDA}]"
        ws.append([r.get(c, "") if c != "texto" else texto for c in colunas])
    destino = SAIDA.replace(".jsonl", ".xlsx")
    wb.save(destino)
    print(f"{len(regs)} registros → {destino}")
    print(f"o texto íntegro permanece em {SAIDA}")


if __name__ == "__main__":
    if "--excel" in sys.argv:
        exportar_excel()
    else:
        try:
            asyncio.run(coletar())
        except KeyboardInterrupt:
            print("\ninterrompido — o progresso está salvo, rode de novo para continuar")
