// "use client";

// import Link from "next/link";
// import { useEffect, useState } from "react";
// import { useRouter } from "next/navigation";
// import { createClient } from "@/lib/supabase/client";

// const API_URL = process.env.NEXT_PUBLIC_API_URL;

// type Agent = {
//   id: number;
//   business_name: string;
//   status: string;
//   archived_at?: string | null;
// };

// export default function Dashboard() {
//   const router = useRouter();

//   const [agents, setAgents] = useState<Agent[]>([]);
//   const [archivedAgents, setArchivedAgents] = useState<Agent[]>([]);
//   const [activeTab, setActiveTab] = useState<"active" | "archived">("active");
//   const [actionAgent, setActionAgent] = useState<Agent | null>(null);
//   const [actionLoading, setActionLoading] = useState(false);
//   const [menuAgentId, setMenuAgentId] = useState<number | null>(null);
//   const [loading, setLoading] = useState(true);
//   const [errorMessage, setErrorMessage] = useState("");
//   const [userEmail, setUserEmail] = useState("");
//   const [loggingOut, setLoggingOut] = useState(false);

//   useEffect(() => {
//     let active = true;

//     // async function fetchAgents() {
//     //   const supabase = createClient();

//     //   try {
//     //     const {
//     //       data: { session },
//     //       error: sessionError,
//     //     } = await supabase.auth.getSession();

//     //     if (sessionError || !session) {
//     //       router.replace("/login");
//     //       return;
//     //     }

//     //     if (active) {
//     //       setUserEmail(session.user.email || "");
//     //     }

//     //     if (!API_URL) {
//     //       throw new Error("Backend API URL is not configured.");
//     //     }

//     //     const response = await fetch(`${API_URL}/agents/`, {
//     //       headers: {
//     //         Authorization: `Bearer ${session.access_token}`,
//     //       },
//     //     });

//     //     if (response.status === 401) {
//     //       await supabase.auth.signOut();
//     //       router.replace("/login");
//     //       return;
//     //     }

//     //     if (!response.ok) {
//     //       throw new Error("Failed to load your businesses. Please try again.");
//     //     }

//     //     const data: Agent[] = await response.json();

//     //     if (!Array.isArray(data)) {
//     //       throw new Error("Invalid response received from the server.");
//     //     }

//     //     if (active) {
//     //       setAgents(data);
//     //       setErrorMessage("");
//     //     }
//     //   } catch (error) {
//     //     console.error("Dashboard error:", error);

//     //     if (active) {
//     //       setErrorMessage(
//     //         error instanceof Error ? error.message : "Something went wrong.",
//     //       );
//     //     }
//     //   } finally {
//     //     if (active) {
//     //       setLoading(false);
//     //     }
//     //   }
//     // }

//     async function fetchAgents() {
//       const supabase = createClient();

//       try {
//         const {
//           data: { session },
//           error: sessionError,
//         } = await supabase.auth.getSession();

//         if (sessionError || !session) {
//           router.replace("/login");
//           return;
//         }

//         if (active) {
//           setUserEmail(session.user.email || "");
//         }

//         if (!API_URL) {
//           throw new Error("Backend API URL is not configured.");
//         }

//         const headers = {
//           Authorization: `Bearer ${session.access_token}`,
//         };

//         const [activeResponse, archivedResponse] = await Promise.all([
//           fetch(`${API_URL}/agents/`, { headers }),
//           fetch(`${API_URL}/agents/archived`, { headers }),
//         ]);

//         if (activeResponse.status === 401 || archivedResponse.status === 401) {
//           await supabase.auth.signOut();
//           router.replace("/login");
//           return;
//         }

//         if (!activeResponse.ok || !archivedResponse.ok) {
//           throw new Error("Failed to load your businesses. Please try again.");
//         }

//         const activeData: Agent[] = await activeResponse.json();
//         const archivedData: Agent[] = await archivedResponse.json();

//         if (!Array.isArray(activeData) || !Array.isArray(archivedData)) {
//           throw new Error("Invalid response received from the server.");
//         }

//         if (active) {
//           setAgents(activeData);
//           setArchivedAgents(archivedData);
//           setErrorMessage("");
//         }
//       } catch (error) {
//         console.error("Dashboard error:", error);

//         if (active) {
//           setErrorMessage(
//             error instanceof Error ? error.message : "Something went wrong.",
//           );
//         }
//       } finally {
//         if (active) {
//           setLoading(false);
//         }
//       }
//     }

//     fetchAgents();

//     return () => {
//       active = false;
//     };
//   }, [router]);

//   async function handleLogout() {
//     if (loggingOut) return;

//     setLoggingOut(true);

//     try {
//       const supabase = createClient();
//       const { error } = await supabase.auth.signOut();

//       if (error) {
//         throw error;
//       }

//       router.replace("/login");
//     } catch (error) {
//       console.error("Logout error:", error);
//       setErrorMessage("Unable to sign out. Please try again.");
//       setLoggingOut(false);
//     }
//   }

//   async function handleArchiveAgent() {
//     if (!actionAgent) return;

//     setActionLoading(true);
//     setErrorMessage("");

//     const supabase = createClient();

//     try {
//       const {
//         data: { session },
//       } = await supabase.auth.getSession();

//       if (!session) {
//         router.replace("/login");
//         return;
//       }

