"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useToast } from "./Toast";

export interface SnippetCardProps {
  snippet: {
    _id: string;
    title: string;
    description?: string;
    code: string;
    language: string;
    tags: string[];
    isPinned: boolean;
    createdAt: string;
    updatedAt?: string;
  };
  onPinToggle?: (snippet: SnippetCardProps["snippet"]) => Promise<void>;
  onDelete?: (id: string, title: string) => Promise<void>;
  showActions?: boolean;
  animatingStars?: Set<string>;
}

// Color mapping for languages
const getLanguageColor = (language: string): string => {
  const colors: { [key: string]: string } = {
    javascript: "bg-yellow-100 text-yellow-800",
    typescript: "bg-blue-100 text-blue-800",
    python: "bg-green-100 text-green-800",
    java: "bg-orange-100 text-orange-800",
    cpp: "bg-purple-100 text-purple-800",
    c: "bg-gray-100 text-gray-800",
    csharp: "bg-indigo-100 text-indigo-800",
    php: "bg-pink-100 text-pink-800",
    ruby: "bg-red-100 text-red-800",
    go: "bg-cyan-100 text-cyan-800",
    rust: "bg-orange-100 text-orange-800",
    swift: "bg-red-100 text-red-800",
    kotlin: "bg-purple-100 text-purple-800",
    html: "bg-orange-100 text-orange-800",
    css: "bg-blue-100 text-blue-800",
    sql: "bg-indigo-100 text-indigo-800",
    json: "bg-gray-100 text-gray-800",
    xml: "bg-yellow-100 text-yellow-800",
    yaml: "bg-purple-100 text-purple-800",
    markdown: "bg-gray-100 text-gray-800",
  };
  return colors[language.toLowerCase()] || "bg-gray-100 text-gray-800";
};

const getCodePreview = (code: string, maxLines: number = 6): string => {
  if (!code) return "";
  const lines = code.split("\n");
  return lines.slice(0, maxLines).join("\n");
};

// Map common language names to Prism language identifiers
const mapLanguageToPrism = (language: string): string => {
  const langMap: { [key: string]: string } = {
    javascript: "javascript",
    typescript: "typescript",
    python: "python",
    java: "java",
    cpp: "cpp",
    c: "c",
    csharp: "csharp",
    php: "php",
    ruby: "ruby",
    go: "go",
    rust: "rust",
    swift: "swift",
    kotlin: "kotlin",
    html: "html",
    css: "css",
    sql: "sql",
    json: "json",
    xml: "xml",
    yaml: "yaml",
    markdown: "markdown",
    bash: "bash",
    shell: "bash",
  };
  return langMap[language.toLowerCase()] || "javascript";
};

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInMs = now.getTime() - date.getTime();
  const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

  if (diffInDays === 0) {
    return "Today";
  } else if (diffInDays === 1) {
    return "Yesterday";
  } else if (diffInDays < 7) {
    return `${diffInDays} days ago`;
  } else if (diffInDays < 30) {
    const weeks = Math.floor(diffInDays / 7);
    return `${weeks} week${weeks > 1 ? "s" : ""} ago`;
  } else {
    return date.toLocaleDateString();
  }
};

// Code Highlighter Component
function CodeHighlighter({ code, language }: { code: string; language: string }) {
  const [highlighter, setHighlighter] = useState<any>(null);
  const [style, setStyle] = useState<any>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      import("react-syntax-highlighter").then((mod) => {
        setHighlighter(() => mod.Prism);
        import("react-syntax-highlighter/dist/esm/styles/prism").then((styleMod) => {
          setStyle(styleMod.vscDarkPlus);
        });
      });
    }
  }, []);

  if (!highlighter || !style) {
    return (
      <pre className="text-xs text-gray-300 bg-[#1e1e1e] p-2 font-mono overflow-hidden max-h-[120px]">
        <code>{code}</code>
      </pre>
    );
  }

  const Highlighter = highlighter;
  return (
    <Highlighter
      language={language}
      style={style}
      customStyle={{
        margin: 0,
        padding: "0.5rem",
        fontSize: "0.75rem",
        lineHeight: "1.4",
        maxHeight: "120px",
        overflow: "hidden",
        background: "transparent",
      }}
      showLineNumbers={false}
      PreTag="div"
    >
      {code}
    </Highlighter>
  );
}

