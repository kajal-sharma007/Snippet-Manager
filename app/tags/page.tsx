"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import AuthenticatedLayout from "@/components/AuthenticatedLayout";
import SnippetCard, { SnippetCardProps } from "@/components/SnippetCard";
import { useToast } from "@/components/Toast";

interface Snippet {
  _id: string;
  title: string;
  description?: string;
  code?: string;
  tags: string[];
  language: string;
  isPinned: boolean;
  createdAt: string;
  updatedAt?: string;
}

interface TagWithCount {
  tag: string;
  count: number;
}

export default function TagsPage() {
  const searchParams = useSearchParams();
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTag, setSelectedTag] = useState<string | null>(
    searchParams?.get("tag") || null
  );
  const [tagStats, setTagStats] = useState<TagWithCount[]>([]);
  const [animatingStars, setAnimatingStars] = useState<Set<string>>(new Set());
  const { showToast } = useToast();

  useEffect(() => {
    fetchSnippets();
    // Set initial tag from URL
    const tagFromUrl = searchParams?.get("tag");
    if (tagFromUrl) {
      setSelectedTag(tagFromUrl);
    }
  }, [searchParams]);

  useEffect(() => {
    calculateTagStats();
  }, [snippets]);

  const fetchSnippets = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/snippets");
      if (response.ok) {
        const data = await response.json();
        setSnippets(data);
      }
    } catch (error) {
      console.error("Error fetching snippets:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateTagStats = () => {
    const tagMap = new Map<string, number>();
    
    snippets.forEach((snippet) => {
      if (snippet.tags && snippet.tags.length > 0) {
        snippet.tags.forEach((tag) => {
          tagMap.set(tag, (tagMap.get(tag) || 0) + 1);
        });
      }
    });

    const stats = Array.from(tagMap.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);

    setTagStats(stats);
  };

  const filteredSnippets = selectedTag
    ? snippets.filter((s) => s.tags && s.tags.includes(selectedTag))
    : [];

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
    setSnippets((prev) =>
      prev.map((s) =>
        s._id === snippet._id ? { ...s, isPinned: newPinStatus } : s
      )
    );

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
        // Revert on error
        setSnippets((prev) =>
          prev.map((s) =>
            s._id === snippet._id ? { ...s, isPinned: snippet.isPinned } : s
          )
        );
        showToast("Failed to update pin status", "error");
      }
    } catch (error) {
      console.error("Error toggling pin:", error);
      // Revert on error
      setSnippets((prev) =>
        prev.map((s) =>
          s._id === snippet._id ? { ...s, isPinned: snippet.isPinned } : s
        )
      );
      showToast("Network error: Failed to update pin status. Please check your connection.", "error");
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
        const updatedSnippets = snippets.filter((s) => s._id !== id);
        setSnippets(updatedSnippets);
        // Recalculate tag stats with updated snippets
        const tagMap = new Map<string, number>();
        updatedSnippets.forEach((snippet) => {
          if (snippet.tags && snippet.tags.length > 0) {
            snippet.tags.forEach((tag) => {
              tagMap.set(tag, (tagMap.get(tag) || 0) + 1);
            });
          }
        });
        const stats = Array.from(tagMap.entries())
          .map(([tag, count]) => ({ tag, count }))
          .sort((a, b) => b.count - a.count);
        setTagStats(stats);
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
      <AuthenticatedLayout headerTitle="Tags">
        <div className="flex items-center justify-center py-12">
          <div className="text-lg">Loading...</div>
        </div>
      </AuthenticatedLayout>
    );
  }

  return (
    <AuthenticatedLayout headerTitle="Tags">
      {tagStats.length === 0 ? (
        <div className="rounded-lg bg-white p-12 text-center shadow-sm border border-gray-100">
          <div className="text-6xl mb-4">🏷</div>
          <p className="text-gray-500 text-lg mb-2">No tags yet</p>
          <p className="text-gray-400 text-sm mb-4">
            Add tags to your snippets to organize them better
          </p>
          <Link
            href="/snippets/new"
            className="inline-block rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
          >
            Create Your First Snippet
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Tag Cloud */}
          <div className="rounded-lg bg-white p-6 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              All Tags ({tagStats.length})
            </h2>
            <div className="flex flex-wrap gap-2">
              {tagStats.map(({ tag, count }) => (
                <button
                  key={tag}
                  onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                    selectedTag === tag
                      ? "bg-indigo-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {tag} ({count})
                </button>
              ))}
            </div>
          </div>

          {/* Filtered Snippets */}
          {selectedTag && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  Snippets tagged "{selectedTag}" ({filteredSnippets.length})
                </h2>
                <button
                  onClick={() => setSelectedTag(null)}
                  className="text-sm text-gray-600 hover:text-gray-900"
                >
                  Clear filter
                </button>
              </div>
              {filteredSnippets.length === 0 ? (
                <div className="rounded-lg bg-white p-8 text-center shadow-sm border border-gray-100">
                  <p className="text-gray-500">No snippets found with this tag</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredSnippets.map((snippet) => (
                    <SnippetCard
                      key={snippet._id}
                      snippet={{
                        _id: snippet._id,
                        title: snippet.title,
                        description: snippet.description,
                        code: snippet.code || "",
                        language: snippet.language,
                        tags: snippet.tags || [],
                        isPinned: snippet.isPinned || false,
                        createdAt: snippet.createdAt,
                        updatedAt: snippet.updatedAt || snippet.createdAt,
                      }}
                      onPinToggle={handleTogglePin}
                      onDelete={handleDelete}
                      animatingStars={animatingStars}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* All Snippets (when no tag selected) */}
          {!selectedTag && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                All Snippets ({snippets.length})
              </h2>
              <p className="text-gray-500 text-sm mb-4">
                Click on a tag above to filter snippets
              </p>
            </div>
          )}
        </div>
      )}
    </AuthenticatedLayout>
  );
}
