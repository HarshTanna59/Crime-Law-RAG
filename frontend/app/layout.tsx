import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Indian Law RAG — Intelligent Legal Question Answering & Retrieval",
  description:
    "Premium AI-powered legal research and statutory analysis workspace for Indian Law (BNS 2023, BNSS 2023, BSA 2023 & IPC 1860).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#171A26] text-[#F4EBDD] antialiased selection:bg-[#2454D6] selection:text-[#F4EBDD]">
        {children}
      </body>
    </html>
  );
}
