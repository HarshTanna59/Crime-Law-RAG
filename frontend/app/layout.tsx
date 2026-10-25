import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Indian Law RAG — Intelligent Legal Question Answering & Retrieval",
  description:
    "Professional AI-powered legal research and document analysis assistant for Indian Law (BNS 2023, BNSS 2023, BSA 2023 & IPC 1860).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#000000] text-[#FFFFFF] antialiased selection:bg-[#FF0000] selection:text-[#FFFFFF]">
        {children}
      </body>
    </html>
  );
}
