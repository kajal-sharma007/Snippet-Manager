"use client";

import { useRouter, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import AuthenticatedLayout from "@/components/AuthenticatedLayout";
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
  updatedAt: string;
}

export default function SnippetDetailPage() {
  const router = useRouter();
  const params = useParams();
  const [snippet, setSnippet] = useState<Snippet | null>(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<Partial<Snippet>>({});
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (params.id) {
      fetchSnippet();
    }
  }, [params.id]);

  const fetchSnippet = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/snippets/${params.id}`);
      if (response.ok) {
        const data = await response.json();
        setSnippet(data);
        setEditData(data);
      } else {
        router.push("/snippets");
      }
    } catch (error) {
      console.error("Error fetching snippet:", error);
      router.push("/snippets");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (snippet?.code) {
      try {
        await navigator.clipboard.writeText(snippet.code);
        showToast("Code copied to clipboard!", "success");
      } catch (error) {
        console.error("Failed to copy:", error);
        showToast("Failed to copy code", "error");
      }
    }
  };

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this snippet?")) {
      return;
    }

    try {
      const response = await fetch(`/api/snippets/${params.id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        showToast("Snippet deleted successfully", "success");
        router.push("/snippets");
      } else {
        showToast("Failed to delete snippet", "error");
      }
    } catch (error) {
      console.error("Error deleting snippet:", error);
      showToast("Failed to delete snippet", "error");
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const response = await fetch(`/api/snippets/${params.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(editData),
      });

      if (response.ok) {
        const updated = await response.json();
        setSnippet(updated);
        setEditData(updated);
        setIsEditing(false);
        showToast("Snippet updated successfully", "success");
      } else {
        showToast("Failed to update snippet", "error");
      }
    } catch (error) {
      console.error("Error updating snippet:", error);
      showToast("Failed to update snippet", "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleRevisionNeeded = async () => {
    try {
      const response = await fetch(`/api/snippets/${params.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          revisionNeeded: !snippet?.revisionNeeded,
        }),
      });

      if (response.ok) {
        const updated = await response.json();
        setSnippet(updated);
        setEditData(updated);
      }
    } catch (error) {
      console.error("Error updating snippet:", error);
    }
  };

  if (loading) {
    return (
      <AuthenticatedLayout headerTitle="Snippet">
        <div className="flex items-center justify-center py-12">
          <div className="text-lg">Loading...</div>
        </div>
      </AuthenticatedLayout>
    );
  }

  if (!snippet) {
    return null;
  }

  const displayData = isEditing ? editData : snippet;

  return (
    <AuthenticatedLayout headerTitle={snippet.title}>
        <div className="mb-6 flex items-center justify-between">
          <div>
            {isEditing ? (
              <input
                type="text"
                value={editData.title || ""}
                onChange={(e) =>
                  setEditData({ ...editData, title: e.target.value })
                }
                className="text-3xl font-bold text-gray-900 bg-transparent border-b-2 border-indigo-500 focus:outline-none"
              />
            ) : (
              <h1 className="text-3xl font-bold text-gray-900">{snippet.title}</h1>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!isEditing && (
              <>
                <button
                  onClick={handleCopy}
                  className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  Copy Code
                </button>
                <button
                  onClick={() => setIsEditing(true)}
                  className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Edit
                </button>
                <button
                  onClick={toggleRevisionNeeded}
                  className={`rounded-md px-4 py-2 text-sm font-medium ${
                    snippet.revisionNeeded
                      ? "bg-red-100 text-red-800 hover:bg-red-200"
                      : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                  }`}
                >
                  {snippet.revisionNeeded
                    ? "Mark as Reviewed"
                    : "Mark as Revision Needed"}
                </button>
                <button
                  onClick={handleDelete}
                  className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                >
                  Delete
                </button>
              </>
            )}
            {isEditing && (
              <>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setEditData(snippet);
                  }}
                  className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save"}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="mb-6 space-y-4">
          {isEditing ? (
            <textarea
              value={editData.description || ""}
              onChange={(e) =>
                setEditData({ ...editData, description: e.target.value })
              }
              rows={3}
              className="block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
              placeholder="Description"
            />
          ) : (
            snippet.description && (
              <p className="text-gray-600">{snippet.description}</p>
            )
          )}

          <div className="flex items-center gap-4 flex-wrap">
            <span className="rounded-full bg-indigo-100 px-3 py-1 text-sm font-medium text-indigo-800">
              {snippet.language}
            </span>
            {snippet.difficulty && (
              <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-800">
                {snippet.difficulty}
              </span>
            )}
            {snippet.category && (
              <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800">
                {snippet.category}
              </span>
            )}
            {snippet.isPinned && (
              <span className="rounded-full bg-yellow-100 px-3 py-1 text-sm font-medium text-yellow-800">
                📌 Pinned
              </span>
            )}
            {snippet.revisionNeeded && (
              <span className="rounded-full bg-red-100 px-3 py-1 text-sm font-medium text-red-800">
                Revision Needed
              </span>
            )}
          </div>

          {snippet.tags && snippet.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {snippet.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="rounded bg-gray-100 px-2 py-1 text-sm text-gray-600"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg bg-white p-6 shadow">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Code Preview</h2>
            {isEditing && (
              <select
                value={editData.language || "javascript"}
                onChange={(e) =>
                  setEditData({ ...editData, language: e.target.value })
                }
                className="rounded-md border border-gray-300 px-3 py-1 text-sm"
              >
                <option value="javascript">JavaScript</option>
                <option value="typescript">TypeScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="cpp">C++</option>
                <option value="c">C</option>
                <option value="csharp">C#</option>
                <option value="php">PHP</option>
                <option value="ruby">Ruby</option>
                <option value="go">Go</option>
                <option value="rust">Rust</option>
                <option value="swift">Swift</option>
                <option value="kotlin">Kotlin</option>
                <option value="html">HTML</option>
                <option value="css">CSS</option>
                <option value="sql">SQL</option>
                <option value="json">JSON</option>
                <option value="xml">XML</option>
                <option value="yaml">YAML</option>
                <option value="markdown">Markdown</option>
              </select>
            )}
          </div>
          <div className="border border-gray-300 rounded-md overflow-hidden">
            {isEditing ? (
              <Editor
                height="500px"
                language={editData.language || "javascript"}
                value={editData.code || ""}
                onChange={(value) =>
                  setEditData({ ...editData, code: value || "" })
                }
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  wordWrap: "on",
                }}
              />
            ) : (
              <Editor
                height="500px"
                language={snippet.language}
                value={snippet.code}
                theme="vs-dark"
                options={{
                  readOnly: true,
                  minimap: { enabled: false },
                  fontSize: 14,
                  wordWrap: "on",
                }}
              />
            )}
          </div>
        </div>
    </AuthenticatedLayout>
  );
}
