import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Bot,
  Clipboard,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from "lucide-react";

const API_BASE = "https://track-expense-qtz6.onrender.com/api";

const welcomeMessage = `Hello 👋

I'm your AI Financial Advisor.

I already understand your income, expenses, savings, budgets and goals.

You can ask me questions like:

• How much did I spend on food?
• Am I saving enough?
• Can I afford a ₹40,000 laptop?
• Where am I overspending?
• Give me tips to save money.
• Compare this month with last month.
• Analyze my finances.`;

const suggestedQuestions = [
  "How much did I spend this month?",
  "Where am I overspending?",
  "Can I afford a vacation?",
  "Analyze my finances.",
  "Give saving tips.",
  "Compare with last month.",
  "Predict next month's spending.",
  "Show my biggest expense.",
];

const createMessage = (role, content) => ({
  role,
  content,
  timestamp: new Date().toISOString(),
});

const renderMarkdownLite = (content) =>
  String(content || "")
    .split("\n")
    .map((line, index) => {
      const formatted = line.split(/(\*\*[^*]+\*\*)/g).map((part, partIndex) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return <strong key={partIndex}>{part.slice(2, -2)}</strong>;
        }
        return <React.Fragment key={partIndex}>{part}</React.Fragment>;
      });

      if (line.trim().startsWith("•") || line.trim().startsWith("-")) {
        const bulletText = line.trim().replace(/^[•-]\s*/, "");
        const bulletFormatted = bulletText.split(/(\*\*[^*]+\*\*)/g).map((part, partIndex) => {
          if (part.startsWith("**") && part.endsWith("**")) {
            return <strong key={partIndex}>{part.slice(2, -2)}</strong>;
          }
          return <React.Fragment key={partIndex}>{part}</React.Fragment>;
        });

        return (
          <div key={index} className="ml-2 flex gap-2">
            <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-current opacity-60" />
            <span>{bulletFormatted}</span>
          </div>
        );
      }

      return (
        <p key={index} className={line.trim() ? "" : "h-2"}>
          {formatted}
        </p>
      );
    });

