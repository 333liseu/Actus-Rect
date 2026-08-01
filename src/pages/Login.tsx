/**
 * DECISIUM — Login (§9).
 * ======================
 *
 * Tela de entrada do sistema, em duas áreas:
 *
 *   ESQUERDA  presença institucional. Marca, frase e um grafismo geométrico
 *             discreto. Some abaixo de `lg` porque, no celular, ela roubaria a
 *             dobra inteira do que a pessoa veio fazer: entrar.
 *   DIREITA   o trabalho. Formulário, avisos de segurança e rodapé.
 *
 * Nada de foto de tribunal, martelo ou balança fotográfica (§3): a autoridade
 * aqui vem do marinho profundo, do espaço em branco e do filete dourado — não
 * de banco de imagens.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * AUTENTICAÇÃO NÃO IMPLEMENTADA — LEIA ANTES DE MEXER
 * ─────────────────────────────────────────────────────────────────────────────
 * O servidor do DECISIUM (`server.ts` + `server/`) NÃO expõe nenhum endpoint de
 * autenticação: não há `/api/auth/login`, não há sessão, não há emissão de
 * token, não há verificação de segundo fator. Isso foi confirmado em auditoria
 * do backend.
 *
 * Portanto esta tela é, hoje, uma casca honesta:
 *
 *   - a validação é 100% local (`react-hook-form` + `zod`);
 *   - NENHUMA credencial sai do navegador — não há `fetch` neste arquivo;
 *   - ao final do fluxo a tela DIZ que a sessão não foi criada, em vez de
 *     fingir sucesso e navegar para o painel como se houvesse login.
 *
 * Os pontos onde a chamada real entrará estão marcados com `TODO(auth)`.
 */

import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  Building2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { BrandLockup } from "../components/Brand";
import { Button, Field, Input } from "../components/ui";
import { cn } from "../lib/utils";

/* ══════════════════════════════════════════════════════════════════════════
   Constantes compartilhadas
   ══════════════════════════════════════════════════════════════════════════ */

/**
 * Rotas do fluxo de acesso.
 *
 * Ficam aqui como constantes, e não escritas à mão em cada `<Link>`, porque
 * quem registra as rotas é o `App.tsx` — outro arquivo, possivelmente outra
 * mão. Um único ponto de correção evita link morto se o caminho mudar.
 */
export const ROTA_LOGIN = "/login";
export const ROTA_RECUPERAR_ACESSO = "/recuperar-acesso";
export const ROTA_INICIO = "/";

/**
 * Versão exibida no rodapé.
 *
 * Espelha o `version` do `package.json`. Está fixa porque o build atual (Vite
 * sem `define`) não injeta a versão no bundle.
 * TODO(build): trocar por `import.meta.env.VITE_APP_VERSION` quando o pipeline
 * passar a injetar a versão e o hash do commit.
 */
export const VERSAO_SISTEMA = "0.1.0";

/* ══════════════════════════════════════════════════════════════════════════
   Esquemas de validação
   ══════════════════════════════════════════════════════════════════════════ */

/**
 * As mensagens seguem o §33: **contexto + impacto + ação**. Nunca "campo
 * inválido" — quem lê precisa saber o que aconteceu, o que isso impede e o que
 * fazer a seguir. Por isso são frases, não rótulos.
 */
const esquemaCredenciais = z.object({
  email: z
    .string()
    .min(1, "O e-mail funcional é obrigatório: é por ele que localizamos sua lotação e seu perfil de acesso.")
    .email("Endereço incompleto — falta o @ ou o domínio. Use o e-mail institucional (exemplo: nome.sobrenome@tribunal.jus.br)."),
  senha: z
    .string()
    .min(1, "Informe a senha para prosseguir. Sem ela não é possível iniciar a verificação em duas etapas.")
    .min(8, "A senha institucional tem no mínimo 8 caracteres. Verifique se o Caps Lock está ativo ou se faltou algum caractere."),
  lembrar: z.boolean(),
});

const esquemaVerificacao = z.object({
  codigo: z
    .string()
    .min(1, "O código de verificação é obrigatório: ele confirma que o acesso parte de um dispositivo seu.")
    .regex(/^\d{6}$/, "O código tem exatamente 6 dígitos numéricos. Confira o aplicativo autenticador e digite os números sem espaços ou traços."),
});

