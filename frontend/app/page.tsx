"use client";

import { useState, useEffect, useRef, FormEvent } from "react";
import MarkdownRenderer from "./components/MarkdownRenderer";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */
export interface Source {
  source_label: string;
  source_type?: string;
  source_file?: string;
  act: string;
  chapter: string;
  section_number: string;
  section_title: string;
  similarity_score: number;
  text_preview: string;
  page_number?: number;
  subsection?: string;
  parent_section?: string;
  original_text?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  timestamp: number;
  isError?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

/* ------------------------------------------------------------------ */
/*  Icons                                                             */
/* ------------------------------------------------------------------ */
function ScaleIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 3v17.25m0 0c-1.472 0-2.882.265-4.185.75M12 20.25c1.472 0 2.882.265 4.185.75M18.75 4.97A48.416 48.416 0 0012 4.5c-2.291 0-4.545.16-6.75.47m13.5 0c1.01.143 2.01.317 3 .52m-3-.52l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.988 5.988 0 01-2.031.352 5.988 5.988 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L18.75 4.971zm-16.5.52c.99-.203 1.99-.377 3-.52m0 0l2.62 10.726c.122.499-.106 1.028-.589 1.202a5.989 5.989 0 01-2.031.352 5.989 5.989 0 01-2.031-.352c-.483-.174-.711-.703-.59-1.202L5.25 4.971z"
      />
    </svg>
  );
}

function PlusIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  );
}

function TrashIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  );
}

function SendIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
    </svg>
  );
}

function SpinnerIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={`spinner ${className}`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  );
}

function DocumentIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  );
}

function MenuIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
    </svg>
  );
}

function ChevronDownIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
    </svg>
  );
}

function ChevronUpIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.75l7.5-7.5 7.5 7.5" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Badge color helper                                                */
/* ------------------------------------------------------------------ */
function scoreBadge(score: number) {
  const pct = Math.round(score * 100);
  if (pct >= 80) return { bg: "bg-emerald-900/40", text: "text-emerald-300", border: "border-emerald-700/50" };
  if (pct >= 60) return { bg: "bg-amber-900/40", text: "text-amber-300", border: "border-amber-700/50" };
  return { bg: "bg-slate-800/60", text: "text-slate-300", border: "border-slate-600/50" };
}

