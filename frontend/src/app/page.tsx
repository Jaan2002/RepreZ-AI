"use client";

import Link from "next/link";
import { useState } from "react";

const WORKFLOW_STEPS = [
  {
    number: "01",
    title: "Create Workspace",
    badge: "Setup",
    text: "Set up a dedicated business profile and initialize your AI Representative.",
    previewLabel: "Step 01 · Workspace Ready",
    previewDetail: "Aroma Cafe workspace created with isolated memory.",
  },
  {
    number: "02",
    title: "Train Through Chat",
    badge: "Onboarding",
    text: "Share services, pricing rules, hours, and tone through guided onboarding.",
    previewLabel: "Step 02 · Learning from Chat",
    previewDetail: "Extracting hours (Open until 10:00 PM) and wholesale rules.",
  },
  {
    number: "03",
    title: "Audit Knowledge",
    badge: "Verification",
    text: "Inspect every learned memory entry in your knowledge base before launch.",
    previewLabel: "Step 03 · Knowledge Verified",
    previewDetail: "2 verified entries active: Store Hours & Wholesale Orders.",
  },
  {
    number: "04",
    title: "Publish & Serve",
    badge: "Live",
    text: "Share your live customer representative link with confidence.",
    previewLabel: "Step 04 · Live for Customers",
    previewDetail: "Answering customer questions 24/7 from verified notes.",
  },
] as const;