type FormCredenciais = z.infer<typeof esquemaCredenciais>;
type FormVerificacao = z.infer<typeof esquemaVerificacao>;

/* ══════════════════════════════════════════════════════════════════════════
   Peças visuais reutilizadas pelas duas telas do fluxo
   ══════════════════════════════════════════════════════════════════════════ */

/**
 * Grafismo do painel institucional.
 *
 * Malha geométrica fina, esmaecida por máscara radial — sugere estrutura e
 * método sem virar textura decorativa. Puramente ornamental, logo `aria-hidden`
 * e sem qualquer papel semântico.
 *
 * Os `id` dos `<defs>` são prefixados para não colidirem com outros SVGs da
 * aplicação: `id` em SVG é global no documento.
 */
function MalhaInstitucional() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg className="absolute inset-0 h-full w-full" role="presentation">
        <defs>
          <pattern id="decisium-login-malha" width="64" height="64" patternUnits="userSpaceOnUse">
            <path d="M64 0H0v64" fill="none" stroke="var(--color-gold-400)" strokeWidth="0.6" />
          </pattern>
          <radialGradient id="decisium-login-esmaecer" cx="18%" cy="12%" r="95%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
            <stop offset="55%" stopColor="#ffffff" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <mask id="decisium-login-mascara">
            <rect width="100%" height="100%" fill="url(#decisium-login-esmaecer)" />
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="url(#decisium-login-malha)"
          mask="url(#decisium-login-mascara)"
        />
      </svg>

      {/* Halo frio no alto e clarão marinho embaixo: dão profundidade ao bloco
          sem introduzir imagem nem cor fora da paleta. */}
      <div
        className="absolute -top-40 -left-24 h-[30rem] w-[30rem] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, rgb(42 90 128 / 0.38) 0%, transparent 70%)" }}
      />
      <div
        className="absolute -bottom-48 -right-32 h-[34rem] w-[34rem] rounded-full blur-3xl"
        style={{ background: "radial-gradient(circle, rgb(201 162 74 / 0.10) 0%, transparent 68%)" }}
      />
    </div>
  );
}

/** Item da lista de garantias do painel esquerdo. */
function Garantia({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <li className="flex gap-3">
      {/* Losango dourado: mesmo elemento do filete da marca, mantendo a família
          gráfica. Decorativo — o texto ao lado já comunica tudo. */}
      <span
        aria-hidden="true"
        className="mt-[0.45rem] h-1.5 w-1.5 shrink-0 rotate-45 bg-gold-500"
      />
      <p className="text-aux text-white/62">
        <strong className="font-semibold text-white/88">{titulo}.</strong> {texto}
      </p>
    </li>
  );
}

/**
 * Moldura das telas de acesso: painel institucional à esquerda, conteúdo à
 * direita.
 *
 * Vive neste arquivo — e não em `components/` — porque o fluxo de acesso tem
 * exatamente duas telas (login e recuperação) e ambas moram em `pages/`.
 * Promover a moldura a componente global só se justifica quando houver uma
 * terceira tela.
 *
 * Nota sobre tokens: dentro do painel esquerdo o texto usa `text-white`, e não
 * `text-content-inverse`. É deliberado. O painel é `bg-navy-950` fixo — não
 * muda entre claro e escuro —, enquanto `--content-inverse` inverte junto com o
 * tema e escureceria o texto sobre o marinho no modo escuro. Aqui o branco é o
 * papel correto, exatamente como faz o `BrandMark` com `tone="light"`.
 */