//       const response = await fetch(
//         `${API_URL}/agents/${actionAgent.id}/archive`,
//         {
//           method: "POST",
//           headers: {
//             Authorization: `Bearer ${session.access_token}`,
//           },
//         },
//       );

//       if (!response.ok) {
//         const errorData = await response.json().catch(() => null);

//         throw new Error(
//           errorData?.detail || "Unable to archive this workspace.",
//         );
//       }

//       setAgents((current) =>
//         current.filter((agent) => agent.id !== actionAgent.id),
//       );

//       setArchivedAgents((current) => [actionAgent, ...current]);

//       setActionAgent(null);
//     } catch (error) {
//       console.error("Archive error:", error);

//       setErrorMessage(
//         error instanceof Error
//           ? error.message
//           : "Something went wrong while archiving.",
//       );
//     } finally {
//       setActionLoading(false);
//     }
//   }

//   async function handleRestoreAgent(agent: Agent) {
//     setActionLoading(true);
//     setErrorMessage("");

//     const supabase = createClient();

//     try {
//       const {
//         data: { session },
//       } = await supabase.auth.getSession();

//       if (!session) {
//         router.replace("/login");
//         return;
//       }

//       const response = await fetch(`${API_URL}/agents/${agent.id}/restore`, {
//         method: "POST",
//         headers: {
//           Authorization: `Bearer ${session.access_token}`,
//         },
//       });

//       if (!response.ok) {
//         const errorData = await response.json().catch(() => null);

//         throw new Error(
//           errorData?.detail || "Unable to restore this workspace.",
//         );
//       }

//       setArchivedAgents((current) =>
//         current.filter((item) => item.id !== agent.id),
//       );

//       setAgents((current) => [agent, ...current]);
//       setActiveTab("active");
//     } catch (error) {
//       console.error("Restore error:", error);

//       setErrorMessage(
//         error instanceof Error
//           ? error.message
//           : "Something went wrong while restoring.",
//       );
//     } finally {
//       setActionLoading(false);
//     }
//   }

//   const publishedCount = agents.filter(
//     (agent) => agent.status?.toLowerCase() === "published",
//   ).length;

//   const displayedAgents = activeTab === "active" ? agents : archivedAgents;

//   // SAME CUTE HEART LOADING AS TRAINING & KNOWLEDGE PAGES
//   if (loading) {
//     return (
//       <main className="flex min-h-screen items-center justify-center bg-[#f8f7fb] px-5">
//         <div className="rounded-[32px] border-2 border-[#f1e5ff] bg-white px-10 py-9 text-center shadow-[0_14px_40px_rgba(168,85,247,0.08)]">
//           <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
//             <span className="absolute inset-0 animate-ping rounded-full bg-[#f472b6]/25" />
//             <div className="relative flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-gradient-to-br from-[#8b5cf6] to-[#ec4899] text-2xl text-white shadow-sm">
//               ♡
//             </div>
//           </div>

//           <div className="mt-4 flex justify-center gap-1.5">
//             <span className="h-2 w-2 animate-bounce rounded-full bg-[#a855f7] [animation-delay:-0.3s]" />
//             <span className="h-2 w-2 animate-bounce rounded-full bg-[#ec4899] [animation-delay:-0.15s]" />
//             <span className="h-2 w-2 animate-bounce rounded-full bg-[#f472b6]" />
//           </div>

//           <p className="mt-3 text-sm font-bold text-[#2e1547]">
//             Waking up your cozy workspaces...
//           </p>
//           <p className="mt-1 text-xs text-[#8a76a3]">
//             Sprinkling sparkles &amp; loading businesses ✨
//           </p>
//         </div>
//       </main>
//     );
//   }

//   return (
//     <main className="min-h-screen bg-[#f8f7fb] px-4 py-6 text-[#2e1547] sm:px-6 lg:px-10">
//       <div className="mx-auto max-w-[1280px]">
//         {/* Top Kawaii Header */}
//         <header className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-[26px] border-2 border-[#f1e5ff] bg-white/90 px-5 py-3.5 shadow-[0_6px_24px_rgba(126,34,206,0.04)] backdrop-blur-xs sm:px-6">
//           <Link href="/dashboard" className="flex items-center gap-3">
//             <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-lg font-bold text-white shadow-xs">
//               ♡
//             </div>
//             <span className="text-xl font-bold tracking-tight text-[#2e1547]">
//               reprez<span className="text-[#ec4899]">.</span>
//             </span>
//           </Link>

//           <div className="flex items-center gap-3">
//             <div className="hidden min-w-0 text-right sm:block">
//               <p className="max-w-[220px] truncate text-xs font-bold text-[#2e1547]">
//                 {userEmail || "Your account"}
//               </p>
//               <p className="mt-0.5 text-[11px] font-medium text-[#8a76a3]">
//                 Business buddy owner
//               </p>
//             </div>

//             <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#f3e8ff] to-[#fce7f3] text-sm font-bold text-[#7e22ce] ring-1 ring-[#e9d5ff]">
//               {userEmail.charAt(0).toUpperCase() || "♡"}
//             </div>

//             <button
//               type="button"
//               onClick={handleLogout}
//               disabled={loggingOut}
//               className="rounded-2xl border border-[#ead9ff] bg-[#faf7ff] px-4 py-2 text-xs font-bold text-[#6b21a8] transition hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#be185d] disabled:cursor-not-allowed disabled:opacity-60"
//             >
//               {loggingOut ? "Signing out..." : "Sign out"}
//             </button>
//           </div>
//         </header>

