import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useAppStore } from '../store';
import { Search, Send, User, Cpu } from 'lucide-react';
import { motion } from 'motion/react';

export default function CopilotChatPage() {
  const { id } = useParams();
  const { setActiveCase, activeCase } = useAppStore();
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (id) {
       fetch(`/api/cases/${id}`)
        .then(res => res.json())
        .then(data => {
          setActiveCase(data);
          setMessages(data.chatMessages || []);
        });
    }
  }, [id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = { role: 'user', content: input };
    setMessages(m => [...m, userMsg]);
    setInput('');
    setLoading(true);

    const res = await fetch(`/api/cases/${id}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userMsg)
    });
    const newMsgs = await res.json();
    setMessages(m => [...m.filter(x => x.id), ...newMsgs]);
    setLoading(false);
  };

  if (!activeCase) return null;

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="p-6 bg-white border-b border-slate-200 flex items-center justify-between flex-shrink-0 z-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center">
            <Search className="text-white" size={20} />
          </div>
          <div>
             <h2 className="text-xl font-serif font-black text-slate-800 tracking-tight">Copiloto Actus Rect</h2>
             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Chat Contextual Interativo</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-8 flex justify-center custom-scrollbar">
         <div className="w-full max-w-3xl flex flex-col gap-6">
            {messages.length === 0 && (
              <div className="text-center text-slate-400 my-auto">
                 <p>Inicie a conversa sobre o processo.</p>
              </div>
            )}
            {messages.map((m, i) => (
              <motion.div 
                key={i} 
                initial={{ opacity: 0, y: 10 }} 
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-4 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${m.role === 'user' ? 'bg-slate-200 text-slate-600' : 'bg-slate-900 text-white'}`}>
                  {m.role === 'user' ? <User size={14} /> : <Cpu size={14} />}
                </div>
                <div className={`px-5 py-3.5 rounded-2xl max-w-[80%] ${m.role === 'user' ? 'bg-slate-200 text-slate-800 rounded-tr-none' : 'bg-white border border-slate-200 shadow-sm text-slate-700 rounded-tl-none'}`}>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.content}</p>
                </div>
              </motion.div>
            ))}
            {loading && (
               <div className="flex gap-4">
                 <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center flex-shrink-0">
                    <Cpu size={14} />
                 </div>
                 <div className="px-5 py-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center gap-1">
                    <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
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
            disabled={loading}
            placeholder="Pergunte sobre as provas, lacunas ou resuma..."
            className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-5 pr-14 py-4 text-sm outline-none focus:border-slate-400 focus:bg-white transition-all shadow-inner"
          />
          <button type="submit" disabled={!input.trim() || loading} className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-50">
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}
