"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import * as api from "@/lib/api";
import { Collection } from "@/lib/types";
import { useTheme } from "@/lib/theme";

export default function DocsPage() {
  const { theme, toggle: toggleTheme } = useTheme();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollections = async () => {
    try {
      setLoading(true);
      const data = await api.getCollections();
      setCollections(data);
    } catch {
      toast.error("Failed to load collections");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-pm-bg text-pm-text font-sans">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-pm-border bg-pm-panel">
        <div className="flex items-center gap-6">
          <Link href="/workspace" className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-pm-orange flex items-center justify-center font-bold text-xs text-white">
              A
            </div>
            <span className="font-semibold text-sm">APIClient</span>
          </Link>
          <span className="text-xs text-pm-textDim">/</span>
          <span className="text-sm font-medium">API Documentation</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/workspace" className="text-xs text-pm-orange hover:underline">
            Back to Workspace
          </Link>
          <button
            onClick={toggleTheme}
            className="text-pm-textDim hover:text-pm-text text-sm border border-pm-border rounded px-2.5 py-1"
          >
            {theme === "dark" ? "🌙 Dark" : "☀️ Light"}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 max-w-4xl w-full mx-auto p-8 flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold">Generated API Documentation</h1>
          <p className="text-sm text-pm-textDim leading-relaxed">
            Auto-generate beautiful, interactive API reference docs directly from your request collections. Select a collection below to view or share its documentation site.
          </p>
        </div>

        {loading ? (
          <div className="py-8 text-sm text-pm-textDim">Loading API collections...</div>
        ) : collections.length === 0 ? (
          <div className="py-12 border border-dashed border-pm-border rounded text-center text-sm text-pm-textDim flex flex-col items-center justify-center gap-2">
            <span>📚</span>
            <span>No collections found. Create a collection in the workspace to get started.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
            {collections.map((c) => (
              <Link
                key={c.id}
                href={`/docs/${c.id}`}
                className="bg-pm-panel border border-pm-border hover:border-pm-orange rounded-lg p-5 flex flex-col justify-between gap-4 transition-all group"
              >
                <div className="flex flex-col gap-1.5 min-w-0">
                  <h3 className="font-bold text-base group-hover:text-pm-orange truncate">
                    {c.name}
                  </h3>
                  <p className="text-xs text-pm-textDim line-clamp-2 h-8 leading-relaxed">
                    {c.description || "No description provided."}
                  </p>
                </div>
                <div className="flex items-center justify-between text-[11px] text-pm-textDim border-t border-pm-border/60 pt-3">
                  <span>{c.requests.length} API endpoints</span>
                  <span className="text-pm-orange group-hover:underline">
                    View API Reference &rarr;
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
