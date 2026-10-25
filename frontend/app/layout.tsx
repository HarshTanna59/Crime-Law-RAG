import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Indian Law RAG — Intelligent Legal Question Answering & Retrieval",
  description:
    "Sophisticated AI-powered legal research and statutory analysis workspace for Indian Law (BNS 2023, BNSS 2023, BSA 2023 & IPC 1860).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0B1220] text-[#F4F1E8] antialiased selection:bg-[#C6A15B] selection:text-[#0B1220]">
        {children}
      </body>
    </html>
  );
}
