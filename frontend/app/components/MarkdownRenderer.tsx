"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export default function MarkdownRenderer({ content, className = "" }: MarkdownRendererProps) {
  // Normalize escaped line breaks
  const normalized = content
    ? content
        .replace(/\\r\\n/g, "\n")
        .replace(/\\n/g, "\n")
        .replace(/\\t/g, "  ")
    : "";

  return (
    <div className={`legal-markdown text-[#F4F1E8] leading-relaxed text-sm sm:text-[15px] ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node, ...props }) => (
            <h1
              className="text-xl sm:text-2xl font-serif font-bold text-[#F4F1E8] border-b border-[#2B374A] pb-2 mt-5 mb-3"
              {...props}
            />
          ),
          h2: ({ node, ...props }) => (
            <h2
              className="text-lg sm:text-xl font-serif font-semibold text-[#F4F1E8] border-b border-[#2B374A]/80 pb-1 mt-4 mb-2 flex items-center gap-2"
              {...props}
            />
          ),
          h3: ({ node, ...props }) => (
            <h3 className="text-base sm:text-lg font-serif font-semibold text-[#C6A15B] mt-3.5 mb-1.5" {...props} />
          ),
          h4: ({ node, ...props }) => (
            <h4 className="text-sm sm:text-base font-semibold text-[#C6A15B] mt-2.5 mb-1" {...props} />
          ),
          p: ({ node, ...props }) => (
            <p className="text-sm sm:text-[15px] text-[#F4F1E8] leading-relaxed mb-3 last:mb-0" {...props} />
          ),
          ul: ({ node, ...props }) => (
            <ul className="list-disc pl-5 space-y-1.5 my-2.5 text-sm sm:text-[15px] text-[#F4F1E8]" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="list-decimal pl-5 space-y-1.5 my-2.5 text-sm sm:text-[15px] text-[#F4F1E8]" {...props} />
          ),
          li: ({ node, ...props }) => (
            <li className="leading-relaxed text-[#F4F1E8]" {...props} />
          ),
          strong: ({ node, ...props }) => (
            <strong className="font-semibold text-[#F4F1E8]" {...props} />
          ),
          em: ({ node, ...props }) => (
            <em className="italic text-[#AAB4C5]" {...props} />
          ),
          blockquote: ({ node, ...props }) => (
            <blockquote
              className="border-l-4 border-[#C6A15B] bg-[#0B1220]/60 pl-4 py-2.5 my-3 italic text-[#F4F1E8] rounded-r border border-t-[#2B374A] border-r-[#2B374A] border-b-[#2B374A]"
              {...props}
            />
          ),
          table: ({ node, ...props }) => (
            <div className="overflow-x-auto my-4 border border-[#2B374A] rounded-md bg-[#0B1220]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse" {...props} />
            </div>
          ),
          thead: ({ node, ...props }) => (
            <thead className="bg-[#172338] text-[#C6A15B] border-b border-[#2B374A] font-serif" {...props} />
          ),
          tbody: ({ node, ...props }) => (
            <tbody className="divide-y divide-[#2B374A]" {...props} />
          ),
          th: ({ node, ...props }) => (
            <th className="px-3.5 py-2.5 font-semibold text-[#C6A15B]" {...props} />
          ),
          td: ({ node, ...props }) => (
            <td className="px-3.5 py-2.5 text-[#F4F1E8]" {...props} />
          ),
          code: ({ node, className, children, ...props }) => {
            const isBlock = className?.includes("language-") || (typeof children === "string" && children.includes("\n"));
            if (isBlock) {
              return (
                <div className="my-3 rounded-md bg-[#0B1220] border border-[#2B374A] p-3 overflow-x-auto">
                  <code className="text-xs sm:text-sm font-mono text-[#F4F1E8]" {...props}>
                    {children}
                  </code>
                </div>
              );
            }
            return (
              <code
                className="bg-[#0B1220] text-[#C6A15B] border border-[#2B374A] px-1.5 py-0.5 rounded text-xs font-mono"
                {...props}
              >
                {children}
              </code>
            );
          },
          hr: ({ node, ...props }) => (
            <hr className="border-[#2B374A] my-4" {...props} />
          ),
          a: ({ node, ...props }) => (
            <a
              className="text-[#C6A15B] font-medium underline hover:text-[#F4F1E8] transition-colors"
              target="_blank"
              rel="noopener noreferrer"
              {...props}
            />
          ),
        }}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}
