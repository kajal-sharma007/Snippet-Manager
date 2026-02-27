"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthenticatedLayout from "@/components/AuthenticatedLayout";
import SnippetCard, { SnippetCardProps } from "@/components/SnippetCard";
import { useToast } from "@/components/Toast";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { motion, AnimatePresence } from "framer-motion";

interface Stats {
  total: number;
  pinned: number;
  recentlyAdded: any[];
  languageStats: { language: string; count: number }[];
  snippetsThisWeek?: number;
  snippetsOverTime?: { date: string; count: number }[];
}

interface Snippet {
  _id: string;
  title: string;
  description?: string;
  code: string;
  language: string;
  tags: string[];
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}


export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState<string>("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [allSnippets, setAllSnippets] = useState<Snippet[]>([]);
  const [tagStats, setTagStats] = useState<{ tag: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [animatingStars, setAnimatingStars] = useState<Set<string>>(new Set());
  const { showToast } = useToast();

  useEffect(() => {
    fetchStats();
    fetchAllSnippets();
  }, [selectedLanguage]);

  useEffect(() => {
    if (allSnippets.length > 0) {
      calculateTagStats(allSnippets);
    }
  }, [allSnippets]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/snippets/stats");
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllSnippets = async () => {
    try {
      const response = await fetch("/api/snippets");
      if (response.ok) {
        const data = await response.json();
        setAllSnippets(data);
      }
    } catch (error) {
      console.error("Error fetching snippets:", error);
    }
  };


  const calculateTagStats = (snippets: Snippet[]) => {
    const tagMap = new Map<string, number>();
    
    snippets.forEach((snippet) => {
      if (snippet.tags && snippet.tags.length > 0) {
        snippet.tags.forEach((tag) => {
          const normalizedTag = tag.trim().toLowerCase();
          if (normalizedTag) {
            tagMap.set(normalizedTag, (tagMap.get(normalizedTag) || 0) + 1);
          }
        });
      }
    });

    const stats = Array.from(tagMap.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 20); // Top 20 tags

    setTagStats(stats);
  };

  const filteredSnippets = selectedTag
    ? stats?.recentlyAdded.filter((s: Snippet) => 
        s.tags && s.tags.some(tag => tag.trim().toLowerCase() === selectedTag.toLowerCase())
      ) || []
    : stats?.recentlyAdded || [];


  const handleTogglePin = async (snippet: SnippetCardProps["snippet"]) => {
    const newPinStatus = !snippet.isPinned;
    
    // Trigger animation
    setAnimatingStars((prev) => new Set(prev).add(snippet._id));
    setTimeout(() => {
      setAnimatingStars((prev) => {
        const next = new Set(prev);
        next.delete(snippet._id);
        return next;
      });
    }, 400);
    
    // Optimistic update
    if (stats) {
      setStats({
        ...stats,
        recentlyAdded: stats.recentlyAdded.map((s: Snippet) =>
          s._id === snippet._id ? { ...s, isPinned: newPinStatus } : s
        ),
      });
    }

    try {
      const response = await fetch(`/api/snippets/${snippet._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isPinned: newPinStatus,
        }),
      });

      if (!response.ok) {
        // Try to get error message from response
        let errorMessage = "Failed to update pin status";
        
        try {
          const contentType = response.headers.get("content-type");
          if (contentType && contentType.includes("application/json")) {
            const text = await response.text();
            if (text) {
              const errorData = JSON.parse(text);
              errorMessage = errorData.error || errorMessage;
            }
          } else {
            // Handle non-JSON responses
            const text = await response.text();
            if (text) {
              errorMessage = text;
            } else {
              // Use status code to provide meaningful error
              switch (response.status) {
                case 401:
                  errorMessage = "Unauthorized. Please sign in again.";
                  break;
                case 404:
                  errorMessage = "Snippet not found.";
                  break;
                case 500:
                  errorMessage = "Server error. Please try again later.";
                  break;
                default:
                  errorMessage = `Error ${response.status}: Failed to update pin status`;
              }
            }
          }
        } catch (parseError) {
          console.error("Error parsing response:", parseError);
          // Use status code as fallback
          switch (response.status) {
            case 401:
              errorMessage = "Unauthorized. Please sign in again.";
              break;
            case 404:
              errorMessage = "Snippet not found.";
              break;
            case 500:
              errorMessage = "Server error. Please try again later.";
              break;
            default:
              errorMessage = `Error ${response.status}: Failed to update pin status`;
          }
        }
        
        console.error("Failed to update pin status:", {
          status: response.status,
          statusText: response.statusText,
          error: errorMessage,
        });
        
        // Revert on error
        if (stats) {
          setStats({
            ...stats,
            recentlyAdded: stats.recentlyAdded.map((s: Snippet) =>
              s._id === snippet._id ? { ...s, isPinned: snippet.isPinned } : s
            ),
          });
        }
        
        showToast(errorMessage, "error");
        return;
      }

      // Update stats count
      if (stats) {
        setStats({
          ...stats,
          pinned: newPinStatus
            ? stats.pinned + 1
            : Math.max(0, stats.pinned - 1),
        });
      }
    } catch (error) {
      console.error("Error toggling pin:", error);
      // Revert on error
      if (stats) {
        setStats({
          ...stats,
          recentlyAdded: stats.recentlyAdded.map((s: Snippet) =>
            s._id === snippet._id ? { ...s, isPinned: snippet.isPinned } : s
          ),
        });
      }
      
      const errorMessage = error instanceof Error 
        ? `Network error: ${error.message}` 
        : "Network error: Failed to update pin status. Please check your connection.";
      showToast(errorMessage, "error");
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/snippets/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        // Refresh stats and snippets after deletion
        fetchStats();
        fetchAllSnippets();
        showToast("Snippet deleted successfully", "success");
      } else {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
        showToast(errorData.error || "Failed to delete snippet", "error");
      }
    } catch (error) {
      console.error("Error deleting snippet:", error);
      showToast("Network error: Failed to delete snippet. Please check your connection.", "error");
    }
  };


  if (loading) {
    return (
      <AuthenticatedLayout headerTitle="Dashboard">
        <div className="flex items-center justify-center py-12">
          <div className="text-lg">Loading...</div>
        </div>
      </AuthenticatedLayout>
    );
  }

  return (
    <AuthenticatedLayout headerTitle="Dashboard">
          {/* Tag Cloud */}
          {tagStats.length > 0 && (
            <div className="mb-6 rounded-lg bg-white p-6 shadow-sm border border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">
                🏷 Popular Tags
              </h3>
              <div className="flex flex-wrap gap-2">
                {tagStats.map(({ tag, count }) => (
                  <button
                    key={tag}
                    onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                      selectedTag === tag
                        ? "bg-indigo-600 text-white shadow-md scale-105"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200 hover:scale-105"
                    }`}
                  >
                    #{tag} ({count})
                  </button>
                ))}
                {selectedTag && (
                  <button
                    onClick={() => setSelectedTag(null)}
                    className="px-3 py-1.5 rounded-full text-sm font-medium bg-red-100 text-red-700 hover:bg-red-200 transition-colors"
                  >
                    ✕ Clear Filter
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Language
            </label>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="all">All Languages</option>
              {stats?.languageStats.map((stat) => (
                <option key={stat.language} value={stat.language}>
                  {stat.language} ({stat.count})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 mb-8">
            <motion.div
              whileHover={{ y: -4, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="rounded-lg bg-white p-6 shadow-sm border border-gray-100 cursor-pointer"
            >
              <div className="text-sm font-medium text-gray-500">Total Snippets</div>
              <div className="mt-2 text-3xl font-bold text-gray-900">
                {stats?.total || 0}
              </div>
            </motion.div>
            <motion.div
              whileHover={{ y: -4, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="rounded-lg bg-white p-6 shadow-sm border border-gray-100 cursor-pointer"
            >
              <div className="text-sm font-medium text-gray-500">Pinned</div>
              <div className="mt-2 text-3xl font-bold text-gray-900">
                {stats?.pinned || 0}
              </div>
            </motion.div>
            <motion.div
              whileHover={{ y: -4, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="rounded-lg bg-white p-6 shadow-sm border border-gray-100 cursor-pointer"
            >
              <div className="text-sm font-medium text-gray-500">Languages Used</div>
              <div className="mt-2 text-3xl font-bold text-gray-900">
                {stats?.languageStats.length || 0}
              </div>
            </motion.div>
            <motion.div
              whileHover={{ y: -4, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="rounded-lg bg-white p-6 shadow-sm border border-gray-100 cursor-pointer"
            >
              <div className="text-sm font-medium text-gray-500">Total Tags</div>
              <div className="mt-2 text-3xl font-bold text-gray-900">
                {tagStats.length || 0}
              </div>
            </motion.div>
            <motion.div
              whileHover={{ y: -4, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="rounded-lg bg-white p-6 shadow-sm border border-gray-100 cursor-pointer"
            >
              <div className="text-sm font-medium text-gray-500">Most Used Language</div>
              <div className="mt-2 text-2xl font-bold text-gray-900">
                {stats?.languageStats && stats.languageStats.length > 0
                  ? stats.languageStats[0].language
                  : "N/A"}
              </div>
              {stats?.languageStats && stats.languageStats.length > 0 && (
                <div className="mt-1 text-sm text-gray-500">
                  {stats.languageStats[0].count} snippets
                </div>
              )}
            </motion.div>
            <motion.div
              whileHover={{ y: -4, scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="rounded-lg bg-white p-6 shadow-sm border border-gray-100 cursor-pointer"
            >
              <div className="text-sm font-medium text-gray-500">Snippets This Week</div>
              <div className="mt-2 text-3xl font-bold text-gray-900">
                {stats?.snippetsThisWeek || 0}
              </div>
            </motion.div>
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Language Usage Bar Chart */}
            {stats?.languageStats && stats.languageStats.length > 0 && (
              <div className="rounded-lg bg-white p-6 shadow-sm border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Language Usage
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={stats.languageStats}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="language" 
                      angle={-45}
                      textAnchor="end"
                      height={80}
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#fff', 
                        border: '1px solid #e5e7eb',
                        borderRadius: '6px'
                      }}
                    />
                    <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* Snippets Over Time Line Chart */}
            {stats?.snippetsOverTime && stats.snippetsOverTime.length > 0 && (
              <div className="rounded-lg bg-white p-6 shadow-sm border border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Snippets Over Time
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={stats.snippetsOverTime}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="date" 
                      angle={-45}
                      textAnchor="end"
                      height={80}
                      tick={{ fontSize: 12 }}
                    />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#fff', 
                        border: '1px solid #e5e7eb',
                        borderRadius: '6px'
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="count" 
                      stroke="#4f46e5" 
                      strokeWidth={2}
                      dot={{ fill: '#4f46e5', r: 4 }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="rounded-lg bg-white p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {selectedTag ? `Snippets tagged "${selectedTag}"` : "Recently Added Snippets"}
              </h3>
              {selectedTag && (
                <button
                  onClick={() => setSelectedTag(null)}
                  className="text-sm text-indigo-600 hover:text-indigo-700"
                >
                  Clear filter
                </button>
              )}
            </div>
            {filteredSnippets.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500 mb-4">
                  {selectedTag 
                    ? `No snippets found with tag "${selectedTag}"`
                    : "No snippets yet. Create your first one!"}
                </p>
                <Link
                  href="/snippets/new"
                  className="inline-block rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
                >
                  Create Snippet
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <AnimatePresence mode="popLayout">
                  {filteredSnippets.map((snippet: Snippet, index: number) => (
                    <motion.div
                      key={snippet._id}
                      initial={{ opacity: 0, y: 20, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                      transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 25,
                        delay: index * 0.05,
                      }}
                      layout
                    >
                      <SnippetCard
                        snippet={snippet}
                        onPinToggle={handleTogglePin}
                        onDelete={handleDelete}
                        animatingStars={animatingStars}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
    </AuthenticatedLayout>
  );
}
