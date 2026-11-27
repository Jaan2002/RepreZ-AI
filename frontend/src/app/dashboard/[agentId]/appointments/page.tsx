"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useAgent } from "../layout";
import { createClient } from "@/lib/supabase/client";

type Appointment = {
  id: number;
  agent_id: number;
  session_id: number | null;
  customer_name: string;
  customer_phone: string;
  service_name: string;
  starts_at: string;
  ends_at: string;
  price: number | string;
  status: string;
  created_at: string;
};

type Filter = "All" | "Confirmed" | "Pending" | "Cancelled" | "Completed";

type PendingAction = {
  appointment: Appointment;
  nextStatus: "confirmed" | "completed" | "cancelled";
  title: string;
  description: string;
  confirmLabel: string;
  tone: "approve" | "complete" | "danger";
};

const FILTERS: Filter[] = [
  "All",
  "Confirmed",
  "Pending",
  "Cancelled",
  "Completed",
];

const POLL_INTERVAL_MS = 20000;

export default function AppointmentsPage() {
  const { agent, setPendingCount } = useAgent();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [search, setSearch] = useState("");

  const [selectedDate, setSelectedDate] = useState("");
  const [updatingAppointmentId, setUpdatingAppointmentId] = useState<
    number | null
  >(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );
  const [copiedPhoneId, setCopiedPhoneId] = useState<number | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const isPublished = agent.status?.toLowerCase() === "published";

  const fetchAppointments = useCallback(
    async ({
      isManualRefresh = false,
      silent = false,
    }: {
      isManualRefresh?: boolean;
      silent?: boolean;
    } = {}) => {
      if (!isPublished) {
        setAppointments([]);
        setLoading(false);
        return;
      }

      if (isManualRefresh) {
        setRefreshing(true);
      } else if (!silent) {
        setLoading(true);
      }

      if (!silent) {
        setError("");
      }

      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL;

        if (!API_URL) {
          throw new Error("Backend API URL is not configured.");
        }

        const supabase = createClient();
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session) {
          throw new Error("Please sign in again to view appointments.");
        }

        const response = await fetch(
          `${API_URL}/appointments/agents/${agent.id}?_t=${Date.now()}`,
          {
            cache: "no-store",
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          },
        );

        if (!response.ok) {
          throw new Error("Unable to load appointments.");
        }

        const data: Appointment[] = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("Invalid appointments response.");
        }

        setAppointments(data);
        setPendingCount(
          data.filter((item) => item.status?.toLowerCase() === "pending")
            .length,
        );
        setLastSyncedAt(new Date());
        if (silent) {
          setError("");
        }
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error ? err.message : "Something went wrong.",
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [agent.id, isPublished, setPendingCount],
  );

  // Initial load + background polling + tab-focus sync
  useEffect(() => {
    if (!isPublished) {
      setLoading(false);
      return;
    }

    fetchAppointments();

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        fetchAppointments({ silent: true });
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        fetchAppointments({ silent: true });
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [fetchAppointments, isPublished]);

  const requestStatusChange = (
    appointment: Appointment,
    nextStatus: "confirmed" | "completed" | "cancelled",
  ) => {
    const isReject =
      nextStatus === "cancelled" &&
      appointment.status.toLowerCase() === "pending";

    if (nextStatus === "confirmed") {
      setPendingAction({
        appointment,
        nextStatus,
        title: "Approve appointment?",
        description: `Confirm ${appointment.customer_name}'s booking for ${appointment.service_name}.`,
        confirmLabel: "Approve Booking",
        tone: "approve",
      });
      return;
    }

    if (nextStatus === "completed") {
      setPendingAction({
        appointment,
        nextStatus,
        title: "Mark as completed?",
        description: `Mark ${appointment.customer_name}'s ${appointment.service_name} appointment as completed.`,
        confirmLabel: "Mark Completed",
        tone: "complete",
      });
      return;
    }

    setPendingAction({
      appointment,
      nextStatus,
      title: isReject ? "Reject appointment?" : "Cancel appointment?",
      description: isReject
        ? `Decline ${appointment.customer_name}'s pending request for ${appointment.service_name}?`
        : `Cancel ${appointment.customer_name}'s scheduled ${appointment.service_name} appointment?`,
      confirmLabel: isReject ? "Reject Booking" : "Cancel Booking",
      tone: "danger",
    });
  };

  const executeStatusUpdate = async () => {
    if (!pendingAction) return;

    const { appointment, nextStatus } = pendingAction;
    setUpdatingAppointmentId(appointment.id);
    setError("");

    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL;

      if (!API_URL) {
        throw new Error("Backend API URL is not configured.");
      }

      const supabase = createClient();
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        throw new Error("Please sign in again.");
      }

      const response = await fetch(
        `${API_URL}/appointments/agents/${agent.id}/${appointment.id}/status`,
        {
          method: "PATCH",
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: nextStatus }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.detail || "Unable to update appointment status.");
      }

      const updatedStatus = data.status ?? nextStatus;

      const nextAppointments = appointments.map((item) =>
        item.id === appointment.id
          ? { ...item, ...data, status: updatedStatus }
          : item,
      );

      setAppointments(nextAppointments);

      const nextPending = nextAppointments.filter(
        (item) => item.status?.toLowerCase() === "pending",
      ).length;

      setPendingCount(nextPending);
      setLastSyncedAt(new Date());
      setPendingAction(null);
      fetchAppointments({ silent: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setUpdatingAppointmentId(null);
    }
  };

  const handleCopyPhone = async (id: number, phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedPhoneId(id);
      setTimeout(() => setCopiedPhoneId(null), 1600);
    } catch {
      // Ignore clipboard errors
    }
  };

  const counts = useMemo(() => {
    const count = (status: string) =>
      appointments.filter((item) => item.status?.toLowerCase() === status)
        .length;

    return {
      total: appointments.length,
      confirmed: count("confirmed"),
      pending: count("pending"),
      cancelled: count("cancelled"),
      completed: count("completed"),
    };
  }, [appointments]);

  const filteredAppointments = useMemo(() => {
    return appointments
      .filter((item) => {
        const matchesFilter =
          filter === "All" ||
          item.status?.toLowerCase() === filter.toLowerCase();

        const query = search.trim().toLowerCase();

        const matchesSearch =
          !query ||
          item.customer_name.toLowerCase().includes(query) ||
          item.customer_phone.includes(query) ||
          item.service_name.toLowerCase().includes(query) ||
          String(item.id).includes(query);

        const appointmentDate = new Date(item.starts_at).toLocaleDateString(
          "en-CA",
          { timeZone: "Asia/Kolkata" },
        );

        const matchesDate = !selectedDate || appointmentDate === selectedDate;

        return matchesFilter && matchesSearch && matchesDate;
      })
      .sort(
        (a, b) =>
          new Date(b.starts_at).getTime() - new Date(a.starts_at).getTime(),
      );
  }, [appointments, filter, search, selectedDate]);

  function formatDate(value: string) {
    return new Date(value).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  }

  function statusBadge(status: string) {
    switch (status.toLowerCase()) {
      case "confirmed":
        return {
          pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
          dot: "bg-emerald-500",
        };
      case "pending":
        return {
          pill: "bg-amber-50 text-amber-700 border-amber-200",
          dot: "bg-amber-500",
        };
      case "cancelled":
        return {
          pill: "bg-rose-50 text-rose-700 border-rose-200",
          dot: "bg-rose-500",
        };
      case "completed":
        return {
          pill: "bg-[#faf5ff] text-[#7e22ce] border-[#e9d5ff]",
          dot: "bg-[#9333ea]",
        };
      default:
        return {
          pill: "bg-gray-50 text-gray-600 border-gray-200",
          dot: "bg-gray-400",
        };
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="rounded-[28px] border-2 border-[#f1e5ff] bg-white px-9 py-8 text-center shadow-[0_12px_35px_rgba(126,34,206,0.06)]">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-[3px] border-[#f3e8ff] border-t-[#7e22ce]" />
          <p className="mt-4 text-sm font-bold text-[#2e1547]">
            Loading appointments...
          </p>
          <p className="mt-1 text-xs text-[#8a76a3]">
            Syncing bookings for {agent.business_name}
          </p>
        </div>
      </div>
    );
  }

  if (!isPublished) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-[30px] border-2 border-dashed border-[#e9d5ff] bg-white p-10 text-center shadow-2xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f3e8ff] to-[#fce7f3] text-xl font-bold text-[#db2777]">
            ♡
          </div>
          <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#9333ea]">
            REPRESENTATIVE DRAFT
          </p>
          <h2 className="mt-2 text-xl font-bold text-[#2e1547]">
            Publish your representative first
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#7c6894]">
            Customer bookings and appointment management unlock once{" "}
            <span className="font-semibold text-[#2e1547]">
              {agent.business_name}
            </span>{" "}
            is published.
          </p>
          <Link
            href={`/dashboard/${agent.id}`}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#7e22ce] to-[#ec4899] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
          >
            <span>Go to Workspace Overview</span>
            <span>→</span>
          </Link>
        </div>
      </main>
    );
  }

  const hasActiveFilters = Boolean(
    search.trim() || selectedDate || filter !== "All",
  );

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-7 text-[#2e1547] sm:px-6 lg:px-8">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-[28px] border-2 border-[#f1e5ff] bg-white p-6 shadow-[0_8px_28px_rgba(126,34,206,0.04)] sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#f472b6]/15 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9333ea]">
              APPOINTMENT SCHEDULE · {agent.business_name}
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-[#2e1547] sm:text-3xl">
              Appointments
            </h2>
            <p className="mt-1.5 text-sm text-[#7c6894]">
              Review incoming bookings, confirm pending slots, and track
              completed visits.
              {lastSyncedAt && (
                <span className="ml-2 text-xs text-[#9b88b3]">
                  · Auto-synced at{" "}
                  {lastSyncedAt.toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </span>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchAppointments({ isManualRefresh: true })}
            disabled={refreshing}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-[#e7d6fa] bg-[#faf7ff] px-5 py-3 text-xs font-bold text-[#7e22ce] transition hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#be185d] disabled:opacity-50"
          >
            <span className={refreshing ? "animate-spin" : ""}>↻</span>
            <span>{refreshing ? "Refreshing..." : "Refresh List"}</span>
          </button>
        </div>
      </section>

      {/* Summary Stats */}
      <section className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-[24px] border-2 border-[#f1e5ff] bg-white p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8a76a3]">
            Total Bookings
          </p>
          <p className="mt-2.5 text-3xl font-bold text-[#2e1547]">
            {counts.total}
          </p>
          <p className="mt-1 text-[11px] text-[#7c6894]">All recorded slots</p>
        </div>

        <div className="rounded-[24px] border-2 border-emerald-100 bg-white p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8a76a3]">
            Confirmed
          </p>
          <p className="mt-2.5 text-3xl font-bold text-emerald-700">
            {counts.confirmed}
          </p>
          <p className="mt-1 text-[11px] text-[#7c6894]">Upcoming visits</p>
        </div>

        <div className="rounded-[24px] border-2 border-amber-100 bg-white p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8a76a3]">
            Pending
          </p>
          <p className="mt-2.5 text-3xl font-bold text-amber-600">
            {counts.pending}
          </p>
          <p className="mt-1 text-[11px] text-[#7c6894]">Awaiting approval</p>
        </div>

        <div className="rounded-[24px] border-2 border-[#f1e5ff] bg-white p-5 shadow-2xs">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8a76a3]">
            Completed
          </p>
          <p className="mt-2.5 text-3xl font-bold text-[#7e22ce]">
            {counts.completed}
          </p>
          <p className="mt-1 text-[11px] text-[#7c6894]">Finished sessions</p>
        </div>

        <div className="col-span-2 rounded-[24px] border-2 border-[#fce7f3] bg-white p-5 shadow-2xs sm:col-span-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8a76a3]">
            Cancelled
          </p>
          <p className="mt-2.5 text-3xl font-bold text-[#be185d]">
            {counts.cancelled}
          </p>
          <p className="mt-1 text-[11px] text-[#7c6894]">Declined or closed</p>
        </div>
      </section>

      {/* Bookings Management Card */}
      <section className="mt-7 rounded-[28px] border-2 border-[#f1e5ff] bg-white p-5 shadow-[0_8px_28px_rgba(126,34,206,0.04)] sm:p-7">
        <div className="flex flex-col justify-between gap-3 border-b border-[#f3e8ff] pb-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-bold text-[#2e1547]">All Bookings</h3>
            <p className="mt-0.5 text-xs text-[#7c6894]">
              Search by customer, phone, service, or ID and filter by date or
              status.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setFilter("All");
                  setSearch("");
                  setSelectedDate("");
                }}
                className="rounded-xl border border-[#e7d6fa] bg-[#faf7ff] px-3 py-1.5 text-xs font-bold text-[#7e22ce] transition hover:bg-[#f3e8ff]"
              >
                Reset filters
              </button>
            )}
            <span className="rounded-full bg-[#faf5ff] px-3.5 py-1.5 text-xs font-bold text-[#7e22ce] ring-1 ring-[#e9d5ff]">
              {filteredAppointments.length}{" "}
              {filteredAppointments.length === 1 ? "booking" : "bookings"}
            </span>
          </div>
        </div>

        {/* Search & Date Controls */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="appointment-search" className="sr-only">
              Search appointments
            </label>
            <input
              id="appointment-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer name, phone, service, or booking #..."
              className="w-full rounded-2xl border border-[#e7d6fa] bg-[#fcfaff] px-4 py-3 text-sm font-medium text-[#2e1547] outline-none transition placeholder:text-[#9c89b3] focus:border-[#ec4899] focus:bg-white focus:ring-4 focus:ring-[#f472b6]/15"
            />
          </div>

          <div className="flex gap-2">
            <label htmlFor="appointment-date" className="sr-only">
              Filter by appointment date
            </label>
            <input
              id="appointment-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="min-w-0 flex-1 rounded-2xl border border-[#e7d6fa] bg-[#fcfaff] px-4 py-3 text-sm font-medium text-[#2e1547] outline-none transition focus:border-[#ec4899] focus:bg-white"
            />
            {selectedDate && (
              <button
                type="button"
                onClick={() => setSelectedDate("")}
                className="rounded-2xl border border-[#e7d6fa] bg-[#faf7ff] px-3.5 text-xs font-bold text-[#7e22ce] transition hover:bg-[#fdf2f8] hover:text-[#be185d]"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {FILTERS.map((item) => {
            const active = filter === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  active
                    ? "bg-gradient-to-r from-[#7e22ce] to-[#ec4899] text-white shadow-xs"
                    : "border border-[#ead9ff] bg-[#fcfaff] text-[#6f5d87] hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#be185d]"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#fbcfe8] bg-[#fdf2f8] px-4 py-3.5 text-xs font-semibold text-[#be185d]">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => fetchAppointments({ isManualRefresh: true })}
              className="rounded-xl bg-white px-3 py-1.5 font-bold text-[#be185d] shadow-2xs transition hover:bg-[#fce7f3]"
            >
              Try again
            </button>
          </div>
        )}

        {/* Bookings List */}
        <div className="mt-6 space-y-4">
          {filteredAppointments.length === 0 ? (
            <div className="rounded-[26px] border-2 border-dashed border-[#e9d5ff] bg-[#fcfaff] px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f3e8ff] text-lg font-bold text-[#7e22ce]">
                ♡
              </div>
              <h4 className="mt-4 text-base font-bold text-[#2e1547]">
                No matching appointments
              </h4>
              <p className="mx-auto mt-1 max-w-sm text-xs text-[#7c6894]">
                Adjust your search or status filter, or wait for customers to
                book through your AI representative.
              </p>
            </div>
          ) : (
            filteredAppointments.map((appointment) => {
              const badge = statusBadge(appointment.status);
              const normalizedStatus = appointment.status?.toLowerCase();
              const isUpdating = updatingAppointmentId === appointment.id;

              return (
                <article
                  key={appointment.id}
                  className="rounded-[24px] border-2 border-[#f1e5ff] bg-[#fcfaff] p-5 transition-all duration-150 hover:border-[#e2c6ff] hover:bg-white hover:shadow-[0_10px_26px_rgba(126,34,206,0.06)]"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-sm font-bold text-white shadow-2xs">
                        {appointment.customer_name?.charAt(0).toUpperCase() ||
                          "C"}
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[#f3e8ff] px-2 py-0.5 font-mono text-[10px] font-bold text-[#7e22ce]">
                            #{appointment.id}
                          </span>
                          <h4 className="text-base font-bold text-[#2e1547]">
                            {appointment.customer_name}
                          </h4>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-medium text-[#6f5d87]">
                          <span>{appointment.customer_phone}</span>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyPhone(
                                appointment.id,
                                appointment.customer_phone,
                              )
                            }
                            className="rounded-lg px-2 py-0.5 text-[11px] font-bold text-[#7e22ce] transition hover:bg-[#f3e8ff] hover:text-[#be185d]"
                          >
                            {copiedPhoneId === appointment.id
                              ? "Copied ✓"
                              : "Copy"}
                          </button>
                        </div>
                      </div>
                    </div>

                    <span
                      className={`inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold capitalize ${badge.pill}`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${badge.dot}`}
                      />
                      <span>{appointment.status}</span>
                    </span>
                  </div>

                  {/* Booking Metadata Grid */}
                  <div className="mt-4 grid gap-3 rounded-2xl border border-[#f1e5ff] bg-white p-4 sm:grid-cols-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#9b88b3]">
                        Service
                      </p>
                      <p className="mt-1 text-sm font-bold text-[#2e1547]">
                        {appointment.service_name}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#9b88b3]">
                        Date &amp; Time
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#2e1547]">
                        {formatDate(appointment.starts_at)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#9b88b3]">
                        Amount
                      </p>
                      <p className="mt-1 text-sm font-extrabold text-[#be185d]">
                        ₹{Number(appointment.price).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  {normalizedStatus === "pending" && (
                    <div className="mt-4 flex flex-wrap gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          requestStatusChange(appointment, "confirmed")
                        }
                        disabled={isUpdating}
                        className="rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#ec4899] px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isUpdating ? "Updating..." : "✓ Approve Booking"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          requestStatusChange(appointment, "cancelled")
                        }
                        disabled={isUpdating}
                        className="rounded-xl border border-[#fbcfe8] bg-white px-4 py-2.5 text-xs font-bold text-[#be185d] transition hover:bg-[#fdf2f8] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  )}

                  {normalizedStatus === "confirmed" && (
                    <div className="mt-4 flex flex-wrap gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          requestStatusChange(appointment, "completed")
                        }
                        disabled={isUpdating}
                        className="rounded-xl bg-[#2e1547] px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#4a1475] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isUpdating ? "Updating..." : "✓ Mark Completed"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          requestStatusChange(appointment, "cancelled")
                        }
                        disabled={isUpdating}
                        className="rounded-xl border border-[#fbcfe8] bg-white px-4 py-2.5 text-xs font-bold text-[#be185d] transition hover:bg-[#fdf2f8] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Cancel Booking
                      </button>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* Confirmation Modal */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2e1547]/40 p-4 backdrop-blur-xs"
          onClick={() =>
            updatingAppointmentId === null && setPendingAction(null)
          }
        >
          <div
            className="w-full max-w-md rounded-[28px] border-2 border-[#f1e5ff] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#fdf2f8] text-base font-bold text-[#be185d]">
              ♡
            </div>

            <h3 className="text-lg font-bold text-[#2e1547]">
              {pendingAction.title}
            </h3>
            <p className="mt-2 text-xs leading-6 text-[#6f5d87]">
              {pendingAction.description}
            </p>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={updatingAppointmentId !== null}
                onClick={() => setPendingAction(null)}
                className="rounded-xl border border-[#e7d6fa] px-4 py-2.5 text-xs font-bold text-[#6f5d87] transition hover:bg-[#faf5ff] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={updatingAppointmentId !== null}
                onClick={executeStatusUpdate}
                className={`rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-95 disabled:opacity-60 ${
                  pendingAction.tone === "danger"
                    ? "bg-gradient-to-r from-[#be185d] to-[#db2777]"
                    : "bg-gradient-to-r from-[#7e22ce] to-[#ec4899]"
                }`}
              >
                {updatingAppointmentId !== null
                  ? "Saving..."
                  : pendingAction.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
