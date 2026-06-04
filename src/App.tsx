import React, { useState, useEffect, useMemo } from "react";
import { VoteItem, NetworkTrafficLog } from "./types";
import {
  Vote,
  Sparkles,
  Search,
  Plus,
  Trash2,
  TrendingUp,
  Award,
  Clock,
  Send,
  Database,
  Activity,
  Terminal,
  Layers,
  Heart,
  ChevronUp,
  X,
  User,
  Coffee,
  HelpCircle,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const CATEGORIES = [
  "Core Platform",
  "AI Initiatives",
  "UX & Design",
  "Integrations"
];

const THEME_STYLES: Record<string, {
  cardBorder: string;
  cardBg: string;
  accentBg: string;
  accentText: string;
  badgeBg: string;
  glassGlow: string;
  gradient: string;
}> = {
  indigo: {
    cardBorder: "border-indigo-900/50",
    cardBg: "bg-indigo-950/15",
    accentBg: "bg-indigo-500",
    accentText: "text-indigo-400",
    badgeBg: "bg-indigo-950/60 border-indigo-900/30 text-indigo-300",
    glassGlow: "shadow-indigo-500/10",
    gradient: "from-indigo-500 to-purple-600",
  },
  emerald: {
    cardBorder: "border-emerald-900/50",
    cardBg: "bg-emerald-950/15",
    accentBg: "bg-emerald-500",
    accentText: "text-emerald-400",
    badgeBg: "bg-emerald-950/50 border-emerald-900/30 text-emerald-350",
    glassGlow: "shadow-emerald-500/10",
    gradient: "from-emerald-400 to-teal-600",
  },
  rose: {
    cardBorder: "border-rose-900/50",
    cardBg: "bg-rose-950/15",
    accentBg: "bg-rose-500",
    accentText: "text-rose-400",
    badgeBg: "bg-rose-950/50 border-rose-900/30 text-rose-350",
    glassGlow: "shadow-rose-500/5",
    gradient: "from-rose-500 to-orange-500",
  },
  amber: {
    cardBorder: "border-amber-900/50",
    cardBg: "bg-amber-950/15",
    accentBg: "bg-amber-500",
    accentText: "text-amber-400",
    badgeBg: "bg-amber-950/50 border-amber-900/30 text-amber-300",
    glassGlow: "shadow-amber-500/5",
    gradient: "from-amber-400 to-pink-500",
  },
  slate: {
    cardBorder: "border-slate-800",
    cardBg: "bg-slate-900/40",
    accentBg: "bg-slate-500",
    accentText: "text-slate-400",
    badgeBg: "bg-slate-950/60 border-slate-800 text-slate-300",
    glassGlow: "shadow-slate-500/5",
    gradient: "from-slate-700 to-slate-900",
  },
  cyberpunk: {
    cardBorder: "border-pink-500/20",
    cardBg: "bg-[#090b14]/90",
    accentBg: "bg-pink-500",
    accentText: "text-pink-400",
    badgeBg: "bg-purple-950/45 border-pink-500/20 text-pink-300",
    glassGlow: "shadow-pink-550/10",
    gradient: "from-pink-500 via-rose-500 to-yellow-500",
  },
};

export default function App() {
  // Application Data States
  const [proposals, setProposals] = useState<VoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [trafficLogs, setTrafficLogs] = useState<NetworkTrafficLog[]>([]);

  // Insertion Form States
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Core Platform");
  const [accentColor, setAccentColor] = useState("indigo");
  const [creatorName, setCreatorName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Search & Filter Controls
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"votes" | "recent">("votes");

  // Local device voted cache to prevent duplicate click spam (just for visual support, votes still register backend)
  const [userVotedIds, setUserVotedIds] = useState<string[]>([]);

  // Telemetry Log helper
  const logTraffic = (
    method: "GET" | "POST" | "DELETE" | "PUT",
    url: string,
    status: number,
    reqBody: any,
    resBody: any,
    durationMs: number
  ) => {
    const formattedReq = reqBody ? JSON.stringify(reqBody, null, 2) : "None (GET/DELETE Query)";
    const formattedRes = resBody ? JSON.stringify(resBody, null, 2) : "Empty Response";

    const newLog: NetworkTrafficLog = {
      id: Math.random().toString(36).substring(7),
      timestamp: new Date().toLocaleTimeString(),
      method,
      url,
      status,
      reqBody: formattedReq,
      resBody: formattedRes,
      durationMs,
    };

    setTrafficLogs((prev) => [newLog, ...prev].slice(0, 8)); // keep last 8 records
  };

  // Fetch Proposals from Express database
  const fetchProposals = async () => {
    const startTime = performance.now();
    try {
      const response = await fetch("/api/proposals");
      const data = await response.json();
      const endTime = performance.now();
      const latency = Math.round(endTime - startTime);

      if (response.ok) {
        setProposals(data.proposals || []);
        logTraffic("GET", "/api/proposals", response.status, null, data, latency);
      } else {
        throw new Error("HTTP failure");
      }
    } catch (err) {
      console.error(err);
      logTraffic("GET", "/api/proposals", 500, null, { error: "Failed to connect to database server." }, 0);
    } finally {
      setLoading(false);
    }
  };

  // Initialize and load database
  useEffect(() => {
    fetchProposals();
  }, []);

  // Post new Proposal to the database
  const handleCreateProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    setIsSubmitting(true);
    const startTime = performance.now();

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      color: accentColor,
      creator: creatorName.trim() || "Anonymous Contributor",
    };

    try {
      const response = await fetch("/api/proposals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      const endTime = performance.now();
      const latency = Math.round(endTime - startTime);

      if (response.ok && data.success) {
        setProposals((prev) => [...prev, data.proposal]);
        
        // Reset state values
        setTitle("");
        setDescription("");
        setCreatorName("");
      }

      logTraffic("POST", "/api/proposals", response.status, payload, data, latency);
    } catch (err) {
      console.error(err);
      logTraffic("POST", "/api/proposals", 500, payload, { error: "Transmit error to database." }, 0);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Register Vote Click - Triggers Server-Side database updates
  const handleVote = async (proposalId: string) => {
    const startTime = performance.now();
    const url = `/api/proposals/${proposalId}/vote`;

    // OPTIMISTIC UPDATE: Increment client votes instantly to ensure frame-rate fluid dynamics
    setProposals((prev) =>
      prev.map((p) => (p.id === proposalId ? { ...p, votes: p.votes + 1 } : p))
    );
    if (!userVotedIds.includes(proposalId)) {
      setUserVotedIds((prev) => [...prev, proposalId]);
    }

    try {
      const response = await fetch(url, {
        method: "POST",
      });

      const data = await response.json();
      const endTime = performance.now();
      const latency = Math.round(endTime - startTime);

      if (response.ok && data.success) {
        // Core DB update correct
        setProposals((prev) =>
          prev.map((p) => (p.id === proposalId ? data.proposal : p))
        );
        logTraffic("POST", url, response.status, { action: "vote_increment_click" }, data, latency);
      } else {
        throw new Error();
      }
    } catch (err) {
      console.error(err);
      // Revert optimism if server write transaction failed
      setProposals((prev) =>
        prev.map((p) => (p.id === proposalId ? { ...p, votes: p.votes - 1 } : p))
      );
      setUserVotedIds((prev) => prev.filter((id) => id !== proposalId));
      logTraffic("POST", url, 500, null, { error: "Database transaction write failure." }, 0);
    }
  };

  // Delete Proposal from active ledger
  const handleDeleteProposal = async (proposalId: string) => {
    const startTime = performance.now();
    const url = `/api/proposals/${proposalId}`;

    try {
      const response = await fetch(url, {
        method: "DELETE",
      });
      const data = await response.json();
      const endTime = performance.now();
      const latency = Math.round(endTime - startTime);

      if (response.ok && data.success) {
        setProposals((prev) => prev.filter((p) => p.id !== proposalId));
        logTraffic("DELETE", url, response.status, null, data, latency);
      }
    } catch (err) {
      console.error(err);
      logTraffic("DELETE", url, 500, null, { error: "Unable to delete proposal." }, 0);
    }
  };

  // Sorting & Filtering logic definitions
  const filteredAndSortedProposals = useMemo(() => {
    let list = proposals.filter((p) => {
      const matchesSearch =
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.description.toLowerCase().includes(search.toLowerCase()) ||
        p.creator.toLowerCase().includes(search.toLowerCase());

      const matchesCategory = selectedCategory ? p.category === selectedCategory : true;

      return matchesSearch && matchesCategory;
    });

    // sorting
    return list.sort((a, b) => {
      if (sortBy === "votes") {
        return b.votes - a.votes;
      } else {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
  }, [proposals, search, selectedCategory, sortBy]);

  // Aggregate stats
  const totalVotesCount = useMemo(() => {
    return proposals.reduce((acc, p) => acc + p.votes, 0);
  }, [proposals]);

  const topVotedProposal = useMemo(() => {
    if (proposals.length === 0) return null;
    return [...proposals].sort((a, b) => b.votes - a.votes)[0];
  }, [proposals]);

  return (
    <div className="min-h-screen text-slate-100 pb-20" id="voting-sandbox-root">
      
      {/* Dynamic Header */}
      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#0c0f17]/95 px-6 py-4 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-indigo-500 shadow-lg shadow-indigo-500/20">
              <Vote className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="font-heading text-lg font-bold tracking-tight text-white lg:text-xl">
                Collaborative Proposal Board
              </h1>
              <p className="font-mono text-[10px] text-amber-400 tracking-wider">
                DATABASE PERSISTENCE ENGINE // REAL-TIME VOTING MODULE
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-800 px-3.5 py-1.5 font-mono text-[11px] text-slate-400">
              <Database className="h-4 w-4 text-emerald-400" />
              <span>Full-Stack Pipeline online</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-7xl px-4 pt-10 lg:px-6">
        
        {/* Concept Architecture Block */}
        <div className="mb-10 rounded-2xl border border-amber-950/20 bg-gradient-to-br from-amber-950/10 via-[#0e111a] to-transparent p-6 shadow-xl">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="flex-1">
              <h2 className="flex items-center gap-2 font-heading text-base font-bold text-slate-200">
                <Sparkles className="h-5 w-5 text-amber-400" />
                Persistent Vote & Click Counter
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                This environment displays a dynamic voting engine. Every time a user registers a vote, the client writes an 
                <span className="mx-1 rounded bg-[#161a29] px-1.5 py-0.5 font-mono text-xs text-amber-300">HTTP POST</span> 
                request to an Express server backend. The backend updates the database JSON container on disk and responds with updated stats, which React maps directly into fluid animations.
              </p>
              
              {/* Aggregated Live Stats */}
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-950/40 border border-slate-850 p-4">
                  <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                    <Activity className="h-3.5 w-3.5 text-indigo-400" />
                    <span>Total Submissions</span>
                  </div>
                  <div className="mt-1 font-heading text-2xl font-bold text-white">{proposals.length}</div>
                </div>

                <div className="rounded-xl bg-slate-950/40 border border-slate-850 p-4">
                  <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                    <Heart className="h-3.5 w-3.5 text-rose-400" />
                    <span>Cast Votes</span>
                  </div>
                  <div className="mt-1 font-heading text-2xl font-bold text-white">{totalVotesCount}</div>
                </div>

                <div className="rounded-xl bg-slate-950/40 border border-slate-850 p-4 col-span-2">
                  <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                    <Award className="h-3.5 w-3.5 text-amber-400" />
                    <span>Trending Favorite</span>
                  </div>
                  <div className="mt-1 text-xs font-bold text-slate-300 truncate">
                    {topVotedProposal ? (
                      <span className="truncate">
                        {topVotedProposal.title} ({topVotedProposal.votes} votes)
                      </span>
                    ) : (
                      "No entries yet"
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Workspace Splitting Layout */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          
          {/* LEFT COLUMN: Submission Deck & Interactive Log */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            
            {/* Create Proposal Form Section */}
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/35 p-6 shadow-xl backdrop-blur-md">
              <h3 className="mb-5 font-heading text-lg font-bold text-white border-b border-slate-850 pb-3">
                💡 Submit New Proposal
              </h3>

              <form onSubmit={handleCreateProposal} className="flex flex-col gap-4">
                
                {/* Title Input */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-mono text-[11px] font-semibold text-slate-400 hover:text-slate-200 cursor-pointer" htmlFor="proposal-title">
                    PROPOSAL TITLE
                  </label>
                  <input
                    id="proposal-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Integrate Gemini Audio Node"
                    className="w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 font-sans text-sm text-slate-200 placeholder:text-slate-650 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 focus:outline-none transition-all"
                  />
                </div>

                {/* Description Textarea */}
                <div className="flex flex-col gap-1.5">
                  <label className="font-mono text-[11px] font-semibold text-slate-400" htmlFor="proposal-description">
                    CORE DESCRIPTION
                  </label>
                  <textarea
                    id="proposal-description"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide detailed goals, requirements, or architecture steps..."
                    rows={4}
                    className="w-full resize-none rounded-lg border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 font-sans text-sm leading-relaxed text-slate-200 placeholder:text-slate-650 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 focus:outline-none transition-all"
                  />
                </div>

                {/* Dropdown Category Selector and Accent Choice */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="font-mono text-[11px] font-semibold text-slate-400" htmlFor="proposal-category">
                      CATEGORY
                    </label>
                    <select
                      id="proposal-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500/55"
                    >
                      {CATEGORIES.map((catName) => (
                        <option key={catName} value={catName}>
                          {catName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="font-mono text-[11px] font-semibold text-slate-400">
                      ACCENT THEME
                    </label>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {Object.keys(THEME_STYLES).map((thKey) => (
                        <button
                          key={thKey}
                          type="button"
                          id={`color-opt-${thKey}`}
                          onClick={() => setAccentColor(thKey)}
                          className={`h-6 w-6 rounded-full border cursor-pointer transition-all ${
                            accentColor === thKey
                              ? "scale-110 ring-2 ring-offset-2 ring-offset-slate-955 ring-white bg-white"
                              : "opacity-60 bg-slate-400"
                          } flex items-center justify-center`}
                          style={{
                            backgroundColor: thKey === "indigo" ? "#6366f1" :
                                            thKey === "emerald" ? "#10b981" :
                                            thKey === "rose" ? "#f43f5e" :
                                            thKey === "amber" ? "#f59e0b" :
                                            thKey === "slate" ? "#64748b" : "#ec4899"
                          }}
                          title={thKey}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Creator Input */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center">
                    <label className="font-mono text-[11px] font-semibold text-slate-400" htmlFor="creator-name-field">
                      YOUR USERNAME
                    </label>
                    <span className="font-mono text-[9px] text-slate-500">Optional</span>
                  </div>
                  <input
                    id="creator-name-field"
                    type="text"
                    value={creatorName}
                    onChange={(e) => setCreatorName(e.target.value)}
                    placeholder="e.g., Ada Lovelace"
                    className="w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 font-sans text-sm text-slate-200 placeholder:text-slate-650 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 focus:outline-none transition-all"
                  />
                </div>

                {/* Submission core trigger */}
                <button
                  type="submit"
                  id="submit-proposal-btn"
                  disabled={isSubmitting || !title.trim() || !description.trim()}
                  className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-indigo-500 py-3 font-heading text-sm font-bold text-white shadow-xl shadow-indigo-500/10 hover:shadow-indigo-500/20 hover:scale-[1.01] transition-all active:scale-[0.99] disabled:scale-100 disabled:opacity-40 disabled:from-slate-850 disabled:to-slate-850"
                >
                  {isSubmitting ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white" />
                      Saving to database JSON container...
                    </>
                  ) : (
                    <>
                      <span>Submit Proposal Node</span>
                      <Send className="h-4 w-4" />
                    </>
                  )}
                </button>

              </form>
            </div>

            {/* HTTP REQ RESPONSE INSPECTOR TELEGRAM WIRE */}
            <div className="rounded-2xl border border-slate-800/80 bg-[#0c0d16] p-5 shadow-xl">
              <div className="mb-4.5 flex items-center justify-between border-b border-indigo-900/10 pb-3">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-amber-500" />
                  <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-400">
                    HTTP Packet Transaction Wire
                  </h3>
                </div>
                <span className="font-mono text-[9px] text-[#475569]">WHEATON TRAFFIC LOGS</span>
              </div>

              {trafficLogs.length === 0 ? (
                <div className="py-6 text-center">
                  <p className="font-mono text-xs text-slate-600 italic">No packets processed. Click vote keys or submit proposals to log transactions.</p>
                </div>
              ) : (
                <div className="space-y-3.5 max-h-[380px] overflow-y-auto pr-1">
                  {trafficLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-xl bg-slate-950 p-3.5 border border-slate-900 text-[11px] font-mono space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-slate-900 pb-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                              log.method === "GET"
                                ? "bg-emerald-500/10 text-emerald-400"
                                : log.method === "POST"
                                  ? "bg-indigo-500/10 text-indigo-400"
                                  : "bg-red-500/10 text-red-400"
                            }`}
                          >
                            {log.method}
                          </span>
                          <span className="text-slate-350 truncate max-w-[125px]" title={log.url}>
                            {log.url}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-500 text-[10px]">
                          <span>Status: <strong className={log.status >= 200 && log.status < 300 ? "text-emerald-500" : "text-red-500"}>{log.status}</strong></span>
                          <span>•</span>
                          <span>{log.durationMs}ms</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[10px]">
                        <div>
                          <div className="text-[9px] text-slate-500 mb-0.5 font-bold uppercase">JSON Requests Payload</div>
                          <pre className="bg-[#0e101f] text-indigo-300 border border-indigo-950 p-2 rounded max-h-24 overflow-y-auto whitespace-pre-wrap select-all">
                            {log.reqBody}
                          </pre>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-500 mb-0.5 font-bold uppercase">Received Response</div>
                          <pre className="bg-[#0b1319] text-emerald-300 border border-emerald-950 p-2 rounded max-h-24 overflow-y-auto whitespace-pre-wrap select-all">
                            {log.resBody}
                          </pre>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* RIGHT COLUMN: proposals grid with search & category list */}
          <div className="flex flex-col gap-6 lg:col-span-7">
            
            {/* Filtering Desk Card */}
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/15 p-5 shadow-lg flex flex-col gap-4">
              
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    id="proposals-search-field"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search titles, descriptions, owners..."
                    className="w-full rounded-lg border border-slate-800 bg-slate-950/60 py-2.5 pl-9 pr-4 font-sans text-sm text-slate-200 placeholder:text-slate-650 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 focus:outline-none transition-all"
                  />
                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-slate-300 font-mono text-[10.5px]"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Sorter Selector */}
                <div className="flex items-center gap-2">
                  <span className="font-mono text-slate-500 text-xs hidden sm:inline">SORT:</span>
                  <select
                    id="proposals-sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as "votes" | "recent")}
                    className="rounded-lg border border-slate-850 bg-slate-950/60 py-2.5 px-3 font-mono text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="votes">Most Support (Votes)</option>
                    <option value="recent">Latest Submissions</option>
                  </select>
                </div>
              </div>

              {/* Category Pills Filters */}
              <div className="border-t border-slate-800/40 pt-3 flex flex-col gap-1.5">
                <span className="font-mono text-[9px] text-slate-500 uppercase tracking-widest">FILTER DOMAIN</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    id="category-pill-all"
                    onClick={() => setSelectedCategory(null)}
                    className={`cursor-pointer rounded px-2.5 py-1 font-mono text-[11px] border transition-all ${
                      selectedCategory === null
                        ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/30 font-bold"
                        : "bg-transparent text-slate-400 border-slate-850 hover:text-slate-200 hover:border-slate-800"
                    }`}
                  >
                    All Categories
                  </button>
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      id={`category-pill-${cat.replace(/\s+/g, "-").toLowerCase()}`}
                      onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
                      className={`cursor-pointer rounded px-2.5 py-1 font-mono text-[11px] border transition-all ${
                        selectedCategory === cat
                          ? "bg-indigo-505/10 text-indigo-400 border-indigo-500/30 font-bold"
                          : "bg-transparent text-slate-400 border-slate-850 hover:text-slate-200 hover:border-slate-800"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

            </div>

            {/* Database Loader Card Grid */}
            {loading ? (
              <div className="flex flex-col items-center justify-center py-24 border border-slate-900 rounded-xl bg-slate-950/20">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
                <p className="mt-4 font-mono text-xs text-slate-500">Querying Express micro-database files...</p>
              </div>
            ) : filteredAndSortedProposals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 p-16 text-center">
                <Layers className="mx-auto h-12 w-12 text-slate-700 animate-pulse" />
                <h3 className="mt-4 font-heading text-slate-300 font-bold">No Proposals Discovered</h3>
                <p className="mt-2 text-xs text-slate-500 max-w-sm mx-auto">
                  No features or candidate items conform to those keyword searches. Reset query strings or append a new item using the workspace form.
                </p>
                {(search || selectedCategory) && (
                  <button
                    onClick={() => {
                      setSearch("");
                      setSelectedCategory(null);
                    }}
                    className="mt-4 rounded-lg bg-slate-800 px-4 py-2 font-mono text-xs text-slate-300 hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    Reset Grid Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" id="proposals-bento-grid">
                <AnimatePresence mode="popLayout">
                  {filteredAndSortedProposals.map((item) => {
                    const style = THEME_STYLES[item.color] || THEME_STYLES.slate;
                    const isVoted = userVotedIds.includes(item.id);

                    return (
                      <motion.div
                        key={item.id}
                        layout
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className={`group relative rounded-xl border ${style.cardBorder} ${style.cardBg} ${style.glassGlow} p-5 flex flex-col justify-between shadow-lg backdrop-blur bg-opacity-70 border-opacity-70 transition-all duration-300 hover:-translate-y-0.5 hover:bg-opacity-90`}
                      >
                        {/* Top Area metadata */}
                        <div>
                          <div className="flex items-center justify-between mb-3 gap-2">
                            <span className={`rounded-md border px-2 py-0.5 text-[10px] font-mono font-bold ${style.badgeBg}`}>
                              {item.category}
                            </span>
                            
                            <button
                              id={`delete-btn-${item.id}`}
                              onClick={() => handleDeleteProposal(item.id)}
                              className="p-1 rounded text-slate-600 hover:bg-red-500/10 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                              title="Delete proposal"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <h4 className="font-heading text-base font-bold text-slate-200 group-hover:text-white transition-colors line-clamp-1">
                            {item.title}
                          </h4>
                          
                          <p className="mt-2 text-xs text-slate-400 line-clamp-3 leading-relaxed whitespace-pre-wrap">
                            {item.description}
                          </p>
                        </div>

                        {/* Interactive vote actions & meta */}
                        <div className="mt-5 pt-4 border-t border-slate-900 flex items-center justify-between">
                          
                          <div className="flex flex-col">
                            <span className="font-mono text-[9px] text-slate-550 flex items-center gap-1">
                              <User className="h-2.5 w-2.5" />
                              <span className="truncate max-w-[80px]" title={item.creator}>{item.creator}</span>
                            </span>
                            <span className="font-mono text-[8px] text-slate-600">
                              {new Date(item.createdAt).toLocaleDateString()}
                            </span>
                          </div>

                          {/* Vote Button - Triggers Server state updates */}
                          <button
                            id={`vote-btn-${item.id}`}
                            onClick={() => handleVote(item.id)}
                            className={`cursor-pointer group flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all ${
                              isVoted 
                                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 font-bold"
                                : "bg-slate-900 border-slate-800 text-slate-350 hover:bg-slate-850 hover:text-white hover:border-slate-700"
                            }`}
                          >
                            <ChevronUp className={`h-4 w-4 transition-transform group-hover:-translate-y-0.5 ${isVoted ? "text-emerald-400 animate-bounce" : ""}`} />
                            <span className="font-heading text-xs font-bold leading-none">
                              {item.votes}
                            </span>
                          </button>

                        </div>

                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}

            {/* Quick Interactive Tooltip Footer */}
            <div className="mt-2 rounded-xl bg-[#0a0d15] border border-slate-850 p-4 flex items-center gap-3">
              <div className="p-1.5 rounded-lg bg-slate-900 text-amber-400 border border-slate-800">
                <Coffee className="h-4 w-4" />
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Need more mock voting proposals to debug sorting algorithms? Use the insertion form to post different category tags, submit and test multiple simultaneous client taps!
              </p>
            </div>

          </div>

        </div>
      </main>

    </div>
  );
}
