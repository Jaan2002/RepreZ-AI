"use client";

import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { createClient } from "@/lib/supabase/client";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const POLL_INTERVAL_MS = 20000;

export type Agent = {
  id: number;
  business_name: string;
  status: string;
  archived_at?: string | null;
};

type AgentContextType = {
  agent: Agent;
  userEmail: string;
  pendingCount: number;
  setPendingCount: (count: number) => void;
  refreshPendingCount: () => Promise<void>;
  updateAgentStatus: (status: string) => void;
};

const AgentContext = createContext<AgentContextType | null>(null);

export function useAgent() {
  const ctx = useContext(AgentContext);
  if (!ctx) {
    throw new Error("useAgent must be used inside AgentDashboardLayout");
  }
  return ctx;
}

export default function AgentDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const agentId = params.agentId as string;

  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  const [pendingCount, setPendingCountState] = useState(0);
  const [newBookingAlert, setNewBookingAlert] = useState<{
    addedCount: number;
    totalPending: number;
  } | null>(null);

  const hasLoadedPendingRef = useRef(false);
  const prevPendingRef = useRef(0);

  const updateAgentStatus = useCallback((status: string) => {
    setAgent((current) => (current ? { ...current, status } : current));
  }, []);

  // Instant setter used by child pages after local state updates
  const setPendingCount = useCallback((count: number) => {
    const safeCount = Math.max(0, count);
    prevPendingRef.current = safeCount;
    setPendingCountState(safeCount);
  }, []);

  const refreshPendingCount = useCallback(async () => {
    if (!agentId || !API_URL) return;

    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) return;

      const response = await fetch(
        `${API_URL}/appointments/agents/${agentId}?_t=${Date.now()}`,
        {
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        },
      );

      if (!response.ok) return;

      const data = await response.json();
      if (!Array.isArray(data)) return;

      const nextPending = data.filter(
        (item: { status?: string }) => item.status?.toLowerCase() === "pending",
      ).length;

      if (
        hasLoadedPendingRef.current &&
        nextPending > prevPendingRef.current
      ) {
        setNewBookingAlert({
          addedCount: nextPending - prevPendingRef.current,
          totalPending: nextPending,
        });
      }

      hasLoadedPendingRef.current = true;
      prevPendingRef.current = nextPending;
      setPendingCountState(nextPending);
    } catch {
      // Ignore background polling errors
    }
  }, [agentId]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!agentId) return;

    hasLoadedPendingRef.current = false;
    prevPendingRef.current = 0;
    setPendingCountState(0);
    setNewBookingAlert(null);

    async function fetchBusiness() {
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

        setUserEmail(session.user.email || "");

        if (!API_URL) {
          throw new Error("Backend API URL is not configured.");
        }

        const response = await fetch(`${API_URL}/agents/${agentId}`, {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });

        if (response.status === 401) {
          await supabase.auth.signOut();
          router.replace("/login");
          return;
        }

        if (response.status === 404) {
          throw new Error(
            "Business not found or you do not have access to it.",
          );
        }

        if (!response.ok) {
          throw new Error("Failed to load business details.");
        }

        const data: Agent = await response.json();
        setAgent(data);
      } catch (error) {
        console.error("Business workspace error:", error);
        setErrorMessage(
          error instanceof Error ? error.message : "Something went wrong.",
        );
      } finally {
        setLoading(false);
      }
    }

    fetchBusiness();
  }, [agentId, router]);

  useEffect(() => {
    if (!agent || agent.archived_at) return;
    if (agent.status?.toLowerCase() !== "published") return;

    refreshPendingCount();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refreshPendingCount();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        refreshPendingCount();
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [agent, refreshPendingCount]);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f7fb]">
        <div className="flex flex-col items-center rounded-3xl border border-[#e9e3f5] bg-white px-10 py-8 shadow-sm">
          <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#ebd9fa] border-t-[#7e22ce]" />
          <p className="mt-4 text-sm font-medium text-[#56496b]">
            Loading workspace...
          </p>
        </div>
      </div>
    );
  }

  if (errorMessage || !agent) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f8f7fb] px-6">
        <div className="w-full max-w-md rounded-3xl border border-[#e9e3f5] bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fce7f3] text-2xl font-bold text-[#be185d]">
            !
          </div>
          <h1 className="mt-5 text-xl font-semibold text-[#241636]">
            Unable to open workspace
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#6b5f7d]">
            {errorMessage || "Business not found."}
          </p>
          <Link
            href="/dashboard"
            className="mt-7 inline-flex w-full justify-center rounded-xl bg-gradient-to-r from-[#6b21a8] to-[#be185d] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:opacity-95"
          >
            Back to My Businesses
          </Link>
        </div>
      </div>
    );
  }

  const isArchived = Boolean(agent.archived_at);
  const isPublished =
    !isArchived && agent.status?.toLowerCase() === "published";
  const displayStatus = isArchived
    ? "Archived"
    : agent.status
      ? agent.status.charAt(0).toUpperCase() + agent.status.slice(1)
      : "Draft";
  const isOverview = pathname === `/dashboard/${agentId}`;
  const isRepresentative = pathname.startsWith(`/dashboard/${agentId}/train`);
  const isKnowledgeBase = pathname.startsWith(
    `/dashboard/${agentId}/knowledge-base`,
  );
  const isAppointments = pathname.startsWith(
    `/dashboard/${agentId}/appointments`,
  );

  const currentPage = isOverview
    ? "Overview"
    : isRepresentative
      ? "AI Representative"
      : isKnowledgeBase
        ? "Knowledge Base"
        : isAppointments
          ? "Appointments"
          : "Workspace";

  const navItems = [
    {
      name: "Overview",
      href: `/dashboard/${agent.id}`,
      active: isOverview,
      badge: 0,
      icon: (
        <svg
          className="h-[18px] w-[18px]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <rect x="3" y="3" width="7" height="7" rx="2" />
          <rect x="14" y="3" width="7" height="7" rx="2" />
          <rect x="14" y="14" width="7" height="7" rx="2" />
          <rect x="3" y="14" width="7" height="7" rx="2" />
        </svg>
      ),
    },
    {
      name: "AI Representative",
      href: `/dashboard/${agent.id}/train`,
      active: isRepresentative,
      badge: 0,
      icon: (
        <svg
          className="h-[18px] w-[18px]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M12 2a7 7 0 0 0-4 12.75V18h8v-3.25A7 7 0 0 0 12 2Z" />
          <path d="M9 21h6M12 7v4m-2-2h4" strokeLinecap="round" />
        </svg>
      ),
    },
    {
      name: "Knowledge Base",
      href: `/dashboard/${agent.id}/knowledge-base`,
      active: isKnowledgeBase,
      badge: 0,
      icon: (
        <svg
          className="h-[18px] w-[18px]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z" />
          <path
            d="M4 17a2.5 2.5 0 0 1 2.5-2.5H20M8 7h8M8 10.5h5"
            strokeLinecap="round"
          />
        </svg>
      ),
    },
    {
      name: "Appointments",
      href: `/dashboard/${agent.id}/appointments`,
      active: isAppointments,
      badge: pendingCount,
      icon: (
        <svg
          className="h-[18px] w-[18px]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 11h18" strokeLinecap="round" />
          <path
            d="m9 16 2 2 4-4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
  ];

  const SidebarContent = (
    <aside className="flex h-full w-[272px] shrink-0 flex-col bg-gradient-to-b from-[#2a1245] via-[#210e38] to-[#190a2b] text-white">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#c084fc] to-[#f472b6] text-lg font-bold text-[#190a2b] shadow-sm">
            r
          </div>
          <span className="text-xl font-bold tracking-tight text-white">
            reprez<span className="text-[#f472b6]">.</span>
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-[#cbb8e6] hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* Business Identity */}
      <div className="px-4 pt-5">
        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#c4b1de]">
              Workspace
            </span>
            <Link
              href="/dashboard"
              className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium text-[#f5d0fe] transition hover:bg-white/20"
            >
              Switch
            </Link>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#a855f7] to-[#ec4899] text-base font-bold text-white shadow-xs">
              {agent.business_name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {agent.business_name}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-[#baa6d6]">
                ID #{agent.id}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Navigation */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.17em] text-[#9b86b8]">
          Navigation
        </p>

        <nav className="mt-2.5 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`group flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-all ${
                item.active
                  ? "bg-gradient-to-r from-[#7e22ce]/85 to-[#be185d]/75 font-medium text-white shadow-sm"
                  : "text-[#d5c6eb] hover:bg-white/[0.07] hover:text-white"
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <span
                  className={
                    item.active
                      ? "text-[#fbcfe8]"
                      : "text-[#a994c7] group-hover:text-white"
                  }
                >
                  {item.icon}
                </span>
                <span className="truncate">{item.name}</span>
              </span>

              {item.badge > 0 && (
                <span className="shrink-0 rounded-full bg-[#ec4899]/25 px-2 py-0.5 text-[10px] font-bold text-[#fbcfe8] ring-1 ring-[#f472b6]/40">
                  {item.badge} pending
                </span>
              )}
            </Link>
          ))}
        </nav>

        <div className="my-6 border-t border-white/10" />

        <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.17em] text-[#9b86b8]">
          Account
        </p>

        <nav className="mt-2.5 space-y-1">
          <Link
            href={`/dashboard/${agent.id}#business-profile`}
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-[#d5c6eb] transition hover:bg-white/[0.07] hover:text-white"
          >
            <svg
              className="h-[18px] w-[18px] text-[#a994c7]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path
                d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Business Profile
          </Link>

          <Link
            href="/dashboard"
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm text-[#d5c6eb] transition hover:bg-white/[0.07] hover:text-white"
          >
            <svg
              className="h-[18px] w-[18px] text-[#a994c7]"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path
                d="m15 18-6-6 6-6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            All Businesses
          </Link>
        </nav>
      </div>

      {/* Footer User Box */}
      <div className="border-t border-white/10 bg-black/20 p-4">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.05] p-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f5d0fe] text-xs font-bold text-[#4a1475]">
              {userEmail.charAt(0).toUpperCase() || "U"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-white">
                {userEmail || "Your account"}
              </p>
              <p className="text-[10px] text-[#b4a1cf]">Workspace Owner</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className="rounded-lg p-2 text-[#cbb8e6] transition hover:bg-white/10 hover:text-[#fbcfe8]"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path
                d="M10 17l5-5-5-5M15 12H3m9-9h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <AgentContext.Provider
      value={{
        agent,
        userEmail,
        pendingCount,
        setPendingCount,
        refreshPendingCount,
        updateAgentStatus,
      }}
    >
      <div className="min-h-screen bg-[#f8f7fb] text-[#241636] lg:flex">
        {/* Desktop Sidebar */}
        <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen">
          {SidebarContent}
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-[#190a2b]/50 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 h-full">{SidebarContent}</div>
          </div>
        )}

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#ece5f6] bg-white/85 px-5 py-3.5 backdrop-blur-md sm:px-8">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-[#e5dcf2] bg-[#faf8fd] p-2 text-[#3b1d5e] lg:hidden"
                aria-label="Open menu"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                >
                  <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
                </svg>
              </button>

              <div>
                <div className="flex items-center gap-1.5 text-xs text-[#7d7091]">
                  <Link href="/dashboard" className="hover:text-[#6b21a8]">
                    Businesses
                  </Link>
                  <span>/</span>
                  <Link
                    href={`/dashboard/${agent.id}`}
                    className="max-w-[130px] truncate hover:text-[#6b21a8] sm:max-w-none"
                  >
                    {agent.business_name}
                  </Link>
                  {!isOverview && (
                    <>
                      <span>/</span>
                      <span className="font-medium text-[#6b21a8]">
                        {currentPage}
                      </span>
                    </>
                  )}
                </div>

                <h1 className="text-base font-semibold tracking-tight text-[#241636] sm:text-lg">
                  {currentPage}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {pendingCount > 0 && !isAppointments && (
                <Link
                  href={`/dashboard/${agent.id}/appointments`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#fbcfe8] bg-[#fdf2f8] px-3 py-1 text-xs font-bold text-[#be185d] transition hover:border-[#f472b6] hover:bg-[#fce7f3]"
                >
                  <span className="h-2 w-2 rounded-full bg-[#ec4899]" />
                  <span>{pendingCount} Pending</span>
                </Link>
              )}

              <span
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                  isArchived
                    ? "border-[#e5e1eb] bg-[#f3f1f5] text-[#756b80]"
                    : isPublished
                      ? "border-[#e9d5ff] bg-[#faf5ff] text-[#7e22ce]"
                      : "border-[#e4d4f7] bg-[#f5efff] text-[#6b21a8]"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isArchived
                      ? "bg-[#9ca3af]"
                      : isPublished
                        ? "bg-[#9333ea]"
                        : "bg-[#9333ea]"
                  }`}
                />
                {displayStatus}
              </span>
            </div>
          </header>

          {/* New Appointment Request Toast Banner */}
          {newBookingAlert && (
            <div className="fixed bottom-5 right-5 z-40 max-w-sm rounded-2xl border-2 border-[#f5c2e7] bg-white p-4 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#ec4899]" />
                  <div>
                    <p className="text-xs font-extrabold text-[#241636]">
                      New appointment request
                    </p>
                    <p className="mt-0.5 text-xs text-[#6b5f7d]">
                      +{newBookingAlert.addedCount} new pending{" "}
                      {newBookingAlert.addedCount === 1
                        ? "request"
                        : "requests"}{" "}
                      ({newBookingAlert.totalPending} total pending).
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setNewBookingAlert(null)}
                  className="rounded-lg px-1.5 py-0.5 text-xs font-bold text-[#8a76a3] hover:bg-[#faf5ff] hover:text-[#241636]"
                  aria-label="Dismiss notification"
                >
                  ✕
                </button>
              </div>

              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewBookingAlert(null)}
                  className="rounded-xl px-3 py-1.5 text-xs font-bold text-[#6f5d87] hover:bg-[#faf5ff]"
                >
                  Dismiss
                </button>
                <Link
                  href={`/dashboard/${agent.id}/appointments`}
                  onClick={() => setNewBookingAlert(null)}
                  className="rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#ec4899] px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:opacity-95"
                >
                  Review Requests →
                </Link>
              </div>
            </div>
          )}

          <div className="flex-1">{children}</div>
        </div>
      </div>
    </AgentContext.Provider>
  );
}