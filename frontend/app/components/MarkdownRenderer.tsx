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
    <div className={`legal-markdown text-[#FFFFFF] leading-relaxed text-sm sm:text-[15px] ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node, ...props }) => (
            <h1
              className="text-xl sm:text-2xl font-serif font-bold text-[#FFFFFF] border-b border-[#830000] pb-2 mt-5 mb-3"
              {...props}
            />
          ),
          h2: ({ node, ...props }) => (
            <h2
              className="text-lg sm:text-xl font-serif font-semibold text-[#FFFFFF] border-b border-[#830000]/60 pb-1 mt-4 mb-2 flex items-center gap-2"
              {...props}
            />
          ),
          h3: ({ node, ...props }) => (
            <h3 className="text-base sm:text-lg font-serif font-semibold text-[#FFFFFF] mt-3.5 mb-1.5" {...props} />
          ),
          h4: ({ node, ...props }) => (
            <h4 className="text-sm sm:text-base font-semibold text-[#FF0000] mt-2.5 mb-1" {...props} />
          ),
          p: ({ node, ...props }) => (
            <p className="text-sm sm:text-[15px] text-[#FFFFFF] leading-relaxed mb-3 last:mb-0" {...props} />
          ),
          ul: ({ node, ...props }) => (
            <ul className="list-disc pl-5 space-y-1.5 my-2.5 text-sm sm:text-[15px] text-[#FFFFFF]" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="list-decimal pl-5 space-y-1.5 my-2.5 text-sm sm:text-[15px] text-[#FFFFFF]" {...props} />
          ),
          li: ({ node, ...props }) => (
            <li className="leading-relaxed text-[#FFFFFF]" {...props} />
          ),
          strong: ({ node, ...props }) => (
            <strong className="font-semibold text-[#FFFFFF]" {...props} />
          ),
          em: ({ node, ...props }) => (
            <em className="italic text-[#FFFFFF]/85" {...props} />
          ),
          blockquote: ({ node, ...props }) => (
            <blockquote
              className="border-l-4 border-[#FF0000] bg-[#000000] pl-4 py-2.5 my-3 italic text-[#FFFFFF] rounded-r border-t border-r border-b border-[#830000]"
              {...props}
            />
          ),
          table: ({ node, ...props }) => (
            <div className="overflow-x-auto my-4 border border-[#830000] rounded-md bg-[#000000]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse" {...props} />
            </div>
          ),
          thead: ({ node, ...props }) => (
            <thead className="bg-[#830000] text-[#FFFFFF] border-b border-[#830000] font-serif" {...props} />
          ),
          tbody: ({ node, ...props }) => (
            <tbody className="divide-y divide-[#830000]" {...props} />
          ),
          th: ({ node, ...props }) => (
            <th className="px-3.5 py-2.5 font-semibold text-[#FFFFFF]" {...props} />
          ),
          td: ({ node, ...props }) => (
            <td className="px-3.5 py-2.5 text-[#FFFFFF]" {...props} />
          ),
          code: ({ node, className, children, ...props }) => {
            const isBlock = className?.includes("language-") || (typeof children === "string" && children.includes("\n"));
            if (isBlock) {
              return (
                <div className="my-3 rounded-md bg-[#000000] border border-[#830000] p-3 overflow-x-auto">
                  <code className="text-xs sm:text-sm font-mono text-[#FFFFFF]" {...props}>
                    {children}
                  </code>
                </div>
              );
            }
            return (
              <code
                className="bg-[#000000] text-[#FFFFFF] border border-[#FF0000] px-1.5 py-0.5 rounded text-xs font-mono"
                {...props}
              >
                {children}
              </code>
            );
          },
          hr: ({ node, ...props }) => (
            <hr className="border-[#830000] my-4" {...props} />
          ),
          a: ({ node, ...props }) => (
            <a
              className="text-[#FF0000] font-medium underline hover:text-[#FFFFFF] transition-colors"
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
