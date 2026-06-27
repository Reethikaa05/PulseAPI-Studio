"use client";

import { useState } from "react";
import { Collection, HistoryEntry, RequestConfig, METHOD_COLORS } from "@/lib/types";
import toast from "react-hot-toast";

interface Props {
  collections: Collection[];
  history: HistoryEntry[];
  onOpenRequest: (req: RequestConfig) => void;
  onOpenHistory: (entry: HistoryEntry) => void;
  onCreateCollection: (name: string) => void;
  onRenameCollection: (id: string, name: string) => void;
  onDeleteCollection: (id: string) => void;
  onDeleteRequest: (id: string) => void;
  onClearHistory: () => void;
  onExportCollection: (id: string, name: string) => void;
  onImportCollection: (file: File) => void;
}

export default function Sidebar({
  collections,
  history,
  onOpenRequest,
  onOpenHistory,
  onCreateCollection,
  onRenameCollection,
  onDeleteCollection,
  onDeleteRequest,
  onClearHistory,
  onExportCollection,
  onImportCollection,
}: Props) {
  const [tab, setTab] = useState<"collections" | "history">("collections");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const toggle = (id: string) => setExpanded((e) => ({ ...e, [id]: !e[id] }));

  const filteredCollections = collections
    .map((c) => ({
      ...c,
      requests: c.requests.filter((r) => r.name.toLowerCase().includes(search.toLowerCase())),
    }))
    .filter((c) => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.requests.length);

  return (
    <div className="w-72 bg-pm-panel border-r border-pm-border flex flex-col h-full">
      <div className="flex border-b border-pm-border text-sm">
        <button
          onClick={() => setTab("collections")}
          className={`flex-1 py-2.5 ${tab === "collections" ? "tab-active" : "text-pm-textDim"}`}
        >
          Collections
        </button>
        <button
          onClick={() => setTab("history")}
          className={`flex-1 py-2.5 ${tab === "history" ? "tab-active" : "text-pm-textDim"}`}
        >
          History
        </button>
      </div>

      <div className="p-2 border-b border-pm-border">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search..."
          className="w-full bg-pm-bg border border-pm-border rounded px-2 py-1.5 text-sm outline-none"
        />
      </div>

      <div className="flex-1 overflow-y-auto">
        {tab === "collections" && (
          <div className="p-2 space-y-1">
            <button
              onClick={() => {
                const name = prompt("Collection name:");
                if (name) onCreateCollection(name);
              }}
              className="w-full text-left text-xs text-pm-orange hover:bg-pm-panel2 rounded px-2 py-1.5"
            >
              + New Collection
            </button>
            <label className="w-full text-left text-xs text-pm-textDim hover:bg-pm-panel2 rounded px-2 py-1.5 cursor-pointer block">
              ⬆ Import Collection (Postman v2 JSON)
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportCollection(file);
                  e.target.value = "";
                }}
              />
            </label>
            {filteredCollections.map((col) => (
              <div key={col.id}>
                <div
                  className="flex items-center justify-between px-2 py-1.5 rounded hover:bg-pm-panel2 cursor-pointer group"
                  onClick={() => toggle(col.id)}
                >
                  <span className="text-sm flex items-center gap-1.5">
                    <span className="text-pm-textDim text-xs">{expanded[col.id] ? "▾" : "▸"}</span>
                    {col.name}
                  </span>
                  <div className="hidden group-hover:flex gap-2 text-xs">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onExportCollection(col.id, col.name);
                      }}
                      title="Export as Postman v2 JSON"
                    >
                      ⬇
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const name = prompt("Rename collection:", col.name);
                        if (name) onRenameCollection(col.id, name);
                      }}
                      title="Rename"
                    >
                      ✎
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Delete collection "${col.name}"?`)) onDeleteCollection(col.id);
                      }}
                      title="Delete"
                      className="hover:text-pm-del"
                    >
                      🗑
                    </button>
                  </div>
                </div>
                {expanded[col.id] && (
                  <div className="ml-4 space-y-0.5">
                    {col.requests.length === 0 && (
                      <div className="text-xs text-pm-textDim px-2 py-1">No saved requests</div>
                    )}
                    {col.requests.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between px-2 py-1 rounded hover:bg-pm-panel2 cursor-pointer group text-sm"
                        onClick={() => onOpenRequest(r)}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span className={`method-badge w-10 ${METHOD_COLORS[r.method]}`}>{r.method}</span>
                          <span className="truncate">{r.name}</span>
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (r.id && confirm(`Delete request "${r.name}"?`)) onDeleteRequest(r.id);
                          }}
                          className="hidden group-hover:inline text-xs hover:text-pm-del"
                        >
                          🗑
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === "history" && (
          <div className="p-2 space-y-0.5">
            {history.length === 0 && (
              <div className="text-xs text-pm-textDim px-2 py-2">No requests sent yet.</div>
            )}
            {history.map((h) => (
              <div
                key={h.id}
                className="flex items-center justify-between px-2 py-1.5 rounded hover:bg-pm-panel2 cursor-pointer text-sm"
                onClick={() => onOpenHistory(h)}
              >
                <span className="flex items-center gap-2 truncate">
                  <span className={`method-badge w-10 ${METHOD_COLORS[h.method] || "text-pm-textDim"}`}>
                    {h.method}
                  </span>
                  <span className="truncate text-pm-textDim">{h.url}</span>
                </span>
                {h.status_code && (
                  <span className={h.status_code < 400 ? "text-pm-get text-xs" : "text-pm-del text-xs"}>
                    {h.status_code}
                  </span>
                )}
                {h.error && <span className="text-pm-del text-xs">err</span>}
              </div>
            ))}
            {history.length > 0 && (
              <button
                onClick={() => {
                  if (confirm("Clear all history?")) {
                    onClearHistory();
                    toast.success("History cleared");
                  }
                }}
                className="w-full text-left text-xs text-pm-textDim hover:text-pm-del px-2 py-2"
              >
                Clear all history
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
