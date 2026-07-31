/**
 * Actus Rect - Claude CLI client (server-side only).
 *
 * Alternativa ao adaptador Gemini que NÃO consome API paga: delega a geração
 * ao binário do Claude Code (`claude -p`), que já está autenticado por OAuth
 * na assinatura do usuário. Expõe exatamente a mesma fachada de `gemini.ts`.
 *
 * Limitação conhecida e deliberada: exige o Claude Code instalado e logado na
 * máquina que roda o servidor. Serve para desenvolvimento e demonstração local;
 * não é arquitetura de produção multiusuário — nesse caso use AI_PROVIDER=gemini
 * (ou outro provedor por API) para que o consumo seja do cliente, não da conta
 * pessoal de quem hospeda.
 */

import { spawn, execFileSync } from "node:child_process";

const MODEL = process.env.CLAUDE_MODEL || "claude-opus-5";
const BIN = process.env.CLAUDE_CODE_EXECUTABLE || "claude";
const TIMEOUT_MS = Number(process.env.CLAUDE_TIMEOUT_MS ?? 180_000);

export class AIUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AIUnavailableError";
  }
}

export interface GenerateTextOptions {
  system?: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface GenerateJsonOptions<T> extends GenerateTextOptions {
  schema: unknown;
  fallback: () => T;
}

let available: boolean | null = null;

/** O CLI está presente e utilizável? Resultado memoizado. */
export function isAIEnabled(): boolean {
  if (available !== null) return available;
  try {
    execFileSync(BIN, ["--version"], { stdio: "ignore", timeout: 15_000 });
    available = true;
  } catch {
    available = false;
  }
  return available;
}

/** Executa `claude -p`, enviando o prompt por stdin (sem limite de argumento). */
function run(prompt: string, system?: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const args = ["-p", "--model", MODEL, "--output-format", "json"];
    if (system) args.push("--append-system-prompt", system);

    const child = spawn(BIN, args, {
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env },
    });

    let out = "";
    let err = "";
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new AIUnavailableError(`claude CLI excedeu ${TIMEOUT_MS} ms`));
    }, TIMEOUT_MS);

    child.stdout.on("data", (d) => (out += d.toString()));
    child.stderr.on("data", (d) => (err += d.toString()));
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(new AIUnavailableError(`falha ao executar "${BIN}": ${e.message}`));
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        return reject(new AIUnavailableError(`claude CLI saiu com código ${code}: ${err.slice(0, 400)}`));
      }
      try {
        const parsed = JSON.parse(out) as { result?: string; is_error?: boolean; subtype?: string };
        if (parsed.is_error) {
          return reject(new AIUnavailableError(`claude CLI retornou erro (${parsed.subtype ?? "?"})`));
        }
        resolve(parsed.result ?? "");
      } catch {
        // Se por algum motivo não vier JSON, devolve o texto cru.
        resolve(out.trim());
      }
    });

    child.stdin.write(prompt);
    child.stdin.end();
  });
}

export async function generateText(prompt: string, opts: GenerateTextOptions = {}): Promise<string> {
  if (!isAIEnabled()) {
    throw new AIUnavailableError("Claude CLI não encontrado — instale o Claude Code e faça login");
  }
  return run(prompt, opts.system);
}

/**
 * Geração com saída JSON. O CLI não tem `responseSchema` nativo como o Gemini,
 * então o schema é descrito no próprio prompt e a resposta é saneada antes do
 * parse. Nunca rejeita: em qualquer falha devolve `fallback()`.
 */
export async function generateJSON<T>(
  prompt: string,
  opts: GenerateJsonOptions<T>,
): Promise<{ data: T; usedFallback: boolean; error?: string }> {
  if (!isAIEnabled()) {
    return { data: opts.fallback(), usedFallback: true, error: "Claude CLI não disponível" };
  }
  const instrucao = [
    opts.system ?? "",
    "",
    "Responda EXCLUSIVAMENTE com um único objeto JSON válido, sem texto antes ou depois,",
    "sem comentários e sem cercas de código markdown.",
    "O JSON deve obedecer estritamente ao seguinte schema:",
    JSON.stringify(opts.schema),
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const bruto = await run(prompt, instrucao);
    const parsed = JSON.parse(sanear(bruto)) as T;
    return { data: parsed, usedFallback: false };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // eslint-disable-next-line no-console
    console.warn("[claude-cli] geração JSON falhou, servindo fallback:", msg);
    return { data: opts.fallback(), usedFallback: true, error: msg };
  }
}

/** Remove cercas markdown e recorta o primeiro objeto/array JSON da resposta. */
function sanear(texto: string): string {
  let t = texto.trim();
  const cerca = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (cerca) t = cerca[1].trim();
  const ini = t.search(/[[{]/);
  if (ini === -1) return t;
  const abre = t[ini];
  const fecha = abre === "{" ? "}" : "]";
  const fim = t.lastIndexOf(fecha);
  return fim > ini ? t.slice(ini, fim + 1) : t.slice(ini);
}

export const MODEL_NAME = MODEL;
