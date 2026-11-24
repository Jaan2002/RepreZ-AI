// "use client";

// import { useEffect, useState } from "react";
// import { useParams } from "next/navigation";

// type Message = {
//   role: "user" | "assistant";
//   content: string;
// };

// type Agent = {
//   id: number;
//   business_name: string;
//   status: string;
// };

// const API_URL = process.env.NEXT_PUBLIC_API_URL;

// export default function RepresentativePage() {
//   const params = useParams();
//   const agentId = params.agentId as string;

//   const [agent, setAgent] = useState<Agent | null>(null);
//   const [sessionId, setSessionId] = useState<number | null>(null);
//   const [sessionToken, setSessionToken] = useState<string | null>(null);
//   const [messages, setMessages] = useState<Message[]>([]);
//   const [input, setInput] = useState("");
//   const [loading, setLoading] = useState(true);
//   const [sending, setSending] = useState(false);
//   const [error, setError] = useState(false);

//   useEffect(() => {
//     if (!agentId) return;

//     const startRepresentative = async () => {
//       try {
//         setLoading(true);
//         setError(false);

//         // 1. Get agent information
//         const agentResponse = await fetch(
//           `${API_URL}/agents/public/${agentId}`,
//         );

//         if (!agentResponse.ok) {
//           throw new Error("Failed to fetch agent");
//         }

//         const agentData: Agent = await agentResponse.json();

//         setAgent(agentData);

//         // 2. Create a new customer session
//         const sessionResponse = await fetch(
//           `${API_URL}/customer/agents/${agentId}/session`,
//           {
//             method: "POST",
//           },
//         );

//         if (!sessionResponse.ok) {
//           throw new Error("Failed to create session");
//         }

//         const sessionData = await sessionResponse.json();

//         setSessionId(sessionData.id);

//         setSessionToken(sessionData.access_token);
//         // 3. Initial AI message
//         setMessages([
//           {
//             role: "assistant",
//             content: `Hi! I'm the AI Representative for ${agentData.business_name}. How can I help you?`,
//           },
//         ]);
//       } catch (error) {
//         console.error("Failed to start representative:", error);

//         setError(true);

//         setMessages([
//           {
//             role: "assistant",
//             content:
//               "Sorry, I couldn't start the AI Representative. Please try again.",
//           },
//         ]);
//       } finally {
//         setLoading(false);
//       }
//     };

//     startRepresentative();
//   }, [agentId]);

//   const sendMessage = async () => {
//     if (!input.trim() || sessionId === null || !sessionToken || sending) return;

//     const userMessage = input.trim();

//     setMessages((previous) => [
//       ...previous,
//       {
//         role: "user",
//         content: userMessage,
//       },
//     ]);

//     setInput("");
//     setSending(true);

//     try {
//       const response = await fetch(
//         `${API_URL}/customer/${agentId}/chat?message=${encodeURIComponent(userMessage)}&session_id=${sessionId}`,
//         {
//           method: "POST",
//           headers: {
//             "X-Session-Token": sessionToken!,
//           },
//         },
//       );

//       if (!response.ok) {
//         throw new Error("Failed to get AI response");
//       }

//       const data = await response.json();

//       setMessages((previous) => [
//         ...previous,
//         {
//           role: "assistant",
//           content: data.reply,
//         },
//       ]);
//     } catch (error) {
//       console.error("Chat error:", error);

//       setMessages((previous) => [
//         ...previous,
//         {
//           role: "assistant",
//           content: "Sorry, something went wrong. Please try again.",
//         },
//       ]);
//     } finally {
//       setSending(false);
//     }
//   };

//   if (!agent && loading) {
//     return (
//       <main className="flex min-h-screen items-center justify-center bg-gray-50">
//         <p className="text-gray-500">Starting AI Representative...</p>
//       </main>
//     );
//   }

//   return (
//     <main className="min-h-screen bg-gray-50">
//       <header className="border-b bg-white">
//         <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
//           <div>
//             <p className="text-sm text-gray-500">REPREZ</p>

//             <h1 className="text-xl font-bold">
//               {agent?.business_name ?? "AI Representative"} AI Representative
//             </h1>
//           </div>

//           <div className="rounded-full bg-green-100 px-3 py-1 text-sm text-green-700">
//             ● Active
//           </div>
//         </div>
//       </header>

//       <section className="mx-auto flex min-h-[calc(100vh-73px)] max-w-4xl flex-col px-6 py-6">
//         <div className="mb-4 flex items-center justify-between text-sm text-gray-500">
//           <span>
//             {loading
//               ? "Starting conversation..."
//               : error
//                 ? "Unable to start"
//                 : `Session ID: ${sessionId}`}
//           </span>

//           {agent && <span>Agent ID: {agent.id}</span>}
//         </div>

