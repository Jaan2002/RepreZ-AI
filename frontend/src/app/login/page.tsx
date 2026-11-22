
"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setLoading(true);
    setErrorMessage("");
    setMessage("");

    try {
      const supabase = createClient();

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      if (process.env.NEXT_PUBLIC_API_URL && data.session?.access_token) {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/agents/`,
          {
            headers: {
              Authorization: `Bearer ${data.session.access_token}`,
            },
          },
        );

        const agents = await response.json().catch(() => null);
        console.log("Agents API status:", response.status);
        console.log("My businesses JSON:", JSON.stringify(agents, null, 2));
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f8f7fb] text-[#2e1547]">
      {/* Soft Purple & Pink Ambient Glows */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#c084fc]/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-20 h-96 w-96 rounded-full bg-[#f472b6]/25 blur-3xl" />
      <div className="pointer-events-none absolute right-[20%] top-[18%] h-56 w-56 rounded-full bg-[#e879f9]/15 blur-3xl" />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-6 sm:px-8 lg:px-10">
        {/* Top Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border-2 border-[#f1e5ff] bg-white/90 px-4 py-3 shadow-[0_6px_24px_rgba(126,34,206,0.04)] backdrop-blur-xs sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-base font-bold text-white shadow-xs">
              ♡
            </div>
            <span className="text-lg font-bold tracking-tight text-[#2e1547]">
              reprez<span className="text-[#ec4899]">.</span>
            </span>
          </Link>

          <p className="text-xs font-medium text-[#6f5d87] sm:text-sm">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="font-bold text-[#7e22ce] transition hover:text-[#be185d] hover:underline"
            >
              Sign up
            </Link>
          </p>
        </header>

        {/* Centered Login Card */}
        <section className="flex flex-1 items-center justify-center py-10 sm:py-12">
          <div className="w-full max-w-md">
            <div className="text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-white shadow-md">
                <svg
                  className="h-7 w-7"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>

              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#e9d5ff] bg-white px-3.5 py-1 text-[11px] font-bold text-[#7e22ce] shadow-2xs">
                <span className="text-[#ec4899]">♡</span>
                <span>Welcome Back</span>
              </div>

              <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#2e1547] sm:text-4xl">
                Sign in to your cozy hub
              </h1>

              <p className="mt-2 text-sm leading-relaxed text-[#6f5d87]">
                Log in to chat with your AI buddies and manage your businesses.
              </p>
            </div>

            <div className="mt-7 rounded-[32px] border-2 border-[#f1e5ff] bg-white p-6 shadow-[0_16px_45px_rgba(126,34,206,0.08)] sm:p-8">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="email"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#581c87]"
                  >
                    Email address
                  </label>

                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@business.com"
                    autoComplete="email"
                    disabled={loading}
                    required
                    className="w-full rounded-2xl border-2 border-[#ead9ff] bg-[#faf7ff] px-4 py-3.5 text-sm font-medium text-[#2e1547] outline-none transition placeholder:text-[#a18eb8] focus:border-[#ec4899] focus:bg-white focus:ring-4 focus:ring-[#f472b6]/15 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="password"
                      className="block text-xs font-bold uppercase tracking-wider text-[#581c87]"
                    >
                      Password
                    </label>

                    <span className="text-[11px] font-medium text-[#9b88b3]">
                      Reset coming soon
                    </span>
                  </div>

                  <input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    disabled={loading}
                    required
                    className="w-full rounded-2xl border-2 border-[#ead9ff] bg-[#faf7ff] px-4 py-3.5 text-sm font-medium text-[#2e1547] outline-none transition placeholder:text-[#a18eb8] focus:border-[#ec4899] focus:bg-white focus:ring-4 focus:ring-[#f472b6]/15 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-2xl border border-[#fbcfe8] bg-[#fdf2f8] px-4 py-3 text-xs font-semibold text-[#be185d]"
                  >
                    {errorMessage}
                  </div>
                )}

                {message && (
                  <div
                    role="status"
                    className="rounded-2xl border border-[#e9d5ff] bg-[#faf5ff] px-4 py-3 text-xs font-semibold text-[#7e22ce]"
                  >
                    {message}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#7e22ce] via-[#9333ea] to-[#ec4899] px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  {loading ? (
                    <>
                      <span
                        className="inline-flex items-center gap-1"
                        aria-hidden="true"
                      >
                        <span className="h-2 w-2 animate-bounce rounded-full bg-white [animation-delay:-0.3s]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-[#fbcfe8] [animation-delay:-0.15s]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-white" />
                      </span>
                      <span>Logging in...</span>
                    </>
                  ) : (
                    <>
                      <span>Log in</span>
                      <span>♡</span>
                    </>
                  )}
                </button>
              </form>

              <div className="my-6 flex items-center gap-4">
                <div className="h-px flex-1 bg-[#f1e5ff]" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#9b88b3]">
                  OR
                </span>
                <div className="h-px flex-1 bg-[#f1e5ff]" />
              </div>

              <button
                type="button"
                disabled
                className="flex w-full cursor-not-allowed items-center justify-center gap-2.5 rounded-2xl border-2 border-[#f3e8ff] bg-[#faf8fd] px-5 py-3.5 text-xs font-bold text-[#9b88b3]"
              >
                <span className="text-sm font-extrabold">G</span>
                <span>Google login (coming soon)</span>
              </button>
            </div>

            <p className="mt-6 text-center text-xs font-medium text-[#6f5d87] sm:text-sm">
              New to RepreZ?{" "}
              <Link
                href="/signup"
                className="font-bold text-[#7e22ce] transition hover:text-[#be185d] hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </section>

        {/* Footer */}
        <footer className="pb-2 text-center text-xs font-medium text-[#8e7ca6]">
          RepreZ AI ♡ Crafted with care for your businesses.
        </footer>
      </div>
    </main>
  );
}