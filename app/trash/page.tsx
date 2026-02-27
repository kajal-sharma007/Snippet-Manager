"use client";

import { useEffect, useState } from "react";
import AuthenticatedLayout from "@/components/AuthenticatedLayout";

interface Snippet {
  _id: string;
  title: string;
  description?: string;
  language: string;
  deletedAt?: string;
}

export default function TrashPage() {
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDeletedSnippets();
  }, []);

  const fetchDeletedSnippets = async () => {
    try {
      setLoading(true);
      // Note: This assumes you have a deleted flag or soft delete mechanism
      // For now, we'll show an empty state since the API doesn't support deleted snippets yet
      setSnippets([]);
    } catch (error) {
      console.error("Error fetching deleted snippets:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (id: string) => {
    // Implement restore functionality
    console.log("Restore snippet:", id);
  };

  const handlePermanentDelete = async (id: string) => {
    if (!confirm("Are you sure you want to permanently delete this snippet? This action cannot be undone.")) {
      return;
    }
    // Implement permanent delete
    console.log("Permanently delete snippet:", id);
  };

  if (loading) {
    return (
      <AuthenticatedLayout headerTitle="Trash">
        <div className="flex items-center justify-center py-12">
          <div className="text-lg">Loading...</div>
        </div>
      </AuthenticatedLayout>
    );
  }

  return (
    <AuthenticatedLayout headerTitle="Trash">
      {snippets.length === 0 ? (
        <div className="rounded-lg bg-white p-12 text-center shadow-sm border border-gray-100">
          <div className="text-6xl mb-4">🗑</div>
          <p className="text-gray-500 text-lg mb-2">Trash is empty</p>
          <p className="text-gray-400 text-sm">
            Deleted snippets will appear here. They can be restored or permanently deleted.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-4 mb-6">
            <p className="text-sm text-yellow-800">
              <strong>Note:</strong> Snippets in trash will be automatically deleted after 30 days.
            </p>
          </div>
          {snippets.map((snippet) => (
            <div
              key={snippet._id}
              className="rounded-lg bg-white p-6 shadow-sm border border-gray-100"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {snippet.title}
                  </h3>
                  {snippet.description && (
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                      {snippet.description}
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-800">
                      {snippet.language}
                    </span>
                    {snippet.deletedAt && (
                      <span className="text-xs text-gray-500">
                        Deleted {new Date(snippet.deletedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-4">
                  <button
                    onClick={() => handleRestore(snippet._id)}
                    className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
                  >
                    Restore
                  </button>
                  <button
                    onClick={() => handlePermanentDelete(snippet._id)}
                    className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 transition-colors"
                  >
                    Delete Forever
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AuthenticatedLayout>
  );
}