export default function SnippetCard({
  snippet,
  onPinToggle,
  onDelete,
  showActions = true,
  animatingStars = new Set(),
}: SnippetCardProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const { showToast } = useToast();

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast("Code copied to clipboard!", "success");
    } catch (error) {
      console.error("Failed to copy:", error);
      showToast("Failed to copy code", "error");
    }
  };

  const handleEdit = (id: string) => {
    router.push(`/snippets/${id}`);
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) {
      return;
    }

    setIsDeleting(true);
    try {
      if (onDelete) {
        await onDelete(id, title);
      } else {
        const response = await fetch(`/api/snippets/${id}`, {
          method: "DELETE",
        });

        if (response.ok) {
          // Reload page or handle deletion
          window.location.reload();
        } else {
          showToast("Failed to delete snippet", "error");
        }
      }
    } catch (error) {
      console.error("Error deleting snippet:", error);
      showToast("Failed to delete snippet", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCardClick = () => {
    router.push(`/snippets/${snippet._id}`);
  };

  return (
    <div 
      onClick={handleCardClick}
      className="rounded-lg border border-gray-200 bg-white p-4 hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer"
    >
      {/* Header with Language Badge and Pin Toggle */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2 py-1 text-xs font-medium ${getLanguageColor(
              snippet.language
            )}`}
          >
            {snippet.language}
          </span>
        </div>
        {onPinToggle && (
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onPinToggle(snippet);
            }}
            className={`group relative p-1.5 rounded-full transition-all duration-300 ${
              snippet.isPinned
                ? "text-yellow-500 hover:text-yellow-600 hover:bg-yellow-50"
                : "text-gray-300 hover:text-yellow-400 hover:bg-gray-50"
            }`}
            title={snippet.isPinned ? "Unpin snippet" : "Pin snippet"}
          >
            <svg
              className={`w-5 h-5 transition-all duration-300 ${
                snippet.isPinned
                  ? "fill-current"
                  : "fill-none stroke-current"
              } ${
                animatingStars.has(snippet._id)
                  ? snippet.isPinned
                    ? "star-pin-animate"
                    : "star-unpin-animate"
                  : snippet.isPinned
                  ? "scale-110 rotate-12"
                  : "group-hover:scale-110"
              }`}
              viewBox="0 0 24 24"
              strokeWidth={snippet.isPinned ? 0 : 1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
              />
            </svg>
            {/* Animation ring effect when pinned */}
            {snippet.isPinned && (
              <span className="absolute inset-0 rounded-full bg-yellow-200 opacity-20 animate-ping" />
            )}
            {/* Sparkle effect on hover when unpinned */}
            {!snippet.isPinned && (
              <span className="absolute inset-0 rounded-full bg-yellow-100 opacity-0 group-hover:opacity-30 transition-opacity duration-300" />
            )}
          </button>
        )}
      </div>

      {/* Title */}
      <div className="mb-2">
        <h4 className="font-semibold text-gray-900 hover:text-indigo-600 transition-colors">
          {snippet.title}
        </h4>
      </div>

      {/* Code Preview with Syntax Highlighting */}
      {snippet.code && (
        <div className="mb-3 rounded overflow-hidden border border-gray-200 bg-[#1e1e1e]">
          {typeof window !== "undefined" ? (
            <CodeHighlighter
              code={getCodePreview(snippet.code, 6)}
              language={mapLanguageToPrism(snippet.language)}
            />
          ) : (
            <pre className="text-xs text-gray-300 bg-[#1e1e1e] p-2 font-mono overflow-hidden max-h-[120px]">
              <code>{getCodePreview(snippet.code, 6)}</code>
            </pre>
          )}
        </div>
      )}

      {/* Tags */}
      {snippet.tags && snippet.tags.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1">
          {snippet.tags.slice(0, 4).map((tag, idx) => (
            <Link
              key={idx}
              href={`/tags?tag=${encodeURIComponent(tag)}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center rounded bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 transition-colors"
            >
              #{tag}
            </Link>
          ))}
          {snippet.tags.length > 4 && (
            <span className="inline-flex items-center rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
              +{snippet.tags.length - 4}
            </span>
          )}
        </div>
      )}

      {/* Footer with Date and Actions */}
      {showActions && (
        <div className="flex items-center justify-between pt-3 border-t border-gray-100">
          <span className="text-xs text-gray-500">
            {formatDate(snippet.updatedAt || snippet.createdAt)}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleCopy(snippet.code);
              }}
              className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
              title="Copy code"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleEdit(snippet._id);
              }}
              className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
              title="Edit snippet"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                handleDelete(snippet._id, snippet.title);
              }}
              disabled={isDeleting}
              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
              title="Delete snippet"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