//         {/* Error notification */}
//         {errorMessage && (
//           <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#fbcfe8] bg-[#fdf2f8] px-5 py-4">
//             <p className="text-sm font-medium text-[#be185d]">{errorMessage}</p>

//             <button
//               type="button"
//               onClick={() => window.location.reload()}
//               className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#be185d] shadow-2xs transition hover:bg-[#fce7f3]"
//             >
//               Try again
//             </button>
//           </div>
//         )}

//         {/* Hero Banner */}
//         <section className="relative overflow-hidden rounded-[32px] border-2 border-[#f1e5ff] bg-gradient-to-r from-[#3b1566] via-[#6b21a8] to-[#be185d] px-6 py-9 text-white shadow-[0_14px_38px_rgba(126,34,206,0.16)] sm:px-11 sm:py-12">
//           <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-[#f472b6]/25 blur-2xl" />
//           <div className="pointer-events-none absolute -bottom-16 left-1/3 h-56 w-56 rounded-full bg-[#c084fc]/25 blur-3xl" />
//           <span className="pointer-events-none absolute right-24 top-8 text-xl text-[#fbcfe8]/60">
//             ♡
//           </span>
//           <span className="pointer-events-none absolute bottom-8 right-12 text-base text-[#f5d0fe]/60">
//             ✦
//           </span>

//           <div className="relative z-10 max-w-2xl">
//             <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.15em] text-[#fce7f3] backdrop-blur-xs">
//               <span>♡</span>
//               <span>YOUR COZY COMMAND CENTER</span>
//             </div>

//             <h1 className="mt-5 text-3xl font-bold leading-[1.14] tracking-tight text-white sm:text-5xl">
//               Everything your business needs.{" "}
//               <span className="text-[#fbcfe8]">In one sweet spot.</span>
//             </h1>

//             <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#f3e8ff] sm:text-base">
//               Create, train, and grow your AI representatives. Give your
//               customers a warm, helpful place to chat anytime.
//             </p>

//             <Link
//               href="/agents/create"
//               className="mt-7 inline-flex items-center gap-2.5 rounded-2xl bg-white px-6 py-3.5 text-sm font-bold text-[#4a1475] shadow-md transition hover:-translate-y-0.5 hover:bg-[#fdf2f8] hover:text-[#be185d]"
//             >
//               <span className="text-lg leading-none">+</span>
//               <span>Create new business</span>
//               <span>♡</span>
//             </Link>
//           </div>
//         </section>

//         {/* Overview Stats */}
//         <section className="mt-8 grid gap-4 sm:grid-cols-3">
//           <div className="rounded-[26px] border-2 border-[#f1e5ff] bg-white p-6 shadow-2xs">
//             <div className="flex items-center justify-between">
//               <p className="text-xs font-bold uppercase tracking-wider text-[#8a76a3]">
//                 Total businesses
//               </p>
//               <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f3e8ff] text-sm text-[#7e22ce]">
//                 ♡
//               </span>
//             </div>
//             <p className="mt-3 text-4xl font-bold text-[#2e1547]">
//               {agents.length + archivedAgents.length}
//             </p>
//             <p className="mt-1.5 text-xs text-[#7c6894]">
//               Your registered workspaces
//             </p>
//           </div>

//           <div className="rounded-[26px] border-2 border-[#fce7f3] bg-white p-6 shadow-2xs">
//             <div className="flex items-center justify-between">
//               <p className="text-xs font-bold uppercase tracking-wider text-[#8a76a3]">
//                 Published buddies
//               </p>
//               <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fdf2f8] text-sm text-[#db2777]">
//                 ✦
//               </span>
//             </div>
//             <p className="mt-3 text-4xl font-bold text-[#db2777]">
//               {publishedCount}
//             </p>
//             <p className="mt-1.5 text-xs text-[#7c6894]">
//               Live &amp; chatting with visitors
//             </p>
//           </div>

//           <div className="rounded-[26px] border-2 border-[#f1e5ff] bg-white p-6 shadow-2xs">
//             <div className="flex items-center justify-between">
//               <p className="text-xs font-bold uppercase tracking-wider text-[#8a76a3]">
//                 In progress
//               </p>
//               <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#faf5ff] text-sm text-[#9333ea]">
//                 ✿
//               </span>
//             </div>
//             <p className="mt-3 text-4xl font-bold text-[#7e22ce]">
//               {agents.length - publishedCount}
//             </p>
//             <p className="mt-1.5 text-xs text-[#7c6894]">
//               Still getting trained &amp; cozy
//             </p>
//           </div>
//         </section>

//         {/* Businesses Grid */}
//         <section id="businesses" className="mt-12 scroll-mt-24">
//           <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
//             <div>
//               <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9333ea]">
//                 YOUR PORTFOLIO ♡
//               </p>

//               <h2 className="mt-1.5 text-2xl font-bold text-[#2e1547]">
//                 Your businesses
//               </h2>

//               <p className="mt-1 text-sm text-[#7c6894]">
//                 All your AI workspaces in one view.
//               </p>
//             </div>

//             {agents.length > 0 && (
//               <Link
//                 href="/agents/create"
//                 className="inline-flex items-center gap-1.5 rounded-xl border border-[#ead9ff] bg-white px-4 py-2 text-xs font-bold text-[#7e22ce] transition hover:border-[#f472b6] hover:bg-[#fdf2f8] hover:text-[#be185d]"
//               >
//                 <span>+ Add another business</span>
//               </Link>
//             )}
//           </div>

