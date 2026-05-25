"use client";
import { useState, useEffect } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

type View = "write" | "entries" | "insights";

export default function Home() {
  const [view, setView] = useState<View>("write");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [journalText, setJournalText] = useState("");
  const [result, setResult] = useState<any>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const [streak, setStreak] = useState<any>(null);
  const [prompt, setPrompt] = useState<any>(null);
  const [weeklySummary, setWeeklySummary] = useState<any>(null);

  useEffect(() => {
    loadEntries();
    loadStreak();
  }, []);

  const loadEntries = async () => {
    try {
      const res = await fetch(`${API}/api/journal/entries?limit=30`);
      const data = await res.json();
      setEntries(data.entries || []);
    } catch {}
  };

  const loadStreak = async () => {
    try {
      const res = await fetch(`${API}/api/journal/streak`);
      const data = await res.json();
      setStreak(data);
    } catch {}
  };

  const writeEntry = async () => {
    if (!journalText.trim()) return;
    setLoading(true); setError(""); setResult(null);
    try {
      const res = await fetch(`${API}/api/journal/write`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: journalText }),
      });
      const data = await res.json();
      if (data.status === "success") {
        setResult(data.ai);
        setJournalText("");
        loadEntries();
        loadStreak();
      } else setError(data.detail || "Failed");
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  };

  const getPrompt = async () => {
    try {
      const res = await fetch(`${API}/api/journal/prompt`);
      const data = await res.json();
      if (data.status === "success") setPrompt(data.prompt);
    } catch {}
  };

  const getWeeklySummary = async () => {
    setLoading(true); setError("");
    try {
      const res = await fetch(`${API}/api/journal/weekly-summary`);
      const data = await res.json();
      if (data.status === "success") setWeeklySummary(data.summary);
      else setError(data.detail || "Not enough entries");
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  };

  const deleteEntry = async (id: number) => {
    try {
      await fetch(`${API}/api/journal/entries/${id}`, { method: "DELETE" });
      loadEntries();
      loadStreak();
    } catch {}
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-rose-900/20 bg-black/40 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-lg shadow-lg shadow-rose-500/30"> </div>
            <div>
              <h1 className="text-xl font-bold text-white">MiMo Journal</h1>
              <p className="text-xs text-rose-400/70">AI Journal Companion</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {streak && (
              <div className="flex items-center gap-2">
                <span className="text-2xl"> </span>
                <div>
                  <p className="text-white font-bold text-sm">{streak.streak} day streak</p>
                  <p className="text-gray-500 text-xs">{streak.total_entries} entries</p>
                </div>
              </div>
            )}
            <span className="px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-medium">MiMo V2.5</span>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Tabs */}
        <div className="flex gap-2 mb-8">
          {[
            { id: "write" as View, label: "Write", icon: " " },
            { id: "entries" as View, label: "Entries", icon: " " },
            { id: "insights" as View, label: "Insights", icon: " " },
          ].map((tab) => (
            <button key={tab.id} onClick={() => { setView(tab.id); setResult(null); if (tab.id === "entries") loadEntries(); if (tab.id === "insights") { getWeeklySummary(); } }}
              className={`px-5 py-2.5 rounded-xl text-sm font-medium transition-all ${view === tab.id ? "bg-rose-500/20 text-rose-300 border border-rose-500/30" : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"}`}>
              <span className="mr-1">{tab.icon}</span> {tab.label}
            </button>
          ))}
        </div>

        {/* Write View */}
        {view === "write" && (
          <div className="animate-slide-up space-y-6">
            <div className="glass-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-white">What's on your mind?</h2>
                <button onClick={getPrompt} className="text-rose-400 text-sm hover:text-rose-300 transition-colors">
                  Need inspiration? 
                </button>
              </div>

              {prompt && (
                <div className="mb-4 p-4 rounded-xl bg-rose-500/5 border border-rose-500/10">
                  <p className="text-rose-300 text-sm font-medium mb-1">{prompt.prompt}</p>
                  <p className="text-gray-500 text-xs">{prompt.follow_up}</p>
                  <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 text-xs">{prompt.category}</span>
                </div>
              )}

              <textarea
                value={journalText} onChange={(e) => setJournalText(e.target.value)}
                placeholder="Dear journal..."
                rows={8}
                className="w-full bg-black/30 border border-rose-900/20 rounded-xl px-5 py-4 text-white placeholder-gray-600 resize-none focus:border-rose-500/30 text-sm leading-relaxed"
              />

              <div className="flex items-center justify-between mt-4">
                <p className="text-gray-500 text-xs">{journalText.length} characters</p>
                <button onClick={writeEntry} disabled={loading || !journalText.trim()}
                  className="px-6 py-2.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-semibold rounded-xl transition-all text-sm">
                  {loading ? "Reflecting..." : " Save & Reflect"}
                </button>
              </div>
            </div>

            {/* AI Result */}
            {result && (
              <div className="glass-card p-6 animate-slide-up">
                <h3 className="text-white font-bold mb-4">AI Reflection</h3>

                <div className="flex items-center gap-4 mb-4">
                  <div>
                    <span className={`text-lg font-bold mood-${result.mood}`}>{result.mood}</span>
                    <div className="mood-bar w-32 mt-1"><div className="mood-fill" style={{ width: `${result.mood_score}%` }} /></div>
                  </div>
                  <span className="text-gray-500 text-sm">{result.mood_score}/100</span>
                </div>

                {result.summary && <p className="text-gray-300 text-sm mb-3">{result.summary}</p>}
                {result.insight && <p className="text-rose-300 text-sm mb-3 italic">"{result.insight}"</p>}

                {result.tags && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {result.tags.map((t: string, i: number) => (
                      <span key={i} className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-300 text-xs">{t}</span>
                    ))}
                  </div>
                )}

                {result.prompt_reflection && (
                  <div className="p-3 rounded-xl bg-black/30 border border-rose-900/10">
                    <p className="text-gray-400 text-xs mb-1">Reflection question:</p>
                    <p className="text-white text-sm">{result.prompt_reflection}</p>
                  </div>
                )}

                {result.affirmation && (
                  <div className="mt-3 p-3 rounded-xl bg-rose-500/5 border border-rose-500/10">
                    <p className="text-rose-300 text-sm text-center font-medium">{result.affirmation}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Entries View */}
        {view === "entries" && (
          <div className="animate-slide-up space-y-4">
            <h2 className="text-lg font-bold text-white mb-4">Your Journal</h2>
            {entries.length === 0 ? (
              <div className="glass-card p-8 text-center">
                <p className="text-4xl mb-3"> </p>
                <p className="text-gray-400">No entries yet. Start writing!</p>
              </div>
            ) : (
              entries.map((entry: any) => (
                <div key={entry.id} className="glass-card p-5 hover:border-rose-500/20 transition-all group">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="text-gray-500 text-sm font-mono">{entry.date}</span>
                      {entry.ai_insight?.mood && (
                        <span className={`text-xs font-medium mood-${entry.ai_insight.mood}`}>{entry.ai_insight.mood}</span>
                      )}
                    </div>
                    <button onClick={() => deleteEntry(entry.id)}
                      className="text-gray-600 hover:text-red-400 text-xs opacity-0 group-hover:opacity-100 transition-all">
                      Delete
                    </button>
                  </div>

                  <p className="text-gray-300 text-sm leading-relaxed mb-3 whitespace-pre-wrap">{entry.content}</p>

                  {entry.tags && entry.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {entry.tags.map((t: string, i: number) => (
                        <span key={i} className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 text-xs">{t}</span>
                      ))}
                    </div>
                  )}

                  {entry.ai_insight?.affirmation && (
                    <p className="mt-3 text-rose-300/70 text-xs italic">{entry.ai_insight.affirmation}</p>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* Insights View */}
        {view === "insights" && (
          <div className="animate-slide-up space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Weekly Insights</h2>
              <button onClick={getWeeklySummary} disabled={loading}
                className="px-4 py-2 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 rounded-xl text-sm transition-all">
                {loading ? "Analyzing..." : "Refresh"}
              </button>
            </div>

            {weeklySummary ? (
              <div className="space-y-4">
                <div className="glass-card p-6">
                  <h3 className="text-white font-bold mb-3">Week Overview</h3>
                  <p className="text-gray-300 text-sm leading-relaxed">{weeklySummary.week_overview}</p>
                  <div className="flex items-center gap-4 mt-4">
                    <div>
                      <p className="text-gray-500 text-xs">Dominant Mood</p>
                      <p className={`text-white font-medium mood-${weeklySummary.dominant_mood}`}>{weeklySummary.dominant_mood}</p>
                    </div>
                    <div>
                      <p className="text-gray-500 text-xs">Trend</p>
                      <p className={`font-medium ${weeklySummary.mood_trend === "improving" ? "text-emerald-400" : weeklySummary.mood_trend === "declining" ? "text-red-400" : "text-yellow-400"}`}>
                        {weeklySummary.mood_trend === "improving" ? " " : weeklySummary.mood_trend === "declining" ? " " : " "} {weeklySummary.mood_trend}
                      </p>
                    </div>
                  </div>
                </div>

                {weeklySummary.themes && (
                  <div className="glass-card p-5">
                    <h4 className="text-rose-400 font-semibold mb-2">Recurring Themes</h4>
                    <div className="flex flex-wrap gap-2">
                      {weeklySummary.themes.map((t: string, i: number) => (
                        <span key={i} className="px-3 py-1 rounded-full bg-rose-500/10 text-rose-300 text-sm">{t}</span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  {weeklySummary.highlight && (
                    <div className="glass-card p-5">
                      <h4 className="text-yellow-400 font-semibold mb-2">Highlight</h4>
                      <p className="text-gray-300 text-sm">{weeklySummary.highlight}</p>
                    </div>
                  )}
                  {weeklySummary.growth_area && (
                    <div className="glass-card p-5">
                      <h4 className="text-violet-400 font-semibold mb-2">Growth Area</h4>
                      <p className="text-gray-300 text-sm">{weeklySummary.growth_area}</p>
                    </div>
                  )}
                </div>

                {weeklySummary.next_week_intention && (
                  <div className="glass-card p-5 border-rose-500/20">
                    <h4 className="text-rose-400 font-semibold mb-2">Next Week's Intention</h4>
                    <p className="text-white text-sm">{weeklySummary.next_week_intention}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="glass-card p-8 text-center">
                <p className="text-4xl mb-3"> </p>
                <p className="text-gray-400">Write some entries first, then check your weekly insights!</p>
              </div>
            )}

            {/* Mood Distribution */}
            {entries.length > 0 && (
              <div className="glass-card p-5">
                <h4 className="text-rose-400 font-semibold mb-3">Mood Distribution</h4>
                <div className="space-y-2">
                  {(() => {
                    const moodCounts: Record<string, number> = {};
                    entries.forEach(e => {
                      const m = e.ai_insight?.mood || "unknown";
                      moodCounts[m] = (moodCounts[m] || 0) + 1;
                    });
                    const sorted = Object.entries(moodCounts).sort((a, b) => b[1] - a[1]);
                    return sorted.map(([mood, count]) => (
                      <div key={mood} className="flex items-center gap-3">
                        <span className={`w-20 text-sm mood-${mood}`}>{mood}</span>
                        <div className="flex-1 mood-bar"><div className="mood-fill" style={{ width: `${(count / entries.length) * 100}%` }} /></div>
                        <span className="text-gray-500 text-xs w-8 text-right">{count}</span>
                      </div>
                    ));
                  })()}
                </div>
              </div>
            )}
          </div>
        )}

        {error && <div className="mt-4 glass-card p-4 border-red-500/30 bg-red-500/10"><p className="text-red-400 text-sm">{error}</p></div>}
      </div>
    </div>
  );
}
