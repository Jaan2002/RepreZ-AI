"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

type KnowledgeItem = {
  id: string | number;
  title?: string;
  content?: string;
  category?: string;
  source?: string;
  created_at?: string;
  updated_at?: string;
};

type Agent = {
  id?: string | number;
  name?: string;
  business_name?: string;
  status?: string;
};

export default function KnowledgePage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();

  const agentId = String(params.agentId || "");

  const [knowledge, setKnowledge] = useState<KnowledgeItem[]>([]);
  const [agent, setAgent] = useState<Agent | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const loadKnowledge = async () => {
    if (!agentId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      if (!API_URL) {
        throw new Error("NEXT_PUBLIC_API_URL is not configured.");
      }

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/agents/${agentId}/knowledge`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        cache: "no-store",
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);

        throw new Error(
          errorData?.detail ||
            `Unable to load knowledge. Server returned ${response.status}.`,
        );
      }

      const data = await response.json();

      if (Array.isArray(data.entries)) {
        setKnowledge(data.entries);
      } else if (Array.isArray(data.knowledge)) {
        setKnowledge(data.knowledge);
      } else if (Array.isArray(data.items)) {
        setKnowledge(data.items);
      } else if (Array.isArray(data)) {
        setKnowledge(data);
      } else {
        setKnowledge([]);
      }

      if (data.agent) {
        setAgent(data.agent);
      }

      if (data.business) {
        setAgent({
          id: data.business.id,
          business_name: data.business.name || data.business.business_name,
        });
      }
    } catch (err) {
      console.error("Knowledge loading error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading knowledge.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadKnowledge();
  }, [agentId]);

  const categories = useMemo(() => {
    const values = knowledge
      .map((item) => item.category)
      .filter((category): category is string => Boolean(category));

    return ["All", ...Array.from(new Set(values))];
  }, [knowledge]);

  const filteredKnowledge = useMemo(() => {
    const query = search.trim().toLowerCase();

    return knowledge.filter((item) => {
      const matchesSearch =
        !query ||
        item.title?.toLowerCase().includes(query) ||
        item.content?.toLowerCase().includes(query) ||
        item.category?.toLowerCase().includes(query);

      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [knowledge, search, selectedCategory]);

  const businessName =
    agent?.business_name || agent?.name || "Your AI Representative";

  const formatDate = (date?: string) => {
    if (!date) return "";

    try {
      return new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "";
    }
  };

  const statusLabel = agent?.status || "Ready";

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#f8f7fb]">
        <div className="rounded-3xl border border-[#ece4f7] bg-white px-9 py-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#9333ea] to-[#ec4899] text-2xl text-white shadow-sm">
            ♡
          </div>
          <div className="mt-4 flex justify-center gap-1.5">
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#a855f7] [animation-delay:-0.3s]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#ec4899] [animation-delay:-0.15s]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-[#a855f7]" />
          </div>
          <p className="mt-3 text-sm font-medium text-[#56496b]">
            Loading your AI&apos;s learned memories...
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 py-6 text-[#241636] sm:px-6 lg:px-8">
      {/* TOP BANNER */}
      <section className="mb-6 flex flex-col justify-between gap-4 rounded-3xl border border-[#eadff7] bg-gradient-to-r from-[#faf5ff] via-white to-[#fdf2f8] p-5 shadow-2xs sm:flex-row sm:items-center sm:px-7">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-xl text-white shadow-sm">
            ♡
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#f5efff] px-2.5 py-0.5 text-[11px] font-semibold text-[#7e22ce]">
              <span>Trained Memory</span>
              <span>·</span>
              <span className="text-[#be185d]">{businessName}</span>
            </div>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-[#241636] sm:text-xl">
              Everything your AI has learned so far
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadKnowledge}
            className="rounded-xl border border-[#e9dcf8] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#6b5f7d] transition hover:border-[#c084fc] hover:text-[#7e22ce]"
            title="Refresh learned items"
          >
            ↻ Refresh
          </button>

          <button
            type="button"
            onClick={() => router.push(`/dashboard/${agentId}/train`)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#db2777] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:-translate-y-0.5 hover:opacity-95"
          >
            <span>Teach via Chat</span>
            <span>♡</span>
          </button>
        </div>
      </section>

      {/* ERROR NOTIFICATION */}
      {error && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-[#fbcfe8] bg-[#fdf2f8] px-4 py-3 text-xs font-medium text-[#be185d]">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="rounded-lg px-2 py-0.5 font-bold hover:bg-[#fce7f3]"
          >
            ×
          </button>
        </div>
      )}

      {/* MAIN GRID: LEARNED ITEMS + SUMMARY SIDEBAR */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0">
          {/* SEARCH */}
          <div className="mb-4 rounded-2xl border border-[#e9e1f6] bg-white p-2 shadow-2xs">
            <div className="flex items-center gap-3 rounded-xl bg-[#faf8fd] px-4">
              <span className="text-base text-[#9333ea]">⌕</span>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search learned business details..."
                className="h-11 w-full bg-transparent text-sm text-[#241636] outline-none placeholder:text-[#9c8eb0]"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-[#be185d] hover:bg-[#fdf2f8]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* CATEGORY FILTER PILLS */}
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {categories.map((category) => {
                const active = selectedCategory === category;

                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? "bg-gradient-to-r from-[#7e22ce] to-[#db2777] text-white shadow-xs"
                        : "border border-[#e9dcf8] bg-white text-[#6b5f7d] hover:border-[#f472b6] hover:text-[#be185d]"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <span className="shrink-0 text-xs font-semibold text-[#7d7091]">
              {filteredKnowledge.length}{" "}
              {filteredKnowledge.length === 1 ? "item" : "items"}
            </span>
          </div>

          {/* LEARNED TRAINING LIST */}
          {filteredKnowledge.length === 0 ? (
            <section className="rounded-3xl border border-dashed border-[#dfc9f7] bg-white px-6 py-16 text-center shadow-2xs">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fdf2f8] text-2xl text-[#db2777]">
                ♡
              </div>

              <h3 className="text-lg font-bold text-[#241636]">
                {knowledge.length === 0
                  ? "No training saved yet"
                  : "No matching items found"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#6b5f7d]">
                {knowledge.length === 0
                  ? "Start chatting with your AI buddy to teach it about your business—everything it learns will appear right here!"
                  : "Try another search keyword or switch categories."}
              </p>

              <button
                type="button"
                onClick={() => router.push(`/dashboard/${agentId}/train`)}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#db2777] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:opacity-95"
              >
                <span>Open Training Chat</span>
                <span>→</span>
              </button>
            </section>
          ) : (
            <section className="space-y-3.5">
              {filteredKnowledge.map((item, idx) => (
                <article
                  key={item.id}
                  className="group rounded-3xl border border-[#ede4f7] bg-white p-5 shadow-[0_6px_22px_rgba(126,34,206,0.04)] transition-all hover:-translate-y-0.5 hover:border-[#f472b6] hover:shadow-[0_12px_28px_rgba(219,39,119,0.08)]"
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${
                        idx % 2 === 0
                          ? "bg-[#f3e8ff] text-[#7e22ce]"
                          : "bg-[#fdf2f8] text-[#be185d]"
                      }`}
                    >
                      ♡
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[15px] font-bold text-[#241636]">
                          {item.title || "Learned detail"}
                        </h3>

                        {item.category && (
                          <span className="rounded-full bg-[#fdf2f8] px-3 py-0.5 text-[11px] font-semibold text-[#be185d] ring-1 ring-[#fce7f3]">
                            {item.category}
                          </span>
                        )}
                      </div>

                      <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-[#3d2b54]">
                        {item.content || "No content available."}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f3eef9] pt-3 text-[11px] text-[#8d7fa1]">
                        <span>
                          {item.source
                            ? `Source: ${item.source}`
                            : "Learned from training chat"}
                        </span>

                        {(item.updated_at || item.created_at) && (
                          <span>
                            {item.updated_at
                              ? `Updated ${formatDate(item.updated_at)}`
                              : `Added ${formatDate(item.created_at)}`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </section>
          )}
        </section>

        {/* SIDEBAR */}
        <aside className="space-y-4">
          <div className="rounded-3xl border border-[#e9e1f6] bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#fdf2f8] text-base text-[#db2777]">
                ♡
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#241636]">
                  Training Snapshot
                </h3>
                <p className="text-xs text-[#7d7091]">
                  Saved for {businessName}
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-2xl bg-[#faf8fd] px-3.5 py-2.5">
                <span className="font-medium text-[#6b5f7d]">Total entries</span>
                <span className="font-bold text-[#7e22ce]">
                  {knowledge.length}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-[#fff8fc] px-3.5 py-2.5">
                <span className="font-medium text-[#6b5f7d]">Categories</span>
                <span className="font-bold text-[#db2777]">
                  {Math.max(categories.length - 1, 0)}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-[#faf8fd] px-3.5 py-2.5">
                <span className="font-medium text-[#6b5f7d]">Status</span>
                <span className="rounded-full bg-[#fdf2f8] px-2.5 py-0.5 font-bold capitalize text-[#be185d]">
                  {statusLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-[#3b1566] via-[#5c1d7a] to-[#831843] p-5 text-white shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#f5d0fe]">
              How it works
            </p>
            <h3 className="mt-1 text-sm font-bold">
              Learned automatically from chat
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#f3e8ff]">
              Whenever you tell your AI something new in the training chat, it
              organizes and saves those details here automatically.
            </p>
            <button
              type="button"
              onClick={() => router.push(`/dashboard/${agentId}/train`)}
              className="mt-4 w-full rounded-xl bg-white/15 py-2.5 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/25"
            >
              Add more via chat →
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
}