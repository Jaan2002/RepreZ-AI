"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Agent = {
  id: number;
  business_name: string;
  status: string;
};

export default function Dashboard() {
  const router = useRouter();

  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchAgents() {
      const supabase = createClient();

      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session) {
          router.replace("/login");
          return;
        }

        if (active) {
          setUserEmail(session.user.email || "");
        }

        if (!API_URL) {
          throw new Error("Backend API URL is not configured.");
        }

        const response = await fetch(`${API_URL}/agents/`, {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });

        if (response.status === 401) {
          await supabase.auth.signOut();
          router.replace("/login");
          return;
        }

        if (!response.ok) {
          throw new Error("Failed to load your businesses. Please try again.");
        }

        const data: Agent[] = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Invalid response received from the server.");
        }

        if (active) {
          setAgents(data);
          setErrorMessage("");
        }
      } catch (error) {
        console.error("Dashboard error:", error);

        if (active) {
          setErrorMessage(
            error instanceof Error ? error.message : "Something went wrong.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchAgents();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      router.replace("/login");
    } catch (error) {
      console.error("Logout error:", error);
      setErrorMessage("Unable to sign out. Please try again.");
      setLoggingOut(false);
    }
  }

  const publishedCount = agents.filter(
    (agent) => agent.status?.toLowerCase() === "published",
  ).length;

  // SAME CUTE HEART LOADING AS TRAINING & KNOWLEDGE PAGES
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f7fb] px-5">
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
            Waking up your cozy workspaces...
          </p>
          <p className="mt-1 text-xs text-[#8a76a3]">
            Sprinkling sparkles &amp; loading businesses ✨
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f7fb] px-4 py-6 text-[#2e1547] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-[1280px]">
        {/* Top Kawaii Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-[26px] border-2 border-[#f1e5ff] bg-white/90 px-5 py-3.5 shadow-[0_6px_24px_rgba(126,34,206,0.04)] backdrop-blur-xs sm:px-6">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-lg font-bold text-white shadow-xs">
              ♡
            </div>
            <span className="text-xl font-bold tracking-tight text-[#2e1547]">
              reprez<span className="text-[#ec4899]">.</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <div className="hidden min-w-0 text-right sm:block">
              <p className="max-w-[220px] truncate text-xs font-bold text-[#2e1547]">
                {userEmail || "Your account"}
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#8a76a3]">
                Business buddy owner
              </p>
            </div>

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f3e8ff] to-[#fce7f3] text-sm font-bold text-[#7e22ce] ring-1 ring-[#e9d5ff]">
              {userEmail.charAt(0).toUpperCase() || "♡"}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-2xl border border-[#ead9ff] bg-[#faf7ff] px-4 py-2 text-xs font-bold text-[#6b21a8] transition hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#be185d] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loggingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </header>

        {/* Error notification */}
        {errorMessage && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#fbcfe8] bg-[#fdf2f8] px-5 py-4">
            <p className="text-sm font-medium text-[#be185d]">{errorMessage}</p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#be185d] shadow-2xs transition hover:bg-[#fce7f3]"
            >
              Try again
            </button>
          </div>
        )}

        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-[32px] border-2 border-[#f1e5ff] bg-gradient-to-r from-[#3b1566] via-[#6b21a8] to-[#be185d] px-6 py-9 text-white shadow-[0_14px_38px_rgba(126,34,206,0.16)] sm:px-11 sm:py-12">
          <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-[#f472b6]/25 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 left-1/3 h-56 w-56 rounded-full bg-[#c084fc]/25 blur-3xl" />
          <span className="pointer-events-none absolute right-24 top-8 text-xl text-[#fbcfe8]/60">
            ♡
          </span>
          <span className="pointer-events-none absolute bottom-8 right-12 text-base text-[#f5d0fe]/60">
            ✦
          </span>

          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.15em] text-[#fce7f3] backdrop-blur-xs">
              <span>♡</span>
              <span>YOUR COZY COMMAND CENTER</span>
            </div>

            <h1 className="mt-5 text-3xl font-bold leading-[1.14] tracking-tight text-white sm:text-5xl">
              Everything your business needs.{" "}
              <span className="text-[#fbcfe8]">In one sweet spot.</span>
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#f3e8ff] sm:text-base">
              Create, train, and grow your cute AI representatives. Give your
              customers a warm, helpful place to chat anytime.
            </p>

            <Link
              href="/agents/create"
              className="mt-7 inline-flex items-center gap-2.5 rounded-2xl bg-white px-6 py-3.5 text-sm font-bold text-[#4a1475] shadow-md transition hover:-translate-y-0.5 hover:bg-[#fdf2f8] hover:text-[#be185d]"
            >
              <span className="text-lg leading-none">+</span>
              <span>Create new business</span>
              <span>♡</span>
            </Link>
          </div>
        </section>

        {/* Overview Stats */}
        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-[26px] border-2 border-[#f1e5ff] bg-white p-6 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8a76a3]">
                Total businesses
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f3e8ff] text-sm text-[#7e22ce]">
                ♡
              </span>
            </div>
            <p className="mt-3 text-4xl font-bold text-[#2e1547]">
              {agents.length}
            </p>
            <p className="mt-1.5 text-xs text-[#7c6894]">
              Your registered workspaces
            </p>
          </div>

          <div className="rounded-[26px] border-2 border-[#fce7f3] bg-white p-6 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8a76a3]">
                Published buddies
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fdf2f8] text-sm text-[#db2777]">
                ✦
              </span>
            </div>
            <p className="mt-3 text-4xl font-bold text-[#db2777]">
              {publishedCount}
            </p>
            <p className="mt-1.5 text-xs text-[#7c6894]">
              Live &amp; chatting with visitors
            </p>
          </div>

          <div className="rounded-[26px] border-2 border-[#f1e5ff] bg-white p-6 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8a76a3]">
                In progress
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#faf5ff] text-sm text-[#9333ea]">
                ✿
              </span>
            </div>
            <p className="mt-3 text-4xl font-bold text-[#7e22ce]">
              {agents.length - publishedCount}
            </p>
            <p className="mt-1.5 text-xs text-[#7c6894]">
              Still getting trained &amp; cozy
            </p>
          </div>
        </section>

        {/* Businesses Grid */}
        <section id="businesses" className="mt-12 scroll-mt-24">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9333ea]">
                YOUR PORTFOLIO ♡
              </p>

              <h2 className="mt-1.5 text-2xl font-bold text-[#2e1547]">
                Your businesses
              </h2>

              <p className="mt-1 text-sm text-[#7c6894]">
                All your AI workspaces in one cute view.
              </p>
            </div>

            {agents.length > 0 && (
              <Link
                href="/agents/create"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#ead9ff] bg-white px-4 py-2 text-xs font-bold text-[#7e22ce] transition hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#be185d]"
              >
                <span>+ Add another business</span>
              </Link>
            )}
          </div>

          <div className="mt-6">
            {agents.length === 0 ? (
              <div className="rounded-[30px] border-2 border-dashed border-[#e9d5ff] bg-white px-6 py-16 text-center shadow-2xs">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-[#f3e8ff] to-[#fce7f3] text-3xl text-[#db2777]">
                  ♡
                </div>

                <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.2em] text-[#9333ea]">
                  LET&apos;S GET STARTED
                </p>

                <h3 className="mt-2 text-2xl font-bold text-[#2e1547]">
                  Your first business buddy starts here.
                </h3>

                <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[#7c6894]">
                  Create your business workspace and start teaching your AI
                  representative how to help your customers.
                </p>

                <Link
                  href="/agents/create"
                  className="mt-7 inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#7e22ce] to-[#ec4899] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:opacity-95"
                >
                  <span className="text-lg leading-none">+</span>
                  <span>Create your first business</span>
                </Link>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {agents.map((agent, index) => {
                  const isAgentPublished =
                    agent.status?.toLowerCase() === "published";

                  return (
                    <article
                      key={agent.id}
                      className="group relative overflow-hidden rounded-[28px] border-2 border-[#f1e5ff] bg-white p-6 shadow-[0_8px_28px_rgba(126,34,206,0.04)] transition-all duration-200 hover:-translate-y-1 hover:border-[#f472b6] hover:shadow-[0_14px_35px_rgba(236,72,153,0.11)]"
                    >
                      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br from-[#f3e8ff] to-[#fce7f3] opacity-80 transition group-hover:scale-110" />

                      <div className="relative flex items-start justify-between gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-lg font-bold text-white shadow-xs">
                          {agent.business_name?.charAt(0).toUpperCase() || "♡"}
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize ${
                            isAgentPublished
                              ? "bg-[#fdf2f8] text-[#be185d] ring-1 ring-[#fbcfe8]"
                              : "bg-[#faf5ff] text-[#7e22ce] ring-1 ring-[#e9d5ff]"
                          }`}
                        >
                          {agent.status || "Draft"}
                        </span>
                      </div>

                      <div className="relative mt-6">
                        <p className="text-[10px] font-bold tracking-[0.16em] text-[#9b88b3]">
                          WORKSPACE {String(index + 1).padStart(2, "0")}
                        </p>

                        <h3 className="mt-1.5 truncate text-xl font-bold text-[#2e1547]">
                          {agent.business_name}
                        </h3>

                        <p className="mt-1.5 font-mono text-xs text-[#8a76a3]">
                          ID #{agent.id}
                        </p>
                      </div>

                      <div className="relative mt-6 border-t border-[#f5eeff] pt-4">
                        <Link
                          href={`/dashboard/${agent.id}`}
                          className="flex items-center justify-between text-sm font-bold text-[#7e22ce] transition group-hover:text-[#be185d]"
                        >
                          <span>Manage workspace</span>
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#faf5ff] transition-all group-hover:translate-x-0.5 group-hover:bg-[#fdf2f8] group-hover:text-[#be185d]">
                            →
                          </span>
                        </Link>
                      </div>
                    </article>
                  );
                })}

                <Link
                  href="/agents/create"
                  className="flex min-h-[248px] flex-col items-center justify-center rounded-[28px] border-2 border-dashed border-[#e9d5ff] bg-[#fcfaff] p-6 text-center transition hover:-translate-y-0.5 hover:border-[#f472b6] hover:bg-[#fff9fc]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fdf2f8] text-2xl font-bold text-[#db2777]">
                    +
                  </div>

                  <p className="mt-4 text-sm font-bold text-[#2e1547]">
                    Add another business
                  </p>

                  <p className="mt-1.5 text-xs text-[#7c6894]">
                    Spin up another cute AI buddy
                  </p>
                </Link>
              </div>
            )}
          </div>
        </section>

        <footer className="mt-14 border-t border-[#efe6fa] py-6 text-center text-xs font-medium text-[#8e7ca6]">
          RepreZ AI ♡ Crafted with care for your businesses.
        </footer>
      </div>
    </main>
  );
}