import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Indian Law RAG — Legal Question Answering",
  description:
    "AI-powered legal question answering system for Indian law. Ask questions about acts, sections, and legal provisions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0f1117] antialiased">{children}</body>
    </html>
  );
}
