"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AuthenticatedLayout from "@/components/AuthenticatedLayout";
import SnippetCard, { SnippetCardProps } from "@/components/SnippetCard";
import { useToast } from "@/components/Toast";

interface Snippet {
  _id: string;
  title: string;
  description?: string;
  code?: string;
  language: string;
  category?: string;
  tags: string[];
  difficulty?: string;
  isPinned: boolean;
  revisionNeeded: boolean;
  createdAt: string;
  updatedAt?: string;
}

export default function SnippetsListPage() {
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [animatingStars, setAnimatingStars] = useState<Set<string>>(new Set());
  const { showToast } = useToast();
  const [filters, setFilters] = useState({
    language: "",
    category: "",
    difficulty: "",
    sort: "newest",
  });

  useEffect(() => {
    fetchSnippets();
  }, [filters, search]);

  const fetchSnippets = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filters.language) params.append("language", filters.language);
      if (filters.category) params.append("category", filters.category);
      if (filters.difficulty) params.append("difficulty", filters.difficulty);
      if (filters.sort) params.append("sort", filters.sort);
      if (search) params.append("search", search);

      const response = await fetch(`/api/snippets?${params.toString()}`);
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

  const languages = Array.from(new Set(snippets.map((s) => s.language))).sort();
  const categories = Array.from(
    new Set(snippets.map((s) => s.category).filter(Boolean))
  ).sort();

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
        setSnippets((prev) => prev.filter((s) => s._id !== id));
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
      <AuthenticatedLayout headerTitle="All Snippets">
        <div className="flex items-center justify-center py-12">
          <div className="text-lg">Loading...</div>
        </div>
      </AuthenticatedLayout>
    );
  }

  return (
    <AuthenticatedLayout headerTitle="All Snippets">
        <div className="mb-6 space-y-4">
          <div>
            <input
              type="text"
              placeholder="Search snippets..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="block w-full rounded-md border border-gray-300 px-4 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Language
              </label>
              <select
                value={filters.language}
                onChange={(e) =>
                  setFilters({ ...filters, language: e.target.value })
                }
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">All Languages</option>
                {languages.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                value={filters.category}
                onChange={(e) =>
                  setFilters({ ...filters, category: e.target.value })
                }
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Difficulty
              </label>
              <select
                value={filters.difficulty}
                onChange={(e) =>
                  setFilters({ ...filters, difficulty: e.target.value })
                }
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">All Difficulties</option>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sort By
              </label>
              <select
                value={filters.sort}
                onChange={(e) =>
                  setFilters({ ...filters, sort: e.target.value })
                }
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="newest">Newest</option>
                <option value="pinned">Pinned First</option>
              </select>
            </div>
          </div>
        </div>

        {snippets.length === 0 ? (
          <div className="rounded-lg bg-white p-12 text-center shadow">
            <p className="text-gray-500">No snippets found.</p>
            <Link
              href="/snippets/new"
              className="mt-4 inline-block rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Create Your First Snippet
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {snippets.map((snippet) => (
              <SnippetCard
                key={snippet._id}
                snippet={{
                  _id: snippet._id,
                  title: snippet.title,
                  description: snippet.description,
                  code: snippet.code || "",
                  language: snippet.language,
                  tags: snippet.tags || [],
                  isPinned: snippet.isPinned,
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
    </AuthenticatedLayout>
  );
}
