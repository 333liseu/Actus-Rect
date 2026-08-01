/**
 * DECISIUM — rotas da aplicação.
 *
 * Três níveis, e a diferença entre eles é quem tem direito à casca:
 *
 *   1. Público — apresentação e autenticação. Sem barra lateral: quem ainda não
 *      entrou não tem gabinete para navegar.
 *   2. Aplicação (`AppShell`) — os sete destinos do §8.1.
 *   3. Processo (`ProcessoShell`) — as etapas de um processo aberto, aninhadas
 *      dentro da casca da aplicação para que a barra lateral não desapareça no
 *      meio de uma análise.
 *
 * Nenhuma rota anterior foi removida: os treze caminhos de `/case/:id` seguem
 * apontando para as mesmas páginas. O que mudou foi a casca em volta delas.
 */

import { useEffect } from "react";
import { Route, Routes } from "react-router-dom";
import {
  FolderOpen,
  Library,
  LifeBuoy,
  ScrollText,
  SearchX,
  Users,
} from "lucide-react";

import { AppShell, ProcessoShell, TelaEmConstrucao } from "./components/layout";
import { Toasts } from "./components/Toasts";
import { useAppStore } from "./store";

import LandingPage from "./pages/Landing";
import LoginPage from "./pages/Login";
import RecuperarAcessoPage from "./pages/RecuperarAcesso";
import DashboardPage from "./pages/Dashboard";
import NewCasePage from "./pages/NewCase";
import SettingsPage from "./pages/Settings";
import WorkspacePage from "./pages/case/Workspace";
import PhaseAuditorPage from "./pages/case/PhaseAuditor";
import PhaseMatrixPage from "./pages/case/PhaseMatrix";
import PhaseDraftPage from "./pages/case/PhaseDraft";
import PhaseShieldPage from "./pages/case/PhaseShield";
import PhaseExportPage from "./pages/case/PhaseExport";
import CopilotChatPage from "./pages/case/CopilotChat";
import InteractiveReportPage from "./pages/case/InteractiveReport";
import ComparisonPage from "./pages/case/Comparison";
import TriagePage from "./pages/case/Triage";
import ReadingPage from "./pages/case/Reading";
import ConsolidationPage from "./pages/case/Consolidation";
import FactsMapPage from "./pages/case/FactsMap";

/* ─────────────────── telas ainda não construídas ───────────────────
 *
 * Os destinos da barra lateral precisam existir antes das telas: um item de
 * menu que não leva a lugar nenhum é pior do que um destino honesto. Cada bloco
 * abaixo sai daqui quando a página real entrar. */

const ICONE = "h-8 w-8" as const;

function TelaProcessos() {
  return (
    <TelaEmConstrucao
      titulo="Processos"
      trilha={[{ rotulo: "Processos" }]}
      icone={<FolderOpen className={ICONE} aria-hidden="true" />}
      tituloVazio="A lista de processos ainda não foi construída"
      descricao="Aqui ficarão todos os processos do gabinete, com filtro por classe, situação e prazo. Enquanto a tela não existe, os processos em andamento aparecem na visão geral."
    />
  );
}

function TelaMinutas() {
  return (
    <TelaEmConstrucao
      titulo="Minutas"
      trilha={[{ rotulo: "Minutas" }]}
      icone={<ScrollText className={ICONE} aria-hidden="true" />}
      tituloVazio="A área de minutas ainda não foi construída"
      descricao="Reunirá as minutas em redação, em revisão e assinadas, separadas da lista de processos. Por ora, a minuta de cada processo fica na etapa Minuta, dentro dos autos."
    />
  );
}

function TelaBiblioteca() {
  return (
    <TelaEmConstrucao
      titulo="Biblioteca de modelos"
      trilha={[{ rotulo: "Biblioteca de modelos" }]}
      icone={<Library className={ICONE} aria-hidden="true" />}
      tituloVazio="O acervo de modelos ainda não está disponível"
      descricao="Reunirá decisões e modelos do gabinete com busca por tema, classe e fundamento. O acervo está em construção e ainda não tem correspondente no servidor."
    />
  );
}

function TelaMagistrados() {
  return (
    <TelaEmConstrucao
      titulo="Magistrados"
      trilha={[{ rotulo: "Magistrados" }]}
      icone={<Users className={ICONE} aria-hidden="true" />}
      tituloVazio="Os perfis de magistrado ainda não foram construídos"
      descricao="Guardará o estilo de redação de cada magistrado — estrutura, vocabulário e fundamentos recorrentes — para que a minuta nasça na voz de quem assina."
    />
  );
}

function TelaAjuda() {
  return (
    <TelaEmConstrucao
      titulo="Ajuda"
      trilha={[{ rotulo: "Ajuda" }]}
      icone={<LifeBuoy className={ICONE} aria-hidden="true" />}
      tituloVazio="A central de ajuda ainda não foi publicada"
      descricao="Trará o passo a passo de cada etapa e o que fazer quando a análise diverge dos autos. Até lá, o suporte é feito pelos canais internos do tribunal."
    />
  );
}

function TelaNaoEncontrada() {
  return (
    <TelaEmConstrucao
      titulo="Página não encontrada"
      trilha={[{ rotulo: "Página não encontrada" }]}
      icone={<SearchX className={ICONE} aria-hidden="true" />}
      tituloVazio="Este endereço não existe"
      descricao="O endereço pode ter mudado ou o processo pode ter sido removido. Use a barra lateral para voltar à visão geral do gabinete."
    />
  );
}

export default function App() {
  const refreshStatus = useAppStore((s) => s.refreshStatus);

  // O estado da IA muda o peso das ações da tela (análise real ou contingência),
  // e por isso é revisto periodicamente, não só na abertura.
  useEffect(() => {
    refreshStatus();
    const id = setInterval(refreshStatus, 60000);
    return () => clearInterval(id);
  }, [refreshStatus]);

  return (
    <>
      <Routes>
        {/* ─── público ─── */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/recuperar-acesso" element={<RecuperarAcessoPage />} />

        {/* ─── aplicação ─── */}
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/case/new" element={<NewCasePage />} />
          <Route path="/processos" element={<TelaProcessos />} />
          <Route path="/minutas" element={<TelaMinutas />} />
          <Route path="/biblioteca" element={<TelaBiblioteca />} />
          <Route path="/magistrados" element={<TelaMagistrados />} />
          <Route path="/ajuda" element={<TelaAjuda />} />
          <Route path="/settings" element={<SettingsPage />} />

          {/* ─── processo aberto ─── */}
          <Route path="/case/:id" element={<ProcessoShell />}>
            <Route index element={<PhaseAuditorPage />} />
            <Route path="overview" element={<WorkspacePage />} />
            <Route path="triage" element={<TriagePage />} />
            <Route path="reading" element={<ReadingPage />} />
            <Route path="consolidation" element={<ConsolidationPage />} />
            <Route path="factsmap" element={<FactsMapPage />} />
            <Route path="matrix" element={<PhaseMatrixPage />} />
            <Route path="draft" element={<PhaseDraftPage />} />
            <Route path="shield" element={<PhaseShieldPage />} />
            <Route path="export" element={<PhaseExportPage />} />
            <Route path="chat" element={<CopilotChatPage />} />
            <Route path="report" element={<InteractiveReportPage />} />
            <Route path="comparison" element={<ComparisonPage />} />
          </Route>

          <Route path="*" element={<TelaNaoEncontrada />} />
        </Route>
      </Routes>

      {/* Fora das rotas: um aviso disparado durante a navegação não deve sumir
          porque a tela trocou. */}
      <Toasts />
    </>
  );
}
