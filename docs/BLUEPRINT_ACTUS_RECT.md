# BLUEPRINT TÉCNICO E ESTRATÉGICO: ACTUS RECT (MVP LEAN)
**Versão:** 2.0 (Pós-Auditoria)
**Status:** Executável / Prioridade Alta
**Foco:** Ação de Cobrança (Classe Piloto)

---

## 1. Tese Central do Produto
O Actus Rect não é um gerador de sentenças por similaridade. Ele é um **Motor de Auditoria Probatória**. 
*   **Paradigma:** Partir do *provado* (lastro documental), não do *parecido* (jurisprudência genérica).
*   **Diferencial Prático:** Toda afirmação factual no relatório deve possuir uma citação de página e bloco verificável no PDF original.
*   **Regra de Ouro:** Diante da ausência de base documental, o sistema **recusa** a afirmação em vez de alucinar.

---

## 2. Escopo do MVP (P0: O Coração)
Para os próximos 30 dias, apenas estas 5 entregas são obrigatórias:
1.  **Parser de Alta Fidelidade:** Extração de texto preservando coordenadas (bbox), página e ordem lógica.
2.  **RAG Cirúrgico:** Recuperação híbrida (BM25 + Vetorial) focada em Contratos, Aditivos e Comprovantes.
3.  **Relatório de Auditoria:** Documento estruturado que separa: Fatos Comprovados, Fatos Alegados e Insuficiências.
4.  **Truth Checker (Validador):** Script de validação que garante que o trecho citado pela IA existe fisicamente no documento.
5.  **Exportação DOCX Premium:** Geração de documento Word com formatação institucional de gabinete.

---

## 3. Arquitetura de Agentes Simplificada
De 6 para 4 agentes para reduzir latência e redundância:

1.  **Agente Estruturador:** 
    *   *Missão:* Ler o PDF e identificar a anatomia do processo (Petição, Contestação, Docs Probatórios).
    *   *Saída:* JSON com a árvore estrutural do caso.
2.  **Agente Auditor de Provas:** 
    *   *Missão:* Vincular pedidos e fatos aos chunks de prova encontrados no RAG.
    *   *Saída:* Matriz de Evidências (Claim vs Citação).
3.  **Agente Analista (Fusão):** 
    *   *Missão:* Montar o Mapa de Controvérsia e redigir o Relatório Analítico Técnico.
    *   *Saída:* Relatório completo pronto para revisão humana.
4.  **Agente Redator (Assistente de Gabinete):** 
    *   *Missão:* Transformar o relatório aprovado em minuta, aplicando o DNA redacional (Few-shot).
    *   *Saída:* Texto da minuta estruturada para DOCX.

---

## 4. Pipeline Técnico Detalhado

### A. Ingestão e Parsing (Prioridade 1)
*   **Tooling:** PyMuPDF (`fitz`).
*   **Requirement:** Capturar coordenadas `(x0, y0, x1, y1)` de cada bloco de texto.
*   **OCR Router:** Acionar OCR (PaddleOCR ou Document AI) apenas em páginas onde a densidade de texto digital é < 10%.

### B. Indexação e Chunks
*   **Size:** 1000 a 1200 caracteres com overlap de 200.
*   **Metadados Obrigatórios:** `page_number`, `block_id`, `bbox`, `source_id`.
*   **Storage:** PostgreSQL + `pgvector`.

### C. Busca Híbrida
*   **Lexical:** BM25 para nomes de partes, valores de cobrança e datas.
*   **Semântica:** Embeddings (`multilingual-e5-large` ou similar) para teses jurídicas e pedidos.

---

## 5. Estratégia de Dados e Treino

### Os 3 Silos de Dados:
1.  **Silo Evidence (10 a 20 casos):** PDFs brutos de casos reais para calibração do Parser.
2.  **Silo Gold (Benchmark):** 15 casos analisados manualmente por assessores. Este é o "Padrão Ouro" para medir se o sistema está acertando a prova.
3.  **Silo Style (DNA):** 100 sentenças DOCX limpas (sem cabeçalhos) para extrair o tom de voz do juiz via Few-shot.

---

## 6. UX/UI Patterns (Cockpit de Auditoria)
*   **Interface:** Tela dividida (Side-by-side).
*   **Central:** Visualizador de PDF com highlights (amarelo) nos pontos de prova.
*   **Lateral:** Proof Ledger (Tabela de Fatos vs Status).
*   **Checkpoint Humano:** Bloqueio de exportação até que o assessor dê "Match" ou "Adjust" nos pontos de incerteza da IA.

---

## 7. Roadmap de Execução (30 Dias)

| Semanas | Milestone | Atividade Chave |
| :--- | :--- | :--- |
| **01** | **Infra & Dados** | Ingestão de 10 PDFs reais e criação dos 15 Casos Ouro. |
| **02** | **Parser & Truth** | Implementação do Parser com BBox e script de validação de citação. |
| **03** | **Análise & RAG** | Deploy dos agentes Auditor e Analista com busca híbrida. |
| **04** | **Export & Pilot** | Geração do primeiro DOCX completo e avaliação pelo assessor técnico. |

---

## 8. Fora de Escopo (Adiado para Fase 2)
*   Integração direta com tribunais.
*   Múltiplas classes processuais (focar em Cobrança).
*   Treinamento LoRA / Fine-tuning de modelos.
*   Chat livre conversacional.

---
**Assinado:**
Chef Architect @ Actus Rect
