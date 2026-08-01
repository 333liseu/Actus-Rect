/**
 * DECISIUM — Recuperação de acesso (§9).
 * ======================================
 *
 * Mesma moldura de duas áreas do login: painel institucional à esquerda,
 * trabalho à direita. A moldura é importada de `Login.tsx` justamente para que
 * as duas telas nunca divirjam — se a frase, o grafismo ou o rodapé mudarem lá,
 * mudam aqui no mesmo instante.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * NÃO HÁ RECUPERAÇÃO REAL — LEIA ANTES DE MEXER
 * ─────────────────────────────────────────────────────────────────────────────
 * O backend do DECISIUM não expõe endpoint de autenticação nem de redefinição
 * de senha. Esta tela valida o formulário localmente e NÃO envia nada: nenhum
 * e-mail é disparado, nenhuma solicitação é registrada. O texto exibido ao
 * final diz isso com todas as letras, em vez de prometer uma mensagem que nunca
 * chegaria. Os pontos de integração estão marcados com `TODO(auth)`.
 */

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Headset, LifeBuoy, MailWarning, ShieldCheck } from "lucide-react";
import { Button, Field, Input } from "../components/ui";
import {
  AvisoFormulario,
  MolduraAutenticacao,
  RodapeAcesso,
  ROTA_LOGIN,
} from "./Login";

/**
 * Mensagem no padrão do §33: contexto + impacto + ação. Um "e-mail inválido"
 * seco obrigaria a pessoa a adivinhar o que corrigir.
 */
const esquema = z.object({
  email: z
    .string()
    .min(1, "Informe o e-mail funcional: é a única chave que permite localizar seu cadastro sem expor dados de terceiros.")
    .email("Endereço incompleto — falta o @ ou o domínio. Use o e-mail institucional (exemplo: nome.sobrenome@tribunal.jus.br)."),
});

type FormRecuperacao = z.infer<typeof esquema>;

/** Canal alternativo de atendimento, listado quando o autosserviço não resolve. */
function Canal({
  icone,
  titulo,
  texto,
}: {
  icone: React.ReactNode;
  titulo: string;
  texto: string;
}) {
  return (
    <li className="flex gap-3">
      <span aria-hidden="true" className="mt-px shrink-0 text-content-tertiary">
        {icone}
      </span>
      <div>
        <p className="text-body font-medium text-content-primary">{titulo}</p>
        <p className="mt-0.5 text-legend leading-relaxed text-content-tertiary">{texto}</p>
      </div>
    </li>
  );
}