export function MolduraAutenticacao({
  frase,
  complemento,
  children,
}: {
  /** Frase institucional em destaque, no painel escuro. */
  frase: string;
  /** Linha de apoio sob a frase. */
  complemento: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-surface-sunken lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* ── Área visual ─────────────────────────────────────────────────── */}
      <aside className="relative hidden overflow-hidden bg-navy-950 lg:flex lg:flex-col lg:justify-between lg:p-14 xl:p-16">
        <MalhaInstitucional />

        <div className="relative">
          <BrandLockup size={44} tone="light" />
        </div>

        <div className="relative max-w-[30rem]">
          <p className="font-serif text-[2rem] leading-[1.22] font-semibold text-white">
            {frase}
          </p>
          <div className="mt-6 flex items-center gap-2" aria-hidden="true">
            <span className="h-px w-14 bg-gold-500/70" />
            <span className="h-1 w-1 rotate-45 bg-gold-400" />
          </div>
          <p className="mt-6 text-body text-white/58">{complemento}</p>
        </div>

        <ul className="relative space-y-3.5">
          <Garantia
            titulo="Rastreabilidade"
            texto="toda afirmação da análise aponta para a peça e a página de origem."
          />
          <Garantia
            titulo="Sigilo"
            texto="os autos permanecem no ambiente do órgão e o acesso fica registrado em trilha de auditoria."
          />
          <Garantia
            titulo="Autoria"
            texto="a minuta é rascunho. A decisão, a fundamentação e a assinatura continuam sendo do magistrado."
          />
        </ul>
      </aside>

      {/* ── Área funcional ──────────────────────────────────────────────── */}
      <main className="flex min-h-screen flex-col items-center justify-center px-5 py-10 sm:px-8 lg:min-h-0 lg:px-12">
        <div className="w-full max-w-[25.5rem]">
          {/* No celular o painel escuro não existe, então a marca reaparece
              aqui — a tela nunca fica sem identificação. */}
          <div className="mb-8 flex justify-center lg:hidden">
            <BrandLockup size={40} />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

/**
 * Aviso de bloco dentro do formulário.
 *
 * Cor NUNCA é o único portador do significado (§30): há sempre ícone e título
 * escrito. Em impressão ou daltonismo severo, a mensagem continua legível.
 */
export function AvisoFormulario({
  tom,
  titulo,
  children,
  icone,
}: {
  tom: "informacao" | "erro";
  titulo: string;
  children: React.ReactNode;
  icone?: React.ReactNode;
}) {
  const erro = tom === "erro";
  return (
    <div
      role={erro ? "alert" : "status"}
      className={cn(
        "flex gap-3 rounded-lg border p-3.5",
        erro
          ? "border-danger-500/35 bg-danger-100/70 dark:bg-danger-600/12"
          : "border-info-500/30 bg-info-100/70 dark:bg-info-600/12",
      )}
    >
      <span
        aria-hidden="true"
        className={cn("mt-px shrink-0", erro ? "text-danger-600" : "text-info-600")}
      >
        {icone ?? <Info className="h-4 w-4" />}
      </span>
      <div className="space-y-1.5">
        <p
          className={cn(
            "text-label font-semibold",
            erro ? "text-danger-600" : "text-info-600",
          )}
        >
          {titulo}
        </p>
        <div className="text-aux leading-relaxed text-content-secondary">{children}</div>
      </div>
    </div>
  );
}

/** Rodapé comum: proteção de dados e versão do sistema. */
export function RodapeAcesso() {
  return (
    <div className="mt-9 space-y-3 border-t border-border-subtle pt-5">
      <p className="text-legend leading-relaxed text-content-tertiary">
        Dados pessoais tratados na forma da Lei nº 13.709/2018 (LGPD) e das normas de
        segurança da informação do órgão. Registramos data, hora, origem e identificação
        de cada acesso exclusivamente para fins de auditoria.
      </p>
      <p className="text-legend text-content-tertiary">
        DECISIUM · versão {VERSAO_SISTEMA} · ambiente de homologação
      </p>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   Tela
   ══════════════════════════════════════════════════════════════════════════ */

type Etapa = "credenciais" | "verificacao";

/**
 * Motivo pelo qual o fluxo parou. Existe porque a tela precisa explicar a
 * ausência de backend em três momentos diferentes (senha, SSO, segundo fator)
 * com o mesmo grau de honestidade e textos ajustados a cada um.
 */
type ServicoIndisponivel = null | "sessao" | "sso" | "codigo-por-email";

export default function LoginPage() {
  const navigate = useNavigate();

  const [etapa, setEtapa] = useState<Etapa>("credenciais");
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [indisponivel, setIndisponivel] = useState<ServicoIndisponivel>(null);
  const [segundosParaReenvio, setSegundosParaReenvio] = useState(0);

  const formCredenciais = useForm<FormCredenciais>({
    resolver: zodResolver(esquemaCredenciais),
    // `onBlur` em vez de `onChange`: validar a cada tecla acusa erro no e-mail
    // antes de a pessoa terminar de digitá-lo, o que soa acusatório.
    mode: "onBlur",
    defaultValues: { email: "", senha: "", lembrar: false },
  });

  const formVerificacao = useForm<FormVerificacao>({
    resolver: zodResolver(esquemaVerificacao),
    mode: "onBlur",
    defaultValues: { codigo: "" },
  });

  const email = formCredenciais.watch("email");

  /* Ao entrar na segunda etapa, o foco vai para o campo do código. Sem isso,
     quem navega por teclado ou leitor de tela seria devolvido ao topo do
     documento e teria de tabular a tela inteira de novo. */
  useEffect(() => {
    if (etapa === "verificacao") formVerificacao.setFocus("codigo");
  }, [etapa, formVerificacao]);

  /* Contagem regressiva do reenvio. Limpa o intervalo ao desmontar para não
     atualizar estado de componente já removido. */
  useEffect(() => {
    if (segundosParaReenvio <= 0) return;
    const id = window.setInterval(() => {
      setSegundosParaReenvio((s) => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [segundosParaReenvio]);

  /**
   * Espera curta apenas para que o estado de carregamento seja perceptível.
   * Não há requisição por trás — ver o aviso no topo do arquivo.
   */
  const aguardar = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

  const enviarCredenciais = formCredenciais.handleSubmit(async () => {
    setIndisponivel(null);

    // TODO(auth): substituir pela chamada real quando o backend expuser sessão.
    //   const r = await api.login({ email, senha, lembrar });
    //   401 → erro "Credenciais não conferem" (§33: contexto + impacto + ação);
    //   423 → conta bloqueada por tentativas, com prazo de desbloqueio;
    //   200 sem 2FA → navegar direto para ROTA_INICIO;
    //   200 com desafio de 2FA → seguir para a etapa "verificacao".
    // Enquanto o endpoint não existe, nada é enviado: só avançamos de etapa
    // para que o segundo fator possa ser revisado visualmente.
    await aguardar(600);
    setEtapa("verificacao");
    setSegundosParaReenvio(45);
  });

  const enviarCodigo = formVerificacao.handleSubmit(async () => {
    setIndisponivel(null);

    // TODO(auth): trocar por `api.verificarSegundoFator({ codigo, desafioId })`.
    //   200 → gravar a sessão e navegar para ROTA_INICIO;
    //   401 → "Código não confere", mantendo a etapa e limpando o campo;
    //   410 → desafio expirado, com ação de gerar novo.
    // Sem endpoint, o honesto é declarar que a sessão NÃO foi criada, em vez de
    // navegar para o painel simulando um login que não aconteceu.
    await aguardar(700);
    setIndisponivel("sessao");
  });

  const acionarSso = async () => {
    setIndisponivel(null);
    // TODO(auth): redirecionar para o provedor institucional (OIDC/SAML) e
    // tratar o retorno em uma rota de callback.
    await aguardar(500);
    setIndisponivel("sso");
  };

  const enviarCodigoPorEmail = async () => {
    setIndisponivel(null);
    // TODO(auth): `api.reenviarSegundoFator({ desafioId, canal: "email" })`.
    await aguardar(500);
    setSegundosParaReenvio(45);
    setIndisponivel("codigo-por-email");
  };

  const voltarParaCredenciais = () => {
    setIndisponivel(null);
    formVerificacao.reset();
    setEtapa("credenciais");
    formCredenciais.setFocus("senha");
  };

  const carregando =
    formCredenciais.formState.isSubmitting || formVerificacao.formState.isSubmitting;

  return (
    <MolduraAutenticacao
      frase="A decisão continua sendo do juiz. O sistema apenas organiza o caminho até ela."
      complemento="Leitura integral dos autos, matriz de controvérsias, minuta rastreável e auditoria de consistência — sempre com a fonte à vista."
    >
      {/* Troca de etapa anunciada a leitores de tela: o formulário muda por
          completo, e quem não vê a tela precisa saber disso. */}
      <p className="sr-only" role="status" aria-live="polite">
        {etapa === "credenciais"
          ? "Etapa 1 de 2: identificação."
          : "Etapa 2 de 2: verificação em duas etapas."}
      </p>

      {etapa === "credenciais" ? (
        <>
          <header className="mb-7">
            <p className="text-legend font-bold tracking-[0.18em] text-content-tertiary uppercase">
              Acesso ao gabinete
            </p>
            <h1 className="mt-2 text-page font-semibold text-content-primary">
              Identifique-se para continuar
            </h1>
            <p className="mt-2 text-aux text-content-secondary">
              Use o e-mail funcional cadastrado no órgão. O acesso é pessoal e
              intransferível.
            </p>
          </header>

          <form onSubmit={enviarCredenciais} noValidate className="space-y-5">
            <Field
              label="E-mail funcional"
              required
              error={formCredenciais.formState.errors.email?.message}
            >
              {(p) => (
                <Input
                  {...formCredenciais.register("email")}
                  {...p}
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  autoFocus
                  spellCheck={false}
                  placeholder="nome.sobrenome@tribunal.jus.br"
                  invalid={Boolean(formCredenciais.formState.errors.email)}
                />
              )}
            </Field>

            <Field
              label="Senha"
              required
              error={formCredenciais.formState.errors.senha?.message}
            >
              {(p) => (
                <div className="relative">
                  <Input
                    {...formCredenciais.register("senha")}
                    {...p}
                    type={senhaVisivel ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Sua senha institucional"
                    className="pr-11"
                    invalid={Boolean(formCredenciais.formState.errors.senha)}
                  />
                  {/* Botão real, alcançável por teclado, com nome acessível que
                      muda de acordo com o estado — e não apenas um ícone. */}
                  <button
                    type="button"
                    onClick={() => setSenhaVisivel((v) => !v)}
                    aria-pressed={senhaVisivel}
                    aria-label={senhaVisivel ? "Ocultar senha" : "Mostrar senha"}
                    className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-md text-content-tertiary transition-colors hover:text-content-primary"
                  >
                    {senhaVisivel ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              )}
            </Field>

            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <input
                  id="lembrar-sessao"
                  type="checkbox"
                  {...formCredenciais.register("lembrar")}
                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded-xs border border-border-default accent-navy-900 dark:accent-navy-500"
                />
                <label htmlFor="lembrar-sessao" className="cursor-pointer">
                  <span className="block text-body text-content-primary">Lembrar sessão</span>
                  <span className="mt-0.5 block text-legend text-content-tertiary">
                    Mantém o acesso por 12 h neste equipamento. Não use em computador
                    compartilhado.
                  </span>
                </label>
              </div>
            </div>

            <Button type="submit" variant="primary" block loading={carregando}>
              Entrar
            </Button>

            {/* Separador. O texto fica em um `<span>` sobre a linha para que o
                divisor não seja lido como conteúdo pelo leitor de tela. */}
            <div className="relative py-1" aria-hidden="true">
              <div className="h-px w-full bg-border-subtle" />
              <span className="absolute inset-0 -top-2 mx-auto w-fit bg-surface-sunken px-3 text-legend tracking-wider text-content-tertiary uppercase">
                ou
              </span>
            </div>

            <Button
              type="button"
              variant="secondary"
              block
              onClick={acionarSso}
              iconLeft={<Building2 className="h-4 w-4" aria-hidden="true" />}
            >
              Entrar com credencial institucional
            </Button>

            <div className="pt-1 text-center">
              <Link
                to={ROTA_RECUPERAR_ACESSO}
                className="text-aux font-medium text-content-secondary underline underline-offset-4 transition-colors hover:text-content-primary"
              >
                Não consigo acessar minha conta
              </Link>
            </div>
          </form>
        </>
      ) : (
        <>
          <header className="mb-7">
            <p className="text-legend font-bold tracking-[0.18em] text-content-tertiary uppercase">
              Etapa 2 de 2
            </p>
            <h1 className="mt-2 text-page font-semibold text-content-primary">
              Verificação em duas etapas
            </h1>
            <p className="mt-2 text-aux text-content-secondary">
              Abra o aplicativo autenticador vinculado a{" "}
              <span className="font-medium text-content-primary">{email || "sua conta"}</span> e
              informe o código de 6 dígitos exibido agora.
            </p>
          </header>

          <form onSubmit={enviarCodigo} noValidate className="space-y-5">
            {/* Campo único de 6 dígitos, e não seis caixinhas: com seis campos o
                leitor de tela anuncia "campo em branco" seis vezes, colar o
                código quebra e a correção de um dígito exige voltar caixa a
                caixa. Um campo só resolve os três problemas. */}
            <Field
              label="Código de verificação"
              required
              hint="Seis dígitos, sem espaços. O código muda a cada 30 segundos."
              error={formVerificacao.formState.errors.codigo?.message}
            >
              {(p) => (
                <Input
                  {...formVerificacao.register("codigo")}
                  {...p}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  /* `text-subtitle` amplia o corpo do código. A cor do texto não
                     é reescrita aqui de propósito: o `tailwind-merge` resolve
                     `text-*` como um grupo só, e o campo herda
                     `--content-primary` do contexto — vale em claro e escuro. */
                  className="text-center font-mono text-subtitle tracking-[0.5em] placeholder:tracking-[0.5em]"
                  invalid={Boolean(formVerificacao.formState.errors.codigo)}
                />
              )}
            </Field>

            <Button type="submit" variant="primary" block loading={carregando}>
              Confirmar e entrar
            </Button>

            <div className="flex flex-col items-center gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={enviarCodigoPorEmail}
                disabled={segundosParaReenvio > 0}
                iconLeft={<Mail className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {segundosParaReenvio > 0
                  ? `Enviar código por e-mail em ${segundosParaReenvio}s`
                  : "Enviar código por e-mail funcional"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={voltarParaCredenciais}
                iconLeft={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Usar outra conta
              </Button>
              <Link
                to={ROTA_RECUPERAR_ACESSO}
                className="text-aux text-content-secondary underline underline-offset-4 transition-colors hover:text-content-primary"
              >
                Perdi o acesso ao autenticador
              </Link>
            </div>
          </form>
        </>
      )}

      {/* Avisos de serviço. Cada texto diz o que ocorreu, o que isso impede e o
          que a pessoa pode fazer agora (§33). */}
      {indisponivel && (
        <div className="mt-6">
          {indisponivel === "sessao" && (
            <AvisoFormulario
              tom="erro"
              titulo="Sessão não estabelecida"
              icone={<LockKeyhole className="h-4 w-4" />}
            >
              <p>
                O serviço de autenticação do DECISIUM ainda não foi publicado neste
                ambiente. Suas credenciais não foram transmitidas e nenhuma sessão foi
                criada — portanto o acesso autenticado está indisponível.
              </p>
              <p className="mt-2">
                Enquanto o serviço não entra no ar, você pode percorrer o sistema em modo
                de demonstração, com processos de exemplo.
              </p>
              <div className="mt-3">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => navigate(ROTA_INICIO)}
                >
                  Abrir em modo de demonstração
                </Button>
              </div>
            </AvisoFormulario>
          )}

          {indisponivel === "sso" && (
            <AvisoFormulario
              tom="erro"
              titulo="Acesso institucional indisponível"
              icone={<Building2 className="h-4 w-4" />}
            >
              <p>
                A federação de identidade do órgão ainda não está integrada a este
                ambiente, então o botão de credencial institucional não conclui o
                redirecionamento. Use e-mail e senha, ou fale com a equipe de tecnologia
                do tribunal se o acesso por senha também estiver bloqueado.
              </p>
            </AvisoFormulario>
          )}

          {indisponivel === "codigo-por-email" && (
            <AvisoFormulario
              tom="informacao"
              titulo="Envio por e-mail ainda não ativo"
              icone={<Mail className="h-4 w-4" />}
            >
              <p>
                O canal de envio de código por e-mail depende do serviço de autenticação,
                que ainda não foi publicado — nenhuma mensagem foi disparada. Use o
                aplicativo autenticador para obter o código válido.
              </p>
            </AvisoFormulario>
          )}
        </div>
      )}

      {/* Aviso de ambiente seguro. Fica abaixo do formulário, e não em modal,
          porque é informação de contexto permanente e não exige decisão. */}
      <div className="mt-8 flex gap-3 rounded-lg border border-border-subtle bg-surface p-3.5">
        <ShieldCheck className="mt-px h-4 w-4 shrink-0 text-success-600" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-label font-semibold text-content-primary">Ambiente seguro</p>
          <p className="text-legend leading-relaxed text-content-tertiary">
            Conexão cifrada e acesso registrado em trilha de auditoria vinculada à sua
            matrícula. O DECISIUM nunca solicita sua senha por e-mail, telefone ou
            aplicativo de mensagens.
          </p>
        </div>
      </div>

      <RodapeAcesso />

      {/* Ajuda discreta ao pé da coluna: quem chegou aqui sem cadastro precisa
          saber para onde ir, sem que isso compita com o formulário. */}
      <p className="mt-4 flex items-center justify-center gap-1.5 text-legend text-content-tertiary">
        <KeyRound className="h-3 w-3" aria-hidden="true" />
        O cadastro é feito pela administração do tribunal.
      </p>
    </MolduraAutenticacao>
  );
}
