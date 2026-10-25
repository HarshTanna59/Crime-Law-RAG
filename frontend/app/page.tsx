"use client";

import { useState, useEffect, useRef, FormEvent, ChangeEvent } from "react";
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
  similarity_percentage?: number;
  relevance_tier?: string;
  text_preview: string;
  original_text?: string;
  page_number?: number;
  subsection?: string;
  parent_section?: string;
}

export interface AttachedDocData {
  filename: string;
  file_type: string;
  file_size: number;
  extracted_text: string;
  page_count: number;
  preview?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  attachedDocument?: AttachedDocData;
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
function ScaleEmblem({ className = "w-5 h-5" }: { className?: string }) {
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
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
    </svg>
  );
}

function PaperclipIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.75} viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.37l-10.94 10.94a1.5 1.5 0 01-2.122-2.122l7.693-7.693"
      />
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

function BookIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
    </svg>
  );
}

function ShieldIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  );
}

function HomeIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
  );
}

function SettingsIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function ClockIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

function SearchIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  );
}

function ArrowRightIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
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

function CloseIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function SunMoonIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Relevance Badge Helpers (Mathematically Corrected 0-100%)         */
/* ------------------------------------------------------------------ */
function getRelevanceBadge(score: number, pct?: number, tier?: string) {
  const percentage = pct ?? Math.min(100, Math.max(0, Math.round(score * 100)));
  const label = tier ?? (percentage >= 70 ? "High Relevance" : percentage >= 55 ? "Medium Relevance" : "Contextual Reference");

  if (percentage >= 70) {
    return {
      bg: "bg-[#2454D6]/20",
      text: "text-[#2454D6]",
      border: "border-[#2454D6]/50",
      label,
      percentage,
    };
  }
  if (percentage >= 55) {
    return {
      bg: "bg-[#F28C83]/15",
      text: "text-[#F28C83]",
      border: "border-[#F28C83]/40",
      label,
      percentage,
    };
  }
  return {
    bg: "bg-[#171A26]",
    text: "text-[#F4EBDD]/70",
    border: "border-[#2A2F45]",
    label,
    percentage,
  };
}

