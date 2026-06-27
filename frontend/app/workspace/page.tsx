"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import toast from "react-hot-toast";
import {
  Collection,
  Environment,
  HistoryEntry,
  RequestConfig,
  SendResult,
  emptyRequest,
  METHOD_COLORS,
  Team,
} from "@/lib/types";
import * as api from "@/lib/api";
import Sidebar from "@/components/Sidebar";
import MethodSelector from "@/components/MethodSelector";
import KeyValueEditor from "@/components/KeyValueEditor";
import AuthEditor from "@/components/AuthEditor";
import BodyEditor from "@/components/BodyEditor";
import ResponseViewer from "@/components/ResponseViewer";
import EnvironmentBar from "@/components/EnvironmentBar";
import SaveRequestModal from "@/components/SaveRequestModal";
import CodeSnippetPanel from "@/components/CodeSnippetPanel";
import ScriptsPanel from "@/components/ScriptsPanel";
import TestResultsPanel from "@/components/TestResultsPanel";
import CookieManagerModal from "@/components/CookieManagerModal";
import { useTheme } from "@/lib/theme";
import { makeEnvProxy, runPreRequestScript, runTestScript, TestResult } from "@/lib/scriptRunner";
import Link from "next/link";

interface Tab {
  uid: string;
  config: RequestConfig;
  dirty: boolean;
  result: SendResult | null;
  testResults: TestResult[];
  testError?: string;
}

type RequestTabId = "params" | "headers" | "body" | "auth" | "scripts" | "code";

function makeTab(config: RequestConfig): Tab {
  return {
    uid: Math.random().toString(36).slice(2),
    config,
    dirty: !config.id,
    result: null,
    testResults: [],
  };
}

