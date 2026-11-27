"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAgent } from "./layout";

function CuteOverviewLoader({ businessName }: { businessName: string }) {
  return (
    <div className="flex min-h-[68vh] items-center justify-center bg-[#f8f7fb] px-5">
      <div className="rounded-[32px] border-2 border-[#f1e5ff] bg-white px-10 py-9 text-center shadow-[0_14px_40px_rgba(168,85,247,0.08)]">
        <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-[#f472b6]/25" />
          <div className="relative flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-gradient-to-br from-[#8b5cf6] to-[#ec4899] text-2xl text-white shadow-sm">
            ♡
          </div>
        </div>

        <div className="mt-4 flex justify-center gap-1.5">
          <span className="h-2 w-2 animate-bounce rounded-full bg-[#a855f7] [animation-delay:-0.3s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-[#ec4899] [animation-delay:-0.15s]" />
          <span className="h-2 w-2 animate-bounce rounded-full bg-[#f472b6]" />
        </div>

        <p className="mt-3 text-sm font-bold text-[#2e1547]">
          Opening {businessName}&apos;s cozy corner...
        </p>
        <p className="mt-1 text-xs text-[#8a76a3]">
          Fluffing cushions &amp; sprinkling sparkles ✨
        </p>
      </div>
    </div>
  );
}

export default function BusinessDashboard() {
  const { agent, userEmail } = useAgent();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [entering, setEntering] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setEntering(false), 450);
    return () => clearTimeout(timer);
  }, [agent.id]);

  const isPublished = agent.status?.toLowerCase() === "published";

  function copyText(value: string, key: string) {
    navigator.clipboard.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  if (entering) {
    return <CuteOverviewLoader businessName={agent.business_name} />;
  }

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-6 text-[#2e1547] sm:px-6 lg:px-8 lg:py-8">
      {/* Kawaii Hero Banner */}
      <section className="relative overflow-hidden rounded-[32px] border-2 border-[#f1e5ff] bg-gradient-to-r from-[#3b1566] via-[#6b21a8] to-[#be185d] p-6 text-white shadow-[0_14px_38px_rgba(126,34,206,0.16)] sm:p-9">
        <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-[#f472b6]/25 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-56 w-56 rounded-full bg-[#c084fc]/25 blur-3xl" />
        <span className="pointer-events-none absolute right-28 top-6 text-lg text-[#fbcfe8]/60">
          ♡
        </span>
        <span className="pointer-events-none absolute bottom-6 right-12 text-sm text-[#f5d0fe]/60">
          ✦
        </span>

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.15em] text-[#fce7f3] backdrop-blur-xs">
              <span>♡</span>
              <span>Cozy Business Hub</span>
            </div>

            <h2 className="mt-3.5 text-2xl font-bold tracking-tight text-white sm:text-4xl">
              {agent.business_name}
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-[#f3e8ff] sm:text-[15px]">
              Say hi to your AI buddy, shape how it talks to customers, and keep
              all your happy business notes in one sweet spot.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isPublished && (
              <Link
                href={`/representative/${agent.id}`}
                target="_blank"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/15 px-4 py-3 text-xs font-bold text-white backdrop-blur-xs transition hover:-translate-y-0.5 hover:bg-white/25"
              >
                <span>Live Page</span>
                <span>↗</span>
              </Link>
            )}

            <Link
              href={`/dashboard/${agent.id}/train`}
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-xs font-bold text-[#4a1475] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#fdf2f8] hover:text-[#be185d]"
            >
              <span>Chat &amp; Train</span>
              <span>♡</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Two Cute Feature Cards */}
      <section className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {/* AI Representative Card */}
        <Link
          href={`/dashboard/${agent.id}/train`}
          className="group relative flex flex-col justify-between rounded-[30px] border-2 border-[#efe3fc] bg-white p-6 shadow-[0_8px_28px_rgba(126,34,206,0.04)] transition-all duration-200 hover:-translate-y-1 hover:border-[#c084fc] hover:shadow-[0_14px_35px_rgba(168,85,247,0.12)] sm:p-7"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f3e8ff] text-xl text-[#7e22ce] transition-all group-hover:scale-105 group-hover:bg-gradient-to-br group-hover:from-[#7e22ce] group-hover:to-[#ec4899] group-hover:text-white">
                ♡
              </div>
              <span className="rounded-full bg-[#faf5ff] px-3 py-1 text-[11px] font-bold text-[#7e22ce] ring-1 ring-[#ede4f7]">
                Chat Buddy
              </span>
            </div>

            <h3 className="mt-6 text-xl font-bold text-[#2e1547]">
              AI Representative
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6f5d87]">
              Chat one-on-one to teach your AI buddy your brand personality,
              warm greetings, and how to help customers with a smile.
            </p>
          </div>

          <div className="mt-7 flex items-center justify-between border-t border-[#f5eeff] pt-4 text-sm font-bold text-[#7e22ce]">
            <span>Start chatting</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#faf5ff] transition-all group-hover:translate-x-0.5 group-hover:bg-[#7e22ce] group-hover:text-white">
              →
            </span>
          </div>
        </Link>

        {/* Knowledge Base Card */}
        <Link
          href={`/dashboard/${agent.id}/knowledge-base`}
          className="group relative flex flex-col justify-between rounded-[30px] border-2 border-[#fce7f3] bg-white p-6 shadow-[0_8px_28px_rgba(236,72,153,0.04)] transition-all duration-200 hover:-translate-y-1 hover:border-[#f472b6] hover:shadow-[0_14px_35px_rgba(236,72,153,0.12)] sm:p-7"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fdf2f8] text-xl text-[#db2777] transition-all group-hover:scale-105 group-hover:bg-gradient-to-br group-hover:from-[#db2777] group-hover:to-[#f472b6] group-hover:text-white">
                ✿
              </div>
              <span className="rounded-full bg-[#fdf2f8] px-3 py-1 text-[11px] font-bold text-[#be185d] ring-1 ring-[#fce7f3]">
                Memory Bank
              </span>
            </div>

            <h3 className="mt-6 text-xl font-bold text-[#2e1547]">
              Knowledge Base
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#6f5d87]">
              Browse every sweet memory, product detail, opening hour, and FAQ
              your AI buddy has picked up along the way.
            </p>
          </div>

          <div className="mt-7 flex items-center justify-between border-t border-[#fff2f8] pt-4 text-sm font-bold text-[#be185d]">
            <span>Peek at memories</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fdf2f8] transition-all group-hover:translate-x-0.5 group-hover:bg-[#be185d] group-hover:text-white">
              →
            </span>
          </div>
        </Link>

        {/* Appointments Card */}
        <Link
          href={`/dashboard/${agent.id}/appointments`}
          className="group relative flex flex-col justify-between rounded-[30px] border-2 border-[#efe3fc] bg-white p-6 shadow-[0_8px_28px_rgba(126,34,206,0.04)] transition-all duration-200 hover:-translate-y-1 hover:border-[#c084fc] hover:shadow-[0_14px_35px_rgba(168,85,247,0.12)] sm:p-7"
        >
          <div>
            <div className="flex items-center justify-between">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f3e8ff] text-xl text-[#7e22ce] transition-all group-hover:scale-105 group-hover:bg-gradient-to-br group-hover:from-[#7e22ce] group-hover:to-[#ec4899] group-hover:text-white">
                ♡
              </div>
              <span className="rounded-full bg-[#faf5ff] px-3 py-1 text-[11px] font-bold text-[#7e22ce] ring-1 ring-[#ede4f7]">
                Customer Bookings
              </span>
            </div>

            <h3 className="mt-6 text-xl font-bold text-[#2e1547]">
              Appointments
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-[#6f5d87]">
              Manage customer appointment requests, approve bookings, track
              confirmed appointments, and keep everything organized in one
              place.
            </p>
          </div>

          <div className="mt-7 flex items-center justify-between border-t border-[#f5eeff] pt-4 text-sm font-bold text-[#7e22ce]">
            <span>Manage appointments</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#faf5ff] transition-all group-hover:translate-x-0.5 group-hover:bg-[#7e22ce] group-hover:text-white">
              →
            </span>
          </div>
        </Link>
      </section>

      {/* Published Live Banner */}
      {isPublished && (
        <section className="mt-8 flex flex-col justify-between gap-4 rounded-[28px] border-2 border-[#fbcfe8] bg-gradient-to-r from-[#fdf2f8] via-[#fff9fc] to-[#faf5ff] p-6 shadow-2xs sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#9333ea] to-[#ec4899] text-lg text-white shadow-xs">
              ♡
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#be185d]">
                LIVE &amp; SPARKLING
              </p>
              <h3 className="mt-0.5 text-base font-bold text-[#2e1547]">
                Your representative is ready for customers!
              </h3>
              <p className="text-xs text-[#6f5d87]">
                Share your public link or open the live customer chat.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                copyText(
                  `${window.location.origin}/representative/${agent.id}`,
                  "url",
                )
              }
              className="rounded-xl border border-[#f5c2e7] bg-white px-4 py-2.5 text-xs font-bold text-[#6b21a8] transition hover:bg-[#faf5ff]"
            >
              {copiedKey === "url" ? "Link Copied ♡" : "Copy Link"}
            </button>

            <Link
              href={`/representative/${agent.id}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#ec4899] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
            >
              <span>Preview Live</span>
              <span>↗</span>
            </Link>
          </div>
        </section>
      )}

      {/* Business Profile Card */}
      <section id="business-profile" className="mt-8 scroll-mt-24">
        <div className="rounded-[30px] border-2 border-[#f1e5ff] bg-white p-6 shadow-2xs sm:p-7">
          <div className="flex items-center justify-between border-b border-[#f5eeff] pb-5">
            <div>
              <h3 className="text-lg font-bold text-[#2e1547]">
                Business Profile
              </h3>
              <p className="text-xs text-[#7c6894] sm:text-sm">
                Little workspace details &amp; ownership info.
              </p>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f3e8ff] to-[#fce7f3] text-lg font-bold text-[#7e22ce] ring-1 ring-[#e9d5ff]">
              {agent.business_name.charAt(0).toUpperCase()}
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#f2e8ff] bg-[#faf7ff] p-4">
              <p className="text-xs font-semibold text-[#8a76a3]">
                Business Name
              </p>
              <p className="mt-1.5 text-sm font-bold text-[#2e1547]">
                {agent.business_name}
              </p>
            </div>

            <div className="rounded-2xl border border-[#fce7f3] bg-[#fff8fc] p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#8a76a3]">
                  Business ID
                </p>
                <button
                  type="button"
                  onClick={() => copyText(String(agent.id), "id")}
                  className="text-xs font-bold text-[#db2777] hover:underline"
                >
                  {copiedKey === "id" ? "Copied ♡" : "Copy"}
                </button>
              </div>
              <p className="mt-1.5 font-mono text-sm font-bold text-[#2e1547]">
                #{agent.id}
              </p>
            </div>

            <div className="rounded-2xl border border-[#f2e8ff] bg-[#faf7ff] p-4">
              <p className="text-xs font-semibold text-[#8a76a3]">Status</p>
              <p className="mt-1.5 text-sm font-bold capitalize text-[#7e22ce]">
                {agent.status || "Draft"}
              </p>
            </div>

            <div className="rounded-2xl border border-[#fce7f3] bg-[#fff8fc] p-4">
              <p className="text-xs font-semibold text-[#8a76a3]">
                Account Owner
              </p>
              <p className="mt-1.5 truncate text-sm font-bold text-[#2e1547]">
                {userEmail || "Your account"}
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="mt-12 border-t border-[#efe6fa] pt-6 text-center text-xs font-medium text-[#8e7ca6]">
        RepreZ AI ♡ Crafted with care for {agent.business_name}.
      </footer>
    </main>
  );
}