//         <div className="flex-1 space-y-4">
//           {messages.map((message, index) => (
//             <div
//               key={index}
//               className={`flex ${
//                 message.role === "user" ? "justify-end" : "justify-start"
//               }`}
//             >
//               <div
//                 className={`max-w-[75%] rounded-2xl px-4 py-3 ${
//                   message.role === "user"
//                     ? "bg-black text-white"
//                     : "border bg-white text-gray-800"
//                 }`}
//               >
//                 {message.content}
//               </div>
//             </div>
//           ))}

//           {sending && (
//             <div className="flex justify-start">
//               <div className="rounded-2xl border bg-white px-4 py-3 text-gray-500">
//                 Reprez is thinking...
//               </div>
//             </div>
//           )}
//         </div>

//         <div className="mt-6 flex gap-3 border-t pt-4">
//           <input
//             value={input}
//             onChange={(event) => setInput(event.target.value)}
//             onKeyDown={(event) => {
//               if (event.key === "Enter") {
//                 sendMessage();
//               }
//             }}
//             placeholder={
//               agent
//                 ? `Ask ${agent.business_name} anything...`
//                 : "Ask anything..."
//             }
//             disabled={loading || sending || sessionId === null}
//             className="flex-1 rounded-xl border bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-gray-300"
//           />

//           <button
//             onClick={sendMessage}
//             disabled={loading || sending || sessionId === null || !input.trim()}
//             className="rounded-xl bg-black px-6 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
//           >
//             Send
//           </button>
//         </div>
//       </section>
//     </main>
//   );
// }


"use client";

import Link from "next/link";
import {
  KeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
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

  // Smooth typewriter state for newest AI reply
  const [typingMessageId, setTypingMessageId] = useState<string | null>(null);
  const [typedCharCount, setTypedCharCount] = useState<number>(0);

  // Scroll-to-latest indicator
  const [showScrollButton, setShowScrollButton] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  // Track window scroll to toggle "Jump to latest" pill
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

  // Typewriter reveal effect when an assistant message is animating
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
      // Advance in small chunks for snappy, natural pacing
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

  const startRepresentative = useCallback(async () => {
    if (!agentId) return;

    try {
      setLoading(true);
      setError(false);
      setTypingMessageId(null);

      const agentResponse = await fetch(`${API_URL}/agents/public/${agentId}`);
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
          content: `Hi there! I'm the AI Representative for ${agentData.business_name}. Ask me anything about our offerings, hours, or policies—I'm here to help.`,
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

  const sendMessage = async (overrideText?: string) => {
    const rawText = overrideText ?? input;
    const userMessage = rawText.trim().slice(0, MAX_CHARS);

    if (!userMessage || sessionId === null || !sessionToken || sending) return;

    // Finish any active typewriter animation before sending a new prompt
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
        `${API_URL}/customer/${agentId}/chat?message=${encodeURIComponent(userMessage)}&session_id=${sessionId}`,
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

      {/* Top Glass Header */}
      <header className="sticky top-0 z-30 border-b border-[#ece0f9] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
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
                <span className="inline-flex items-center gap-1 font-medium">
                  {loading
                    ? "Initializing session..."
                    : error
                      ? "Connection interrupted"
                      : "Online · Verified Business Knowledge"}
                </span>
                {sessionId !== null && !error && (
                  <span className="hidden text-[#a18eb8] md:inline">
                    • Session #{sessionId}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {typingMessageId && (
              <button
                type="button"
                onClick={skipTyping}
                className="rounded-xl border border-[#f5c2e7] bg-[#fdf2f8] px-3 py-2 text-xs font-bold text-[#be185d] transition hover:bg-[#fce7f3]"
              >
                Skip reveal
              </button>
            )}

            <button
              type="button"
              onClick={startRepresentative}
              disabled={loading || sending}
              title="Start a fresh conversation"
              className="group inline-flex items-center gap-1.5 rounded-xl border border-[#ead9ff] bg-[#faf7ff] px-3 py-2 text-xs font-bold text-[#6b21a8] transition hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#be185d] disabled:cursor-not-allowed disabled:opacity-50"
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
              <span className="hidden sm:inline">New Chat</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Chat Container */}
      <section className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 pb-6 pt-5 sm:px-6">
        {/* Trust Banner */}
        <div className="mb-5 flex justify-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ede2fa] bg-white/85 px-3.5 py-1.5 text-[11px] font-semibold text-[#6b5882] shadow-2xs backdrop-blur-xs">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ec4899]" />
            <span>
              Answers are grounded in {businessName}&apos;s approved knowledge
              base
            </span>
          </div>
        </div>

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

                  {/* Interactive Footer Row */}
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
                          <span>{message.liked ? "♡" : "♡"}</span>
                          <span>{message.liked ? "Helpful" : "Like"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(message.id, message.content)}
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
                Try a quick question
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
                className="max-h-36 min-h-[44px] flex-1 resize-none bg-transparent px-3.5 py-2.5 text-sm font-medium text-[#2e1547] outline-none placeholder:text-[#9c89b3] disabled:cursor-not-allowed disabled:opacity-60"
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
    </main>
  );
}