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
  code: string;
  language: string;
  category?: string;
  tags: string[];
  difficulty?: string;
  isPinned: boolean;
  revisionNeeded: boolean;
  createdAt: string;
  updatedAt?: string;
}

export default function PinnedPage() {
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [loading, setLoading] = useState(true);
  const [animatingStars, setAnimatingStars] = useState<Set<string>>(new Set());
  const { showToast } = useToast();

  useEffect(() => {
    fetchPinnedSnippets();
  }, []);

  const fetchPinnedSnippets = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/snippets?sort=pinned");
      if (response.ok) {
        const data = await response.json();
        // Filter to only show pinned snippets
        const pinned = data.filter((s: Snippet) => s.isPinned);
        setSnippets(pinned);
      }
    } catch (error) {
      console.error("Error fetching pinned snippets:", error);
    } finally {
      setLoading(false);
    }
  };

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
        return;
      }

      // If unpinned, remove from list
      if (!newPinStatus) {
        setSnippets((prev) => prev.filter((s) => s._id !== snippet._id));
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
      <AuthenticatedLayout headerTitle="Pinned Snippets">
        <div className="flex items-center justify-center py-12">
          <div className="text-lg">Loading...</div>
        </div>
      </AuthenticatedLayout>
    );
  }

  return (
    <AuthenticatedLayout headerTitle="Pinned Snippets">
      {snippets.length === 0 ? (
        <div className="rounded-lg bg-white p-12 text-center shadow-sm border border-gray-100">
          <div className="text-6xl mb-4">📌</div>
          <p className="text-gray-500 text-lg mb-2">No pinned snippets yet</p>
          <p className="text-gray-400 text-sm mb-4">
            Pin your favorite snippets to access them quickly
          </p>
          <Link
            href="/snippets/new"
            className="inline-block rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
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