/* ------------------------------------------------------------------ */
/*  Source Card Component                                              */
/* ------------------------------------------------------------------ */
function SourceCard({ source, index }: { source: Source; index: number }) {
  const badge = scoreBadge(source.similarity_score);
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-[#2e3348] bg-[#161822] p-4 hover:border-[#c9a84c]/40 transition-colors">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-[#c9a84c]/20 text-[#c9a84c] text-xs font-semibold flex items-center justify-center">
            {index + 1}
          </span>
          <h4 className="text-xs sm:text-sm font-semibold text-[#e8e6e3] truncate">
            {source.source_label}
          </h4>
        </div>
        <span className={`flex-shrink-0 text-[11px] font-mono px-2 py-0.5 rounded border ${badge.bg} ${badge.text} ${badge.border}`}>
          {Math.round(source.similarity_score * 100)}% match
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-2.5">
        {source.act && (
          <span className="inline-flex items-center gap-1 text-[11px] bg-[#242836] text-[#9ca3af] px-2 py-0.5 rounded border border-[#2e3348]">
            <DocumentIcon /> {source.act}
          </span>
        )}
        {source.chapter && (
          <span className="text-[11px] bg-[#242836] text-[#9ca3af] px-2 py-0.5 rounded border border-[#2e3348]">
            {source.chapter}
          </span>
        )}
        {source.section_number && (
          <span className="text-[11px] bg-[#242836] text-[#c9a84c] font-medium px-2 py-0.5 rounded border border-[#c9a84c]/30">
            § {source.section_number}
          </span>
        )}
        {source.page_number !== undefined && source.page_number !== null && (
          <span className="text-[11px] bg-[#242836] text-[#9ca3af] px-2 py-0.5 rounded border border-[#2e3348]">
            Page {source.page_number}
          </span>
        )}
      </div>

      {source.section_title && (
        <p className="text-xs font-medium text-[#c9a84c] mb-1.5">
          {source.section_title}
        </p>
      )}

      {source.text_preview && (
        <div>
          <p className={`text-xs text-[#9ca3af] leading-relaxed ${expanded ? "" : "line-clamp-2"}`}>
            {source.text_preview}
          </p>
          {source.text_preview.length > 140 && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-[11px] text-[#c9a84c] hover:text-[#dbb94d] mt-1 font-medium transition-colors"
            >
              {expanded ? "Show less" : "Show full text"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Component with Multi-Session Chat & Persistence              */
/* ------------------------------------------------------------------ */
const STORAGE_SESSIONS_KEY = "indian_law_rag_chat_sessions_v2";
const STORAGE_ACTIVE_ID_KEY = "indian_law_rag_active_id_v2";

const STARTER_PROMPTS = [
  "What is the punishment for murder under BNS 2023?",
  "Compare murder under IPC Section 302 and BNS Section 103",
  "When can police arrest without a warrant under BNSS 2023?",
  "What constitutes theft under Bharatiya Nyaya Sanhita?",
];

function createNewSession(): ChatSession {
  const id = "session_" + Date.now() + "_" + Math.random().toString(36).substring(2, 7);
  return {
    id,
    title: "New Legal Inquiry",
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [],
  };
}

export default function Home() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [inputQuery, setInputQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sourcesOpenMap, setSourcesOpenMap] = useState<Record<string, boolean>>({});
  const [isHydrated, setIsHydrated] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 1. Load sessions from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_SESSIONS_KEY);
      const activeId = localStorage.getItem(STORAGE_ACTIVE_ID_KEY);
      if (stored) {
        const parsed: ChatSession[] = JSON.parse(stored);
        if (parsed.length > 0) {
          setSessions(parsed);
          const validActive = parsed.find((s) => s.id === activeId);
          setActiveSessionId(validActive ? validActive.id : parsed[0].id);
          setIsHydrated(true);
          return;
        }
      }
    } catch (e) {
      console.warn("Failed to load chat history from localStorage", e);
    }

    // Default new session
    const initial = createNewSession();
    setSessions([initial]);
    setActiveSessionId(initial.id);
    setIsHydrated(true);
  }, []);

  // 2. Save sessions to localStorage whenever they change
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_SESSIONS_KEY, JSON.stringify(sessions));
      if (activeSessionId) {
        localStorage.setItem(STORAGE_ACTIVE_ID_KEY, activeSessionId);
      }
    } catch (e) {
      console.warn("Failed to persist sessions to localStorage", e);
    }
  }, [sessions, activeSessionId, isHydrated]);

  // Active session object
  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages, loading]);

  // Start a new chat session
  function handleNewChat() {
    const newSession = createNewSession();
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setSidebarOpen(false);
  }

  // Delete a session
  function handleDeleteSession(e: React.MouseEvent, sessionId: string) {
    e.stopPropagation();
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== sessionId);
      if (remaining.length === 0) {
        const fresh = createNewSession();
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (activeSessionId === sessionId) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  }

  // Toggle sources drawer for a specific assistant message
  function toggleSources(msgId: string) {
    setSourcesOpenMap((prev) => ({
      ...prev,
      [msgId]: !prev[msgId],
    }));
  }

  // Submit query
  async function handleSendMessage(queryToSend?: string) {
    const q = (queryToSend || inputQuery).trim();
    if (!q || loading || !activeSession) return;

    setInputQuery("");

    const userMessageId = "msg_user_" + Date.now();
    const newUserMsg: ChatMessage = {
      id: userMessageId,
      role: "user",
      content: q,
      timestamp: Date.now(),
    };

    // Auto-update session title if first message
    const isFirstMessage = activeSession.messages.length === 0;
    const newTitle = isFirstMessage
      ? q.length > 36
        ? q.slice(0, 36) + "…"
        : q
      : activeSession.title;

    // Append user message immediately
    const updatedMessages = [...activeSession.messages, newUserMsg];
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? { ...s, title: newTitle, messages: updatedMessages, updatedAt: Date.now() }
          : s
      )
    );

    setLoading(true);

    try {
      // Build prior conversation context payload (excluding system errors)
      const messageHistory = activeSession.messages
        .filter((m) => !m.isError)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const res = await fetch("http://localhost:8000/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          top_k: 5,
          messages: messageHistory,
          conversation_id: activeSession.id,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Server returned ${res.status}: ${errText}`);
      }

      const json = await res.json();

      const assistantMessageId = "msg_asst_" + Date.now();
      const newAsstMsg: ChatMessage = {
        id: assistantMessageId,
        role: "assistant",
        content: json.answer,
        sources: json.sources || [],
        timestamp: Date.now(),
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? { ...s, messages: [...s.messages, newAsstMsg], updatedAt: Date.now() }
            : s
        )
      );

      // By default open sources if available
      if (json.sources && json.sources.length > 0) {
        setSourcesOpenMap((prev) => ({ ...prev, [assistantMessageId]: true }));
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "An unexpected error occurred while consulting legal texts.";
      const errorMsgId = "msg_err_" + Date.now();
      const asstErrorMsg: ChatMessage = {
        id: errorMsgId,
        role: "assistant",
        content: `**Error:** Unable to complete request.\n\n${errMsg}\n\nPlease verify that the backend server is running and try again.`,
        timestamp: Date.now(),
        isError: true,
      };

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSession.id
            ? { ...s, messages: [...s.messages, asstErrorMsg], updatedAt: Date.now() }
            : s
        )
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    handleSendMessage();
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0f1117] text-[#e8e6e3]">
      {/* ------------------------------------------------------------- */}
      {/*  Sidebar: Persistent Chat History & Sessions                  */}
      {/* ------------------------------------------------------------- */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-[#141722] border-r border-[#2e3348] flex flex-col transition-transform duration-300 md:static md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Sidebar Header */}
        <div className="p-4 border-b border-[#2e3348] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-[#c9a84c]/15 text-[#c9a84c]">
              <ScaleIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold font-serif tracking-wide text-[#e8e6e3]">
                Indian Law RAG
              </h2>
              <span className="text-[10px] text-[#9ca3af] block">BNS · BNSS · BSA · IPC</span>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-[#9ca3af] hover:text-[#e8e6e3] p-1"
          >
            ✕
          </button>
        </div>

        {/* New Chat Button */}
        <div className="p-3">
          <button
            onClick={handleNewChat}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-[#c9a84c]/50 bg-[#c9a84c]/10 text-[#c9a84c] hover:bg-[#c9a84c]/20 px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-all"
          >
            <PlusIcon className="w-4 h-4" />
            <span>New Chat</span>
          </button>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#555a6e] px-2 mb-1.5">
            Past Conversations ({sessions.length})
          </div>

          {sessions.map((session) => {
            const isActive = session.id === activeSession?.id;
            return (
              <div
                key={session.id}
                onClick={() => {
                  setActiveSessionId(session.id);
                  setSidebarOpen(false);
                }}
                className={`group flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer text-xs sm:text-sm transition-colors ${
                  isActive
                    ? "bg-[#1f2434] text-[#e8e6e3] border border-[#c9a84c]/40 font-medium"
                    : "text-[#9ca3af] hover:bg-[#1a1d28] hover:text-[#d1cfc9]"
                }`}
              >
                <div className="min-w-0 flex-1 pr-2">
                  <p className="truncate">{session.title}</p>
                  <span className="text-[10px] text-[#555a6e] block">
                    {session.messages.length} message{session.messages.length === 1 ? "" : "s"}
                  </span>
                </div>
                <button
                  title="Delete chat"
                  onClick={(e) => handleDeleteSession(e, session.id)}
                  className="opacity-0 group-hover:opacity-100 hover:text-red-400 p-1 transition-opacity"
                >
                  <TrashIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Legal Disclaimer Pill in Sidebar */}
        <div className="p-3 border-t border-[#2e3348] bg-[#0f1117]/60">
          <p className="text-[10px] text-[#555a6e] leading-tight text-center">
            Statutory AI Grounding. Answers must not be construed as formal legal counsel.
          </p>
        </div>
      </aside>

      {/* Backdrop for mobile sidebar */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
        />
      )}

      {/* ------------------------------------------------------------- */}
      {/*  Main Chat Area                                               */}
      {/* ------------------------------------------------------------- */}
      <main className="flex-1 flex flex-col h-full min-w-0 bg-[#0f1117] relative">
        {/* Top Header */}
        <header className="h-14 border-b border-[#2e3348] bg-[#0f1117]/95 px-4 flex items-center justify-between flex-shrink-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-1.5 rounded-md hover:bg-[#1a1d27] text-[#9ca3af]"
              aria-label="Open sidebar"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <div className="truncate">
              <h1 className="text-sm sm:text-base font-serif font-semibold text-[#e8e6e3] truncate">
                {activeSession?.title || "Indian Law Assistant"}
              </h1>
              <p className="text-[11px] text-[#9ca3af] hidden sm:block">
                Continuous Multi-Turn Dialogue grounded in BNS, BNSS, BSA & IPC
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleNewChat}
              className="flex items-center gap-1.5 text-xs bg-[#1a1d27] hover:bg-[#242836] border border-[#2e3348] text-[#c9a84c] px-3 py-1.5 rounded-md transition-colors"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">New Chat</span>
            </button>
          </div>
        </header>

        {/* Messages Stream Container */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 space-y-6">
          {/* Empty State / Welcome Hero */}
          {activeSession && activeSession.messages.length === 0 && (
            <div className="max-w-2xl mx-auto text-center py-8 sm:py-16">
              <div className="inline-flex p-3 rounded-2xl bg-[#c9a84c]/10 text-[#c9a84c] mb-4">
                <ScaleIcon className="w-10 h-10" />
              </div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-serif font-semibold text-[#e8e6e3] mb-3">
                Indian Law RAG Assistant
              </h2>
              <p className="text-xs sm:text-sm text-[#9ca3af] max-w-lg mx-auto mb-8 leading-relaxed">
                Ask legal questions across the newly enacted criminal laws (BNS 2023, BNSS 2023, BSA 2023) and the Indian Penal Code 1860. Supports multi-turn contextual follow-ups and statutory citations.
              </p>

              {/* Starter Question Suggestions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto text-left">
                {STARTER_PROMPTS.map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(prompt)}
                    className="p-3.5 rounded-lg border border-[#2e3348] bg-[#161822] hover:border-[#c9a84c]/50 hover:bg-[#1a1d27] text-xs text-[#d1cfc9] transition-all flex items-start gap-2 text-left group"
                  >
                    <span className="text-[#c9a84c] font-bold group-hover:translate-x-0.5 transition-transform">→</span>
                    <span>{prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Chronological Chat Messages */}
          {activeSession?.messages.map((message) => {
            const isUser = message.role === "user";
            const sources = message.sources || [];
            const isSourcesOpen = sourcesOpenMap[message.id] ?? true;
            const isInsufficient = message.content.toLowerCase().includes("insufficient evidence");

            return (
              <div
                key={message.id}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"} max-w-3xl mx-auto`}
              >
                {/* User Message Bubble */}
                {isUser ? (
                  <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-[#c9a84c]/15 border border-[#c9a84c]/30 px-4 py-3 text-sm sm:text-[15px] text-[#f3f0eb] leading-relaxed shadow-sm">
                    {message.content}
                  </div>
                ) : (
                  /* Assistant Response Card */
                  <div className="w-full rounded-xl border border-[#2e3348] bg-[#161822] p-5 sm:p-6 shadow-md">
                    {/* Assistant Header */}
                    <div className="flex items-center justify-between border-b border-[#2e3348]/70 pb-3 mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-[#c9a84c]" />
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#c9a84c]">
                          Legal Response
                        </span>
                      </div>
                      <span className="text-[11px] text-[#555a6e]">
                        {new Date(message.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>

                    {/* Insufficient Evidence Notice if applicable */}
                    {isInsufficient && (
                      <div className="mb-4 rounded-md border border-amber-800/40 bg-amber-950/20 p-3 flex items-start gap-2.5">
                        <span className="text-amber-400 text-sm">⚠️</span>
                        <p className="text-xs text-amber-200/90 leading-relaxed">
                          <strong>Note on Statutory Coverage:</strong> The retrieved statutory sources contain limited or partial information for this inquiry. Facts stated below reflect only verified statutory provisions.
                        </p>
                      </div>
                    )}

                    {/* Rendered Markdown Body */}
                    <MarkdownRenderer content={message.content} />

                    {/* Sources & Citations Section */}
                    {sources.length > 0 && (
                      <div className="mt-6 pt-4 border-t border-[#2e3348]">
                        <button
                          onClick={() => toggleSources(message.id)}
                          className="flex items-center justify-between w-full text-xs font-semibold text-[#9ca3af] hover:text-[#c9a84c] transition-colors py-1"
                        >
                          <span className="flex items-center gap-1.5 uppercase tracking-wider">
                            <DocumentIcon /> Retrieved Sources & Citations ({sources.length})
                          </span>
                          <span className="text-xs">
                            {isSourcesOpen ? <ChevronUpIcon /> : <ChevronDownIcon />}
                          </span>
                        </button>

                        {isSourcesOpen && (
                          <div className="mt-3 grid gap-3">
                            {sources.map((src, idx) => (
                              <SourceCard key={idx} source={src} index={idx} />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Assistant Loading Skeleton */}
          {loading && (
            <div className="max-w-3xl mx-auto w-full rounded-xl border border-[#2e3348] bg-[#161822] p-5 sm:p-6 shadow-md">
              <div className="flex items-center gap-3 mb-4">
                <SpinnerIcon className="w-4 h-4 text-[#c9a84c]" />
                <span className="text-xs font-medium text-[#c9a84c]">
                  Searching legal provisions & analyzing statutory context…
                </span>
              </div>
              <div className="space-y-3 animate-pulse">
                <div className="h-4 bg-[#242836] rounded w-4/5" />
                <div className="h-4 bg-[#242836] rounded w-full" />
                <div className="h-4 bg-[#242836] rounded w-2/3" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar & Footer */}
        <div className="border-t border-[#2e3348] bg-[#141722]/95 backdrop-blur px-4 py-3 sm:px-8 flex-shrink-0">
          <form onSubmit={handleSubmit} className="max-w-3xl mx-auto relative flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Ask about BNS, BNSS, BSA, or IPC provisions, offences, comparisons, punishments…"
                disabled={loading}
                className="w-full rounded-xl border border-[#2e3348] bg-[#0f1117] px-4 py-3 text-sm text-[#e8e6e3] placeholder-[#555a6e] focus:outline-none focus:border-[#c9a84c]/60 focus:ring-1 focus:ring-[#c9a84c]/30 disabled:opacity-50 transition-all pr-10"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !inputQuery.trim()}
              className="flex items-center justify-center rounded-xl bg-[#c9a84c] hover:bg-[#dbb94d] disabled:bg-[#c9a84c]/30 disabled:text-[#0f1117]/50 disabled:cursor-not-allowed text-[#0f1117] font-semibold px-4 sm:px-5 transition-colors"
              aria-label="Send inquiry"
            >
              {loading ? <SpinnerIcon className="w-4 h-4 text-[#0f1117]" /> : <SendIcon className="w-4 h-4" />}
            </button>
          </form>

          {/* Legal Disclaimer Footer */}
          <p className="max-w-3xl mx-auto text-center text-[11px] text-[#555a6e] mt-2">
            AI responses are retrieved from BNS 2023, BNSS 2023, BSA 2023 & IPC 1860 datasets. Always cross-verify with official gazettes.
          </p>
        </div>
      </main>
    </div>
  );
}