export default function WorkspacePage() {
  const { theme, toggle: toggleTheme } = useTheme();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [tabs, setTabs] = useState<Tab[]>([makeTab(emptyRequest())]);
  const [activeTab, setActiveTab] = useState(0);
  const [requestTab, setRequestTab] = useState<RequestTabId>("params");
  const [responseTab, setResponseTab] = useState<"response" | "tests">("response");
  const [activeEnv, setActiveEnv] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showCookies, setShowCookies] = useState(false);
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;

  const refreshAll = useCallback(async () => {
    const [cols, envs, hist] = await Promise.all([
      api.getCollections(workspaceId || "personal"),
      api.getEnvironments(),
      api.getHistory(),
    ]);
    setCollections(cols);
    setEnvironments(envs);
    setHistory(hist);
  }, [workspaceId]);

  useEffect(() => {
    refreshAll().catch(() => toast.error("Could not reach backend. Is it running on :8000?"));
  }, [refreshAll]);

  useEffect(() => {
    api.getTeams().then(setTeams).catch(() => {});
  }, []);

  const current = tabs[activeTab];

  const updateCurrent = (patch: Partial<RequestConfig>) => {
    setTabs((prev) =>
      prev.map((t, i) => (i === activeTab ? { ...t, config: { ...t.config, ...patch }, dirty: true } : t))
    );
  };

  const openRequest = (req: RequestConfig) => {
    const existingIdx = tabs.findIndex((t) => t.config.id === req.id);
    if (existingIdx >= 0) {
      setActiveTab(existingIdx);
      return;
    }
    setTabs((prev) => [...prev, makeTab({ ...req, dirty: false } as RequestConfig)]);
    setActiveTab(tabs.length);
  };

  const openHistory = (entry: HistoryEntry) => {
    const snap = entry.request_snapshot || {};
    const req: RequestConfig = {
      name: `${entry.method} ${entry.url}`,
      method: entry.method as any,
      url: entry.url,
      params: snap.params || [{ key: "", value: "", enabled: true }],
      headers: snap.headers || [{ key: "", value: "", enabled: true }],
      body_mode: snap.body_mode || "none",
      body_raw: snap.body_raw || "",
      body_raw_type: snap.body_raw_type || "json",
      body_form: snap.body_form || [{ key: "", value: "", enabled: true }],
      auth_type: snap.auth_type || "none",
      auth_data: snap.auth_data || {},
      pre_request_script: snap.pre_request_script || "",
      test_script: snap.test_script || "",
    };
    setTabs((prev) => [...prev, makeTab(req)]);
    setActiveTab(tabs.length);
  };

  const newTab = () => {
    setTabs((prev) => [...prev, makeTab(emptyRequest())]);
    setActiveTab(tabs.length);
  };

  const closeTab = (idx: number) => {
    setTabs((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      return next.length ? next : [makeTab(emptyRequest())];
    });
    setActiveTab((prev) => Math.max(0, prev >= idx ? prev - 1 : prev));
  };

  const send = useCallback(async () => {
    const tabIdx = activeTabRef.current;
    const cfg = tabs[tabIdx]?.config;
    if (!cfg) return;
    if (!cfg.url) {
      toast.error("Enter a URL first");
      return;
    }

    // Build env var map for scripts (from active environment, if any)
    const env = environments.find((e) => e.id === activeEnv);
    const baseVars: Record<string, string> = {};
    (env?.variables || []).forEach((v) => {
      if (v.enabled) baseVars[v.key] = v.value;
    });
    const envProxy = makeEnvProxy(baseVars);

    const preResult = runPreRequestScript(cfg.pre_request_script, envProxy);
    if (preResult.error) {
      toast.error(`Pre-request script error: ${preResult.error}`);
    }

    setSending(true);
    try {
      const result = await api.sendRequest({
        method: cfg.method,
        url: cfg.url,
        params: cfg.params,
        headers: cfg.headers,
        body_mode: cfg.body_mode,
        body_raw: cfg.body_raw,
        body_raw_type: cfg.body_raw_type,
        body_form: cfg.body_form,
        auth_type: cfg.auth_type,
        auth_data: cfg.auth_data,
        environment_id: activeEnv,
        use_cookies: true,
      });

      let testResults: TestResult[] = [];
      let testError: string | undefined;
      if (result.ok && cfg.test_script?.trim()) {
        const testOut = runTestScript(cfg.test_script, envProxy, {
          code: result.status_code || 0,
          body: result.body || "",
          headers: result.headers || {},
          responseTime: result.time_ms || 0,
        });
        testResults = testOut.results;
        testError = testOut.error;
      }

      setTabs((prev) =>
        prev.map((t, i) => (i === tabIdx ? { ...t, result, testResults, testError } : t))
      );
      setResponseTab(testResults.length ? "tests" : "response");

      if (result.ok) {
        toast.success(`${result.status_code} ${result.status_text} · ${result.time_ms}ms`);
      } else {
        toast.error(result.error || "Request failed");
      }
      const hist = await api.getHistory();
      setHistory(hist);
    } catch (e: any) {
      toast.error("Could not reach backend runner.");
    } finally {
      setSending(false);
    }
  }, [tabs, environments, activeEnv]);

  const saveRequest = async (collectionId: string, name: string) => {
    const payload = { ...current.config, name };
    try {
      let saved;
      if (current.config.id) {
        saved = await api.updateSavedRequest(current.config.id, payload);
      } else {
        saved = await api.createSavedRequest(collectionId, payload);
      }
      setTabs((prev) =>
        prev.map((t, i) => (i === activeTab ? { ...t, config: { ...t.config, ...saved }, dirty: false } : t))
      );
      toast.success("Request saved");
      setShowSaveModal(false);
      refreshAll();
    } catch {
      toast.error("Failed to save request");
    }
  };

  // Keyboard shortcuts: Cmd/Ctrl+Enter to send, Cmd/Ctrl+S to save, Cmd/Ctrl+T new tab
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (e.key === "Enter") {
        e.preventDefault();
        send();
      } else if (e.key.toLowerCase() === "s") {
        e.preventDefault();
        setShowSaveModal(true);
      } else if (e.key.toLowerCase() === "t") {
        e.preventDefault();
        newTab();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [send]);

  const handleExportCollection = async (id: string, name: string) => {
    try {
      const data = await api.exportCollection(id);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${name.replace(/\s+/g, "_")}.postman_collection.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Collection exported");
    } catch {
      toast.error("Export failed");
    }
  };

  const handleImportCollection = async (file: File) => {
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const res = await api.importCollection(json);
      toast.success(`Imported ${res.imported} request(s)`);
      refreshAll();
    } catch (e: any) {
      toast.error("Import failed — is this a valid Postman v2 JSON file?");
    }
  };

  if (!current) return null;

  return (
    <div className="h-screen w-screen flex flex-col bg-pm-bg text-pm-text font-sans">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-pm-border bg-pm-panel">
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-pm-orange flex items-center justify-center font-bold text-xs text-white">
              A
            </div>
            <span className="font-semibold text-sm">APIClient</span>
          </Link>
          
          {/* Workspace Switcher */}
          <div className="flex items-center gap-1 bg-pm-panel2 border border-pm-border rounded px-2 py-0.5 text-xs text-pm-textDim">
            <span>Workspace:</span>
            <select
              value={workspaceId || "personal"}
              onChange={(e) => {
                const val = e.target.value;
                setWorkspaceId(val === "personal" ? null : val);
              }}
              className="bg-transparent text-pm-text font-semibold outline-none border-none cursor-pointer pr-1"
            >
              <option value="personal">My Workspace (Personal)</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3 text-xs text-pm-textDim">
            {["teams", "mocks", "docs", "monitors"].map((f) => (
              <Link key={f} href={`/${f}`} className="hover:text-pm-text capitalize">
                {f}
              </Link>
            ))}
            <button onClick={() => setShowCookies(true)} className="hover:text-pm-text">
              Cookies
            </button>
          </div>
          <button
            onClick={toggleTheme}
            title="Toggle theme"
            className="text-pm-textDim hover:text-pm-text text-sm border border-pm-border rounded px-2 py-1"
          >
            {theme === "dark" ? "🌙 Dark" : "☀️ Light"}
          </button>
          <EnvironmentBar
            environments={environments}
            activeId={activeEnv}
            onActiveChange={setActiveEnv}
            onRefresh={refreshAll}
          />
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          collections={collections}
          history={history}
          onOpenRequest={openRequest}
          onOpenHistory={openHistory}
          onCreateCollection={(name) => api.createCollection(name, "", workspaceId || undefined).then(refreshAll)}
          onRenameCollection={(id, name) => api.renameCollection(id, name).then(refreshAll)}
          onDeleteCollection={(id) => api.deleteCollection(id).then(refreshAll)}
          onDeleteRequest={(id) => api.deleteSavedRequest(id).then(refreshAll)}
          onClearHistory={() => api.clearHistory().then(refreshAll)}
          onExportCollection={handleExportCollection}
          onImportCollection={handleImportCollection}
        />

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Open request tabs */}
          <div className="flex items-center border-b border-pm-border bg-pm-panel overflow-x-auto">
            {tabs.map((t, idx) => (
              <div
                key={t.uid}
                onClick={() => setActiveTab(idx)}
                className={`flex items-center gap-2 px-3 py-2 border-r border-pm-border cursor-pointer text-sm min-w-[140px] max-w-[200px] ${
                  idx === activeTab ? "bg-pm-bg" : "text-pm-textDim hover:bg-pm-panel2"
                }`}
              >
                <span className={`method-badge text-xs ${METHOD_COLORS[t.config.method]}`}>
                  {t.config.method}
                </span>
                <span className="truncate flex-1">
                  {t.config.name || "Untitled"}
                  {t.dirty && <span className="text-pm-orange">●</span>}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTab(idx);
                  }}
                  className="hover:text-pm-del"
                >
                  ✕
                </button>
              </div>
            ))}
            <button onClick={newTab} className="px-3 py-2 text-pm-textDim hover:text-pm-text text-lg" title="New tab (Ctrl+T)">
              +
            </button>
          </div>

          {/* URL bar */}
          <div className="flex items-center gap-2 p-3 border-b border-pm-border">
            <MethodSelector value={current.config.method} onChange={(m) => updateCurrent({ method: m })} />
            <input
              value={current.config.url}
              onChange={(e) => updateCurrent({ url: e.target.value })}
              placeholder="https://api.example.com/endpoint  or  {{base_url}}/posts"
              className="flex-1 bg-pm-panel border border-pm-border rounded px-3 py-2 text-sm font-mono outline-none focus:border-pm-orange"
              onKeyDown={(e) => e.key === "Enter" && send()}
            />
            <button
              onClick={send}
              disabled={sending}
              title="Send (Ctrl+Enter)"
              className="bg-pm-orange hover:bg-pm-orangeDark text-white font-semibold px-5 py-2 rounded text-sm disabled:opacity-50"
            >
              {sending ? "Sending…" : "Send"}
            </button>
            <button
              onClick={() => setShowSaveModal(true)}
              title="Save (Ctrl+S)"
              className="border border-pm-border hover:bg-pm-panel2 px-4 py-2 rounded text-sm"
            >
              Save
            </button>
          </div>

          {/* Request config tabs + response, split pane */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 flex flex-col border-b border-pm-border overflow-hidden" style={{ flex: "0 0 50%" }}>
              <div className="flex items-center gap-4 px-3 border-b border-pm-border text-sm">
                {(["params", "headers", "body", "auth", "scripts", "code"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setRequestTab(t)}
                    className={`py-2 capitalize ${requestTab === t ? "tab-active" : "text-pm-textDim"}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="flex-1 overflow-y-auto">
                {requestTab === "params" && (
                  <KeyValueEditor rows={current.config.params} onChange={(rows) => updateCurrent({ params: rows })} />
                )}
                {requestTab === "headers" && (
                  <KeyValueEditor rows={current.config.headers} onChange={(rows) => updateCurrent({ headers: rows })} />
                )}
                {requestTab === "body" && (
                  <BodyEditor
                    mode={current.config.body_mode}
                    rawValue={current.config.body_raw}
                    rawType={current.config.body_raw_type}
                    formRows={current.config.body_form}
                    onModeChange={(m) => updateCurrent({ body_mode: m })}
                    onRawChange={(v) => updateCurrent({ body_raw: v })}
                    onRawTypeChange={(t) => updateCurrent({ body_raw_type: t })}
                    onFormChange={(rows) => updateCurrent({ body_form: rows })}
                  />
                )}
                {requestTab === "auth" && (
                  <AuthEditor
                    authType={current.config.auth_type}
                    authData={current.config.auth_data}
                    onChange={(type, data) => updateCurrent({ auth_type: type, auth_data: data })}
                  />
                )}
                {requestTab === "scripts" && (
                  <ScriptsPanel
                    preRequestScript={current.config.pre_request_script}
                    testScript={current.config.test_script}
                    onPreRequestChange={(v) => updateCurrent({ pre_request_script: v })}
                    onTestChange={(v) => updateCurrent({ test_script: v })}
                  />
                )}
                {requestTab === "code" && <CodeSnippetPanel request={current.config} />}
              </div>
            </div>

            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="flex items-center gap-4 px-3 border-b border-pm-border text-sm">
                <button
                  onClick={() => setResponseTab("response")}
                  className={`py-2 ${responseTab === "response" ? "tab-active" : "text-pm-textDim"}`}
                >
                  Response
                </button>
                <button
                  onClick={() => setResponseTab("tests")}
                  className={`py-2 ${responseTab === "tests" ? "tab-active" : "text-pm-textDim"}`}
                >
                  Test Results {current.testResults.length > 0 && `(${current.testResults.filter((r) => r.passed).length}/${current.testResults.length})`}
                </button>
              </div>
              <div className="flex-1 overflow-hidden">
                {responseTab === "response" ? (
                  <ResponseViewer result={current.result} loading={sending} />
                ) : (
                  <TestResultsPanel results={current.testResults} error={current.testError} />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showSaveModal && (
        <SaveRequestModal
          collections={collections}
          defaultName={current.config.name}
          onClose={() => setShowSaveModal(false)}
          onSave={saveRequest}
        />
      )}

      {showCookies && <CookieManagerModal onClose={() => setShowCookies(false)} />}
    </div>
  );
}