/* ------------------------------------------------------------------ */
/*  Source Card Component                                              */
/* ------------------------------------------------------------------ */
function SourceCard({ source, index }: { source: Source; index: number }) {
  const badge = getRelevanceBadge(source.similarity_score, source.similarity_percentage, source.relevance_tier);
  const [expanded, setExpanded] = useState(false);

  const fullText = source.original_text || source.text_preview;

  return (
    <div className="rounded-xl border border-[#2A2F45] bg-[#171A26]/90 backdrop-blur-md p-4 hover:border-[#2454D6]/50 transition-colors shadow-xs">
      <div className="flex items-start justify-between gap-3 mb-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex-shrink-0 w-5 h-5 rounded-md bg-[#2454D6]/20 text-[#2454D6] text-xs font-semibold flex items-center justify-center font-serif border border-[#2454D6]/40">
            {index + 1}
          </span>
          <h4 className="text-xs sm:text-sm font-semibold text-[#F4EBDD] truncate font-serif">
            {source.source_label}
          </h4>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded border ${badge.bg} ${badge.text} ${badge.border}`}>
            {badge.label} ({badge.percentage}%)
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 mb-2.5">
        {source.act && (
          <span className="inline-flex items-center gap-1 text-[11px] bg-[#1F2333] text-[#F4EBDD]/80 px-2 py-0.5 rounded-md border border-[#2A2F45]">
            <DocumentIcon /> {source.act}
          </span>
        )}
        {source.chapter && (
          <span className="text-[11px] bg-[#1F2333] text-[#F4EBDD]/80 px-2 py-0.5 rounded-md border border-[#2A2F45]">
            {source.chapter}
          </span>
        )}
        {source.section_number && (
          <span className="text-[11px] bg-[#2454D6]/20 text-[#2454D6] font-semibold px-2 py-0.5 rounded-md border border-[#2454D6]/40">
            § Section {source.section_number}
          </span>
        )}
        {source.page_number !== undefined && source.page_number !== null && (
          <span className="text-[11px] bg-[#1F2333] text-[#F4EBDD]/80 px-2 py-0.5 rounded-md border border-[#2A2F45]">
            Page {source.page_number}
          </span>
        )}
      </div>

      {source.section_title && (
        <p className="text-xs font-medium text-[#F4EBDD] mb-1.5 border-l-2 border-[#2454D6] pl-2.5 py-0.5">
          {source.section_title}
        </p>
      )}

      {fullText && (
        <div className="mt-1">
          <p className={`text-xs text-[#F4EBDD]/75 leading-relaxed ${expanded ? "whitespace-pre-line text-[#F4EBDD]" : "line-clamp-2"}`}>
            {expanded ? fullText : source.text_preview}
          </p>
          {fullText.length > 140 && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-[11px] text-[#2454D6] hover:text-[#F28C83] mt-1.5 font-medium transition-colors flex items-center gap-1"
            >
              <span>{expanded ? "Show less" : "Read full statutory passage"}</span>
              {expanded ? <ChevronUpIcon className="w-3 h-3" /> : <ChevronDownIcon className="w-3 h-3" />}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Chatbot Component                                             */
/* ------------------------------------------------------------------ */
const STORAGE_SESSIONS_KEY = "indian_law_rag_chat_sessions_v6";
const STORAGE_ACTIVE_ID_KEY = "indian_law_rag_active_id_v6";

const STARTER_PROMPTS = [
  {
    text: "What is the punishment for murder under BNS 2023?",
    iconType: "doc",
    theme: "blue",
  },
  {
    text: "Compare Section 101 and Section 105 of BNS",
    iconType: "scales",
    theme: "coral",
  },
  {
    text: "Compare murder under IPC Section 302 and BNS Section 103",
    iconType: "book",
    theme: "blue",
  },
  {
    text: "When can police arrest without warrant under BNSS 2023?",
    iconType: "shield",
    theme: "coral",
  },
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

  // Upload state
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<AttachedDocData | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 1. Load sessions from localStorage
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
      console.warn("Failed to load sessions from localStorage", e);
    }

    const initial = createNewSession();
    setSessions([initial]);
    setActiveSessionId(initial.id);
    setIsHydrated(true);
  }, []);

  // 2. Persist sessions to localStorage
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_SESSIONS_KEY, JSON.stringify(sessions));
      if (activeSessionId) {
        localStorage.setItem(STORAGE_ACTIVE_ID_KEY, activeSessionId);
      }
    } catch (e) {
      console.warn("Failed to persist sessions", e);
    }
  }, [sessions, activeSessionId, isHydrated]);

  const activeSession = sessions.find((s) => s.id === activeSessionId) || sessions[0];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages, loading]);

  function handleNewChat() {
    const newSession = createNewSession();
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setSidebarOpen(false);
    clearAttachment();
  }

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

  function toggleSources(msgId: string) {
    setSourcesOpenMap((prev) => ({
      ...prev,
      [msgId]: !prev[msgId],
    }));
  }

  // ----------------------------------------------------------------
  // Document Upload Handlers
  // ----------------------------------------------------------------
  function clearAttachment() {
    setAttachedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
    setExtractedData(null);
    setUploadError(null);
    setUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleFileSelect(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    setUploadError(null);

    // Validate size (15MB)
    if (file.size > 15 * 1024 * 1024) {
      setUploadError("File exceeds the 15 MB limit.");
      return;
    }

    if (file.size === 0) {
      setUploadError("Uploaded file is empty (0 bytes).");
      return;
    }

    // Validate extension
    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    const validExts = [".pdf", ".docx", ".txt", ".jpg", ".jpeg", ".png"];
    if (!validExts.includes(ext)) {
      setUploadError(`Unsupported file format. Please upload PDF, DOCX, TXT, or images (JPG, PNG).`);
      return;
    }

    setAttachedFile(file);

    // If image, create local thumbnail preview
    if ([".jpg", ".jpeg", ".png"].includes(ext)) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }

    // Immediately upload to backend to extract text and OCR
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("http://localhost:8000/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.detail || `Upload failed with status ${res.status}`);
      }

      const data = await res.json();
      setExtractedData({
        filename: data.filename,
        file_type: data.file_type,
        file_size: data.file_size,
        extracted_text: data.extracted_text,
        page_count: data.page_count,
        preview: data.preview,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to extract text from document.";
      setUploadError(msg);
    } finally {
      setUploading(false);
    }
  }

  // ----------------------------------------------------------------
  // Send Message
  // ----------------------------------------------------------------
  async function handleSendMessage(queryToSend?: string) {
    let q = (queryToSend || inputQuery).trim();

    // If a document is attached and no prompt typed, provide a sensible default prompt
    if (!q && extractedData) {
      q = `Please analyze the attached ${extractedData.file_type} (${extractedData.filename}), identify potentially relevant provisions under BNS 2023 or IPC 1860, explain why each may apply, consider incident date, and highlight missing facts.`;
    }

    if (!q || loading || !activeSession) return;
    if (uploading) {
      setUploadError("Please wait for the document to finish processing.");
      return;
    }

    setInputQuery("");
    const docToAttach = extractedData;
    clearAttachment();

    const userMessageId = "msg_user_" + Date.now();
    const newUserMsg: ChatMessage = {
      id: userMessageId,
      role: "user",
      content: q,
      attachedDocument: docToAttach || undefined,
      timestamp: Date.now(),
    };

    const isFirstMessage = activeSession.messages.length === 0;
    const newTitle = isFirstMessage
      ? q.length > 38
        ? q.slice(0, 38) + "…"
        : q
      : activeSession.title;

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
      const messageHistory = activeSession.messages
        .filter((m) => !m.isError)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const payload: Record<string, any> = {
        question: q,
        top_k: 5,
        messages: messageHistory,
        conversation_id: activeSession.id,
      };

      if (docToAttach) {
        payload.attached_document = docToAttach;
      }

      const res = await fetch("http://localhost:8000/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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

      if (json.sources && json.sources.length > 0) {
        setSourcesOpenMap((prev) => ({ ...prev, [assistantMessageId]: true }));
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "An unexpected error occurred while consulting legal texts.";
      const errorMsgId = "msg_err_" + Date.now();
      const asstErrorMsg: ChatMessage = {
        id: errorMsgId,
        role: "assistant",
        content: `**Service Error:** Unable to complete legal analysis.\n\n${errMsg}\n\nPlease verify that the backend API is running on port 8000 and try again.`,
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

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#171A26] text-[#F4EBDD]">
      {/* ------------------------------------------------------------- */}
      {/*  Sidebar: Deep Ink (#171A26) with Cobalt (#2454D6) Accents     */}
      {/* ------------------------------------------------------------- */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-[#171A26] border-r border-[#2A2F45] flex flex-col transition-transform duration-200 md:static md:translate-x-0 ${
          sidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
        }`}
      >
        {/* Sidebar Header with Scale Emblem */}
        <div className="p-4 border-b border-[#2A2F45] flex items-center justify-between bg-[#171A26]">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#2454D6]/15 text-[#2454D6] border border-[#2454D6]/30 shadow-xs">
              <ScaleEmblem className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-serif font-semibold text-[#F4EBDD] tracking-tight">
                Indian Law Assistant
              </h2>
              <span className="text-[10px] text-[#AAB4C5] block font-sans tracking-wider uppercase font-medium">
                BNS · BNSS · BSA · IPC
              </span>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-[#AAB4C5] hover:text-[#F4EBDD] p-1 transition-colors"
            aria-label="Close sidebar"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Primary Action Button: + New Legal Inquiry (Poolside Cobalt) */}
        <div className="p-3">
          <button
            onClick={handleNewChat}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#2454D6] hover:bg-[#1f47b8] text-white px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-all shadow-md shadow-[#2454D6]/20"
          >
            <PlusIcon className="w-4 h-4 text-white" />
            <span>New Legal Inquiry</span>
          </button>
        </div>

        {/* Navigation Section */}
        <div className="px-3 py-1 space-y-0.5">
          <button
            onClick={() => {
              if (activeSession && activeSession.messages.length > 0) {
                // Focus active session
              }
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium bg-[#2454D6]/15 text-[#F4EBDD] border border-[#2454D6]/30"
          >
            <HomeIcon className="w-4 h-4 text-[#2454D6]" />
            <span>Home</span>
          </button>

          <button
            onClick={() => handleSendMessage("Show me a summary of BNS 2023, BNSS 2023, and BSA 2023 statutory chapters.")}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[#AAB4C5] hover:text-[#F4EBDD] hover:bg-[#1F2333]/60 transition-colors"
          >
            <BookIcon className="w-4 h-4 text-[#AAB4C5]" />
            <span>Legal Library</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[#AAB4C5] hover:text-[#F4EBDD] hover:bg-[#1F2333]/60 transition-colors"
          >
            <DocumentIcon className="w-4 h-4 text-[#AAB4C5]" />
            <span>Upload Document</span>
          </button>

          <button
            onClick={() => alert("Indian Law RAG v2.0 · Running Gemini API + FAISS Cosine Retrieval · Statute grounded.")}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[#AAB4C5] hover:text-[#F4EBDD] hover:bg-[#1F2333]/60 transition-colors"
          >
            <SettingsIcon className="w-4 h-4 text-[#AAB4C5]" />
            <span>Settings</span>
          </button>
        </div>

        {/* Research History Section */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#AAB4C5] px-2 mb-2">
            <span className="flex items-center gap-1.5">
              <ClockIcon className="w-3.5 h-3.5 text-[#2454D6]" />
              RESEARCH HISTORY
            </span>
            <SearchIcon className="w-3.5 h-3.5 text-[#AAB4C5]" />
          </div>

          {sessions.map((session) => {
            const isActive = session.id === activeSession?.id;
            const timeDisplay = new Date(session.updatedAt || session.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

            return (
              <div
                key={session.id}
                onClick={() => {
                  setActiveSessionId(session.id);
                  setSidebarOpen(false);
                }}
                className={`group flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer text-xs sm:text-sm transition-all border ${
                  isActive
                    ? "bg-[#1F2333] text-[#F4EBDD] border-[#2454D6]/40 shadow-xs"
                    : "text-[#AAB4C5] hover:bg-[#1F2333]/60 hover:text-[#F4EBDD] border-transparent"
                }`}
              >
                <div className="min-w-0 flex-1 pr-2">
                  <div className="flex items-center justify-between">
                    <p className="truncate font-medium leading-snug">{session.title}</p>
                    <span className="text-[10px] text-[#AAB4C5]/60 flex-shrink-0 ml-1">{timeDisplay}</span>
                  </div>
                  <span className="text-[10px] text-[#AAB4C5]/70 block font-normal mt-0.5">
                    {session.messages.length} message{session.messages.length === 1 ? "" : "s"}
                  </span>
                </div>
                <button
                  title="Delete chat"
                  onClick={(e) => handleDeleteSession(e, session.id)}
                  className="opacity-0 group-hover:opacity-100 hover:text-[#F28C83] p-1 transition-opacity text-[#AAB4C5]"
                >
                  <TrashIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Legal Disclaimer */}
        <div className="p-3 border-t border-[#2A2F45] bg-[#171A26]">
          <p className="text-[10px] text-[#AAB4C5]/80 leading-normal text-center">
            Statutory AI Grounding. Does not constitute formal legal counsel. Verify with official gazettes.
          </p>
        </div>
      </aside>

      {/* Backdrop for mobile */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-[#171A26]/80 backdrop-blur-xs md:hidden"
        />
      )}

      {/* ------------------------------------------------------------- */}
      {/*  Main Workspace with Cinematic Background                     */}
      {/* ------------------------------------------------------------- */}
      <main className="flex-1 flex flex-col h-full min-w-0 relative overflow-hidden bg-[#171A26]">
        {/* Cinematic Lady Justice & Classical Architecture Background Artwork */}
        <div
          className="absolute inset-0 z-0 bg-cover bg-center pointer-events-none opacity-60 mix-blend-screen"
          style={{
            backgroundImage: "url('/legal-bg.jpg')",
          }}
        />

        {/* Dark Vignette & Layered Gradient Overlays for Maximum Readability */}
        <div className="absolute inset-0 z-0 pointer-events-none bg-gradient-to-r from-[#171A26] via-[#171A26]/80 to-[#171A26]/60" />
        <div className="absolute inset-0 z-0 pointer-events-none bg-gradient-to-t from-[#171A26] via-transparent to-[#171A26]/70" />

        {/* Top Header: Understated translucent Deep Ink surface */}
        <header className="h-14 border-b border-[#2A2F45] bg-[#171A26]/75 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between flex-shrink-0 z-20 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-1.5 rounded-lg hover:bg-[#1F2333] text-[#AAB4C5] hover:text-[#F4EBDD]"
              aria-label="Open sidebar"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <div className="truncate">
              <h1 className="text-sm sm:text-base font-serif font-medium text-[#F4EBDD] truncate">
                {activeSession?.title || "New Legal Inquiry"}
              </h1>
              <p className="text-[11px] text-[#AAB4C5] hidden sm:block">
                Statutory RAG Analysis · BNS 2023 · BNSS 2023 · BSA 2023 · IPC 1860
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Theme / Mode Icon */}
            <div className="p-1.5 rounded-full border border-[#2A2F45] bg-[#171A26] text-[#AAB4C5] hover:text-[#F4EBDD] transition-colors cursor-pointer">
              <SunMoonIcon className="w-4 h-4" />
            </div>

            {/* User Profile Pill */}
            <div className="flex items-center gap-2 pl-2 border-l border-[#2A2F45]">
              <div className="w-7 h-7 rounded-full bg-[#2454D6] text-white flex items-center justify-center font-semibold text-xs shadow-xs">
                H
              </div>
              <span className="text-xs font-medium text-[#F4EBDD] hidden sm:inline">Harsh Tanna</span>
              <ChevronDownIcon className="w-3.5 h-3.5 text-[#AAB4C5] hidden sm:inline" />
            </div>
          </div>
        </header>

        {/* Message Thread & Hero Stage */}
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 space-y-6 relative z-10">
          {/* Welcome Screen (When no messages yet) */}
          {activeSession && activeSession.messages.length === 0 && (
            <div className="max-w-3xl mx-auto text-center py-8 sm:py-14">
              {/* Scales of Justice Icon in Poolside Cobalt */}
              <div className="inline-flex p-3 rounded-2xl bg-[#2454D6]/15 text-[#2454D6] border border-[#2454D6]/30 mb-4 shadow-sm shadow-[#2454D6]/10">
                <ScaleEmblem className="w-8 h-8" />
              </div>

              {/* Main Heading: Warm Porcelain + Poolside Cobalt */}
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-[#F4EBDD] mb-3 tracking-tight">
                Indian Law <span className="text-[#2454D6]">RAG Assistant</span>
              </h2>

              {/* Supporting Text */}
              <p className="text-xs sm:text-sm text-[#F4EBDD]/80 max-w-xl mx-auto mb-8 leading-relaxed">
                Consult statutory provisions across Bharatiya Nyaya Sanhita (BNS 2023), BNSS 2023, BSA 2023, and IPC 1860. Upload legal notices, FIRs, complaints, or contracts for grounded legal analysis.
              </p>

              {/* 4 Suggested Question Cards: 2-column balanced grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto text-left">
                {STARTER_PROMPTS.map((promptItem, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(promptItem.text)}
                    className="p-4 rounded-xl border border-[#2A2F45] bg-[#171A26]/80 hover:border-[#2454D6]/60 hover:bg-[#1F2333]/90 transition-all duration-150 flex items-center justify-between gap-3 text-left group shadow-sm backdrop-blur-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Icon circle badge */}
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          promptItem.theme === "blue"
                            ? "bg-[#2454D6]/20 text-[#2454D6] border border-[#2454D6]/40"
                            : "bg-[#F28C83]/20 text-[#F28C83] border border-[#F28C83]/40"
                        }`}
                      >
                        {promptItem.iconType === "doc" && <DocumentIcon className="w-4 h-4" />}
                        {promptItem.iconType === "scales" && <ScaleEmblem className="w-4 h-4" />}
                        {promptItem.iconType === "book" && <BookIcon className="w-4 h-4" />}
                        {promptItem.iconType === "shield" && <ShieldIcon className="w-4 h-4" />}
                      </div>
                      <span className="text-xs sm:text-[13px] font-medium text-[#F4EBDD] leading-snug group-hover:text-white">
                        {promptItem.text}
                      </span>
                    </div>
                    <ArrowRightIcon className="w-4 h-4 text-[#AAB4C5] group-hover:text-[#2454D6] group-hover:translate-x-0.5 transition-all flex-shrink-0" />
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
            const attachedDoc = message.attachedDocument;

            return (
              <div
                key={message.id}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"} max-w-3xl mx-auto`}
              >
                {/* User Message Bubble */}
                {isUser ? (
                  <div className="max-w-[85%] sm:max-w-[80%] rounded-2xl rounded-tr-sm bg-[#1F2333]/95 backdrop-blur-md border border-[#2454D6]/40 px-4 py-3 text-sm sm:text-[15px] text-[#F4EBDD] leading-relaxed shadow-md">
                    {/* Attached Document Indicator */}
                    {attachedDoc && (
                      <div className="mb-2 p-2.5 rounded-xl bg-[#171A26] border border-[#2A2F45] flex items-center gap-2.5 text-xs text-[#F4EBDD]">
                        <span className="text-[#2454D6] font-bold"><DocumentIcon /></span>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium truncate text-[#F4EBDD]">{attachedDoc.filename}</p>
                          <span className="text-[10px] text-[#AAB4C5]">
                            {attachedDoc.file_type} · {(attachedDoc.file_size / 1024).toFixed(1)} KB · {attachedDoc.page_count} page{attachedDoc.page_count === 1 ? "" : "s"}
                          </span>
                        </div>
                      </div>
                    )}
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </div>
                ) : (
                  /* Assistant Legal Analysis Card */
                  <div className="w-full rounded-2xl border border-[#2A2F45] bg-[#171A26]/90 backdrop-blur-md p-5 sm:p-6 shadow-xl text-[#F4EBDD]">
                    {/* Header */}
                    <div className="flex items-center justify-between border-b border-[#2A2F45] pb-3 mb-4">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#2454D6]" />
                        <span className="text-xs font-serif font-semibold uppercase tracking-wider text-[#2454D6]">
                          Statutory Legal Analysis
                        </span>
                      </div>
                      <span className="text-[11px] text-[#AAB4C5]">
                        {new Date(message.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>

                    {/* Rendered Markdown Body */}
                    <MarkdownRenderer content={message.content} />

                    {/* Sources & Citations Section */}
                    {sources.length > 0 && (
                      <div className="mt-6 pt-4 border-t border-[#2A2F45]">
                        <button
                          onClick={() => toggleSources(message.id)}
                          className="flex items-center justify-between w-full text-xs font-serif font-semibold text-[#2454D6] hover:text-[#F28C83] transition-colors py-1"
                        >
                          <span className="flex items-center gap-1.5 uppercase tracking-wider">
                            <DocumentIcon /> Retrieved Legal Provisions & Citations ({sources.length})
                          </span>
                          <span className="text-xs text-[#AAB4C5]">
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

          {/* Loading Indicator */}
          {loading && (
            <div className="max-w-3xl mx-auto w-full rounded-2xl border border-[#2A2F45] bg-[#171A26]/90 backdrop-blur-md p-5 sm:p-6 shadow-md">
              <div className="flex items-center gap-3 mb-3">
                <SpinnerIcon className="w-4 h-4 text-[#2454D6]" />
                <span className="text-xs font-medium text-[#F4EBDD]">
                  Consulting statutory corpus and analyzing legal provisions…
                </span>
              </div>
              <div className="space-y-2.5 animate-pulse">
                <div className="h-3 bg-[#1F2333] border border-[#2A2F45] rounded-md w-4/5" />
                <div className="h-3 bg-[#1F2333] border border-[#2A2F45] rounded-md w-full" />
                <div className="h-3 bg-[#1F2333] border border-[#2A2F45] rounded-md w-2/3" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* ------------------------------------------------------------- */}
        {/*  Composer with Refined Glass Layout & Cobalt Send Button     */}
        {/* ------------------------------------------------------------- */}
        <div className="border-t border-[#2A2F45] bg-[#171A26]/90 backdrop-blur-md px-4 py-3 sm:px-8 flex-shrink-0 z-20">
          <div className="max-w-3xl mx-auto">
            {/* Hidden File Input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept=".pdf,.docx,.txt,.jpg,.jpeg,.png"
              className="hidden"
            />

            {/* Upload Error Banner */}
            {uploadError && (
              <div className="mb-2 p-3 rounded-xl bg-[#1F2333] border border-[#F28C83]/50 text-xs text-[#F4EBDD] flex items-center justify-between">
                <span>{uploadError}</span>
                <button onClick={() => setUploadError(null)} className="p-1 hover:text-[#F28C83] text-[#AAB4C5]">
                  <CloseIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Selected Attachment Preview Card */}
            {attachedFile && (
              <div className="mb-2 p-2.5 rounded-xl bg-[#1F2333] border border-[#2454D6]/30 flex items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Attachment Preview"
                      className="w-10 h-10 object-cover rounded-lg border border-[#2A2F45]"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-[#171A26] flex items-center justify-center text-[#2454D6] font-bold text-xs border border-[#2A2F45]">
                      {attachedFile.name.split(".").pop()?.toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F4EBDD] truncate">{attachedFile.name}</p>
                    <span className="text-[10px] text-[#AAB4C5] block">
                      {(attachedFile.size / 1024).toFixed(1)} KB ·{" "}
                      {uploading ? (
                        <span className="text-[#2454D6] font-medium inline-flex items-center gap-1">
                          <SpinnerIcon className="w-3 h-3" /> Extracting text & OCR…
                        </span>
                      ) : extractedData ? (
                        <span className="text-[#2454D6] font-medium">
                          ✓ Ready for legal analysis ({extractedData.page_count} pg)
                        </span>
                      ) : (
                        "Ready"
                      )}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={clearAttachment}
                  className="p-1 text-[#AAB4C5] hover:text-[#F4EBDD] rounded transition-colors"
                  title="Remove attachment"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Composer Form: Deep Ink (#171A26) with Cobalt (#2454D6) Accent */}
            <form onSubmit={handleSubmit} className="relative flex items-end gap-2 bg-[#171A26] border border-[#2454D6]/40 rounded-2xl p-2 shadow-lg focus-within:border-[#2454D6] focus-within:ring-1 focus-within:ring-[#2454D6]/30 transition-all">
              {/* Attachment Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading || uploading}
                title="Attach Document or Image (PDF, DOCX, TXT, JPG, PNG)"
                className="p-2.5 text-[#2454D6] hover:text-white hover:bg-[#2454D6]/20 rounded-xl transition-colors flex-shrink-0 disabled:opacity-40"
              >
                <PaperclipIcon className="w-5 h-5" />
              </button>

              {/* Text Input */}
              <textarea
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  attachedFile
                    ? "Ask a question about this document (e.g., 'Which BNS or IPC sections apply?')..."
                    : "Ask about BNS, BNSS, BSA, or IPC provisions, compare sections, penalties…"
                }
                rows={1}
                disabled={loading}
                className="flex-1 max-h-32 resize-none bg-transparent py-2 px-1 text-sm text-[#F4EBDD] placeholder-[#AAB4C5]/60 focus:outline-none disabled:opacity-50"
              />

              {/* Send Button: Poolside Cobalt (#2454D6) */}
              <button
                type="submit"
                disabled={loading || uploading || (!inputQuery.trim() && !extractedData)}
                className="flex items-center justify-center rounded-xl bg-[#2454D6] hover:bg-[#1f47b8] disabled:bg-[#2A2F45] disabled:text-[#AAB4C5]/40 text-white font-semibold p-2.5 transition-all flex-shrink-0 shadow-md shadow-[#2454D6]/20"
                aria-label="Send inquiry"
              >
                {loading ? <SpinnerIcon className="w-4 h-4 text-white" /> : <SendIcon className="w-4 h-4 text-white" />}
              </button>
            </form>

            <p className="text-center text-[11px] text-[#AAB4C5] mt-2 flex items-center justify-center gap-1.5">
              <span className="text-[#2454D6]">✦</span> Supports FIRs, complaints, legal notices & contracts · Attach PDF, Word, TXT, or photos for statutory retrieval.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