const AIAdvisorChatbot = ({ onClose, isDark = false }) => {
  const [messages, setMessages] = useState([createMessage("assistant", welcomeMessage)]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastQuestion, setLastQuestion] = useState("");
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  const authHeaders = useMemo(() => {
    const token = localStorage.getItem("token") || sessionStorage.getItem("token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const sendMessage = async (question = draft.trim()) => {
    if (!question || loading) return;

    const userMessage = createMessage("user", question);
    const nextMessages = [...messages, userMessage].map(({ role, content }) => ({ role, content }));
    setMessages((prev) => [...prev, userMessage]);
    setDraft("");
    setLastQuestion(question);
    setLoading(true);

    try {
      const res = await axios.post(
        `${API_BASE}/ai/chat`,
        { message: question, messages: nextMessages },
        { headers: { "Content-Type": "application/json", ...authHeaders } },
      );

      setMessages((prev) => [
        ...prev,
        createMessage("assistant", res?.data?.response || res?.data?.message || "I could not generate advice right now."),
      ]);
    } catch (error) {
      console.error("AI Financial Advisor request failed:", error);
      setMessages((prev) => [
        ...prev,
        createMessage("assistant", "I'm sorry, I'm currently unavailable. Please try again."),
      ]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([createMessage("assistant", welcomeMessage)]);
    setDraft("");
    setLastQuestion("");
  };

  const regenerate = () => {
    if (lastQuestion) sendMessage(lastQuestion);
  };

  const copyMessage = async (content) => {
    try {
      await navigator.clipboard.writeText(content);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-slate-950/25 p-3 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className={`flex h-[85vh] w-full max-w-[450px] flex-col overflow-hidden rounded-3xl border shadow-2xl transition-all duration-300 animate-in slide-in-from-right-8 ${
          isDark
            ? "border-slate-700/80 bg-slate-950/90 text-slate-100"
            : "border-white/70 bg-white/90 text-slate-900"
        } backdrop-blur-xl sm:mt-5`}
      >
        <div className={`border-b p-4 ${isDark ? "border-slate-800" : "border-gray-100"}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="rounded-2xl bg-gradient-to-br from-teal-400 to-cyan-500 p-2.5 text-white shadow-lg shadow-teal-500/20">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold">
                  AI Financial Advisor
                  <Sparkles className="h-4 w-4 text-teal-500" />
                </h2>
                <p className={`mt-1 text-sm ${isDark ? "text-slate-400" : "text-gray-500"}`}>
                  Ask me anything about your finances.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={clearChat}
                className={`rounded-full p-2 transition ${isDark ? "text-slate-300 hover:bg-slate-800" : "text-gray-500 hover:bg-gray-100"}`}
                title="Clear chat"
                aria-label="Clear chat"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                onClick={onClose}
                className={`rounded-full p-2 transition ${isDark ? "text-slate-300 hover:bg-slate-800" : "text-gray-500 hover:bg-gray-100"}`}
                title="Close"
                aria-label="Close AI Financial Advisor"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.map((message, index) => {
            const isUser = message.role === "user";
            return (
              <div key={`${message.timestamp}-${index}`} className={`flex gap-2 ${isUser ? "justify-end" : "justify-start"}`}>
                {!isUser && (
                  <div className="mt-1 h-8 w-8 rounded-full bg-gradient-to-br from-teal-400 to-cyan-500 p-2 text-white">
                    <Bot className="h-4 w-4" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-3 text-sm leading-6 shadow-sm ${
                    isUser
                      ? "rounded-br-md bg-teal-500 text-white"
                      : isDark
                        ? "rounded-bl-md bg-slate-900 text-slate-100"
                        : "rounded-bl-md bg-white text-slate-700"
                  }`}
                >
                  <div className="whitespace-pre-wrap">{renderMarkdownLite(message.content)}</div>
                  <div className={`mt-2 flex items-center justify-between gap-3 text-[10px] ${isUser ? "text-teal-50" : "text-slate-400"}`}>
                    <span>
                      {new Date(message.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                    {!isUser && (
                      <button onClick={() => copyMessage(message.content)} className="inline-flex items-center gap-1 hover:text-teal-500">
                        <Clipboard className="h-3 w-3" />
                        Copy
                      </button>
                    )}
                  </div>
                </div>
                {isUser && (
                  <div className={`mt-1 h-8 w-8 rounded-full p-2 ${isDark ? "bg-slate-800 text-slate-200" : "bg-slate-200 text-slate-700"}`}>
                    <UserRound className="h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-teal-400 to-cyan-500 p-2 text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div className={`rounded-2xl px-4 py-3 text-sm ${isDark ? "bg-slate-900 text-slate-300" : "bg-white text-slate-500"}`}>
                <span className="mr-2 inline-flex gap-1 align-middle">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500 [animation-delay:0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-teal-500 [animation-delay:0.3s]" />
                </span>
                AI is thinking...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className={`border-t p-3 ${isDark ? "border-slate-800" : "border-gray-100"}`}>
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {suggestedQuestions.map((question) => (
              <button
                key={question}
                onClick={() => sendMessage(question)}
                disabled={loading}
                className={`flex-shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                  isDark
                    ? "border-slate-700 bg-slate-900/70 text-slate-200 hover:bg-slate-800"
                    : "border-teal-100 bg-teal-50 text-teal-700 hover:bg-teal-100"
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {question}
              </button>
            ))}
          </div>
          <div className="mb-2 flex justify-end">
            <button
              onClick={regenerate}
              disabled={!lastQuestion || loading}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition ${
                isDark ? "text-slate-400 hover:bg-slate-800" : "text-gray-500 hover:bg-gray-100"
              } disabled:cursor-not-allowed disabled:opacity-40`}
            >
              <RefreshCw className="h-3 w-3" />
              Regenerate
            </button>
          </div>
          <div className={`flex items-end gap-2 rounded-2xl border p-2 ${isDark ? "border-slate-700 bg-slate-900" : "border-gray-200 bg-white"}`}>
            <textarea
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  sendMessage();
                }
              }}
              rows={1}
              placeholder="Ask anything..."
              className={`max-h-28 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none ${
                isDark ? "text-slate-100 placeholder:text-slate-500" : "text-slate-900 placeholder:text-slate-400"
              }`}
            />
            <button
              onClick={() => sendMessage()}
              disabled={!draft.trim() || loading}
              className="rounded-xl bg-teal-500 p-3 text-white shadow-lg shadow-teal-500/20 transition hover:bg-teal-600 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIAdvisorChatbot;