export default function Home() {
  const [activeStep, setActiveStep] = useState(0);
  const currentStep = WORKFLOW_STEPS[activeStep];

  return (
    <main className="min-h-screen bg-[#f8f7fb] text-[#2e1547]">
      <style jsx global>{`
        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes floatSlow {
          0%,
          100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-8px);
          }
        }

        .animate-fade-up {
          animation: fadeUp 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .animate-float-slow {
          animation: floatSlow 5.5s ease-in-out infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .animate-fade-up,
          .animate-float-slow {
            animation: none;
          }
        }
      `}</style>

      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#ece3f8] bg-[#f8f7fb]/90 backdrop-blur-md">
        <nav className="mx-auto flex h-18 max-w-7xl items-center justify-between px-6 lg:px-10">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-[#2e1547]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-sm font-bold text-white shadow-xs transition-transform duration-200 hover:scale-105">
              R
            </span>
            <span>
              RepreZ<span className="text-[#db2777]">.</span>
            </span>
          </Link>

          <div className="hidden items-center gap-8 text-sm font-semibold text-[#5b4773] md:flex">
            <a
              href="#how-it-works"
              className="transition hover:text-[#7e22ce]"
            >
              How it works
            </a>
            <a href="#features" className="transition hover:text-[#7e22ce]">
              Capabilities
            </a>
            <a
              href="#for-business"
              className="transition hover:text-[#db2777]"
            >
              For businesses
            </a>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-[#4c2a70] transition hover:bg-[#f3e8ff] hover:text-[#2e1547]"
            >
              Log in
            </Link>

            <Link
              href="/signup"
              className="rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#db2777] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:-translate-y-0.5 hover:opacity-95"
            >
              Get started
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden px-6 pb-20 pt-14 lg:px-10 lg:pb-28 lg:pt-20">
        <div className="animate-float-slow pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-[#c084fc]/20 blur-3xl" />
        <div className="animate-float-slow pointer-events-none absolute -right-24 top-24 h-96 w-96 rounded-full bg-[#f472b6]/20 blur-3xl [animation-delay:1.5s]" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#e9d5ff] bg-white px-4 py-1.5 text-xs font-bold text-[#7e22ce] shadow-2xs">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#ec4899]" />
              <span>AI Customer Representation Platform</span>
            </div>

            <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-[-0.035em] text-[#2e1547] sm:text-5xl lg:text-[3.65rem]">
              Give your business a reliable{" "}
              <span className="bg-gradient-to-r from-[#7e22ce] via-[#a855f7] to-[#db2777] bg-clip-text text-transparent">
                AI Representative.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-[#5d4a75] sm:text-lg sm:leading-8">
              Train an assistant on your verified business policies, products,
              and hours so customers get accurate, consistent answers around the
              clock.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/agents/create"
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#db2777] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:opacity-95"
              >
                <span>Create AI Representative</span>
                <span
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>

              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center rounded-xl border border-[#e3d2f7] bg-white px-6 py-3.5 text-sm font-semibold text-[#4c2a70] transition hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#be185d]"
              >
                See workflow
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#e9def5] pt-6 text-xs font-semibold text-[#6b5882]">
              <span className="flex items-center gap-1.5">
                <span className="text-[#7e22ce]">✓</span>
                <span>Grounded in your knowledge base</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-[#db2777]">✓</span>
                <span>Review before publishing</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-[#7e22ce]">✓</span>
                <span>Dedicated workspace per business</span>
              </span>
            </div>
          </div>

          {/* Interactive Representative Preview Card */}
          <div className="animate-fade-up relative [animation-delay:120ms]">
            <div className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-[#7e22ce]/15 via-[#e879f9]/10 to-[#ec4899]/15 blur-2xl" />

            <div className="relative rounded-3xl border border-[#e7d8f8] bg-white p-6 shadow-[0_24px_60px_rgba(88,28,135,0.09)] sm:p-7">
              <div className="flex items-center justify-between border-b border-[#f1e8fc] pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8c78a6]">
                    {currentStep.previewLabel}
                  </p>
                  <h2 className="mt-0.5 text-lg font-bold text-[#2e1547]">
                    Aroma Cafe Concierge
                  </h2>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#fbcfe8] bg-[#fdf2f8] px-3 py-1 text-xs font-bold text-[#be185d]">
                  <span className="h-1.5 w-1.5 animate-ping rounded-full bg-[#ec4899]" />
                  <span>Live</span>
                </span>
              </div>

              {/* Simple Interactive Step Selector */}
              <div className="mt-4 grid grid-cols-4 gap-1.5 rounded-2xl bg-[#faf7ff] p-1.5 ring-1 ring-[#efe4fb]">
                {WORKFLOW_STEPS.map((step, index) => {
                  const isSelected = index === activeStep;
                  return (
                    <button
                      key={step.number}
                      type="button"
                      onClick={() => setActiveStep(index)}
                      className={`rounded-xl px-2 py-1.5 text-[11px] font-bold transition ${
                        isSelected
                          ? "bg-gradient-to-r from-[#7e22ce] to-[#db2777] text-white shadow-2xs"
                          : "text-[#6b5882] hover:bg-white hover:text-[#2e1547]"
                      }`}
                    >
                      {step.number} {step.badge}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 space-y-3.5">
                <div className="max-w-[85%] rounded-2xl rounded-tl-sm border border-[#ede3f9] bg-[#faf7ff] px-4 py-3 transition-all duration-300">
                  <p className="text-[11px] font-bold text-[#7e22ce]">
                    Customer
                  </p>
                  <p className="mt-1 text-sm leading-6 text-[#2e1547]">
                    What are your hours today, and do you offer wholesale orders?
                  </p>
                </div>

                <div className="ml-auto max-w-[88%] rounded-2xl rounded-tr-sm bg-gradient-to-r from-[#4a1475] via-[#6b21a8] to-[#9d174d] px-4 py-3.5 text-white shadow-xs transition-all duration-300">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-bold text-[#f5d0fe]">
                      Aroma Cafe AI
                    </p>
                    <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#fbcfe8]">
                      Verified KB
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-6 text-white/95">
                    We are open until 10:00 PM today. Yes—we fulfill weekly
                    wholesale bean orders with custom roast schedules. Would you
                    like our wholesale inquiry details?
                  </p>
                </div>
              </div>

              {/* Animated Stage Explanation Strip */}
              <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#f0e6fc] bg-[#fcfaff] px-4 py-2.5 text-xs text-[#5d4a75]">
                <span className="flex items-center gap-2">
                  <span className="inline-flex gap-1" aria-hidden="true">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#7e22ce] [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#ec4899] [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#7e22ce]" />
                  </span>
                  <span>{currentStep.previewDetail}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value Strip */}
      <section className="border-y border-[#e9def6] bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-[#f0e7fc] px-6 sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:px-10">
          <div className="py-6 sm:pr-8">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7e22ce]">
              24/7 Coverage
            </p>
            <p className="mt-1.5 text-sm font-medium text-[#46335e]">
              Answer routine customer inquiries outside operating hours.
            </p>
          </div>
          <div className="py-6 sm:px-8">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#db2777]">
              Controlled Knowledge
            </p>
            <p className="mt-1.5 text-sm font-medium text-[#46335e]">
              Your assistant only speaks from information you provide and
              approve.
            </p>
          </div>
          <div className="py-6 sm:pl-8">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#7e22ce]">
              Multi-Business Ready
            </p>
            <p className="mt-1.5 text-sm font-medium text-[#46335e]">
              Manage distinct AI representatives across multiple brands or
              locations.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-28"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7e22ce]">
            Workflow
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-[#2e1547] sm:text-4xl">
            From raw business info to a customer-ready assistant.
          </h2>
          <p className="mt-4 text-base leading-7 text-[#5d4a75]">
            Select any step to highlight how your business knowledge turns into
            reliable replies.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((step, index) => {
            const isActive = index === activeStep;
            const isPinkAccent = index % 2 === 1;

            return (
              <button
                key={step.number}
                type="button"
                onClick={() => setActiveStep(index)}
                className={`flex flex-col justify-between rounded-2xl border p-6 text-left shadow-2xs transition-all duration-200 hover:-translate-y-1 ${
                  isActive
                    ? isPinkAccent
                      ? "border-[#ec4899] bg-[#fff9fc] ring-2 ring-[#f472b6]/30"
                      : "border-[#7e22ce] bg-[#fcfaff] ring-2 ring-[#c084fc]/35"
                    : "border-[#ebe0f8] bg-white hover:border-[#d8b4fe]"
                }`}
              >
                <div>
                  <span
                    className={`inline-block rounded-lg px-2.5 py-1 font-mono text-xs font-bold ${
                      isPinkAccent
                        ? "bg-[#fdf2f8] text-[#be185d]"
                        : "bg-[#f3e8ff] text-[#7e22ce]"
                    }`}
                  >
                    {step.number}
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-[#2e1547]">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-6 text-[#5d4a75]">
                    {step.text}
                  </p>
                </div>

                <span
                  className={`mt-5 inline-flex items-center gap-1 text-xs font-bold ${
                    isPinkAccent ? "text-[#be185d]" : "text-[#7e22ce]"
                  }`}
                >
                  <span>{isActive ? "Viewing in preview" : "Preview step"}</span>
                  <span aria-hidden="true">→</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Capabilities */}
      <section
        id="features"
        className="bg-gradient-to-br from-[#2b1047] via-[#3d1666] to-[#581845] text-white"
      >
        <div className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-28">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#f5d0fe]">
                Core Capabilities
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-white sm:text-4xl">
                Built for clarity, accuracy, and operational control.
              </h2>
            </div>

            <Link
              href="/signup"
              className="w-fit rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              Start free →
            </Link>
          </div>

          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <FeatureCard
              badge="Training"
              title="Conversational Onboarding"
              text="Teach your representative naturally while turning your answers into structured business knowledge."
            />

            <FeatureCard
              badge="Knowledge Base"
              title="Searchable Memory Archive"
              text="Filter and inspect every business rule, policy, and FAQ your representative references."
            />

            <FeatureCard
              badge="Deployment"
              title="Instant Customer Link"
              text="Publish your representative when ready and give customers a direct, responsive chat page."
            />
          </div>
        </div>
      </section>

      {/* Business Callout */}
      <section
        id="for-business"
        className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-28"
      >
        <div className="rounded-3xl border-2 border-[#ebd9ff] bg-gradient-to-br from-white via-[#faf5ff] to-[#fdf2f8] px-6 py-12 text-center shadow-[0_14px_38px_rgba(126,34,206,0.07)] sm:px-12 lg:py-16">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#db2777]">
            Your Brand · Your Rules
          </p>

          <h2 className="mx-auto mt-3 max-w-2xl text-3xl font-bold tracking-[-0.03em] text-[#2e1547] sm:text-4xl">
            Deploy an AI representative that reflects your business standards.
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-[#5d4a75]">
            Create your workspace, train it on what matters most, and maintain
            full visibility into what your customers see.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#db2777] px-7 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:opacity-95"
            >
              <span>Create your account</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl border border-[#e3d2f7] bg-white px-6 py-3.5 text-sm font-semibold text-[#4c2a70] transition hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#be185d]"
            >
              Sign in to existing workspace
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#e9def6] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-8 text-sm text-[#74618c] sm:flex-row sm:items-center sm:justify-between lg:px-10">
          <p>
            © {new Date().getFullYear()} RepreZ. All rights reserved.
          </p>

          <div className="flex items-center gap-6 font-semibold">
            <Link href="/login" className="transition hover:text-[#7e22ce]">
              Log in
            </Link>
            <Link href="/signup" className="transition hover:text-[#db2777]">
              Get started
            </Link>
            <Link
              href="/agents/create"
              className="transition hover:text-[#7e22ce]"
            >
              Create agent
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

function FeatureCard({
  badge,
  title,
  text,
}: {
  badge: string;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-2xl border border-white/15 bg-white/[0.06] p-7 backdrop-blur-xs transition-all duration-200 hover:-translate-y-1 hover:border-[#f472b6]/50 hover:bg-white/[0.09]">
      <span className="inline-block rounded-lg bg-[#f472b6]/20 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#fbcfe8]">
        {badge}
      </span>

      <h3 className="mt-5 text-xl font-bold text-white">{title}</h3>

      <p className="mt-2.5 text-sm leading-6 text-[#f3e8ff]/80">{text}</p>
    </div>
  );
}