//           <div className="mt-6">
//             {displayedAgents.length === 0 ? (
//               <div className="rounded-[30px] border-2 border-dashed border-[#e9d5ff] bg-white px-6 py-16 text-center shadow-2xs">
//                 <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-[#f3e8ff] to-[#fce7f3] text-3xl text-[#db2777]">
//                   ♡
//                 </div>

//                 <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.2em] text-[#9333ea]">
//                   LET&apos;S GET STARTED
//                 </p>

//                 <h3 className="mt-2 text-2xl font-bold text-[#2e1547]">
//                   {activeTab === "active"
//                     ? "Your first business buddy starts here."
//                     : "No archived workspaces yet."}
//                 </h3>

//                 <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[#7c6894]">
//                   {activeTab === "active"
//                     ? "Create your business workspace and start teaching your AI representative how to help your customers."
//                     : "Workspaces you archive will appear here. You can restore them whenever you need."}
//                 </p>

//                 <Link
//                   href="/agents/create"
//                   className="mt-7 inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#7e22ce] to-[#ec4899] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:opacity-95"
//                 >
//                   <span className="text-lg leading-none">+</span>
//                   <span>Create your first business</span>
//                 </Link>
//               </div>
//             ) : (
//               <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
//                 {displayedAgents.map((agent, index) => {
//                   const isAgentPublished =
//                     agent.status?.toLowerCase() === "published";

//                   return (
//                     <article
//                       key={agent.id}
//                       className="group relative overflow-hidden rounded-[28px] border-2 border-[#f1e5ff] bg-white p-6 shadow-[0_8px_28px_rgba(126,34,206,0.04)] transition-all duration-200 hover:-translate-y-1 hover:border-[#f472b6] hover:shadow-[0_14px_35px_rgba(236,72,153,0.11)]"
//                     >
//                       <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br from-[#f3e8ff] to-[#fce7f3] opacity-80 transition group-hover:scale-110" />

//                       {/* <div className="relative flex items-start justify-between gap-3">
//                         <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-lg font-bold text-white shadow-xs">
//                           {agent.business_name?.charAt(0).toUpperCase() || "♡"}
//                         </div>

//                         <span
//                           className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize ${
//                             isAgentPublished
//                               ? "bg-[#fdf2f8] text-[#be185d] ring-1 ring-[#fbcfe8]"
//                               : "bg-[#faf5ff] text-[#7e22ce] ring-1 ring-[#e9d5ff]"
//                           }`}
//                         >
//                           {agent.status || "Draft"}
//                         </span>
//                       </div> */}
//                       <div className="relative flex items-start justify-between gap-3">
//                         <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#7e22ce] to-[#ec4899] text-lg font-bold text-white shadow-xs">
//                           {agent.business_name?.charAt(0).toUpperCase() || "♡"}
//                         </div>

//                         <div className="flex items-center gap-2">
//                           <span
//                             className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize ${
//                               isAgentPublished
//                                 ? "bg-[#fdf2f8] text-[#be185d] ring-1 ring-[#fbcfe8]"
//                                 : "bg-[#faf5ff] text-[#7e22ce] ring-1 ring-[#e9d5ff]"
//                             }`}
//                           >
//                             {activeTab === "archived"
//                               ? "Archived"
//                               : agent.status || "Draft"}
//                           </span>

//                           {activeTab === "active" && (
//                             <div className="relative">
//                               <button
//                                 type="button"
//                                 onClick={() =>
//                                   setMenuAgentId(
//                                     menuAgentId === agent.id ? null : agent.id,
//                                   )
//                                 }
//                                 className="flex h-8 w-8 items-center justify-center rounded-full text-lg font-bold text-[#8a76a3] transition hover:bg-[#faf5ff] hover:text-[#7e22ce]"
//                                 aria-label="Workspace options"
//                               >
//                                 ⋮
//                               </button>

//                               {menuAgentId === agent.id && (
//                                 <div className="absolute right-0 top-10 z-20 w-40 rounded-xl border border-[#f1e5ff] bg-white p-1.5 shadow-lg">
//                                   <button
//                                     type="button"
//                                     onClick={() => {
//                                       setActionAgent(agent);
//                                       setMenuAgentId(null);
//                                     }}
//                                     className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-[#be185d] transition hover:bg-[#fdf2f8]"
//                                   >
//                                     Archive workspace
//                                   </button>
//                                 </div>
//                               )}
//                             </div>
//                           )}
//                         </div>
//                       </div>
//                       <div className="relative mt-6">
//                         <p className="text-[10px] font-bold tracking-[0.16em] text-[#9b88b3]">
//                           WORKSPACE {String(index + 1).padStart(2, "0")}
//                         </p>

//                         <h3 className="mt-1.5 truncate text-xl font-bold text-[#2e1547]">
//                           {agent.business_name}
//                         </h3>

//                         <p className="mt-1.5 font-mono text-xs text-[#8a76a3]">
//                           ID #{agent.id}
//                         </p>
//                       </div>

