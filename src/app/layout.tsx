import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VyapaarAI · 3D Human AI Business Manager",
  description:
    "Multilingual Agentic AI business management platform with an interactive 3D human AI business manager in English, Hindi, and Kannada.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
