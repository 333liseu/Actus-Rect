import { useEffect, useRef, useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { motion } from "motion/react";
import { Cpu, MessageSquare, Send, Trash2, User } from "lucide-react";
import { api, type ChatMessageRecord } from "../../api/client";
import { useAppStore } from "../../store";
import { PHASES } from "../../lib/domain/phases";
import { Spinner } from "../../components/Spinner";

const SUGGESTIONS = [
  "Resuma o mapa de controvérsia em 3 linhas.",
  "Quais provas ainda são frágeis?",
  "Qual a linha de convencimento da minuta?",
  "Aponte o principal risco recursal.",
];

export default function CopilotChatPage() {
  const { id } = useParams();
  const { pushToast } = useAppStore();
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [input, setInput] = useState("");
  const [focusedPhase, setFocusedPhase] = useState<number | null>(null);
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!id) return;
      setLoading(true);
      try {
        const list = await api.listChat(id);
        if (!cancelled) setMessages(list);
      } catch (e: any) {
        if (!cancelled)
          pushToast({
            tone: "error",
            title: "Não foi possível carregar o histórico",
            message:
              e?.message ??
              "As mensagens anteriores não foram apagadas. Recarregue a página para tentar de novo.",
          });
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, pushToast]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!id || !input.trim() || sending) return;
    const content = input.trim();
    setInput("");
    setSending(true);
    const optimistic: ChatMessageRecord = {
      id: `tmp-${Date.now()}`,
      caseId: id,
      role: "user",
      content,
      phaseNumber: focusedPhase,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    try {
      const res = await api.sendChat(id, content, focusedPhase);
      setMessages((prev) => [...prev.filter((m) => !m.id.startsWith("tmp-")), ...res.messages]);
      if (res.usedFallback) {
        pushToast({
          tone: "warning",
          title: "Resposta gerada sem o motor de análise",
          message: "O conteúdo abaixo vem da rotina determinística e pode não cobrir todo o processo. Confira antes de usar.",
        });
      }
    } catch (e: any) {
      pushToast({
        tone: "error",
        title: "O copiloto não respondeu",
        message: e?.message ?? "Sua pergunta não foi registrada. Tente novamente em instantes.",
      });
      setMessages((prev) => prev.filter((m) => !m.id.startsWith("tmp-")));
    } finally {
      setSending(false);
    }
  }

  async function clear() {
    if (!id) return;
    const ok = window.confirm("Apagar todo o histórico de conversa deste processo? As mensagens não poderão ser recuperadas.");
    if (!ok) return;
    try {
      await api.clearChat(id);
      setMessages([]);
      pushToast({ tone: "success", title: "Histórico apagado" });
    } catch (e: any) {
      pushToast({
        tone: "error",
        title: "Não foi possível apagar o histórico",
        message: e?.message ?? "As mensagens continuam salvas. Tente novamente em instantes.",
      });
    }
  }

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="p-6 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0b1220] flex items-center justify-center text-white">
            <MessageSquare size={18} />
          </div>
          <div>
            <p className="ar-kicker">Conversa sobre o processo</p>
            <h2 className="text-xl font-serif font-black text-slate-900 tracking-tight">Copiloto DECISIUM</h2>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={focusedPhase ?? ""}
            onChange={(e) => setFocusedPhase(e.target.value ? Number(e.target.value) : null)}
            className="ar-input text-sm"
            title="Restringir a conversa a uma fase"
          >
            <option value="">Todas as fases</option>
            {PHASES.map((p) => (
              <option key={p.number} value={p.number}>
                {p.subtitle} · {p.label}
              </option>
            ))}
          </select>
          <button type="button" onClick={clear} className="ar-btn-secondary text-rose-600">
            <Trash2 size={14} /> Limpar
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8 flex justify-center custom-scrollbar">
        <div className="w-full max-w-3xl flex flex-col gap-6">
          {loading ? (
            <div className="flex items-center gap-2 text-slate-500 text-sm">
              <Spinner /> Carregando o histórico
            </div>
          ) : messages.length === 0 ? (
            <div className="my-auto space-y-6">
              <div className="text-center">
                <div className="inline-flex w-14 h-14 rounded-2xl bg-[#0b1220] text-white items-center justify-center">
                  <MessageSquare size={22} />
                </div>
                <h3 className="mt-4 text-lg font-serif font-bold text-slate-900">Ainda não há conversa neste processo</h3>
                <p className="text-sm text-slate-500 mt-1">
                  O copiloto enxerga a análise, a minuta e a revisão deste processo. Pergunte em linguagem corrente ou
                  comece por uma das sugestões abaixo.
                </p>
              </div>
              <div className="grid md:grid-cols-2 gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setInput(s)}
                    className="ar-surface text-left text-sm text-slate-700 px-4 py-3 hover:shadow-md transition-shadow"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, i) => <ChatBubble key={m.id ?? i} message={m} />)
          )}
          {sending && (
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-[#0b1220] text-white flex items-center justify-center flex-shrink-0">
                <Cpu size={14} />
              </div>
              <div className="px-5 py-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center gap-1">
                <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" />
                <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
                <span className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </div>

      <div className="p-6 bg-white border-t border-slate-200 flex-shrink-0">
        <form onSubmit={send} className="max-w-3xl mx-auto relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
            placeholder={
              focusedPhase
                ? `Pergunte sobre a Fase ${focusedPhase}…`
                : "Pergunte sobre as provas, as lacunas ou peça um resumo…"
            }
            className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-5 pr-14 py-4 text-sm outline-none focus:border-slate-400 focus:bg-white transition-all shadow-inner"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center bg-[#0b1220] text-white rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}

function ChatBubble({ message }: { message: ChatMessageRecord }) {
  const isUser = message.role === "user";
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-4 ${isUser ? "flex-row-reverse" : ""}`}
    >
      <div
        className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
          isUser ? "bg-slate-200 text-slate-700" : "bg-[#0b1220] text-white"
        }`}
      >
        {isUser ? <User size={14} /> : <Cpu size={14} />}
      </div>
      <div
        className={`px-5 py-3.5 rounded-2xl max-w-[80%] ${
          isUser
            ? "bg-slate-200 text-slate-800 rounded-tr-none"
            : "bg-white border border-slate-200 shadow-sm text-slate-700 rounded-tl-none"
        }`}
      >
        {message.phaseNumber ? (
          <span className="ar-badge bg-sky-50 text-sky-700 border-sky-200 mb-2">Fase {message.phaseNumber}</span>
        ) : null}
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
      </div>
    </motion.div>
  );
}
