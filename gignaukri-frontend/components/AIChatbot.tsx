"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, MessageCircle, SendHorizonal, X } from "lucide-react";
import { backendApi } from "@/lib/api";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatbotResponse {
  reply?: string;
}

const WELCOME_MESSAGE =
  "Namaste! 👋 I'm your GigNaukri career guide. I can help you with job tips, interview prep, rights as a gig worker, and more. What would you like to know?";

const QUICK_REPLIES = [
  "What are my rights as a gig worker?",
  "How to improve my profile?",
  "Tips for delivery jobs?",
  "What is the Karnataka Gig Workers Bill?",
];

const FALLBACK_RESPONSES = {
  rights:
    "Under the Karnataka Gig Workers Bill, you get stronger protection through welfare-focused rules, clearer contracts, and grievance support. It aims to make platform work safer and more transparent for workers.",
  profile:
    "Improve your profile by adding relevant skills, completing ID and background verification, and keeping your work preferences updated. A complete profile improves matching and trust with employers.",
  delivery:
    "For delivery jobs, focus on punctuality, bike maintenance, and polite customer communication. Keep your route planning sharp and always carry essential safety gear.",
  karnataka:
    "The Karnataka Gig Workers Bill focuses on worker welfare through a welfare fund, unique worker identification, and better transparency in platform algorithms that affect earnings and job access.",
  default:
    "I can help with profile improvement, interview prep, legal rights, and choosing the best gig opportunities. Tell me your goal and I will guide you step by step.",
};

function getFallbackReply(message: string): string {
  const normalized = message.toLowerCase();
  if (normalized.includes("rights")) return FALLBACK_RESPONSES.rights;
  if (normalized.includes("profile")) return FALLBACK_RESPONSES.profile;
  if (normalized.includes("delivery")) return FALLBACK_RESPONSES.delivery;
  if (normalized.includes("karnataka") || normalized.includes("bill")) {
    return FALLBACK_RESPONSES.karnataka;
  }
  return FALLBACK_RESPONSES.default;
}

export default function AIChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [showUnread, setShowUnread] = useState(true);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: WELCOME_MESSAGE },
  ]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, isOpen]);

  const showQuickReplies = useMemo(
    () =>
      messages.length === 1 &&
      messages[0]?.role === "assistant" &&
      messages[0]?.content === WELCOME_MESSAGE,
    [messages]
  );

  const askBot = async (message: string) => {
    if (!message.trim() || loading) return;

    const userMessage: ChatMessage = { role: "user", content: message.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch(backendApi("chatbot/ask"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage.content,
          context: "worker_guidance",
        }),
      });

      if (!response.ok) throw new Error("Chatbot API failed");
      const data: ChatbotResponse = await response.json();
      const reply = data.reply?.trim() || FALLBACK_RESPONSES.default;
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: getFallbackReply(userMessage.content) },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = () => {
    setIsOpen(true);
    setShowUnread(false);
  };

  return (
    <>
      {!isOpen ? (
        <button
          type="button"
          onClick={handleOpen}
          className="fixed bottom-6 right-6 z-50 inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-xl shadow-blue-500/35 transition hover:scale-105"
          aria-label="Open AI chat guide"
        >
          <MessageCircle className="h-6 w-6" />
          {showUnread ? (
            <span className="absolute right-1.5 top-1.5 h-3 w-3 rounded-full bg-red-500 ring-2 ring-white" />
          ) : null}
        </button>
      ) : null}

      {isOpen ? (
        <section className="fixed bottom-6 right-6 z-50 flex h-[520px] w-[380px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-300/40">
          <header className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-sky-50 to-white px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="rounded-full bg-blue-600 p-1.5 shadow-sm">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">GigNaukri AI Guide</h3>
                <p className="flex items-center gap-1 text-xs text-slate-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Online
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-md p-1 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
              aria-label="Close AI chat guide"
            >
              <X className="h-4 w-4" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-3 py-3">
            {messages.map((message, idx) => (
              <div
                key={`${message.role}-${idx}`}
                className={`flex ${message.role === "assistant" ? "justify-start" : "justify-end"}`}
              >
                <p
                  className={`max-w-[88%] rounded-xl px-3 py-2 text-sm leading-relaxed ${
                    message.role === "assistant"
                      ? "border border-blue-200 bg-blue-50 text-slate-800"
                      : "border border-slate-200 bg-slate-100 text-slate-900"
                  }`}
                >
                  {message.content}
                </p>
              </div>
            ))}

            {showQuickReplies ? (
              <div className="flex flex-wrap gap-2">
                {QUICK_REPLIES.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => {
                      void askBot(prompt);
                    }}
                    className="rounded-full border border-blue-300 bg-white px-3 py-1 text-xs text-blue-700 transition hover:bg-blue-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            ) : null}

            {loading ? (
              <div className="flex justify-start">
                <div className="flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500 [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue-500" />
                </div>
              </div>
            ) : null}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-slate-200 bg-slate-50/80 p-3">
            <div className="flex items-center gap-2">
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void askBot(input);
                  }
                }}
                placeholder="Ask your career question..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => {
                  void askBot(input);
                }}
                disabled={!input.trim() || loading}
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white transition hover:opacity-90 disabled:opacity-50"
                aria-label="Send message"
              >
                <SendHorizonal className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
