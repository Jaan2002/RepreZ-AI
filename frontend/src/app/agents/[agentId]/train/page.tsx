
"use client";

import {
  FormEvent,
  KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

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

export default function TrainAgentPage() {
  const params = useParams();
  const router = useRouter();

  const agentId = params.agentId as string;

  const [agent, setAgent] = useState<Agent | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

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
              content: `Hi! I'm your AI Representative for ${data.business_name}. 👋

Let's teach me about your business.

Tell me anything you'd like me to know to get started. I'll ask follow-up questions one at a time and remember what you tell me.`,
            },
          ]);
        }
      } catch (error) {
        console.error("Load agent error:", error);

        setError(
          error instanceof Error
            ? error.message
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
    } catch (error) {
      console.error("Training chat error:", error);

      setError(
        error instanceof TypeError
          ? "Could not connect to RepreZ. Make sure the backend is running."
          : error instanceof Error
            ? error.message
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

  // LOADING STATE
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f5ef]">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#20382b] text-xl font-bold text-white">
            R
          </div>

          <div className="mt-5 flex justify-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#78947b]" />
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#78947b] [animation-delay:150ms]" />
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#78947b] [animation-delay:300ms]" />
          </div>

          <p className="mt-4 text-sm text-[#647166]">
            Preparing your AI workspace...
          </p>
        </div>
      </main>
    );
  }

  // ERROR STATE
  if (error && !agent) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f5ef] px-5">
        <div className="w-full max-w-md rounded-3xl border border-[#e5e7df] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-2xl text-red-600">
            !
          </div>

          <h1 className="mt-5 text-xl font-semibold text-[#20382b]">
            Unable to open training
          </h1>

          <p className="mt-3 text-sm leading-6 text-red-600">{error}</p>

          <button
            type="button"
            onClick={() => router.back()}
            className="mt-6 rounded-xl bg-[#20382b] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#2d4937]"
          >
            Go back
          </button>
        </div>
      </main>
    );
  }

  if (!agent) return null;

  return (
    <main className="min-h-screen bg-[#f5f5ef] text-[#20382b]">
      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-[#e7e9df] bg-[#fbfbf7]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[72px] max-w-[1600px] items-center justify-between px-5 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push(`/dashboard/${agentId}`)}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#20382b] text-base font-bold text-white"
              aria-label="Go to business dashboard"
            >
              R
            </button>

            <div>
              <p className="text-lg font-bold tracking-tight text-[#20382b]">
                RepreZ<span className="text-[#8ba58b]">.</span>
              </p>
              <p className="hidden text-[10px] text-[#899389] sm:block">
                BUSINESS WORKSPACE
              </p>
            </div>
          </div>

          <div className="hidden items-center gap-2 rounded-full border border-[#e3e8df] bg-white px-4 py-2 md:flex">
            <span className="h-2 w-2 rounded-full bg-[#8ba58b]" />
            <span className="text-xs font-medium text-[#617064]">
              AI training workspace
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="max-w-[180px] truncate text-sm font-semibold text-[#20382b]">
                {agent.business_name}
              </p>
              <p className="text-[11px] text-[#8a9489]">Business owner</p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#dfe8dc] text-sm font-bold text-[#36533d]">
              {agent.business_name.charAt(0).toUpperCase()}
            </div>

            <button
              type="button"
              onClick={() => router.push(`/knowledge/${agentId}`)}
              className="hidden rounded-xl border border-[#dfe5dc] bg-white px-4 py-2.5 text-xs font-semibold text-[#405746] transition hover:bg-[#f1f4ed] sm:block"
            >
              Knowledge base
            </button>

            <button
              type="button"
              onClick={() => router.push(`/dashboard/${agentId}`)}
              disabled={sending}
              className="rounded-xl px-3 py-2.5 text-xs font-semibold text-[#758174] transition hover:bg-[#edf0e9] hover:text-[#20382b] disabled:opacity-40"
            >
              Exit
            </button>
          </div>
        </div>
      </header>

      {/* PAGE CONTENT */}
      <div className="mx-auto max-w-[1600px] px-4 py-7 sm:px-6 lg:px-8">
        {/* PAGE INTRO */}
        <div className="mb-7">
          <div className="mb-3 flex items-center gap-2 text-xs text-[#8b9589]">
            <button
              onClick={() => router.push(`/dashboard/${agentId}`)}
              className="transition hover:text-[#20382b]"
            >
              {agent.business_name}
            </button>

            <span>/</span>

            <span className="font-semibold text-[#42634a]">AI training</span>
          </div>

          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#dce6d9] bg-[#edf3e9] px-3 py-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#6c926e]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#527456]">
                  Representative setup
                </span>
              </div>

              <h1 className="text-2xl font-semibold tracking-tight text-[#20382b] sm:text-3xl">
                Let's teach your AI about your business.
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#7c887b]">
                Share your business details, services, policies, and
                personality. Your AI will use this information to understand
                how to assist your customers.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start rounded-xl border border-[#e3e8df] bg-white px-3.5 py-2.5 md:self-auto">
              <span className="h-2 w-2 rounded-full bg-[#8ba58b]" />
              <span className="text-xs font-semibold text-[#526653]">
                Training session
              </span>
            </div>
          </div>
        </div>

        {/* MAIN WORKSPACE */}
        <div className="grid items-start gap-5 xl:grid-cols-[220px_minmax(0,1fr)_250px]">
          {/* LEFT PANEL */}
          <aside className="hidden xl:block">
            <div className="sticky top-[94px] space-y-4">
              <div className="rounded-2xl border border-[#e4e8df] bg-white p-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9aa398]">
                  Setup journey
                </p>

                <div className="mt-5 space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e7efe3] text-sm font-bold text-[#527456]">
                      ✓
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-[#344c39]">
                        Business profile
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#9aa398]">
                        Created
                      </p>
                    </div>
                  </div>

                  <div className="ml-[15px] h-5 border-l border-dashed border-[#cbd7c7]" />

                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#20382b] text-xs font-bold text-white shadow-md shadow-[#20382b]/15">
                      02
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-[#20382b]">
                        Train your AI
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#719174]">
                        Current step
                      </p>
                    </div>
                  </div>

                  <div className="ml-[15px] h-5 border-l border-dashed border-[#cbd7c7]" />

                  <div className="flex items-center gap-3 opacity-50">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#dce2d8] text-xs font-semibold text-[#738073]">
                      03
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-[#526153]">
                        Review & launch
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#9aa398]">
                        Coming next
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl bg-[#20382b] p-5 text-white">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-lg">
                  ✦
                </div>

                <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#a9b9a8]">
                  Your workspace
                </p>

                <p className="mt-2 break-words text-sm font-semibold">
                  {agent.business_name}
                </p>

                <div className="my-4 h-px bg-white/10" />

                <p className="text-[11px] leading-5 text-[#bdcbbd]">
                  Your AI's business knowledge starts with the information
                  you share in this conversation.
                </p>
              </div>

              <button
                type="button"
                onClick={() => router.push(`/knowledge/${agentId}`)}
                className="flex w-full items-center justify-between rounded-2xl border border-[#e4e8df] bg-white px-4 py-3.5 text-left transition hover:border-[#c7d6c3] hover:bg-[#fbfcf9]"
              >
                <div>
                  <p className="text-xs font-semibold text-[#344c39]">
                    Knowledge base
                  </p>
                  <p className="mt-1 text-[10px] text-[#929d90]">
                    Review saved information
                  </p>
                </div>

                <span className="text-lg text-[#829580]">→</span>
              </button>
            </div>
          </aside>

          {/* CHAT PANEL */}
          <section className="flex h-[min(760px,calc(100vh-145px))] min-h-[590px] min-w-0 flex-col overflow-hidden rounded-2xl border border-[#e4e8df] bg-white shadow-[0_12px_45px_rgba(32,56,43,0.06)]">
            {/* CHAT HEADER */}
            <div className="flex items-center justify-between border-b border-[#edf0e9] px-4 py-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#20382b] text-lg text-white">
                  ✦
                  <span className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full border-2 border-white bg-[#86a986]" />
                </div>

                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-[#20382b]">
                    Your AI Representative
                  </h2>

                  <p className="mt-0.5 text-[11px] text-[#899488]">
                    {sending
                      ? "Thinking..."
                      : "Ready to learn about your business"}
                  </p>
                </div>
              </div>

              <div className="hidden items-center gap-2 rounded-full bg-[#edf3e9] px-3 py-1.5 sm:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-[#789878]" />
                <span className="text-[10px] font-bold tracking-wide text-[#557456]">
                  TRAINING
                </span>
              </div>
            </div>

            {/* CONVERSATION */}
            <div
              className="min-h-0 flex-1 overflow-y-auto bg-[#fafbf8] px-4 py-6 sm:px-6 sm:py-8"
              aria-live="polite"
              aria-label="Training conversation"
            >
              <div className="mx-auto max-w-3xl space-y-6">
                <div className="mb-7 text-center">
                  <span className="inline-flex rounded-full border border-[#e6eae1] bg-white px-3 py-1.5 text-[10px] font-medium text-[#929d90]">
                    Conversation started
                  </span>
                </div>

                {messages.map((message) => {
                  const isUser = message.role === "user";

                  return (
                    <div
                      key={message.id}
                      className={`flex ${
                        isUser ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div
                        className={`flex max-w-[90%] gap-2.5 sm:max-w-[82%] sm:gap-3 ${
                          isUser ? "flex-row-reverse" : ""
                        }`}
                      >
                        <div
                          className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[10px] font-bold ${
                            isUser
                              ? "bg-[#dfe8dc] text-[#36533d]"
                              : "bg-[#20382b] text-white"
                          }`}
                        >
                          {isUser ? "YOU" : "✦"}
                        </div>

                        <div
                          className={`rounded-2xl px-4 py-3.5 text-[13px] leading-6 sm:px-5 ${
                            isUser
                              ? "rounded-tr-md bg-[#20382b] text-white"
                              : "rounded-tl-md border border-[#e9ede6] bg-white text-[#526153] shadow-[0_3px_12px_rgba(32,56,43,0.03)]"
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

                {sending && (
                  <div className="flex justify-start">
                    <div className="flex gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#20382b] text-xs text-white">
                        ✦
                      </div>

                      <div className="rounded-2xl rounded-tl-md border border-[#e9ede6] bg-white px-5 py-4">
                        <div className="flex gap-1.5">
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#91a28d] [animation-delay:-0.3s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#91a28d] [animation-delay:-0.15s]" />
                          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#91a28d]" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* ERROR MESSAGE */}
            {error && (
              <div
                role="alert"
                className="mx-4 mb-3 flex items-start justify-between gap-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs text-red-700 sm:mx-6"
              >
                <span>{error}</span>

                <button
                  type="button"
                  onClick={() => setError("")}
                  className="shrink-0 font-bold"
                  aria-label="Dismiss error"
                >
                  ×
                </button>
              </div>
            )}

            {/* MESSAGE COMPOSER */}
            <div className="border-t border-[#e9ede6] bg-white p-3 sm:p-5">
              <form
                onSubmit={handleSubmit}
                className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-[#dfe6dc] bg-[#f8faf6] p-2 transition focus-within:border-[#91a88e] focus-within:bg-white focus-within:ring-4 focus-within:ring-[#8ba58b]/10"
              >
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(event) => {
                    setInput(event.target.value);

                    if (error) setError("");
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Tell your AI something about your business..."
                  rows={1}
                  maxLength={5000}
                  disabled={sending}
                  aria-label="Your message"
                  className="max-h-32 min-h-[48px] flex-1 resize-none bg-transparent px-3 py-3 text-sm text-[#20382b] outline-none placeholder:text-[#a1aa9e] disabled:cursor-not-allowed"
                />

                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#20382b] text-xl text-white transition hover:bg-[#34533d] disabled:cursor-not-allowed disabled:opacity-30"
                  aria-label="Send message"
                >
                  {sending ? (
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  ) : (
                    "↑"
                  )}
                </button>
              </form>

              <div className="mx-auto mt-3 flex max-w-3xl items-center justify-between gap-2 px-1">
                <p className="text-[10px] text-[#9ba498]">
                  Enter to send · Shift + Enter for a new line
                </p>

                <p className="text-[10px] text-[#9ba498]">
                  {input.length}/5000
                </p>
              </div>
            </div>
          </section>

          {/* RIGHT PANEL */}
          <aside className="space-y-4 xl:sticky xl:top-[94px]">
            <div className="rounded-2xl border border-[#e4e8df] bg-white p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#20382b]">
                  Training guide
                </h3>

                <span className="text-lg text-[#91a58d]">✦</span>
              </div>

              <p className="mt-2 text-xs leading-5 text-[#899488]">
                Help your AI understand the important details of your
                business. You can cover these topics in any order.
              </p>

              <div className="mt-5 space-y-2">
                {[
                  {
                    title: "Business overview",
                    detail: "What your business does",
                  },
                  {
                    title: "Products & services",
                    detail: "What customers can buy",
                  },
                  {
                    title: "Hours & location",
                    detail: "When and where you're available",
                  },
                  {
                    title: "Policies & FAQs",
                    detail: "Rules and common questions",
                  },
                  {
                    title: "Brand personality",
                    detail: "How your AI should communicate",
                  },
                ].map((topic, index) => (
                  <button
                    key={topic.title}
                    type="button"
                    onClick={() => setInput(topic.title + ": ")}
                    className="group flex w-full items-center gap-3 rounded-xl border border-[#edf0e9] bg-[#fafbf8] p-3 text-left transition hover:border-[#cbd9c6] hover:bg-[#f1f5ee]"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#e9efe5] text-[10px] font-bold text-[#57745a] transition group-hover:bg-[#dce8d7]">
                      0{index + 1}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-[#405444]">
                        {topic.title}
                      </span>

                      <span className="mt-0.5 block text-[10px] text-[#9aa398]">
                        {topic.detail}
                      </span>
                    </span>

                    <span className="text-sm text-[#9aaa96] transition group-hover:translate-x-0.5">
                      →
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#e8eee3] p-5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-lg text-[#527456] shadow-sm">
                ✧
              </div>

              <h3 className="mt-4 text-sm font-semibold text-[#304a35]">
                A little tip
              </h3>

              <p className="mt-2 text-xs leading-5 text-[#71816f]">
                Talk naturally. Explain your business as if you're
                introducing it to a new team member. Specific examples
                help your AI understand your business better.
              </p>
            </div>

           
          </aside>
        </div>
      </div>
    </main>
  );
}
