import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Globe,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Volume2,
} from "lucide-react";

export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <header className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between max-w-6xl w-full mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white">
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="font-bold text-lg tracking-tight">VyapaarAI</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/auth"
            className="text-xs font-medium px-3.5 py-2 rounded-lg border border-slate-800 hover:bg-slate-900 transition"
          >
            Sign In / Register
          </Link>
          <Link
            href="/"
            className="text-xs font-semibold px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:brightness-110 transition"
          >
            Open 3D Room
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-16 flex flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 mb-6">
          <Bot className="h-3.5 w-3.5" />
          Next-Generation Agentic AI Business Partner
        </span>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight max-w-3xl leading-tight">
          Meet Your{" "}
          <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
            3D Human AI
          </span>{" "}
          Business Manager
        </h1>

        <p className="mt-5 text-slate-400 max-w-2xl text-base sm:text-lg leading-relaxed">
          Talk naturally in English, हिन्दी, or ಕನ್ನಡ. VyapaarAI listens, analyzes
          sales and inventory, prepares invoices, and executes approved
          operations—all through an expressive 3D digital human.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold text-sm shadow-lg shadow-cyan-500/25 hover:brightness-110 transition"
          >
            Launch 3D AI Assistant
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/auth"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-slate-800 bg-slate-900/70 hover:bg-slate-900 text-slate-200 font-semibold text-sm transition"
          >
            Register Your Business
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-16 w-full text-left">
          <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60">
            <Volume2 className="h-6 w-6 text-cyan-400 mb-3" />
            <h3 className="font-bold text-base mb-1.5">
              Real-Time Voice & Lip-Sync
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              OpenAI HD voice synthesis paired with Web Audio API lip-sync and
              8 expressive 3D facial & gesture states.
            </p>
          </div>
          <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60">
            <Globe className="h-6 w-6 text-cyan-400 mb-3" />
            <h3 className="font-bold text-base mb-1.5">
              English, Hindi & Kannada
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Automatic language detection and natural mixed-language business
              conversations tailored for Indian SMBs.
            </p>
          </div>
          <div className="p-6 rounded-2xl border border-slate-800 bg-slate-900/60">
            <ShieldCheck className="h-6 w-6 text-cyan-400 mb-3" />
            <h3 className="font-bold text-base mb-1.5">
              Approval-First Agents
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Specialized Billing, Inventory, and Communication agents preview
              every action and require your confirmation.
            </p>
          </div>
        </div>

        <div className="mt-10 flex items-center gap-2 text-xs text-slate-500">
          <TrendingUp className="h-4 w-4 text-emerald-400" />
          <span>Built with Next.js, React Three Fiber, OpenAI & Supabase</span>
        </div>
      </main>
    </div>
  );
}
