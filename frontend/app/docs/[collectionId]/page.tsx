"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import * as api from "@/lib/api";
import { Collection, RequestConfig, KV } from "@/lib/types";
import { useTheme } from "@/lib/theme";
import { generateSnippet, SnippetLang } from "@/lib/snippets";

export default function CollectionDocsPage({ params }: { params: { collectionId: string } }) {
  const { theme, toggle: toggleTheme } = useTheme();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Snippet language state per request: mapping requestId -> SnippetLang
  const [snippetLangs, setSnippetLangs] = useState<Record<string, SnippetLang>>({});

  useEffect(() => {
    loadCollection();
  }, [params.collectionId]);

  const loadCollection = async () => {
    try {
      setLoading(true);
      const cols = await api.getCollections();
      const col = cols.find((c: Collection) => c.id === params.collectionId) || null;
      setCollection(col);
      
      // Initialize snippet languages
      if (col) {
        const langs: Record<string, SnippetLang> = {};
        col.requests.forEach((r: RequestConfig) => {
          langs[r.id!] = "curl";
        });
        setSnippetLangs(langs);
      }
    } catch {
      toast.error("Failed to load collection details");
    } finally {
      setLoading(false);
    }
  };

  const setLangForRequest = (reqId: string, lang: SnippetLang) => {
    setSnippetLangs(prev => ({ ...prev, [reqId]: lang }));
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied!");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-pm-bg text-pm-text flex items-center justify-center font-sans">
        <div className="text-sm text-pm-textDim">Loading documentation...</div>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="min-h-screen bg-pm-bg text-pm-text flex flex-col items-center justify-center font-sans gap-4">
        <div className="text-sm text-pm-textDim">Collection not found</div>
        <Link href="/docs" className="text-xs text-pm-orange hover:underline">
          Back to Collections
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-pm-bg text-pm-text font-sans">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-pm-border bg-pm-panel sticky top-0 z-50">
        <div className="flex items-center gap-6">
          <Link href="/workspace" className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-pm-orange flex items-center justify-center font-bold text-xs text-white">
              A
            </div>
            <span className="font-semibold text-sm">APIClient</span>
          </Link>
          <span className="text-xs text-pm-textDim">/</span>
          <Link href="/docs" className="text-xs text-pm-textDim hover:text-pm-text">
            API Documentation
          </Link>
          <span className="text-xs text-pm-textDim">/</span>
          <span className="text-sm font-semibold truncate max-w-[200px]">{collection.name}</span>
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

      {/* Two-Column Docs Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Nav Pane */}
        <div className="w-64 border-r border-pm-border bg-pm-panel p-4 overflow-y-auto hidden md:flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-pm-textDim">
              Introduction
            </span>
            <a href="#intro" className="text-xs hover:text-pm-orange font-medium text-pm-text py-1 block">
              Overview
            </a>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-pm-textDim">
              API Reference
            </span>
            <div className="flex flex-col gap-1">
              {collection.requests.map((r) => (
                <a
                  key={r.id}
                  href={`#req-${r.id}`}
                  className="flex items-center gap-2 text-xs text-pm-textDim hover:text-pm-orange py-1 truncate block"
                >
                  <span className="font-bold text-[9px] uppercase tracking-wider scale-90 w-8 text-center bg-pm-bg rounded py-0.5 border border-pm-border">
                    {r.method}
                  </span>
                  <span className="truncate">{r.name}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto scroll-smooth">
          {/* Collection Intro */}
          <div id="intro" className="max-w-5xl mx-auto px-8 py-10 border-b border-pm-border">
            <h1 className="text-2xl font-bold mb-3">{collection.name}</h1>
            <p className="text-sm text-pm-textDim leading-relaxed max-w-3xl">
              {collection.description || "Welcome to the API reference. Below you will find details on how to interact with the endpoints in this collection, including query parameters, request headers, request bodies, sample code, and mock responses."}
            </p>
          </div>

          {/* Endpoints List */}
          <div className="max-w-5xl mx-auto px-8 py-4 flex flex-col gap-16">
            {collection.requests.map((r) => {
              const lang = snippetLangs[r.id!] || "curl";
              const snippet = generateSnippet(lang, r);
              
              // Safe mock settings retrieval
              const mockCode = r.mock_response_code ?? 200;
              const mockBody = r.mock_response_body ?? '{"message": "Mock response"}';
              const mockHeaders = r.mock_response_headers ?? [];

              return (
                <div
                  key={r.id}
                  id={`req-${r.id}`}
                  className="grid grid-cols-1 lg:grid-cols-2 gap-8 border-b border-pm-border/30 pb-16 last:border-0"
                >
                  {/* Left Column: Details */}
                  <div className="flex flex-col gap-5 min-w-0">
                    <div className="flex flex-col gap-2">
                      <span className="text-xs text-pm-orange font-semibold">Endpoint</span>
                      <h2 className="text-lg font-bold">{r.name}</h2>
                    </div>

                    {/* Method & URL */}
                    <div className="flex items-center gap-2 bg-pm-panel border border-pm-border rounded p-2.5 font-mono text-xs overflow-x-auto whitespace-nowrap">
                      <span className="font-bold text-[10px] text-pm-orange uppercase">
                        {r.method}
                      </span>
                      <span className="text-pm-text truncate select-all">
                        {r.url || "/"}
                      </span>
                    </div>

                    {/* Parameters Table */}
                    {r.params && r.params.filter((p) => p.enabled && p.key).length > 0 && (
                      <div className="flex flex-col gap-2">
                        <h4 className="text-xs font-semibold text-pm-textDim uppercase tracking-wider">
                          Query Parameters
                        </h4>
                        <div className="border border-pm-border rounded overflow-hidden text-xs">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-pm-panel border-b border-pm-border text-pm-textDim">
                                <th className="p-2 font-semibold">Parameter</th>
                                <th className="p-2 font-semibold">Value</th>
                              </tr>
                            </thead>
                            <tbody>
                              {r.params.filter((p) => p.enabled && p.key).map((p, idx) => (
                                <tr key={idx} className="border-b border-pm-border/50 last:border-0">
                                  <td className="p-2 font-mono text-pm-orange">{p.key}</td>
                                  <td className="p-2 font-mono text-pm-textDim">{p.value}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Headers Table */}
                    {r.headers && r.headers.filter((h) => h.enabled && h.key).length > 0 && (
                      <div className="flex flex-col gap-2">
                        <h4 className="text-xs font-semibold text-pm-textDim uppercase tracking-wider">
                          Headers
                        </h4>
                        <div className="border border-pm-border rounded overflow-hidden text-xs">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-pm-panel border-b border-pm-border text-pm-textDim">
                                <th className="p-2 font-semibold">Header</th>
                                <th className="p-2 font-semibold">Value</th>
                              </tr>
                            </thead>
                            <tbody>
                              {r.headers.filter((h) => h.enabled && h.key).map((h, idx) => (
                                <tr key={idx} className="border-b border-pm-border/50 last:border-0">
                                  <td className="p-2 font-mono text-pm-textDim">{h.key}</td>
                                  <td className="p-2 font-mono">{h.value}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Request Body */}
                    {r.body_mode !== "none" && (
                      <div className="flex flex-col gap-2">
                        <h4 className="text-xs font-semibold text-pm-textDim uppercase tracking-wider">
                          Request Body ({r.body_mode})
                        </h4>
                        {r.body_mode === "raw" && r.body_raw && (
                          <pre className="bg-pm-panel border border-pm-border rounded p-3 font-mono text-xs text-pm-textDim overflow-x-auto whitespace-pre-wrap max-h-40">
                            {r.body_raw}
                          </pre>
                        )}
                        {r.body_mode !== "raw" && r.body_form && r.body_form.filter(b => b.enabled && b.key).length > 0 && (
                          <div className="border border-pm-border rounded overflow-hidden text-xs">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="bg-pm-panel border-b border-pm-border text-pm-textDim">
                                  <th className="p-2 font-semibold">Field</th>
                                  <th className="p-2 font-semibold">Value</th>
                                </tr>
                              </thead>
                              <tbody>
                                {r.body_form.filter(b => b.enabled && b.key).map((b, idx) => (
                                  <tr key={idx} className="border-b border-pm-border/50 last:border-0">
                                    <td className="p-2 font-mono">{b.key}</td>
                                    <td className="p-2 font-mono text-pm-textDim">{b.value}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right Column: Code & Response samples */}
                  <div className="flex flex-col gap-4 min-w-0 bg-pm-panel/40 border border-pm-border/50 rounded-lg p-4">
                    {/* Code Snippet header */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase font-bold text-pm-textDim">
                          Client Code Example
                        </span>
                        <button
                          onClick={() => copyToClipboard(snippet)}
                          className="text-[10px] text-pm-orange hover:text-white"
                        >
                          Copy Code
                        </button>
                      </div>

                      {/* Language Selector */}
                      <div className="flex gap-2 text-[10px] font-semibold border-b border-pm-border pb-2">
                        {(["curl", "fetch", "python"] as const).map((l) => (
                          <button
                            key={l}
                            onClick={() => setLangForRequest(r.id!, l)}
                            className={`px-2 py-0.5 rounded capitalize ${
                              lang === l ? "bg-pm-orange text-white" : "text-pm-textDim hover:text-white"
                            }`}
                          >
                            {l === "fetch" ? "JS Fetch" : l === "python" ? "Python" : l}
                          </button>
                        ))}
                      </div>

                      {/* Snippet Block */}
                      <pre className="font-mono text-[10px] bg-pm-bg border border-pm-border rounded p-3 text-pm-textDim overflow-x-auto whitespace-pre leading-relaxed max-h-56">
                        {snippet}
                      </pre>
                    </div>

                    {/* Mock Response preview */}
                    <div className="flex flex-col gap-2 mt-2">
                      <div className="flex items-center justify-between border-t border-pm-border/40 pt-4">
                        <span className="text-[10px] uppercase font-bold text-pm-textDim">
                          Example Mock Response
                        </span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          mockCode >= 200 && mockCode < 300
                            ? "bg-pm-get/10 text-pm-get"
                            : "bg-pm-del/10 text-pm-del"
                        }`}>
                          HTTP {mockCode}
                        </span>
                      </div>

                      {/* Response Headers */}
                      {mockHeaders.filter(h => h.enabled && h.key).length > 0 && (
                        <div className="flex flex-col gap-1 text-[10px] font-mono text-pm-textDim bg-pm-bg p-2 rounded border border-pm-border">
                          {mockHeaders.filter(h => h.enabled && h.key).map((h, idx) => (
                            <div key={idx} className="flex">
                              <span className="font-semibold">{h.key}:</span>
                              <span className="ml-1">{h.value}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Response Body */}
                      <pre className="font-mono text-[10px] bg-pm-bg border border-pm-border rounded p-3 text-pm-textDim overflow-x-auto whitespace-pre max-h-56">
                        {mockBody}
                      </pre>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