//                       {/* <div className="relative mt-6 border-t border-[#f5eeff] pt-4">
//                         <Link
//                           href={`/dashboard/${agent.id}`}
//                           className="flex items-center justify-between text-sm font-bold text-[#7e22ce] transition group-hover:text-[#be185d]"
//                         >
//                           <span>Manage workspace</span>
//                           <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#faf5ff] transition-all group-hover:translate-x-0.5 group-hover:bg-[#fdf2f8] group-hover:text-[#be185d]">
//                             →
//                           </span>
//                         </Link>
//                       </div> */}

//                       <div className="mt-5 flex items-center gap-3">
//                         <Link
//                           href={`/dashboard/${agent.id}`}
//                           className="flex-1 rounded-xl border border-[#e9d5ff] px-4 py-2.5 text-center text-sm font-semibold text-[#7e22ce] transition hover:bg-[#faf5ff]"
//                         >
//                           Manage workspace
//                         </Link>

//                         {activeTab === "archived" && (
//                           <button
//                             type="button"
//                             disabled={actionLoading}
//                             onClick={() => handleRestoreAgent(agent)}
//                             className="flex-1 rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#ec4899] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
//                           >
//                             {actionLoading ? "Restoring..." : "Restore"}
//                           </button>
//                         )}
//                       </div>
//                     </article>
//                   );
//                 })}

//                 <Link
//                   href="/agents/create"
//                   className="flex min-h-[248px] flex-col items-center justify-center rounded-[28px] border-2 border-dashed border-[#e9d5ff] bg-[#fcfaff] p-6 text-center transition hover:-translate-y-0.5 hover:border-[#f472b6] hover:bg-[#fff9fc]"
//                 >
//                   <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fdf2f8] text-2xl font-bold text-[#db2777]">
//                     +
//                   </div>

//                   <p className="mt-4 text-sm font-bold text-[#2e1547]">
//                     Add another business
//                   </p>

//                   <p className="mt-1.5 text-xs text-[#7c6894]">
//                     Spin up another AI buddy
//                   </p>
//                 </Link>
//               </div>
//             )}
//           </div>

//           <div className="mb-6 flex items-center gap-2 rounded-2xl border border-[#f1e5ff] bg-white p-1.5 shadow-2xs sm:w-fit">
//             <button
//               type="button"
//               onClick={() => setActiveTab("active")}
//               className={`rounded-xl px-5 py-2.5 text-sm font-bold transition ${
//                 activeTab === "active"
//                   ? "bg-gradient-to-r from-[#7e22ce] to-[#ec4899] text-white shadow-sm"
//                   : "text-[#8a76a3] hover:bg-[#faf5ff]"
//               }`}
//             >
//               Active
//               <span className="ml-2 text-xs opacity-80">{agents.length}</span>
//             </button>

//             <button
//               type="button"
//               onClick={() => setActiveTab("archived")}
//               className={`rounded-xl px-5 py-2.5 text-sm font-bold transition ${
//                 activeTab === "archived"
//                   ? "bg-gradient-to-r from-[#7e22ce] to-[#ec4899] text-white shadow-sm"
//                   : "text-[#8a76a3] hover:bg-[#faf5ff]"
//               }`}
//             >
//               Archived
//               <span className="ml-2 text-xs opacity-80">
//                 {archivedAgents.length}
//               </span>
//             </button>
//           </div>
//         </section>

//         <footer className="mt-14 border-t border-[#efe6fa] py-6 text-center text-xs font-medium text-[#8e7ca6]">
//           RepreZ AI ♡ Crafted with care for your businesses.
//         </footer>
//       </div>
//       {actionAgent && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
//           <div className="w-full max-w-md rounded-3xl border border-[#f1e5ff] bg-white p-6 shadow-2xl">
//             <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fdf2f8] text-xl text-[#be185d]">
//               <span>📦</span>
//             </div>

//             <h2 className="text-xl font-bold text-[#30213f]">
//               Archive this workspace?
//             </h2>

//             <p className="mt-2 text-sm leading-6 text-[#8a76a3]">
//               <span className="font-semibold text-[#5b456e]">
//                 {actionAgent.business_name}
//               </span>{" "}
//               will be moved to Archived. Customers will no longer be able to
//               access its public representative. You can restore it anytime.
//             </p>

//             <div className="mt-7 flex justify-end gap-3">
//               <button
//                 type="button"
//                 disabled={actionLoading}
//                 onClick={() => setActionAgent(null)}
//                 className="rounded-xl px-5 py-2.5 text-sm font-semibold text-[#8a76a3] transition hover:bg-[#faf5ff] disabled:opacity-50"
//               >
//                 Cancel
//               </button>

//               <button
//                 type="button"
//                 disabled={actionLoading}
//                 onClick={handleArchiveAgent}
//                 className="rounded-xl bg-[#be185d] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#9d174d] disabled:cursor-not-allowed disabled:opacity-60"
//               >
//                 {actionLoading ? "Archiving..." : "Archive workspace"}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </main>
//   );
// }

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
  archived_at?: string | null;
};