export default function RecuperarAcessoPage() {
  const navigate = useNavigate();
  const [enviado, setEnviado] = useState(false);

  const form = useForm<FormRecuperacao>({
    resolver: zodResolver(esquema),
    // Validar no `blur`, não a cada tecla: acusar erro no meio da digitação do
    // e-mail é ruído, não ajuda.
    mode: "onBlur",
    defaultValues: { email: "" },
  });

  const email = form.watch("email");

  const enviar = form.handleSubmit(async () => {
    // TODO(auth): `api.solicitarRedefinicaoDeSenha({ email })`.
    //   A resposta deve ser SEMPRE a mesma, exista ou não a conta — responder
    //   "e-mail não cadastrado" transformaria esta tela em um enumerador de
    //   servidores do tribunal. O texto de sucesso, quando o endpoint existir,
    //   é o neutro: "Se este endereço constar da base, enviaremos as instruções
    //   em alguns minutos."
    // Sem endpoint, nada é transmitido — e a tela declara isso abaixo.
    await new Promise<void>((r) => window.setTimeout(r, 700));
    setEnviado(true);
  });

  return (
    <MolduraAutenticacao
      frase="Perder o acesso não pode significar perder o processo."
      complemento="A recuperação é feita pelo e-mail funcional e confirmada pela administração do tribunal. Nenhum dado dos autos é exposto durante o procedimento."
    >
      <header className="mb-7">
        <p className="text-legend font-bold tracking-[0.18em] text-content-tertiary uppercase">
          Recuperação de acesso
        </p>
        <h1 className="mt-2 text-page font-semibold text-content-primary">
          Vamos recuperar sua entrada
        </h1>
        <p className="mt-2 text-aux text-content-secondary">
          Informe o e-mail funcional cadastrado. As instruções de redefinição são
          enviadas apenas para o endereço institucional registrado no órgão.
        </p>
      </header>

      {!enviado ? (
        <form onSubmit={enviar} noValidate className="space-y-5">
          <Field
            label="E-mail funcional"
            required
            error={form.formState.errors.email?.message}
          >
            {(p) => (
              <Input
                {...form.register("email")}
                {...p}
                type="email"
                inputMode="email"
                autoComplete="username"
                autoFocus
                spellCheck={false}
                placeholder="nome.sobrenome@tribunal.jus.br"
                invalid={Boolean(form.formState.errors.email)}
              />
            )}
          </Field>

          <Button
            type="submit"
            variant="primary"
            block
            loading={form.formState.isSubmitting}
          >
            Enviar instruções
          </Button>

          <div className="pt-1 text-center">
            <Link
              to={ROTA_LOGIN}
              className="inline-flex items-center gap-1.5 text-aux font-medium text-content-secondary underline underline-offset-4 transition-colors hover:text-content-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Voltar para a tela de acesso
            </Link>
          </div>
        </form>
      ) : (
        /* Resultado honesto: contexto (serviço não publicado), impacto (nenhuma
           mensagem chegará), ação (procurar a Central de Serviços do tribunal ou
           tentar novamente pela tela de acesso). */
        <div className="space-y-6">
          <AvisoFormulario
            tom="erro"
            titulo="Redefinição automática indisponível"
            icone={<MailWarning className="h-4 w-4" />}
          >
            <p>
              O serviço de autenticação do DECISIUM ainda não foi publicado neste
              ambiente. A solicitação para{" "}
              <span className="font-medium text-content-primary">{email}</span> não foi
              transmitida e nenhuma mensagem será enviada.
            </p>
            <p className="mt-2">
              Para restabelecer o acesso agora, procure a Central de Serviços de TI do
              tribunal pelos canais internos de atendimento.
            </p>
          </AvisoFormulario>

          <div>
            <h2 className="text-label font-semibold tracking-wide text-content-secondary uppercase">
              Outras formas de restabelecer o acesso
            </h2>
            <ul className="mt-3 space-y-3.5">
              <Canal
                icone={<Headset className="h-4 w-4" />}
                titulo="Central de Serviços de TI"
                texto="Atendimento pelos canais internos do tribunal. Tenha em mãos matrícula e lotação — a identidade é conferida antes de qualquer redefinição."
              />
              <Canal
                icone={<LifeBuoy className="h-4 w-4" />}
                titulo="Administração do gabinete"
                texto="O responsável pela unidade pode solicitar a reativação do seu cadastro e a revinculação do segundo fator."
              />
              <Canal
                icone={<ShieldCheck className="h-4 w-4" />}
                titulo="Suspeita de acesso indevido"
                texto="Se você não solicitou esta recuperação, comunique imediatamente a área de segurança da informação. O acesso é registrado em trilha de auditoria."
              />
            </ul>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              block
              onClick={() => {
                setEnviado(false);
                form.reset();
                form.setFocus("email");
              }}
            >
              Usar outro e-mail
            </Button>
            {/* Botão, e não `<Link>` embrulhando `<Button>`: elemento interativo
                dentro de âncora é aninhamento inválido e confunde leitor de
                tela. A navegação é feita no `onClick`. */}
            <Button
              type="button"
              variant="ghost"
              block
              onClick={() => navigate(ROTA_LOGIN)}
              iconLeft={<ArrowLeft className="h-4 w-4" aria-hidden="true" />}
            >
              Voltar para o acesso
            </Button>
          </div>
        </div>
      )}

      {/* Mesmo aviso de ambiente seguro do login, adaptado ao contexto: aqui a
          preocupação é o golpe de redefinição de senha. */}
      <div className="mt-8 flex gap-3 rounded-lg border border-border-subtle bg-surface p-3.5">
        <ShieldCheck className="mt-px h-4 w-4 shrink-0 text-success-600" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-label font-semibold text-content-primary">Ambiente seguro</p>
          <p className="text-legend leading-relaxed text-content-tertiary">
            Toda redefinição gera registro de auditoria. O DECISIUM nunca envia link de
            senha por aplicativo de mensagens nem solicita sua senha atual para
            redefini-la.
          </p>
        </div>
      </div>

      <RodapeAcesso />
    </MolduraAutenticacao>
  );
}
