"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type AgentResponse = {
  id: number;
  business_name: string;
  status: string;
  created_at: string;
};

export default function CreateAgentPage() {
  const router = useRouter();

  const [businessName, setBusinessName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (active && session?.user) {
          setIsLoggedIn(true);
          setUserEmail(session.user.email || "");
        }
      } catch {
        // Ignore header badge error; submit handler still checks session
      }
    }

    loadUser();

    return () => {
      active = false;
    };
  }, []);

  function handleBusinessNameChange(value: string) {
    setBusinessName(value);

    if (error) {
      setError("");
    }
  }

  async function handleCreateAgent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (creating) {
      return;
    }

    const trimmedBusinessName = businessName.trim();

    if (!trimmedBusinessName) {
      setError("Please enter your business name.");
      return;
    }

    if (trimmedBusinessName.length < 2) {
      setError("Business name must be at least 2 characters.");
      return;
    }

    if (!API_URL) {
      setError(
        "The frontend API URL is not configured. Please check your .env.local file.",
      );
      return;
    }

    setCreating(true);
    setError("");

    try {
      const supabase = createClient();

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/agents/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          business_name: trimmedBusinessName,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          typeof data?.detail === "string"
            ? data.detail
            : "Unable to create your AI Representative.";

        throw new Error(message);
      }

      const agent: AgentResponse = data;

      if (!agent?.id) {
        throw new Error(
          "The representative was created, but the server returned an invalid response.",
        );
      }

      router.replace("/dashboard");
    } catch (error) {
      console.error("Create agent error:", error);

      if (error instanceof TypeError) {
        setError(
          "Could not connect to Reprez. Make sure the backend is running.",
        );
      } else {
        setError(
          error instanceof Error
            ? error.message
            : "Something went wrong while creating your AI Representative.",
        );
      }

      setCreating(false);
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f8f7fb] text-[#2e1547]">
      {/* Soft Purple & Pink Ambient Glows */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#c084fc]/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-20 h-96 w-96 rounded-full bg-[#f472b6]/25 blur-3xl" />
      <div className="pointer-events-none absolute right-[18%] top-[18%] h-56 w-56 rounded-full bg-[#e879f9]/15 blur-3xl" />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-6 sm:px-8 lg:px-10">
        {/* Top Navigation */}
        <header className="flex items-center justify-between gap-4 rounded-[24px] border-2 border-[#f1e5ff] bg-white/90 px-4 py-3 shadow-[0_6px_24px_rgba(126,34,206,0.04)] backdrop-blur-xs sm:px-6">
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => router.back()}
              disabled={creating}
              className="group inline-flex items-center gap-2 rounded-xl border border-[#ead9ff] bg-[#faf7ff] px-3.5 py-2 text-xs font-bold text-[#6b21a8] transition hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#be185d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="transition-transform group-hover:-translate-x-0.5">
                ←
              </span>
              <span>Back</span>
            </button>

            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-base font-bold text-white shadow-xs">
                ♡
              </div>
              <span className="text-lg font-bold tracking-tight text-[#2e1547]">
                reprez<span className="text-[#ec4899]">.</span>
              </span>
            </div>
          </div>

          {/* Login / Person Icon Badge */}
          {isLoggedIn ? (
            <div className="flex items-center gap-2.5 rounded-2xl border border-[#ead9ff] bg-[#faf7ff] px-3 py-1.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-white shadow-2xs">
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <div className="hidden text-left sm:block">
                <p className="max-w-[170px] truncate text-xs font-bold text-[#2e1547]">
                  {userEmail || "Signed in"}
                </p>
                <p className="text-[10px] font-semibold text-[#9333ea]">
                  Logged in ♡
                </p>
              </div>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-2xl border border-[#f5c2e7] bg-[#fdf2f8] px-3.5 py-2 text-xs font-bold text-[#be185d] transition hover:border-[#ec4899] hover:bg-[#fce7f3]"
            >
              <svg
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span>Log in</span>
            </Link>
          )}
        </header>

        {/* Main Two-Column Content */}
        <div className="flex flex-1 items-center justify-center py-10 sm:py-12">
          <div className="grid w-full max-w-5xl items-center gap-10 lg:grid-cols-2 lg:gap-12">
            {/* Left Intro & Steps */}
            <section>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#e9d5ff] bg-white px-4 py-1.5 text-xs font-bold text-[#7e22ce] shadow-2xs">
                <span className="text-[#ec4899]">♡</span>
                <span>New Cozy Workspace</span>
              </div>

              <h1 className="mt-5 text-3xl font-bold leading-[1.15] tracking-tight text-[#2e1547] sm:text-5xl">
                Give your business a sweet{" "}
                <span className="bg-gradient-to-r from-[#7e22ce] via-[#a855f7] to-[#ec4899] bg-clip-text text-transparent">
                  AI buddy.
                </span>
              </h1>

              <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#6f5d87] sm:text-base">
                Create a friendly AI Representative that learns your brand
                details, answers customer questions warmly, and grows alongside
                your business.
              </p>

              <div className="mt-8 space-y-3.5">
                {[
                  {
                    step: "01",
                    title: "Name your business",
                    accent: "bg-[#f3e8ff] text-[#7e22ce]",
                  },
                  {
                    step: "02",
                    title: "Teach it through friendly chat",
                    accent: "bg-[#fdf2f8] text-[#db2777]",
                  },
                  {
                    step: "03",
                    title: "Share it with your customers",
                    accent: "bg-[#faf5ff] text-[#9333ea]",
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="flex items-center gap-3.5 rounded-2xl border border-[#f1e5ff] bg-white/85 px-4 py-3 text-sm font-semibold text-[#3b2154] shadow-2xs"
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${item.accent}`}
                    >
                      {item.step}
                    </div>
                    <span>{item.title}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* Right Form Card */}
            <section className="rounded-[32px] border-2 border-[#f1e5ff] bg-white p-6 shadow-[0_16px_45px_rgba(126,34,206,0.08)] sm:p-8">
              <div className="mb-7">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-2xl text-white shadow-sm">
                  ♡
                </div>

                <h2 className="mt-5 text-2xl font-bold tracking-tight text-[#2e1547]">
                  Let&apos;s create your representative
                </h2>

                <p className="mt-1.5 text-sm leading-relaxed text-[#6f5d87]">
                  Start with your business name—you can teach it hours,
                  services, and personality right after.
                </p>
              </div>

              <form onSubmit={handleCreateAgent} noValidate>
                <label
                  htmlFor="businessName"
                  className="block text-xs font-bold uppercase tracking-wider text-[#581c87]"
                >
                  What is your business called?
                </label>

                <input
                  id="businessName"
                  name="businessName"
                  type="text"
                  value={businessName}
                  onChange={(event) =>
                    handleBusinessNameChange(event.target.value)
                  }
                  placeholder="e.g. Mochi & Bean Cafe"
                  disabled={creating}
                  autoFocus
                  autoComplete="organization"
                  minLength={2}
                  maxLength={100}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "create-agent-error" : undefined}
                  className="mt-2.5 w-full rounded-2xl border-2 border-[#ead9ff] bg-[#faf7ff] px-4 py-3.5 text-sm font-medium text-[#2e1547] outline-none transition placeholder:text-[#a18eb8] focus:border-[#ec4899] focus:bg-white focus:ring-4 focus:ring-[#f472b6]/15 disabled:cursor-not-allowed disabled:opacity-60"
                />

                {error && (
                  <div
                    id="create-agent-error"
                    role="alert"
                    aria-live="polite"
                    className="mt-4 rounded-2xl border border-[#fbcfe8] bg-[#fdf2f8] px-4 py-3 text-xs font-semibold text-[#be185d]"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={creating || !businessName.trim()}
                  className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#7e22ce] via-[#9333ea] to-[#ec4899] px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
                >
                  {creating ? (
                    <>
                      <span
                        className="inline-flex items-center gap-1"
                        aria-hidden="true"
                      >
                        <span className="h-2 w-2 animate-bounce rounded-full bg-white [animation-delay:-0.3s]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-[#fbcfe8] [animation-delay:-0.15s]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-white" />
                      </span>
                      <span>Creating your AI buddy...</span>
                    </>
                  ) : (
                    <>
                      <span>Create AI Representative</span>
                      <span>♡</span>
                    </>
                  )}
                </button>
              </form>

              <p className="mt-5 text-center text-xs leading-relaxed text-[#8a76a3]">
                Next, open your new workspace to chat and teach your AI buddy
                everything about your business.
              </p>
            </section>
          </div>
        </div>

        {/* Footer */}
        <footer className="pb-2 text-center text-xs font-medium text-[#8e7ca6]">
          RepreZ AI ♡ Your business. Your knowledge. Your AI Representative.
        </footer>
      </div>
    </main>
  );
}