export default function Dashboard() {
  const router = useRouter();

  const [agents, setAgents] = useState<Agent[]>([]);
  const [archivedAgents, setArchivedAgents] = useState<Agent[]>([]);
  const [activeTab, setActiveTab] = useState<"active" | "archived">("active");
  const [actionAgent, setActionAgent] = useState<Agent | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [menuAgentId, setMenuAgentId] = useState<number | null>(null);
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

        const headers = {
          Authorization: `Bearer ${session.access_token}`,
        };

        const [activeResponse, archivedResponse] = await Promise.all([
          fetch(`${API_URL}/agents/`, { headers }),
          fetch(`${API_URL}/agents/archived`, { headers }),
        ]);

        if (activeResponse.status === 401 || archivedResponse.status === 401) {
          await supabase.auth.signOut();
          router.replace("/login");
          return;
        }

        if (!activeResponse.ok || !archivedResponse.ok) {
          throw new Error("Failed to load your businesses. Please try again.");
        }

        const activeData: Agent[] = await activeResponse.json();
        const archivedData: Agent[] = await archivedResponse.json();

        if (!Array.isArray(activeData) || !Array.isArray(archivedData)) {
          throw new Error("Invalid response received from the server.");
        }

        if (active) {
          setAgents(activeData);
          setArchivedAgents(archivedData);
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

  useEffect(() => {
    if (menuAgentId === null) return;

    const closeMenu = () => setMenuAgentId(null);
    window.addEventListener("click", closeMenu);
    return () => window.removeEventListener("click", closeMenu);
  }, [menuAgentId]);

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

  async function handleArchiveAgent() {
    if (!actionAgent) return;

    setActionLoading(true);
    setErrorMessage("");

    const supabase = createClient();

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      const response = await fetch(
        `${API_URL}/agents/${actionAgent.id}/archive`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        },
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);

        throw new Error(
          errorData?.detail || "Unable to archive this workspace.",
        );
      }

      setAgents((current) =>
        current.filter((agent) => agent.id !== actionAgent.id),
      );

      setArchivedAgents((current) => [actionAgent, ...current]);
      setActionAgent(null);
    } catch (error) {
      console.error("Archive error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while archiving.",
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function handleRestoreAgent(agent: Agent) {
    setActionLoading(true);
    setErrorMessage("");

    const supabase = createClient();

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      const response = await fetch(`${API_URL}/agents/${agent.id}/restore`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);

        throw new Error(
          errorData?.detail || "Unable to restore this workspace.",
        );
      }

      setArchivedAgents((current) =>
        current.filter((item) => item.id !== agent.id),
      );

      setAgents((current) => [agent, ...current]);
      setActiveTab("active");
    } catch (error) {
      console.error("Restore error:", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong while restoring.",
      );
    } finally {
      setActionLoading(false);
    }
  }

  const publishedCount = agents.filter(
    (agent) => agent.status?.toLowerCase() === "published",
  ).length;

  const displayedAgents = activeTab === "active" ? agents : archivedAgents;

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
            Loading your business workspaces...
          </p>
          <p className="mt-1 text-xs text-[#8a76a3]">
            Syncing active &amp; archived representatives
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f7fb] px-4 py-6 text-[#2e1547] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-[1280px]">
        {/* Top Header */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-[26px] border-2 border-[#f1e5ff] bg-white/95 px-5 py-3.5 shadow-[0_6px_24px_rgba(126,34,206,0.04)] backdrop-blur-xs sm:px-6">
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
                Workspace owner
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

        {/* Error Notification */}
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

          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold tracking-[0.15em] text-[#fce7f3] backdrop-blur-xs">
              <span>♡</span>
              <span>BUSINESS WORKSPACE COMMAND</span>
            </div>

            <h1 className="mt-5 text-3xl font-bold leading-[1.14] tracking-tight text-white sm:text-5xl">
              Manage your AI representatives.{" "}
              <span className="text-[#fbcfe8]">All in one place.</span>
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#f3e8ff] sm:text-base">
              Launch new business workspaces, monitor published assistants, and
              keep inactive businesses neatly archived.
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
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f3e8ff] text-sm font-bold text-[#7e22ce]">
                ♡
              </span>
            </div>
            <p className="mt-3 text-4xl font-bold text-[#2e1547]">
              {agents.length + archivedAgents.length}
            </p>
            <p className="mt-1.5 text-xs text-[#7c6894]">
              {agents.length} active · {archivedAgents.length} archived
            </p>
          </div>

          <div className="rounded-[26px] border-2 border-[#fce7f3] bg-white p-6 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8a76a3]">
                Published representatives
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#fdf2f8] text-sm font-bold text-[#db2777]">
                ✦
              </span>
            </div>
            <p className="mt-3 text-4xl font-bold text-[#db2777]">
              {publishedCount}
            </p>
            <p className="mt-1.5 text-xs text-[#7c6894]">
              Live &amp; answering customers
            </p>
          </div>

          <div className="rounded-[26px] border-2 border-[#f1e5ff] bg-white p-6 shadow-2xs">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-[#8a76a3]">
                Draft &amp; training
              </p>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#faf5ff] text-sm font-bold text-[#9333ea]">
                ✿
              </span>
            </div>
            <p className="mt-3 text-4xl font-bold text-[#7e22ce]">
              {Math.max(agents.length - publishedCount, 0)}
            </p>
            <p className="mt-1.5 text-xs text-[#7c6894]">
              Active workspaces not yet published
            </p>
          </div>
        </section>

        {/* Businesses Section with Polished Active / Archived Switcher + Dropdown */}
        <section id="businesses" className="mt-12 scroll-mt-24">
          <div className="flex flex-col justify-between gap-4 border-b border-[#ece0f9] pb-6 lg:flex-row lg:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#9333ea]">
                WORKSPACE DIRECTORY ♡
              </p>

              <h2 className="mt-1.5 text-2xl font-bold text-[#2e1547]">
                {activeTab === "active"
                  ? "Active businesses"
                  : "Archived businesses"}
              </h2>

              <p className="mt-1 text-sm text-[#7c6894]">
                {activeTab === "active"
                  ? "Manage live and in-progress AI representative workspaces."
                  : "Archived workspaces are hidden from customers until restored."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Segmented Pill Switcher */}
              <div
                role="tablist"
                aria-label="Business status filter"
                className="inline-flex items-center rounded-2xl border border-[#e7d6fa] bg-white p-1 shadow-2xs"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "active"}
                  onClick={() => setActiveTab("active")}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                    activeTab === "active"
                      ? "bg-gradient-to-r from-[#7e22ce] to-[#ec4899] text-white shadow-xs"
                      : "text-[#6f5d87] hover:bg-[#faf5ff] hover:text-[#2e1547]"
                  }`}
                >
                  <span>Active</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] ${
                      activeTab === "active"
                        ? "bg-white/20 text-white"
                        : "bg-[#f3e8ff] text-[#7e22ce]"
                    }`}
                  >
                    {agents.length}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === "archived"}
                  onClick={() => setActiveTab("archived")}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                    activeTab === "archived"
                      ? "bg-gradient-to-r from-[#7e22ce] to-[#ec4899] text-white shadow-xs"
                      : "text-[#6f5d87] hover:bg-[#fdf2f8] hover:text-[#be185d]"
                  }`}
                >
                  <span>Archived</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] ${
                      activeTab === "archived"
                        ? "bg-white/20 text-white"
                        : "bg-[#fdf2f8] text-[#be185d]"
                    }`}
                  >
                    {archivedAgents.length}
                  </span>
                </button>
              </div>

              {/* Clean Dropdown Selector */}
              <div className="relative">
                <label htmlFor="workspace-view-select" className="sr-only">
                  Filter workspaces
                </label>
                <select
                  id="workspace-view-select"
                  value={activeTab}
                  onChange={(e) =>
                    setActiveTab(e.target.value as "active" | "archived")
                  }
                  className="appearance-none rounded-2xl border border-[#e7d6fa] bg-white py-2.5 pl-4 pr-9 text-xs font-bold text-[#2e1547] shadow-2xs outline-none transition hover:border-[#c084fc] focus:border-[#ec4899] focus:ring-4 focus:ring-[#f472b6]/15"
                >
                  <option value="active">
                    Active Workspaces ({agents.length})
                  </option>
                  <option value="archived">
                    Archived Workspaces ({archivedAgents.length})
                  </option>
                </select>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-[#7e22ce]"
                >
                  ▾
                </span>
              </div>

              <Link
                href="/agents/create"
                className="inline-flex items-center gap-1.5 rounded-2xl bg-[#2e1547] px-4 py-2.5 text-xs font-bold text-white shadow-2xs transition hover:bg-[#4a1475]"
              >
                <span>+ New business</span>
              </Link>
            </div>
          </div>

          {/* Cards Grid or Empty State */}
          <div className="mt-7">
            {displayedAgents.length === 0 ? (
              <div className="rounded-[30px] border-2 border-dashed border-[#e9d5ff] bg-white px-6 py-16 text-center shadow-2xs">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-[#f3e8ff] to-[#fce7f3] text-3xl text-[#db2777]">
                  {activeTab === "active" ? "♡" : "✿"}
                </div>

                <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.2em] text-[#9333ea]">
                  {activeTab === "active" ? "LET'S GET STARTED" : "ARCHIVE EMPTY"}
                </p>

                <h3 className="mt-2 text-2xl font-bold text-[#2e1547]">
                  {activeTab === "active"
                    ? "Your first business workspace starts here."
                    : "No archived businesses right now."}
                </h3>

                <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[#7c6894]">
                  {activeTab === "active"
                    ? "Create your business workspace and start training your AI representative to assist customers."
                    : "Businesses you archive from the active menu will appear here and can be restored anytime."}
                </p>

                {activeTab === "active" ? (
                  <Link
                    href="/agents/create"
                    className="mt-7 inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#7e22ce] to-[#ec4899] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:opacity-95"
                  >
                    <span className="text-lg leading-none">+</span>
                    <span>Create your first business</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab("active")}
                    className="mt-7 inline-flex items-center gap-2 rounded-2xl border border-[#e7d6fa] bg-[#faf7ff] px-5 py-3 text-xs font-bold text-[#7e22ce] transition hover:bg-[#f3e8ff]"
                  >
                    <span>Back to Active businesses</span>
                    <span>→</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {displayedAgents.map((agent, index) => {
                  const isAgentPublished =
                    agent.status?.toLowerCase() === "published";
                  const isArchived = activeTab === "archived";

                  return (
                    <article
                      key={agent.id}
                      className={`group relative flex flex-col justify-between rounded-[28px] border-2 bg-white p-6 transition-all duration-200 hover:-translate-y-1 ${
                        isArchived
                          ? "border-[#ece3f8] shadow-[0_6px_22px_rgba(46,21,71,0.03)] hover:border-[#d8b4fe]"
                          : "border-[#f1e5ff] shadow-[0_8px_28px_rgba(126,34,206,0.04)] hover:border-[#f472b6] hover:shadow-[0_14px_35px_rgba(236,72,153,0.11)]"
                      }`}
                    >
                      <div>
                        <div className="relative flex items-start justify-between gap-3">
                          <div
                            className={`flex h-12 w-12 items-center justify-center rounded-2xl text-lg font-bold text-white shadow-xs ${
                              isArchived
                                ? "bg-gradient-to-br from-[#8a76a3] to-[#b59cc9]"
                                : "bg-gradient-to-br from-[#7e22ce] to-[#ec4899]"
                            }`}
                          >
                            {agent.business_name?.charAt(0).toUpperCase() || "♡"}
                          </div>

                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize ${
                                isArchived
                                  ? "bg-[#f4f1fa] text-[#6f5d87] ring-1 ring-[#e2d7f0]"
                                  : isAgentPublished
                                    ? "bg-[#fdf2f8] text-[#be185d] ring-1 ring-[#fbcfe8]"
                                    : "bg-[#faf5ff] text-[#7e22ce] ring-1 ring-[#e9d5ff]"
                              }`}
                            >
                              {isArchived
                                ? "Archived"
                                : agent.status || "Draft"}
                            </span>

                            {!isArchived && (
                              <div
                                className="relative"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    setMenuAgentId(
                                      menuAgentId === agent.id
                                        ? null
                                        : agent.id,
                                    )
                                  }
                                  className="flex h-8 w-8 items-center justify-center rounded-full text-base font-bold text-[#8a76a3] transition hover:bg-[#faf5ff] hover:text-[#7e22ce]"
                                  aria-label="Workspace actions"
                                >
                                  ⋮
                                </button>

                                {menuAgentId === agent.id && (
                                  <div className="absolute right-0 top-10 z-20 w-44 rounded-2xl border border-[#ead9ff] bg-white p-1.5 shadow-xl">
                                    <Link
                                      href={`/dashboard/${agent.id}/train`}
                                      className="block rounded-xl px-3 py-2 text-xs font-bold text-[#2e1547] transition hover:bg-[#faf5ff] hover:text-[#7e22ce]"
                                    >
                                      Train representative
                                    </Link>
                                    <Link
                                      href={`/dashboard/${agent.id}/knowledge-base`}
                                      className="block rounded-xl px-3 py-2 text-xs font-bold text-[#2e1547] transition hover:bg-[#faf5ff] hover:text-[#7e22ce]"
                                    >
                                      Knowledge base
                                    </Link>
                                    <div className="my-1 h-px bg-[#f3e8ff]" />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActionAgent(agent);
                                        setMenuAgentId(null);
                                      }}
                                      className="w-full rounded-xl px-3 py-2 text-left text-xs font-bold text-[#be185d] transition hover:bg-[#fdf2f8]"
                                    >
                                      Archive workspace
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="relative mt-6">
                          <p className="text-[10px] font-bold tracking-[0.16em] text-[#9b88b3]">
                            {isArchived ? "ARCHIVED" : "WORKSPACE"}{" "}
                            {String(index + 1).padStart(2, "0")}
                          </p>

                          <h3 className="mt-1.5 truncate text-xl font-bold text-[#2e1547]">
                            {agent.business_name}
                          </h3>

                          <p className="mt-1.5 font-mono text-xs text-[#8a76a3]">
                            ID #{agent.id}
                          </p>
                        </div>
                      </div>

                      <div className="mt-6 flex items-center gap-2.5 border-t border-[#f5eeff] pt-4">
                        <Link
                          href={`/dashboard/${agent.id}`}
                          className="flex-1 rounded-xl border border-[#e9d5ff] bg-[#faf7ff] px-4 py-2.5 text-center text-xs font-bold text-[#7e22ce] transition hover:border-[#c084fc] hover:bg-[#f3e8ff]"
                        >
                          Manage workspace →
                        </Link>

                        {isArchived && (
                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => handleRestoreAgent(agent)}
                            className="rounded-xl bg-gradient-to-r from-[#7e22ce] to-[#ec4899] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {actionLoading ? "Restoring..." : "Restore"}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}

                {activeTab === "active" && (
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
                      Create a new AI representative workspace
                    </p>
                  </Link>
                )}
              </div>
            )}
          </div>
        </section>

        <footer className="mt-14 border-t border-[#efe6fa] py-6 text-center text-xs font-medium text-[#8e7ca6]">
          RepreZ AI ♡ Crafted with care for your businesses.
        </footer>
      </div>

      {/* Archive Confirmation Modal */}
      {actionAgent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2e1547]/40 p-4 backdrop-blur-xs"
          onClick={() => !actionLoading && setActionAgent(null)}
        >
          <div
            className="w-full max-w-md rounded-[28px] border-2 border-[#f1e5ff] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fdf2f8] text-lg font-bold text-[#be185d]">
              ♡
            </div>

            <h2 className="text-xl font-bold text-[#2e1547]">
              Archive this workspace?
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#6f5d87]">
              <span className="font-bold text-[#2e1547]">
                {actionAgent.business_name}
              </span>{" "}
              will move to Archived. Its public representative will pause for
              customers until you restore it.
            </p>

            <div className="mt-7 flex justify-end gap-3">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setActionAgent(null)}
                className="rounded-xl border border-[#e9d5ff] px-4 py-2.5 text-xs font-bold text-[#6f5d87] transition hover:bg-[#faf5ff] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={actionLoading}
                onClick={handleArchiveAgent}
                className="rounded-xl bg-gradient-to-r from-[#be185d] to-[#db2777] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {actionLoading ? "Archiving..." : "Archive workspace"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}