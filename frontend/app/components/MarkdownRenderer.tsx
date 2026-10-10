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
    <div className={`legal-markdown text-[#171717] leading-relaxed text-sm sm:text-[15px] ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node, ...props }) => (
            <h1
              className="text-xl sm:text-2xl font-serif font-bold text-[#980404] border-b border-[#E7E2BF] pb-2 mt-5 mb-3"
              {...props}
            />
          ),
          h2: ({ node, ...props }) => (
            <h2
              className="text-lg sm:text-xl font-serif font-semibold text-[#980404] mt-4 mb-2 flex items-center gap-2"
              {...props}
            />
          ),
          h3: ({ node, ...props }) => (
            <h3 className="text-base sm:text-lg font-serif font-semibold text-[#171717] mt-3.5 mb-1.5" {...props} />
          ),
          h4: ({ node, ...props }) => (
            <h4 className="text-sm sm:text-base font-semibold text-[#980404] mt-2.5 mb-1" {...props} />
          ),
          p: ({ node, ...props }) => (
            <p className="text-sm sm:text-[15px] text-[#171717] leading-relaxed mb-3 last:mb-0" {...props} />
          ),
          ul: ({ node, ...props }) => (
            <ul className="list-disc pl-5 space-y-1.5 my-2.5 text-sm sm:text-[15px] text-[#171717]" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="list-decimal pl-5 space-y-1.5 my-2.5 text-sm sm:text-[15px] text-[#171717]" {...props} />
          ),
          li: ({ node, ...props }) => (
            <li className="leading-relaxed text-[#171717]" {...props} />
          ),
          strong: ({ node, ...props }) => (
            <strong className="font-semibold text-[#171717]" {...props} />
          ),
          em: ({ node, ...props }) => (
            <em className="italic text-[#4A4A4A]" {...props} />
          ),
          blockquote: ({ node, ...props }) => (
            <blockquote
              className="border-l-4 border-[#93BD57] bg-[#FCFAF0] pl-4 py-2 my-3 italic text-[#4A4A4A] rounded-r border border-l-4 border-r-[#E7E2BF] border-t-[#E7E2BF] border-b-[#E7E2BF]"
              {...props}
            />
          ),
          table: ({ node, ...props }) => (
            <div className="overflow-x-auto my-4 border border-[#E7E2BF] rounded-md bg-[#FFFFFF] shadow-sm">
              <table className="w-full text-left text-xs sm:text-sm border-collapse" {...props} />
            </div>
          ),
          thead: ({ node, ...props }) => (
            <thead className="bg-[#FBE580]/30 text-[#980404] border-b border-[#E7E2BF] font-serif" {...props} />
          ),
          tbody: ({ node, ...props }) => (
            <tbody className="divide-y divide-[#E7E2BF]" {...props} />
          ),
          th: ({ node, ...props }) => (
            <th className="px-3.5 py-2.5 font-semibold text-[#980404]" {...props} />
          ),
          td: ({ node, ...props }) => (
            <td className="px-3.5 py-2.5 text-[#171717]" {...props} />
          ),
          code: ({ node, className, children, ...props }) => {
            const isBlock = className?.includes("language-") || (typeof children === "string" && children.includes("\n"));
            if (isBlock) {
              return (
                <div className="my-3 rounded-md bg-[#FCFAF0] border border-[#E7E2BF] p-3 overflow-x-auto">
                  <code className="text-xs sm:text-sm font-mono text-[#171717]" {...props}>
                    {children}
                  </code>
                </div>
              );
            }
            return (
              <code
                className="bg-[#FBE580]/40 text-[#980404] px-1.5 py-0.5 rounded text-xs font-mono border border-[#E7E2BF]"
                {...props}
              >
                {children}
              </code>
            );
          },
          hr: ({ node, ...props }) => (
            <hr className="border-[#E7E2BF] my-4" {...props} />
          ),
          a: ({ node, ...props }) => (
            <a
              className="text-[#980404] font-medium underline hover:text-[#750202] transition-colors"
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
