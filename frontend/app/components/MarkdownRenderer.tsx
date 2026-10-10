"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export default function MarkdownRenderer({ content, className = "" }: MarkdownRendererProps) {
  // Normalize escaped characters such as literal "\n" strings into real line breaks
  const normalized = content
    ? content
        .replace(/\\r\\n/g, "\n")
        .replace(/\\n/g, "\n")
        .replace(/\\t/g, "  ")
    : "";

  return (
    <div className={`markdown-body text-[#d1cfc9] ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node, ...props }) => (
            <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#f3f0eb] border-b border-[#2e3348] pb-2 mt-5 mb-3" {...props} />
          ),
          h2: ({ node, ...props }) => (
            <h2 className="text-lg sm:text-xl font-serif font-semibold text-[#c9a84c] mt-4 mb-2 flex items-center gap-2" {...props} />
          ),
          h3: ({ node, ...props }) => (
            <h3 className="text-base sm:text-lg font-semibold text-[#f3f0eb] mt-3 mb-1.5" {...props} />
          ),
          h4: ({ node, ...props }) => (
            <h4 className="text-sm sm:text-base font-semibold text-[#dbb94d] mt-2.5 mb-1" {...props} />
          ),
          p: ({ node, ...props }) => (
            <p className="text-sm sm:text-[15px] text-[#d1cfc9] leading-relaxed mb-3 last:mb-0" {...props} />
          ),
          ul: ({ node, ...props }) => (
            <ul className="list-disc pl-5 space-y-1.5 my-2.5 text-sm sm:text-[15px] text-[#d1cfc9]" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="list-decimal pl-5 space-y-1.5 my-2.5 text-sm sm:text-[15px] text-[#d1cfc9]" {...props} />
          ),
          li: ({ node, ...props }) => (
            <li className="leading-relaxed" {...props} />
          ),
          strong: ({ node, ...props }) => (
            <strong className="font-semibold text-[#f3f4f6] text-amber-200/90" {...props} />
          ),
          em: ({ node, ...props }) => (
            <em className="italic text-[#e2e8f0]" {...props} />
          ),
          blockquote: ({ node, ...props }) => (
            <blockquote className="border-l-4 border-[#c9a84c]/80 bg-[#161822] pl-4 py-2 my-3 italic text-[#9ca3af] rounded-r" {...props} />
          ),
          table: ({ node, ...props }) => (
            <div className="overflow-x-auto my-4 border border-[#2e3348] rounded-lg">
              <table className="w-full text-left text-xs sm:text-sm border-collapse" {...props} />
            </div>
          ),
          thead: ({ node, ...props }) => (
            <thead className="bg-[#1f2330] text-[#c9a84c] border-b border-[#2e3348]" {...props} />
          ),
          tbody: ({ node, ...props }) => (
            <tbody className="divide-y divide-[#2e3348]" {...props} />
          ),
          th: ({ node, ...props }) => (
            <th className="px-3.5 py-2.5 font-semibold text-[#c9a84c]" {...props} />
          ),
          td: ({ node, ...props }) => (
            <td className="px-3.5 py-2.5 text-[#d1cfc9]" {...props} />
          ),
          code: ({ node, className, children, ...props }) => {
            const isBlock = className?.includes("language-") || (typeof children === "string" && children.includes("\n"));
            if (isBlock) {
              return (
                <div className="my-3 rounded-md bg-[#161822] border border-[#2e3348] p-3 overflow-x-auto">
                  <code className="text-xs sm:text-sm font-mono text-[#e5e7eb]" {...props}>
                    {children}
                  </code>
                </div>
              );
            }
            return (
              <code className="bg-[#242836] text-[#c9a84c] px-1.5 py-0.5 rounded text-xs font-mono border border-[#2e3348]" {...props}>
                {children}
              </code>
            );
          },
          hr: ({ node, ...props }) => (
            <hr className="border-[#2e3348] my-4" {...props} />
          ),
          a: ({ node, ...props }) => (
            <a className="text-[#c9a84c] underline hover:text-[#dbb94d] transition-colors" target="_blank" rel="noopener noreferrer" {...props} />
          ),
        }}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}
