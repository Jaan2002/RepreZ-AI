"use client";

import Link from "next/link";
import { KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  liked?: boolean;
};

type Agent = {
  id: number;
  business_name: string;
  status: string;
};

type Service = {
  service_name: string;
  price: string;
  duration_minutes: number;
};

type Availability = {
  service_name: string;
  price: string;
  duration_minutes: number;
  appointment_date: string;
  available_slots: string[];
};

type CustomerAppointment = {
  id: number;
  service_name: string;
  starts_at: string;
  ends_at: string;
  price: number | string;
  status: string;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const MAX_CHARS = 1000;

const SUGGESTED_PROMPTS = [
  "What are your operating hours?",
  "What services or products do you offer?",
  "How can I contact your team?",
  "Tell me about your policies & pricing",
];

function formatTime(date = new Date()) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function getLocalDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatReadableDate(dateStr: string) {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function formatSlot(slot: string) {
  return new Date(slot).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

function normalizeIndianPhone(phone: string) {
  const digitsOnly = phone.replace(/\D/g, "");
  if (digitsOnly.length === 12 && digitsOnly.startsWith("91")) {
    return digitsOnly.slice(2);
  }
  return digitsOnly;
}

export default function RepresentativePage() {
  const params = useParams();
  const agentId = params.agentId as string;

  const [agent, setAgent] = useState<Agent | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  const [myAppointments, setMyAppointments] = useState<CustomerAppointment[]>(
    [],
  );
  const [appointmentsOpen, setAppointmentsOpen] = useState(false);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [appointmentsError, setAppointmentsError] = useState("");
  // Smooth typewriter state for newest AI reply
  const [typingMessageId, setTypingMessageId] = useState<string | null>(null);
  const [typedCharCount, setTypedCharCount] = useState<number>(0);

  // Scroll-to-latest indicator
  const [showScrollButton, setShowScrollButton] = useState(false);

  // Booking modal state
  const [bookingOpen, setBookingOpen] = useState(false);
  const [services, setServices] = useState<Service[]>([]);
  const [servicesLoading, setServicesLoading] = useState(false);

  const [selectedService, setSelectedService] = useState("");
  const [selectedDate, setSelectedDate] = useState(
    getLocalDateString(new Date()),
  );
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  const [availability, setAvailability] = useState<Availability | null>(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState("");

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState<{
    id: string | number;
    serviceName: string;
    date: string;
    time: string;
    status: "pending" | "confirmed";
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const distanceFromBottom =
        document.documentElement.scrollHeight -
        (window.scrollY + window.innerHeight);
      setShowScrollButton(distanceFromBottom > 240);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!typingMessageId) return;

    const targetMessage = messages.find((m) => m.id === typingMessageId);
    if (!targetMessage) {
      setTypingMessageId(null);
      return;
    }

    if (typedCharCount >= targetMessage.content.length) {
      setTypingMessageId(null);
      return;
    }

    const timer = window.setTimeout(() => {
      const step = targetMessage.content.length > 260 ? 5 : 2;
      setTypedCharCount((prev) =>
        Math.min(prev + step, targetMessage.content.length),
      );
    }, 14);

    return () => window.clearTimeout(timer);
  }, [typingMessageId, typedCharCount, messages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, sending, typedCharCount, scrollToBottom]);

  const loadServices = useCallback(async () => {
    if (!sessionToken || servicesLoading || !API_URL) return;

    try {
      setServicesLoading(true);
      setBookingError("");

      const response = await fetch(
        `${API_URL}/appointments/agents/${agentId}/services`,
        {
          headers: {
            "X-Session-Token": sessionToken,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Unable to load services.");
      }

      const data = await response.json();
      const loadedServices: Service[] = data.services ?? [];
      setServices(loadedServices);

      if (loadedServices.length > 0) {
        setSelectedService(
          (current: string) => current || loadedServices[0].service_name,
        );
      }
    } catch (err) {
      console.error("Services error:", err);
      setBookingError("Could not load services. Please try again.");
    } finally {
      setServicesLoading(false);
    }
  }, [agentId, sessionToken, servicesLoading]);

  const checkAvailability = useCallback(async () => {
    if (!sessionToken || !selectedService || !selectedDate || !API_URL) return;

    try {
      setAvailabilityLoading(true);
      setAvailability(null);
      setSelectedSlot("");
      setBookingError("");

      const response = await fetch(
        `${API_URL}/appointments/agents/${agentId}/availability`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Session-Token": sessionToken,
          },
          body: JSON.stringify({
            service_name: selectedService,
            appointment_date: selectedDate,
          }),
        },
      );

      if (!response.ok) {
        throw new Error("Unable to check availability.");
      }

      const data: Availability = await response.json();
      setAvailability(data);
    } catch (err) {
      console.error("Availability error:", err);
      setBookingError("Could not check available slots. Please try again.");
    } finally {
      setAvailabilityLoading(false);
    }
  }, [agentId, selectedDate, selectedService, sessionToken]);

  const loadMyAppointments = useCallback(async () => {
    if (!sessionToken || !API_URL) return;

    try {
      setAppointmentsLoading(true);
      setAppointmentsError("");

      const response = await fetch(
        `${API_URL}/appointments/agents/${agentId}/my`,
        {
          headers: {
            "X-Session-Token": sessionToken,
          },
          cache: "no-store",
        },
      );

      if (!response.ok) {
        throw new Error("Unable to load your appointments.");
      }

      const data: CustomerAppointment[] = await response.json();
      setMyAppointments(data);
    } catch (err) {
      console.error("My appointments error:", err);
      setAppointmentsError("Could not load appointments. Please try again.");
    } finally {
      setAppointmentsLoading(false);
    }
  }, [agentId, sessionToken]);

  useEffect(() => {
    if (!sessionToken) return;

    loadMyAppointments();

    const interval = window.setInterval(() => {
      loadMyAppointments();
    }, 15000);

    return () => window.clearInterval(interval);
  }, [sessionToken, loadMyAppointments]);

  const startRepresentative = useCallback(async () => {
    if (!agentId) return;

    try {
      setLoading(true);
      setError(false);
      setUnavailable(false);
      setAgent(null);
      setSessionId(null);
      setSessionToken(null);
      setMessages([]);
      setTypingMessageId(null);

      const agentResponse = await fetch(`${API_URL}/agents/public/${agentId}`);

      if (agentResponse.status === 404) {
        setUnavailable(true);
        return;
      }

      if (!agentResponse.ok) {
        throw new Error("Failed to fetch agent");
      }

      const agentData: Agent = await agentResponse.json();
      setAgent(agentData);

      const sessionResponse = await fetch(
        `${API_URL}/customer/agents/${agentId}/session`,
        {
          method: "POST",
        },
      );
      if (!sessionResponse.ok) {
        throw new Error("Failed to create session");
      }

      const sessionData = await sessionResponse.json();
      setSessionId(sessionData.id);
      setSessionToken(sessionData.access_token);

      setMessages([
        {
          id: "welcome-msg",
          role: "assistant",
          content: `Hi there! I'm the AI Representative for ${agentData.business_name}. Ask me anything about our services, pricing, or hours—or book an appointment directly using the button above.`,
          timestamp: formatTime(),
          liked: false,
        },
      ]);
    } catch (err) {
      console.error("Failed to start representative:", err);
      setError(true);
      setMessages([
        {
          id: "error-init",
          role: "assistant",
          content:
            "Sorry, I couldn't connect to the AI Representative right now. Please try refreshing the session.",
          timestamp: formatTime(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [agentId]);

  useEffect(() => {
    startRepresentative();
  }, [startRepresentative]);

  useEffect(() => {
    if (bookingOpen && sessionToken && services.length === 0) {
      loadServices();
    }
  }, [bookingOpen, sessionToken, services.length, loadServices]);

  useEffect(() => {
    if (bookingOpen && selectedService && selectedDate && sessionToken) {
      checkAvailability();
    }
  }, [
    bookingOpen,
    selectedService,
    selectedDate,
    sessionToken,
    checkAvailability,
  ]);

  const openBookingModal = () => {
    setBookingError("");
    setBookingSuccess(null);
    setBookingOpen(true);
  };

  const sendMessage = async (overrideText?: string) => {
    const rawText = overrideText ?? input;
    const userMessage = rawText.trim().slice(0, MAX_CHARS);

    if (!userMessage || sessionId === null || !sessionToken || sending) return;

    setTypingMessageId(null);

    const newUserMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: userMessage,
      timestamp: formatTime(),
    };

    setMessages((previous) => [...previous, newUserMessage]);

    if (!overrideText) {
      setInput("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }

    setSending(true);

    try {
      const response = await fetch(
        `${API_URL}/customer/${agentId}/booking-chat?message=${encodeURIComponent(userMessage)}&session_id=${sessionId}`,
        {
          method: "POST",
          headers: {
            "X-Session-Token": sessionToken,
          },
        },
      );

      if (!response.ok) {
        throw new Error("Failed to get AI response");
      }

      const data = await response.json();
      const replyId = `assistant-${Date.now()}`;
      const replyText = String(data.reply ?? "");

      setMessages((previous) => [
        ...previous,
        {
          id: replyId,
          role: "assistant",
          content: replyText,
          timestamp: formatTime(),
          liked: false,
        },
      ]);

      setTypingMessageId(replyId);
      setTypedCharCount(0);
    } catch (err) {
      console.error("Chat error:", err);
      const errId = `error-${Date.now()}`;

      setMessages((previous) => [
        ...previous,
        {
          id: errId,
          role: "assistant",
          content:
            "Sorry, something went wrong. Please try sending that again.",
          timestamp: formatTime(),
        },
      ]);
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  };

  const confirmAppointment = async () => {
    const cleanedPhone = normalizeIndianPhone(customerPhone);

    if (!sessionToken || !selectedService || !selectedSlot) {
      setBookingError("Please select a service and a time slot first.");
      return;
    }

    if (!customerName.trim()) {
      setBookingError("Please enter your full name.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(cleanedPhone)) {
      setBookingError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    try {
      setBookingSubmitting(true);
      setBookingError("");

      const response = await fetch(
        `${API_URL}/appointments/agents/${agentId}/book`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Session-Token": sessionToken,
          },
          body: JSON.stringify({
            customer_name: customerName.trim(),
            customer_phone: cleanedPhone,
            service_name: selectedService,
            starts_at: selectedSlot,
            customer_confirmed: true,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Booking failed. Please select another slot.",
        );
      }

      const slotFormatted = formatSlot(selectedSlot);
      setBookingSuccess({
        id: data.id,
        serviceName: data.service_name,
        date: formatReadableDate(selectedDate),
        time: slotFormatted,
        status: data.status,
      });
      setSelectedSlot("");
      checkAvailability();
      loadMyAppointments();
    } catch (err) {
      console.error("Booking error:", err);
      setBookingError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setBookingSubmitting(false);
    }
  };

  const toggleLike = (id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, liked: !m.liked } : m)),
    );
  };

  const skipTyping = () => {
    setTypingMessageId(null);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  const handleInputResize = (value: string) => {
    setInput(value.slice(0, MAX_CHARS));
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        140,
      )}px`;
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const businessName = agent?.business_name ?? "AI Representative";
  const businessInitial = businessName.charAt(0).toUpperCase() || "R";
  const showSuggestions =
    messages.length === 1 && !loading && !error && !sending;

  const cleanedPhonePreview = normalizeIndianPhone(customerPhone);
  const isPhoneValid = /^[6-9]\d{9}$/.test(cleanedPhonePreview);
  const currentStep = !selectedService ? 1 : !selectedSlot ? 2 : 3;

  if (unavailable) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f8f7fb] px-5 text-[#2e1547]">
        <div className="pointer-events-none absolute -left-20 top-10 h-72 w-72 rounded-full bg-[#c084fc]/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-[#f472b6]/20 blur-3xl" />

        <div className="relative w-full max-w-md rounded-[32px] border border-[#ebe0f8] bg-white/90 p-8 text-center shadow-[0_20px_50px_rgba(126,34,206,0.08)] backdrop-blur-md">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f3f0f7] text-2xl text-[#8a76a3]">
            <span>☾</span>
          </div>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#e7e1ed] bg-[#f7f5f9] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#81758e]">
            <span className="h-2 w-2 rounded-full bg-[#9ca3af]" />
            Currently Offline
          </div>

          <h1 className="mt-5 text-xl font-bold tracking-tight text-[#30213f]">
            This AI representative is unavailable.
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#81758e]">
            This business has temporarily taken its AI representative offline.
            Please contact the business directly for assistance.
          </p>

          <div className="mt-7 border-t border-[#f1eaf7] pt-5 text-xs font-semibold text-[#a18eb8]">
            Powered by RepreZ
          </div>
        </div>
      </main>
    );
  }

  if (!agent && loading) {
    return (
      <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#f8f7fb] px-6 text-[#2e1547]">
        <div className="pointer-events-none absolute -left-20 top-10 h-72 w-72 rounded-full bg-[#c084fc]/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-[#f472b6]/25 blur-3xl" />

        <div className="relative flex flex-col items-center rounded-[32px] border-2 border-[#f1e5ff] bg-white/90 px-8 py-10 text-center shadow-[0_20px_50px_rgba(126,34,206,0.08)] backdrop-blur-md">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-2xl font-bold text-white shadow-md">
            <span className="animate-spin [animation-duration:4s]">✦</span>
          </div>

          <h1 className="mt-5 text-lg font-bold tracking-tight text-[#2e1547]">
            Connecting to Representative
          </h1>
          <p className="mt-1.5 text-sm text-[#6f5d87]">
            Preparing your verified business concierge...
          </p>

          <div className="mt-5 inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#7e22ce] [animation-delay:-0.3s]" />
            <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#ec4899] [animation-delay:-0.15s]" />
            <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-[#a855f7]" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-[#f8f7fb] text-[#2e1547]">
      <style jsx global>{`
        @keyframes messageIn {
          from {
            opacity: 0;
            transform: translateY(12px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes popHeart {
          0% {
            transform: scale(0.8);
          }
          50% {
            transform: scale(1.28);
          }
          100% {
            transform: scale(1);
          }
        }

        @keyframes shimmerGradient {
          0%,
          100% {
            background-position: 0% 50%;
          }
          50% {
            background-position: 100% 50%;
          }
        }

        .animate-message-in {
          animation: messageIn 0.34s cubic-bezier(0.22, 1, 0.36, 1) both;
        }

        .animate-pop-heart {
          animation: popHeart 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .animate-shimmer-btn {
          background-size: 200% 200%;
          animation: shimmerGradient 4s ease infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .animate-message-in,
          .animate-pop-heart,
          .animate-shimmer-btn {
            animation: none;
          }
        }
      `}</style>

      {/* Ambient Soft Glows */}
      <div className="pointer-events-none fixed -left-24 top-16 h-80 w-80 rounded-full bg-[#c084fc]/20 blur-3xl" />
      <div className="pointer-events-none fixed -right-24 bottom-16 h-96 w-96 rounded-full bg-[#f472b6]/20 blur-3xl" />

      {/* Sticky Top Glass Header with Prominent Book Appointment CTA */}
      <header className="sticky top-0 z-30 border-b border-[#ece0f9] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7e22ce] via-[#9333ea] to-[#ec4899] text-base font-bold text-white shadow-sm transition-transform duration-200 hover:scale-105">
              {businessInitial}
              <span
                className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white ${
                  error ? "bg-rose-500" : "bg-emerald-500"
                }`}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-[#2e1547] sm:text-lg">
                  {businessName}
                </h1>
                <span className="hidden rounded-full border border-[#e9d5ff] bg-[#faf5ff] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#7e22ce] sm:inline-block">
                  Official AI
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#6f5d87]">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      error ? "bg-rose-500" : "bg-emerald-500"
                    }`}
                  />
                  {loading
                    ? "Connecting..."
                    : error
                      ? "Connection interrupted"
                      : "Online · Instant Replies & Booking"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Primary Always-Visible Book Appointment Button */}
            <button
              type="button"
              onClick={openBookingModal}
              disabled={!sessionToken || loading}
              className="animate-shimmer-btn inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#7e22ce] via-[#db2777] to-[#9333ea] px-4 py-2.5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(126,34,206,0.25)] transition duration-150 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(219,39,119,0.3)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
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
                <rect x="3" y="4" width="18" height="18" rx="3" />
                <path d="M16 2v4M8 2v4M3 10h18" />
                <path d="M9 16l2 2 4-4" />
              </svg>
              <span>Book Appointment</span>
            </button>

            {typingMessageId && (
              <button
                type="button"
                onClick={skipTyping}
                className="hidden rounded-xl border border-[#f5c2e7] bg-[#fdf2f8] px-3 py-2 text-xs font-bold text-[#be185d] transition hover:bg-[#fce7f3] sm:inline-flex"
              >
                Skip
              </button>
            )}

            <button
              type="button"
              onClick={() => setAppointmentsOpen((previous) => !previous)}
              disabled={!sessionToken || loading}
              className="rounded-2xl border border-[#ead9ff] bg-[#faf7ff] px-3 py-2.5 text-xs font-bold text-[#6b21a8] transition hover:border-[#f472b6] hover:bg-[#fdf2f8] disabled:opacity-50"
            >
              <span className="hidden sm:inline">My Appointments</span>
              <span className="sm:hidden">My Bookings</span>
              {myAppointments.length > 0 && (
                <span className="ml-1.5 rounded-full bg-[#7e22ce] px-1.5 py-0.5 text-[10px] text-white">
                  {myAppointments.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={startRepresentative}
              disabled={loading || sending}
              title="Start a fresh conversation"
              className="group inline-flex items-center gap-1.5 rounded-2xl border border-[#ead9ff] bg-[#faf7ff] px-3 py-2.5 text-xs font-bold text-[#6b21a8] transition hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#be185d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-rotate-45"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              <span className="hidden md:inline">New Chat</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Chat Container */}
      <section className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 pb-6 pt-5 sm:px-6">
        {/* Highlighted Quick-Book Banner Card (Always Easy to Spot) */}
        <div className="mb-6 flex flex-col items-start justify-between gap-3.5 rounded-[24px] border border-[#e9d5ff] bg-gradient-to-r from-white via-[#fcf8ff] to-[#fdf2f8] px-5 py-4 shadow-[0_8px_28px_rgba(126,34,206,0.06)] sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f3e8ff] to-[#fce7f3] text-[#9333ea] ring-1 ring-[#e9d5ff]">
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="3" y="4" width="18" height="18" rx="3" />
                <path d="M16 2v4M8 2v4M3 10h18" />
                <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-bold text-[#2e1547]">
                Ready to visit {businessName}?
              </p>
              <p className="text-xs text-[#6f5d87]">
                Check live time slots and confirm your appointment in under 30
                seconds.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openBookingModal}
            disabled={!sessionToken || loading}
            className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#e9d5ff] bg-white px-4 py-2.5 text-xs font-bold text-[#7e22ce] shadow-2xs transition hover:border-[#ec4899] hover:bg-[#fdf2f8] hover:text-[#be185d] disabled:opacity-50 sm:w-auto"
          >
            <span>Schedule Now</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
        {appointmentsOpen && (
          <div className="mb-6 rounded-3xl border border-[#e9d5ff] bg-white p-5 shadow-[0_8px_28px_rgba(126,34,206,0.06)]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#2e1547]">
                  My Appointments
                </h2>
                <p className="mt-1 text-xs text-[#8e7ca6]">
                  Track your booking requests and appointment status.
                </p>
              </div>

              <button
                type="button"
                onClick={loadMyAppointments}
                disabled={appointmentsLoading}
                className="rounded-xl border border-[#e9d5ff] px-3 py-2 text-xs font-bold text-[#7e22ce] hover:bg-[#faf5ff] disabled:opacity-50"
              >
                {appointmentsLoading ? "Refreshing..." : "↻ Refresh"}
              </button>
            </div>

            {appointmentsError && (
              <p className="rounded-xl bg-[#fdf2f8] p-3 text-xs font-semibold text-[#be185d]">
                {appointmentsError}
              </p>
            )}

            {appointmentsLoading && myAppointments.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#8e7ca6]">
                Loading your appointments...
              </p>
            ) : myAppointments.length === 0 ? (
              <div className="rounded-2xl bg-[#fcfaff] px-4 py-8 text-center">
                <p className="text-sm font-bold text-[#2e1547]">
                  No appointments yet
                </p>
                <p className="mt-1 text-xs text-[#8e7ca6]">
                  Your bookings will appear here after you schedule an
                  appointment.
                </p>
                <button
                  type="button"
                  onClick={openBookingModal}
                  className="mt-4 rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#ec4899] px-4 py-2.5 text-xs font-bold text-white"
                >
                  Book an Appointment
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {myAppointments.map((appointment) => {
                  const status = appointment.status.toLowerCase();

                  const statusStyles: Record<string, string> = {
                    pending: "bg-amber-50 text-amber-700 border-amber-200",
                    confirmed:
                      "bg-emerald-50 text-emerald-700 border-emerald-200",
                    rejected: "bg-rose-50 text-rose-700 border-rose-200",
                    cancelled: "bg-rose-50 text-rose-700 border-rose-200",
                    completed: "bg-blue-50 text-blue-700 border-blue-200",
                  };

                  const statusMessages: Record<string, string> = {
                    pending: "Waiting for business approval",
                    confirmed: "Your appointment is confirmed",
                    rejected: "Your booking request was rejected",
                    cancelled: "This appointment was cancelled",
                    completed: "This appointment is completed",
                  };

                  return (
                    <div
                      key={appointment.id}
                      className="rounded-2xl border border-[#eee3f8] bg-[#fdfbff] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-[#2e1547]">
                            {appointment.service_name}
                          </p>
                          <p className="mt-1 text-xs text-[#6f5d87]">
                            {new Date(appointment.starts_at).toLocaleDateString(
                              "en-IN",
                              {
                                weekday: "short",
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                                timeZone: "Asia/Kolkata",
                              },
                            )}
                            {" · "}
                            {formatSlot(appointment.starts_at)}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-[#7e22ce]">
                            ₹{Number(appointment.price).toLocaleString("en-IN")}
                          </p>
                        </div>

                        <span
                          className={`rounded-full border px-3 py-1 text-[10px] font-bold capitalize ${
                            statusStyles[status] ??
                            "border-gray-200 bg-gray-50 text-gray-600"
                          }`}
                        >
                          {status}
                        </span>
                      </div>

                      <p className="mt-3 border-t border-[#eee3f8] pt-3 text-xs font-medium text-[#6f5d87]">
                        {statusMessages[status] ??
                          "Check with the business for your appointment status."}
                      </p>

                      <p className="mt-1 text-[10px] text-[#a18eb8]">
                        Booking Reference #{appointment.id}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
        {/* Message Feed */}
        <div className="flex-1 space-y-5 pb-4">
          {messages.map((message) => {
            const isUser = message.role === "user";
            const isCurrentlyTyping = message.id === typingMessageId;
            const visibleText = isCurrentlyTyping
              ? message.content.slice(0, typedCharCount)
              : message.content;

            return (
              <div
                key={message.id}
                className={`animate-message-in flex items-end gap-2.5 ${
                  isUser ? "justify-end" : "justify-start"
                }`}
              >
                {!isUser && (
                  <div className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-xs font-bold text-white shadow-2xs">
                    {businessInitial}
                  </div>
                )}

                <div
                  className={`group relative max-w-[84%] sm:max-w-[74%] ${
                    isUser ? "items-end" : "items-start"
                  } flex flex-col`}
                >
                  <div
                    className={`rounded-3xl px-4.5 py-3.5 text-sm leading-relaxed transition ${
                      isUser
                        ? "rounded-br-md bg-gradient-to-r from-[#7e22ce] via-[#9333ea] to-[#db2777] text-white shadow-[0_8px_22px_rgba(126,34,206,0.2)]"
                        : "rounded-bl-md border border-[#ebe0f8] bg-white text-[#2e1547] shadow-[0_6px_20px_rgba(46,21,71,0.04)] hover:border-[#dfc9fa]"
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">
                      {visibleText}
                      {isCurrentlyTyping && (
                        <span
                          aria-hidden="true"
                          className="ml-0.5 inline-block h-4 w-0.5 animate-pulse rounded-full bg-[#db2777] align-middle"
                        />
                      )}
                    </p>
                  </div>

                  <div
                    className={`mt-1.5 flex items-center gap-2.5 px-1 text-[11px] font-medium text-[#8e7ca6] ${
                      isUser ? "justify-end" : "justify-start"
                    }`}
                  >
                    <span>
                      {isUser ? "You" : businessName} · {message.timestamp}
                    </span>

                    {!isUser && !isCurrentlyTyping && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleLike(message.id)}
                          aria-label="Mark response as helpful"
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold transition ${
                            message.liked
                              ? "animate-pop-heart bg-[#fdf2f8] text-[#db2777]"
                              : "text-[#8e7ca6] opacity-75 hover:bg-[#faf5ff] hover:text-[#7e22ce] group-hover:opacity-100"
                          }`}
                        >
                          <span>♡</span>
                          <span>{message.liked ? "Helpful" : "Like"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(message.id, message.content)
                          }
                          className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#8e7ca6] opacity-75 transition hover:bg-[#faf5ff] hover:text-[#7e22ce] group-hover:opacity-100"
                        >
                          {copiedId === message.id ? "Copied ✓" : "Copy"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Interactive Suggested Starter Chips */}
          {showSuggestions && (
            <div className="animate-message-in pl-10 pt-1">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#8a76a3]">
                Common questions
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="group inline-flex items-center gap-1.5 rounded-2xl border border-[#e6d5fa] bg-white/95 px-3.5 py-2 text-xs font-semibold text-[#5b21b6] shadow-2xs transition duration-150 hover:-translate-y-0.5 hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#be185d] active:scale-[0.98]"
                  >
                    <span>{prompt}</span>
                    <span
                      aria-hidden="true"
                      className="text-[#ec4899] transition-transform duration-150 group-hover:translate-x-0.5"
                    >
                      →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Typing / Thinking Indicator */}
          {sending && (
            <div className="animate-message-in flex items-end gap-2.5">
              <div className="mb-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-xs font-bold text-white shadow-2xs">
                {businessInitial}
              </div>

              <div className="inline-flex items-center gap-2.5 rounded-3xl rounded-bl-md border border-[#ebe0f8] bg-white px-4 py-3 text-xs font-semibold text-[#6f5d87] shadow-2xs">
                <span
                  className="inline-flex items-center gap-1"
                  aria-hidden="true"
                >
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#7e22ce] [animation-delay:-0.3s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#ec4899] [animation-delay:-0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-[#a855f7]" />
                </span>
                <span>{businessName} is crafting an answer...</span>
              </div>
            </div>
          )}

          {/* Retry Banner on Error */}
          {error && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={startRepresentative}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#fbcfe8] bg-[#fdf2f8] px-4 py-2.5 text-xs font-bold text-[#be185d] shadow-2xs transition hover:bg-[#fce7f3]"
              >
                <span>↻ Retry Connection</span>
              </button>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Floating Scroll-to-Latest Pill */}
        {showScrollButton && (
          <div className="sticky bottom-24 z-20 flex justify-center">
            <button
              type="button"
              onClick={scrollToBottom}
              className="animate-message-in inline-flex items-center gap-1.5 rounded-full border border-[#e3d2f7] bg-white/95 px-3.5 py-1.5 text-xs font-bold text-[#6b21a8] shadow-md backdrop-blur-xs transition hover:-translate-y-0.5 hover:border-[#f472b6] hover:text-[#be185d]"
            >
              <span>Latest message</span>
              <span aria-hidden="true">↓</span>
            </button>
          </div>
        )}

        {/* Sticky Bottom Input Composer */}
        <div className="sticky bottom-3 z-20 mt-2">
          <div className="rounded-[26px] border-2 border-[#e9d8fd] bg-white/95 p-2 shadow-[0_14px_40px_rgba(88,28,135,0.09)] backdrop-blur-md transition duration-200 focus-within:border-[#ec4899] focus-within:ring-4 focus-within:ring-[#f472b6]/15">
            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={openBookingModal}
                disabled={!sessionToken || loading}
                title="Book an appointment"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#ead9ff] bg-[#faf5ff] text-[#7e22ce] transition hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#db2777] disabled:opacity-45"
                aria-label="Open appointment booking"
              >
                <svg
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="4" width="18" height="18" rx="3" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(event) => handleInputResize(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  agent
                    ? `Ask ${agent.business_name} anything...`
                    : "Ask anything..."
                }
                disabled={loading || sending || sessionId === null}
                className="max-h-36 min-h-[44px] flex-1 resize-none bg-transparent px-2.5 py-2.5 text-sm font-medium text-[#2e1547] outline-none placeholder:text-[#9c89b3] disabled:cursor-not-allowed disabled:opacity-60"
              />

              <button
                type="button"
                onClick={() => sendMessage()}
                disabled={
                  loading || sending || sessionId === null || !input.trim()
                }
                aria-label="Send message"
                className="animate-shimmer-btn flex h-11 shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7e22ce] via-[#db2777] to-[#9333ea] px-5 text-sm font-bold text-white shadow-sm transition duration-150 hover:-translate-y-0.5 hover:opacity-95 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0"
              >
                <span>Send</span>
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m22 2-7 20-4-9-9-4Z" />
                  <path d="M22 2 11 13" />
                </svg>
              </button>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-2 text-[11px] font-medium text-[#8e7ca6]">
            <span>
              Press Enter to send · Shift + Enter for new line
              {input.length > 0 && (
                <span className="ml-2 font-semibold text-[#7e22ce]">
                  ({input.length}/{MAX_CHARS})
                </span>
              )}
            </span>
            <Link
              href="/"
              className="font-semibold text-[#7e22ce] transition hover:text-[#db2777]"
            >
              Powered by RepreZ
            </Link>
          </div>
        </div>
      </section>

      {/* Clean, Spacious Appointment Booking Modal */}
      {bookingOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1e0d33]/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setBookingOpen(false)}
        >
          <div
            className="animate-message-in flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[32px] border border-[#e9d8fd] bg-white shadow-[0_24px_70px_rgba(30,13,51,0.3)] sm:rounded-[32px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#f3e8ff] bg-gradient-to-r from-[#fcfaff] to-[#fff7fb] px-6 py-5">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#fdf2f8] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#be185d]">
                  <span>📅</span>
                  <span>Instant Appointment</span>
                </div>
                <h2 className="mt-2 text-xl font-bold text-[#2e1547]">
                  Book with {businessName}
                </h2>
                <p className="mt-0.5 text-xs text-[#6f5d87]">
                  Pick your service, choose a convenient slot, and confirm.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setBookingOpen(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#ead9ff] bg-white text-sm font-bold text-[#6f5d87] transition hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#be185d]"
                aria-label="Close booking modal"
              >
                ✕
              </button>
            </div>

            {/* Step Progress Indicator */}
            {!bookingSuccess && (
              <div className="grid grid-cols-3 border-b border-[#f3e8ff] bg-[#fcfaff] px-6 py-3 text-xs font-bold">
                <div
                  className={`flex items-center gap-2 ${
                    currentStep >= 1 ? "text-[#7e22ce]" : "text-[#a18eb8]"
                  }`}
                >
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#7e22ce] text-[10px] text-white">
                    1
                  </span>
                  <span>Service</span>
                </div>

                <div
                  className={`flex items-center justify-center gap-2 ${
                    currentStep >= 2 ? "text-[#7e22ce]" : "text-[#a18eb8]"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${
                      currentStep >= 2
                        ? "bg-[#7e22ce] text-white"
                        : "bg-[#ede2fa] text-[#8a76a3]"
                    }`}
                  >
                    2
                  </span>
                  <span>Date &amp; Time</span>
                </div>

                <div
                  className={`flex items-center justify-end gap-2 ${
                    currentStep >= 3 ? "text-[#db2777]" : "text-[#a18eb8]"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${
                      currentStep >= 3
                        ? "bg-[#db2777] text-white"
                        : "bg-[#ede2fa] text-[#8a76a3]"
                    }`}
                  >
                    3
                  </span>
                  <span>Confirm</span>
                </div>
              </div>
            )}

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {bookingError && (
                <div className="mb-4 rounded-2xl border border-[#fbcfe8] bg-[#fdf2f8] px-4 py-3 text-xs font-semibold text-[#be185d]">
                  {bookingError}
                </div>
              )}

              {bookingSuccess ? (
                <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-2xl font-bold text-white shadow-sm">
                    ✓
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-[#2e1547]">
                    {bookingSuccess.status === "pending"
                      ? "Booking Request Submitted!"
                      : "Appointment Confirmed!"}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-[#6f5d87]">
                    {bookingSuccess.status === "pending"
                      ? "Your booking request has been sent to the business. Your appointment will be confirmed once the owner approves it."
                      : "Your appointment is confirmed. We look forward to seeing you!"}
                  </p>
                  <p className="mt-1 text-xs font-medium text-emerald-800">
                    Booking Reference #{bookingSuccess.id}
                  </p>

                  <div className="mx-auto mt-5 max-w-sm rounded-2xl border border-emerald-200 bg-white p-4 text-left text-xs shadow-2xs">
                    <div className="flex justify-between py-1.5">
                      <span className="text-[#7c6894]">Service</span>
                      <span className="font-bold text-[#2e1547]">
                        {bookingSuccess.serviceName}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[#f5eeff] py-1.5">
                      <span className="text-[#7c6894]">Date</span>
                      <span className="font-bold text-[#2e1547]">
                        {bookingSuccess.date}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[#f5eeff] py-1.5">
                      <span className="text-[#7c6894]">Time</span>
                      <span className="font-bold text-[#7e22ce]">
                        {bookingSuccess.time}
                      </span>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => {
                        const msg =
                          bookingSuccess.status === "pending"
                            ? `I submitted a booking request for ${bookingSuccess.serviceName} on ${bookingSuccess.date} at ${bookingSuccess.time} (Booking #${bookingSuccess.id}). It is awaiting owner approval.`
                            : `My appointment for ${bookingSuccess.serviceName} on ${bookingSuccess.date} at ${bookingSuccess.time} is confirmed (Booking #${bookingSuccess.id}).`;
                        setBookingOpen(false);
                        setBookingSuccess(null);
                        sendMessage(msg);
                      }}
                      className="rounded-2xl bg-gradient-to-r from-[#7e22ce] to-[#ec4899] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
                    >
                      Send Confirmation to Chat →
                    </button>
                    <button
                      type="button"
                      onClick={() => setBookingOpen(false)}
                      className="rounded-2xl border border-[#e7d6fa] bg-white px-5 py-3 text-xs font-bold text-[#6f5d87] transition hover:bg-[#faf5ff]"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : servicesLoading ? (
                <div className="py-12 text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#e9d5ff] border-t-[#7e22ce]" />
                  <p className="mt-3 text-xs font-semibold text-[#8e7ca6]">
                    Loading available services...
                  </p>
                </div>
              ) : services.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-bold text-[#2e1547]">
                    No services available online right now
                  </p>
                  <p className="mt-1 text-xs text-[#8e7ca6]">
                    Ask {businessName} in chat to check custom availability.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Step 1: Select Service */}
                  <div>
                    <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#7e22ce]">
                      1. Choose a service
                    </h3>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {services.map((service) => {
                        const isSelected =
                          selectedService === service.service_name;
                        return (
                          <button
                            key={service.service_name}
                            type="button"
                            onClick={() => {
                              setSelectedService(service.service_name);
                              setBookingSuccess(null);
                            }}
                            className={`rounded-2xl border p-3.5 text-left transition ${
                              isSelected
                                ? "border-[#9333ea] bg-[#faf5ff] ring-2 ring-[#a855f7]/20"
                                : "border-[#eee3f8] bg-white hover:border-[#d8b4fe]"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-bold text-[#2e1547]">
                                {service.service_name}
                              </span>
                              <span
                                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                                  isSelected
                                    ? "bg-gradient-to-r from-[#7e22ce] to-[#ec4899] text-white"
                                    : "border border-[#dfd0ef] text-transparent"
                                }`}
                              >
                                ✓
                              </span>
                            </div>

                            <div className="mt-2 flex items-center justify-between text-xs">
                              <span className="font-extrabold text-[#7e22ce]">
                                ₹{Number(service.price).toLocaleString("en-IN")}
                              </span>
                              <span className="rounded-full bg-[#f5eeff] px-2 py-0.5 text-[11px] font-semibold text-[#6f5d87]">
                                {service.duration_minutes} mins
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 2: Date & Slots */}
                  <div className="grid gap-6 md:grid-cols-2">
                    <div>
                      <div className="mb-2.5 flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-[#7e22ce]">
                          2. Pick a date
                        </h3>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setCalendarMonth(
                                new Date(
                                  calendarMonth.getFullYear(),
                                  calendarMonth.getMonth() - 1,
                                  1,
                                ),
                              )
                            }
                            disabled={
                              calendarMonth.getFullYear() ===
                                new Date().getFullYear() &&
                              calendarMonth.getMonth() === new Date().getMonth()
                            }
                            className="rounded-lg border border-[#eee3f8] px-2.5 py-1 text-xs font-bold text-[#7e22ce] transition hover:bg-[#faf5ff] disabled:opacity-30"
                          >
                            ‹
                          </button>

                          <span className="min-w-24 text-center text-xs font-bold text-[#2e1547]">
                            {calendarMonth.toLocaleDateString("en-IN", {
                              month: "short",
                              year: "numeric",
                            })}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              setCalendarMonth(
                                new Date(
                                  calendarMonth.getFullYear(),
                                  calendarMonth.getMonth() + 1,
                                  1,
                                ),
                              )
                            }
                            className="rounded-lg border border-[#eee3f8] px-2.5 py-1 text-xs font-bold text-[#7e22ce] transition hover:bg-[#faf5ff]"
                          >
                            ›
                          </button>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[#f1e5ff] bg-[#fcfaff] p-3">
                        <div className="grid grid-cols-7 gap-1 text-center">
                          {["S", "M", "T", "W", "T", "F", "S"].map(
                            (day, idx) => (
                              <div
                                key={`${day}-${idx}`}
                                className="py-1 text-[10px] font-bold text-[#a18eb8]"
                              >
                                {day}
                              </div>
                            ),
                          )}

                          {Array.from(
                            {
                              length: new Date(
                                calendarMonth.getFullYear(),
                                calendarMonth.getMonth(),
                                1,
                              ).getDay(),
                            },
                            (_, index) => (
                              <div key={`empty-${index}`} />
                            ),
                          )}

                          {Array.from(
                            {
                              length: new Date(
                                calendarMonth.getFullYear(),
                                calendarMonth.getMonth() + 1,
                                0,
                              ).getDate(),
                            },
                            (_, index) => {
                              const day = index + 1;
                              const date = new Date(
                                calendarMonth.getFullYear(),
                                calendarMonth.getMonth(),
                                day,
                              );
                              const dateString = getLocalDateString(date);
                              const isPast =
                                dateString < getLocalDateString(new Date());
                              const isSelected = selectedDate === dateString;

                              return (
                                <button
                                  key={dateString}
                                  type="button"
                                  disabled={isPast}
                                  onClick={() => {
                                    setSelectedDate(dateString);
                                    setBookingSuccess(null);
                                  }}
                                  className={`h-8 rounded-lg text-xs font-bold transition ${
                                    isSelected
                                      ? "bg-gradient-to-r from-[#7e22ce] to-[#ec4899] text-white shadow-2xs"
                                      : isPast
                                        ? "cursor-not-allowed text-[#d3c7e3]"
                                        : "text-[#2e1547] hover:bg-[#f3e8ff]"
                                  }`}
                                >
                                  {day}
                                </button>
                              );
                            },
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Available Time Slots */}
                    <div>
                      <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#7e22ce]">
                        3. Select a time ({formatReadableDate(selectedDate)})
                      </h3>

                      {availabilityLoading ? (
                        <div className="rounded-2xl border border-[#f1e5ff] bg-[#fcfaff] p-4 text-xs font-medium text-[#8e7ca6]">
                          Checking available slots...
                        </div>
                      ) : availability &&
                        availability.available_slots.length > 0 ? (
                        <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto pr-1">
                          {availability.available_slots.map((slot) => {
                            const active = selectedSlot === slot;
                            return (
                              <button
                                key={slot}
                                type="button"
                                onClick={() => setSelectedSlot(slot)}
                                className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                                  active
                                    ? "border-[#db2777] bg-gradient-to-r from-[#7e22ce] to-[#db2777] text-white shadow-2xs"
                                    : "border-[#e7d6fa] bg-white text-[#4c2a70] hover:border-[#f472b6] hover:bg-[#fdf2f8]"
                                }`}
                              >
                                {formatSlot(slot)}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-[#f1e5ff] bg-[#fcfaff] p-4 text-xs text-[#8e7ca6]">
                          No open slots on {formatReadableDate(selectedDate)}.
                          Try selecting another date.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Step 4: Customer Contact Details */}
                  <div className="rounded-2xl border border-[#f1e5ff] bg-[#fcfaff] p-4">
                    <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#7e22ce]">
                      4. Your contact details
                    </h3>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="customer-name"
                          className="mb-1 block text-[11px] font-semibold text-[#6f5d87]"
                        >
                          Full name
                        </label>
                        <input
                          id="customer-name"
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Enter your full name"
                          className="w-full rounded-xl border border-[#e7d6fa] bg-white px-3.5 py-2.5 text-xs font-medium text-[#2e1547] outline-none transition focus:border-[#ec4899]"
                        />
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between text-[11px] font-semibold">
                          <label
                            htmlFor="customer-phone"
                            className="text-[#6f5d87]"
                          >
                            Mobile number
                          </label>
                          <span
                            className={
                              customerPhone.length === 0
                                ? "text-[#a18eb8]"
                                : isPhoneValid
                                  ? "text-emerald-600"
                                  : "text-[#be185d]"
                            }
                          >
                            {cleanedPhonePreview.length}/10 digits
                          </span>
                        </div>

                        <div className="flex items-center overflow-hidden rounded-xl border border-[#e7d6fa] bg-white transition focus-within:border-[#ec4899]">
                          <span className="border-r border-[#ece0f9] bg-[#f8f4fc] px-3 py-2.5 text-xs font-bold text-[#6f5d87]">
                            +91
                          </span>
                          <input
                            id="customer-phone"
                            type="tel"
                            inputMode="numeric"
                            maxLength={14}
                            value={customerPhone}
                            onChange={(e) => {
                              setCustomerPhone(e.target.value);
                              if (bookingError) setBookingError("");
                            }}
                            placeholder="9876543210"
                            className="w-full bg-transparent px-3 py-2.5 text-xs font-medium text-[#2e1547] outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Sticky Footer CTA */}
            {!bookingSuccess && services.length > 0 && (
              <div className="flex items-center justify-between gap-3 border-t border-[#f3e8ff] bg-white px-6 py-4">
                <div className="min-w-0 text-xs">
                  {selectedSlot ? (
                    <p className="truncate font-bold text-[#2e1547]">
                      {selectedService} ·{" "}
                      <span className="text-[#7e22ce]">
                        {formatReadableDate(selectedDate)},{" "}
                        {formatSlot(selectedSlot)}
                      </span>
                    </p>
                  ) : (
                    <p className="text-[#8e7ca6]">
                      Select a time slot to continue
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={bookingSubmitting || !selectedSlot}
                  onClick={confirmAppointment}
                  className="shrink-0 rounded-2xl bg-gradient-to-r from-[#7e22ce] via-[#9333ea] to-[#ec4899] px-6 py-3 text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {bookingSubmitting
                    ? "Confirming..."
                    : "Confirm Appointment ✓"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
