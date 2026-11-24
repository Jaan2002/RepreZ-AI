"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAgent } from "../layout";
const API_URL = process.env.NEXT_PUBLIC_API_URL;

type Agent = {
  id: number;
  business_name: string;
  status: string;
  created_at: string;
};

type Message = {
  id: string;
  role: "assistant" | "user";
  content: string;
};

type OnboardingResponse = {
  reply?: string;
  detail?: string;
};

type OnboardingMessagesResponse = {
  messages: {
    id: number;
    role: "assistant" | "user";
    content: string;
  }[];
};

const CUTE_PROMPTS = [
  {
    emoji: "🌸",
    label: "Introduce my business",
    text: "Here is a quick intro to my business: ",
  },
  {
    emoji: "🍬",
    label: "Services & pricing",
    text: "Here are the main services and pricing we offer: ",
  },
  {
    emoji: "⏰",
    label: "Hours & location",
    text: "Our working hours and location are: ",
  },
  {
    emoji: "✨",
    label: "Friendly personality",
    text: "I want you to sound warm, helpful, and friendly like this: ",
  },
];

export default function TrainAgentPage() {
  const params = useParams();
  const router = useRouter();
  const { updateAgentStatus } = useAgent();

  const agentId = params.agentId as string;

  const [agent, setAgent] = useState<Agent | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [vibe, setVibe] = useState<"Sweet & Warm" | "Crisp & Pro" | "Playful">(
    "Sweet & Warm",
  );

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const [publishing, setPublishing] = useState(false);
  const [publicLink, setPublicLink] = useState("");
  const [publishError, setPublishError] = useState("");

  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [copied, setCopied] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!agentId) return;

    async function loadAgent() {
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

        const authHeaders = {
          Authorization: `Bearer ${session.access_token}`,
        };

        if (!API_URL) {
          throw new Error(
            "The frontend API URL is not configured. Please check your .env.local file.",
          );
        }

        const response = await fetch(`${API_URL}/agents/${agentId}/`, {
          headers: authHeaders,
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(
            typeof data?.detail === "string"
              ? data.detail
              : "Unable to load your AI Representative.",
          );
        }

        setAgent(data);
        if (data.status === "published") {
          setPublicLink(`${window.location.origin}/representative/${data.id}`);
        }

        const messagesResponse = await fetch(
          `${API_URL}/agents/${agentId}/onboarding/messages`,
          {
            headers: authHeaders,
          },
        );

        const messagesData: OnboardingMessagesResponse | null =
          await messagesResponse.json().catch(() => null);

        if (!messagesResponse.ok) {
          throw new Error("Unable to load training conversation.");
        }

        if (messagesData?.messages?.length) {
          setMessages(
            messagesData.messages.map((message) => ({
              id: String(message.id),
              role: message.role,
              content: message.content,
            })),
          );
        } else {
          setMessages([
            {
              id: "welcome",
              role: "assistant",
              content: `Hi there! 💜 I'm your AI buddy for ${data.business_name}.

Tell me a little bit about what you do, your services, or how you like to talk to customers—I'm all ears and taking notes!`,
            },
          ]);
        }
      } catch (err) {
        console.error("Load agent error:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your AI Representative.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadAgent();
  }, [agentId, router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, sending]);

  useEffect(() => {
    if (!sending && agent && !loading) {
      inputRef.current?.focus();
    }
  }, [sending, agent, loading]);

  async function handlePublish() {
    if (!agent || publishing) return;

    if (!API_URL) {
      setPublishError("The frontend API URL is not configured.");
      return;
    }

    try {
      setPublishing(true);
      setPublishError("");

      const supabase = createClient();

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/agents/${agent.id}/publish`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.detail || "Unable to publish your AI Representative.",
        );
      }

      setAgent((current) =>
        current ? { ...current, status: "published" } : current,
      );
      updateAgentStatus("published");
      setPublicLink(`${window.location.origin}/representative/${agent.id}`);
      setShowPublishConfirm(false);
      setCopied(false);
    } catch (err) {
      setPublishError(
        err instanceof Error
          ? err.message
          : "Something went wrong while publishing.",
      );
    } finally {
      setPublishing(false);
    }
  }

  async function handleCopyLink() {
    if (!publicLink) return;

    try {
      await navigator.clipboard.writeText(publicLink);
      setPublishError("");
      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch {
      setPublishError("Unable to copy the link. Please copy it manually.");
      setCopied(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedMessage = input.trim();
    if (!trimmedMessage || sending || !agentId) return;

    if (!API_URL) {
      setError(
        "The frontend API URL is not configured. Please check your .env.local file.",
      );
      return;
    }

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmedMessage,
    };

    setMessages((current) => [...current, userMessage]);
    setInput("");
    setSending(true);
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

      const response = await fetch(
        `${API_URL}/agents/${agentId}/onboarding/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            message: trimmedMessage,
          }),
        },
      );

      const data: OnboardingResponse | null = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.reply ||
            data?.detail ||
            "The AI Representative could not process your message.",
        );
      }

      if (!data?.reply) {
        throw new Error("The AI Representative returned an empty response.");
      }

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.reply,
      };

      setMessages((current) => [...current, assistantMessage]);
    } catch (err) {
      console.error("Training chat error:", err);
      setError(
        err instanceof TypeError
          ? "Could not connect to RepreZ. Make sure the backend is running."
          : err instanceof Error
            ? err.message
            : "Something went wrong while talking to your AI Representative.",
      );
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) return;

    event.preventDefault();

    if (!sending && input.trim()) {
      event.currentTarget.form?.requestSubmit();
    }
  }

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
            Waking up your AI buddy...
          </p>
        </div>
      </div>
    );
  }

  if (error && !agent) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-[#f8f7fb] px-5">
        <div className="w-full max-w-md rounded-3xl border border-[#f5dce9] bg-white p-8 text-center shadow-md">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fce7f3] text-2xl text-[#be185d]">
            !
          </div>
          <h1 className="mt-5 text-xl font-semibold text-[#241636]">
            Couldn&apos;t open chat
          </h1>
          <p className="mt-2.5 text-sm leading-6 text-[#be185d]">{error}</p>
          <button
            type="button"
            onClick={() => router.push(`/dashboard/${agentId}`)}
            className="mt-6 rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#db2777] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-95"
          >
            Back to Workspace
          </button>
        </div>
      </div>
    );
  }

  if (!agent) return null;

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 text-[#241636] sm:px-6 lg:px-8">
      {/* Top Cute Banner */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-3xl border border-[#eadff7] bg-gradient-to-r from-[#faf5ff] via-white to-[#fdf2f8] p-5 shadow-2xs sm:flex-row sm:items-center sm:px-7">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-xl text-white shadow-sm">
            ✦
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#f5efff] px-2.5 py-0.5 text-[11px] font-semibold text-[#7e22ce]">
              <span>Interactive Chat</span>
              <span>·</span>
              <span className="text-[#be185d]">{agent.business_name}</span>
            </div>
            <h2 className="mt-1 text-lg font-bold tracking-tight text-[#241636] sm:text-xl">
              Teach your AI how to shine
            </h2>
          </div>
        </div>

        {/* Vibe Switcher */}
        {/* Publishing + Vibe Controls */}
        <div className="flex flex-col items-start gap-3 sm:items-end">
          {/* Publish / Share */}
          {publicLink ? (
            <div className="w-full rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4] p-3 sm:w-[320px]">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-xs font-bold text-green-800">
                  Representative is live
                </span>
              </div>

              <div className="mt-2 flex items-center gap-2">
                <input
                  readOnly
                  value={publicLink}
                  aria-label="Public representative link"
                  className="min-w-0 flex-1 rounded-lg border border-green-200 bg-white px-2.5 py-2 text-xs text-gray-700 outline-none"
                />

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-white transition ${
                    copied ? "bg-gray-600" : "bg-green-700 hover:bg-green-800"
                  }`}
                >
                  {copied ? "Copied! ✓" : "Copy link"}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowPublishConfirm(true)}
              disabled={publishing}
              className="rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#db2777] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {publishing ? "Publishing..." : "Publish Representative"}
            </button>
          )}

          {publishError && (
            <p role="alert" className="max-w-[320px] text-xs text-red-600">
              {publishError}
            </p>
          )}

          {/* Existing Vibe Switcher */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#ece4f7] bg-[#f8f7fb] p-1.5">
            {(["Sweet & Warm", "Crisp & Pro", "Playful"] as const).map(
              (item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setVibe(item)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    vibe === item
                      ? "bg-gradient-to-r from-[#7e22ce] to-[#db2777] text-white shadow-xs"
                      : "text-[#6b5f7d] hover:bg-white hover:text-[#241636]"
                  }`}
                >
                  {item}
                </button>
              ),
            )}
          </div>
        </div>
      </div>

      {/* Main Chat + Cute Side Helper */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* CHAT WINDOW */}
        <section className="flex h-[min(740px,calc(100vh-210px))] min-h-[560px] flex-col overflow-hidden rounded-3xl border border-[#e9e1f6] bg-white shadow-[0_12px_40px_rgba(88,28,135,0.06)]">
          {/* Chat Top Bar */}
          <div className="flex items-center justify-between border-b border-[#f1ecf9] bg-gradient-to-r from-[#fcfaff] to-[#fffafd] px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#9333ea] to-[#ec4899] text-lg font-bold text-white shadow-xs">
                ♡
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#ec4899]" />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-[#241636]">
                    {agent.business_name} AI
                  </h3>
                  <span className="rounded-full bg-[#fdf2f8] px-2 py-0.5 text-[10px] font-semibold text-[#be185d]">
                    {vibe}
                  </span>
                </div>
                <p className="text-xs text-[#7d7091]">
                  {sending
                    ? "Typing a thoughtful reply..."
                    : "Online · Listening & learning"}
                </p>
              </div>
            </div>

            <span className="hidden rounded-full border border-[#e9d5ff] bg-[#faf5ff] px-3 py-1 text-[11px] font-semibold text-[#7e22ce] sm:inline-flex">
              {messages.length} {messages.length === 1 ? "message" : "messages"}
            </span>
          </div>

          {/* Messages Area */}
          <div
            className="min-h-0 flex-1 overflow-y-auto bg-gradient-to-b from-[#faf8fe] to-[#fff9fc] px-4 py-6 sm:px-6"
            aria-live="polite"
            aria-label="Training conversation"
          >
            <div className="mx-auto max-w-3xl space-y-5">
              <div className="text-center">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#efe7fa] bg-white px-3.5 py-1 text-[11px] font-medium text-[#847699] shadow-2xs">
                  <span>✿</span>
                  <span>Training Chat Session</span>
                </span>
              </div>

              {messages.map((message) => {
                const isUser = message.role === "user";

                return (
                  <div
                    key={message.id}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`flex max-w-[88%] items-end gap-2.5 sm:max-w-[78%] ${
                        isUser ? "flex-row-reverse" : ""
                      }`}
                    >
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-2xs ${
                          isUser
                            ? "bg-[#f5d0fe] text-[#581c87]"
                            : "bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-white"
                        }`}
                      >
                        {isUser ? "You" : "♡"}
                      </div>

                      <div
                        className={`rounded-3xl px-4 py-3 text-[13.5px] leading-relaxed sm:px-5 sm:py-3.5 ${
                          isUser
                            ? "rounded-br-md bg-gradient-to-r from-[#7e22ce] to-[#be185d] text-white shadow-sm"
                            : "rounded-bl-md border border-[#ede4f7] bg-white text-[#332347] shadow-[0_4px_16px_rgba(126,34,206,0.05)]"
                        }`}
                      >
                        <p className="whitespace-pre-line break-words">
                          {message.content}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Cute Typing Bubble */}
              {sending && (
                <div className="flex justify-start">
                  <div className="flex items-end gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-xs text-white">
                      ♡
                    </div>
                    <div className="rounded-3xl rounded-bl-md border border-[#ede4f7] bg-white px-5 py-3.5 shadow-2xs">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 animate-bounce rounded-full bg-[#a855f7] [animation-delay:-0.3s]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-[#ec4899] [animation-delay:-0.15s]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-[#a855f7]" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <div
              role="alert"
              className="mx-4 mb-2 flex items-center justify-between gap-3 rounded-2xl border border-[#fbcfe8] bg-[#fdf2f8] px-4 py-2.5 text-xs font-medium text-[#be185d] sm:mx-6"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => setError("")}
                className="rounded-lg px-2 py-0.5 font-bold hover:bg-[#fce7f3]"
                aria-label="Dismiss error"
              >
                ×
              </button>
            </div>
          )}

          {/* Quick Starter Chips */}
          <div className="border-t border-[#f3eef9] bg-[#fcfaff] px-4 py-2.5 sm:px-6">
            <div className="mx-auto flex max-w-3xl gap-2 overflow-x-auto pb-0.5">
              {CUTE_PROMPTS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  disabled={sending}
                  onClick={() => {
                    setInput(chip.text);
                    inputRef.current?.focus();
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#e9dcf8] bg-white px-3 py-1 text-[11px] font-semibold text-[#581c87] transition hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#be185d] disabled:opacity-40"
                >
                  <span>{chip.emoji}</span>
                  <span>{chip.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Message Input Composer */}
          <div className="border-t border-[#efe9f7] bg-white p-3.5 sm:px-6 sm:py-4">
            <form
              onSubmit={handleSubmit}
              className="mx-auto flex max-w-3xl items-end gap-2.5 rounded-2xl border border-[#e4d7f5] bg-[#faf8fd] p-2 transition focus-within:border-[#c084fc] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#e879f9]/15"
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={(event) => {
                  setInput(event.target.value);
                  if (error) setError("");
                }}
                onKeyDown={handleKeyDown}
                placeholder="Write a message to teach your AI..."
                rows={1}
                maxLength={5000}
                disabled={sending}
                aria-label="Your message"
                className="max-h-32 min-h-[44px] flex-1 resize-none bg-transparent px-3 py-2.5 text-sm text-[#241636] outline-none placeholder:text-[#9c8eb0] disabled:cursor-not-allowed"
              />

              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#db2777] text-lg font-semibold text-white shadow-xs transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-35"
                aria-label="Send message"
              >
                {sending ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />
                ) : (
                  "➤"
                )}
              </button>
            </form>

            <div className="mx-auto mt-2 flex max-w-3xl items-center justify-between px-1 text-[11px] text-[#9688ab]">
              <span>Enter to send · Shift + Enter for new line</span>
              <span>{input.length}/5000</span>
            </div>
          </div>
        </section>

        {/* CUTE SIDEBAR HELPER */}
        <aside className="space-y-4">
          <div className="rounded-3xl border border-[#e9e1f6] bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fdf2f8] text-base text-[#db2777]">
                🎀
              </span>
              <h3 className="text-sm font-bold text-[#241636]">
                Little Cheatsheet
              </h3>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-[#6b5f7d]">
              Chat naturally like you&apos;re showing a friendly new teammate
              around your shop or studio.
            </p>

            <ul className="mt-4 space-y-2.5 text-xs text-[#4a3b5c]">
              <li className="flex items-start gap-2 rounded-2xl bg-[#faf8fd] p-3">
                <span className="text-[#9333ea]">✦</span>
                <span>Share what makes your business special</span>
              </li>
              <li className="flex items-start gap-2 rounded-2xl bg-[#fff8fc] p-3">
                <span className="text-[#ec4899]">✦</span>
                <span>Mention common customer questions &amp; answers</span>
              </li>
              <li className="flex items-start gap-2 rounded-2xl bg-[#faf8fd] p-3">
                <span className="text-[#9333ea]">✦</span>
                <span>Let it know what not to promise</span>
              </li>
            </ul>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-[#3b1566] to-[#831843] p-5 text-white shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#f5d0fe]">
              Selected Vibe
            </p>
            <p className="mt-1 text-lg font-bold">{vibe}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#f3e8ff]">
              Tip: Mention this style in chat if you want your AI&apos;s replies
              to match it closely.
            </p>
          </div>
        </aside>
      </div>

      {/* Publish Confirmation Dialog */}
      {showPublishConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#241636]/50 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="publish-dialog-title"
            className="w-full max-w-md rounded-3xl border border-[#eadff7] bg-white p-6 shadow-2xl"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f3e8ff] text-xl text-[#7e22ce]">
              ✨
            </div>

            <h2
              id="publish-dialog-title"
              className="mt-5 text-xl font-bold text-[#241636]"
            >
              Publish your AI Representative?
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#6b5f7d]">
              Your AI Representative will become publicly accessible. Anyone
              with its link will be able to chat with it without logging in.
            </p>

            <div className="mt-5 rounded-2xl border border-[#e9d5ff] bg-[#faf5ff] p-4">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-green-500" />
                <span className="text-sm font-semibold text-[#581c87]">
                  Public access will be enabled
                </span>
              </div>

              <p className="mt-2 text-xs leading-5 text-[#7d7091]">
                You can continue training your AI after publishing. Your public
                representative will use the same link.
              </p>
            </div>

            {publishError && (
              <p role="alert" className="mt-4 text-xs text-red-600">
                {publishError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowPublishConfirm(false);
                  setPublishError("");
                }}
                disabled={publishing}
                className="rounded-xl border border-[#e9e1f6] px-4 py-2.5 text-sm font-semibold text-[#6b5f7d] transition hover:bg-[#faf8fd] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handlePublish}
                disabled={publishing}
                className="rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#db2777] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {publishing ? "Publishing..." : "Confirm & Publish"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
