import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import axios from 'axios';
import { Send, Sparkles, Bot, RefreshCw, Copy, Trash2 } from 'lucide-react';

const API_BASE = "https://track-expense-qtz6.onrender.com/api";

const starterQuestions = [
  'How can I save more?',
  'Where am I overspending?',
  'Analyze my expenses.',
  'What should be my monthly budget?',
];

const AdvisorPage = () => {
  const { isDark = false } = useOutletContext();
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'I can review your transactions and suggest practical ways to improve your money habits. Ask me anything about your spending, budget, or savings plan.',
    },
  ]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  const authHeaders = useMemo(() => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (question = draft.trim()) => {
    if (!question) return;

    const userMessage = { role: 'user', content: question };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setDraft('');
    setLoading(true);

    try {
      const res = await axios.post(`${API_BASE}/ai/advisor`, { messages: nextMessages }, { headers: { 'Content-Type': 'application/json', ...authHeaders } });
      const advisorMessage = { role: 'assistant', content: res?.data?.message || 'I could not generate advice right now.' };
      setMessages((prev) => [...prev, advisorMessage]);
    } catch (error) {
      console.error('Advisor request failed:', error);
      setMessages((prev) => [...prev, { role: 'assistant', content: 'I could not reach the advisor service right now. Please try again in a moment.' }]);
    } finally {
      setLoading(false);
    }
  };

  const copyMessage = async (content) => {
    try {
      await navigator.clipboard.writeText(content);
    } catch (error) {
      console.error('Copy failed:', error);
    }
  };

  const clearChat = () => {
    setMessages([{ role: 'assistant', content: 'I can review your transactions and suggest practical ways to improve your money habits. Ask me anything about your spending, budget, or savings plan.' }]);
  };

  return (
    <div className={`min-h-screen p-4 md:p-6 transition-colors duration-300 ${isDark ? 'bg-slate-950 text-slate-100' : 'bg-gray-50 text-slate-900'}`}>
      <div className={`rounded-3xl border p-4 shadow-sm md:p-6 ${isDark ? 'border-slate-800 bg-slate-900/90' : 'border-gray-200 bg-white'}`}>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold">AI Financial Advisor</h1>
            <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-gray-600'}`}>Ask questions about your spending, budget, or savings and get tailored guidance from your transaction history.</p>
          </div>
          <div className={`flex items-center gap-2 rounded-full px-3 py-2 text-sm ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-teal-50 text-teal-700'}`}>
            <Sparkles size={16} />
            <span>Powered by your transaction data</span>
          </div>
        </div>

        <div className={`mt-6 rounded-3xl border p-3 md:p-4 ${isDark ? 'border-slate-800 bg-slate-950/70' : 'border-gray-100 bg-gray-50'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              {starterQuestions.map((question) => (
                <button key={question} onClick={() => sendMessage(question)} className={`rounded-full border px-3 py-2 text-sm transition ${isDark ? 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800' : 'border-gray-200 bg-white text-slate-700 hover:bg-gray-100'}`}>
                  {question}
                </button>
              ))}
            </div>
            <button onClick={clearChat} className={`flex items-center gap-2 rounded-full border px-3 py-2 text-sm ${isDark ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-gray-200 bg-white text-slate-700'}`}>
              <Trash2 size={14} /> Clear chat
            </button>
          </div>

          <div className="mt-4 max-h-[520px] space-y-3 overflow-y-auto pr-1">
            {messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`flex gap-3 rounded-2xl p-3 ${message.role === 'assistant' ? (isDark ? 'bg-slate-900/80' : 'bg-white') : (isDark ? 'bg-teal-600/20' : 'bg-teal-50')}`}>
                <div className={`mt-0.5 rounded-full p-2 ${message.role === 'assistant' ? 'bg-teal-500 text-white' : (isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-700')}`}>
                  {message.role === 'assistant' ? <Bot size={16} /> : <RefreshCw size={16} />}
                </div>
                <div className="flex-1">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{message.role === 'assistant' ? 'Advisor' : 'You'}</span>
                    {message.role === 'assistant' && (
                      <button onClick={() => copyMessage(message.content)} className={`rounded-full p-1.5 ${isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-500 hover:bg-gray-100'}`}>
                        <Copy size={14} />
                      </button>
                    )}
                  </div>
                  <p className="whitespace-pre-line text-sm leading-6">{message.content}</p>
                </div>
              </div>
            ))}
            {loading && (
              <div className={`flex items-center gap-3 rounded-2xl p-3 ${isDark ? 'bg-slate-900/80' : 'bg-white'}`}>
                <div className="rounded-full bg-teal-500 p-2 text-white">
                  <Bot size={16} />
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500 [animation-delay:0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500 [animation-delay:0.3s]" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="mt-4 flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(event) => event.key === 'Enter' && sendMessage()}
              placeholder="Ask about savings, budgets, or overspending..."
              className={`flex-1 rounded-2xl border px-3 py-3 text-sm outline-none ${isDark ? 'border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500' : 'border-gray-300 bg-white text-slate-900 placeholder:text-slate-400'}`}
            />
            <button onClick={() => sendMessage()} className="rounded-2xl bg-teal-500 px-4 py-3 text-white hover:bg-teal-600">
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdvisorPage;
