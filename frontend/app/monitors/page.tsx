"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import * as api from "@/lib/api";
import { Monitor, Collection, Environment, MonitorRun } from "@/lib/types";
import { useTheme } from "@/lib/theme";

export default function MonitorsPage() {
  const { theme, toggle: toggleTheme } = useTheme();
  const [monitors, setMonitors] = useState<Monitor[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [loading, setLoading] = useState(true);

  // Detail View state
  const [selectedMonitor, setSelectedMonitor] = useState<Monitor | null>(null);
  const [runs, setRuns] = useState<MonitorRun[]>([]);
  const [selectedRun, setSelectedRun] = useState<MonitorRun | null>(null);
  const [runningMonitorId, setRunningMonitorId] = useState<string | null>(null);

  // Create form state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newColId, setNewColId] = useState("");
  const [newEnvId, setNewEnvId] = useState("");
  const [newSchedule, setNewSchedule] = useState("1h");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [monList, colList, envList] = await Promise.all([
        api.getMonitors(),
        api.getCollections(),
        api.getEnvironments()
      ]);
      setMonitors(monList);
      setCollections(colList);
      setEnvironments(envList);

      if (monList.length > 0) {
        handleSelectMonitor(monList[0]);
      }
    } catch {
      toast.error("Failed to load monitor data");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMonitor = async (monitor: Monitor) => {
    setSelectedMonitor(monitor);
    setSelectedRun(null);
    try {
      const runHistory = await api.getMonitorRuns(monitor.id);
      setRuns(runHistory);
      if (runHistory.length > 0) {
        setSelectedRun(runHistory[0]);
      }
    } catch {
      toast.error("Failed to load run history");
    }
  };

  const handleCreateMonitor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newColId) {
      toast.error("Name and Collection are required");
      return;
    }
    try {
      const monitor = await api.createMonitor({
        name: newName,
        collection_id: newColId,
        environment_id: newEnvId || null,
        schedule: newSchedule,
        active: true
      });
      toast.success("Monitor created successfully");
      setShowCreateModal(false);
      setNewName("");
      setNewColId("");
      setNewEnvId("");
      setNewSchedule("1h");

      const updated = await api.getMonitors();
      setMonitors(updated);
      handleSelectMonitor(monitor);
    } catch {
      toast.error("Failed to create monitor");
    }
  };

  const handleDeleteMonitor = async (id: string) => {
    if (!confirm("Are you sure you want to delete this monitor?")) return;
    try {
      await api.deleteMonitor(id);
      toast.success("Monitor deleted");
      setSelectedMonitor(null);
      setRuns([]);
      setSelectedRun(null);
      loadData();
    } catch {
      toast.error("Failed to delete monitor");
    }
  };

  const handleRunMonitor = async (id: string) => {
    try {
      setRunningMonitorId(id);
      toast.loading("Running monitor requests...", { id: "monitor-run" });
      const runRes = await api.runMonitor(id);
      toast.success(runRes.success ? "Monitor run passed!" : "Monitor run completed with test failures.", { id: "monitor-run" });
      
      // Reload history and refresh listing
      const updatedList = await api.getMonitors();
      setMonitors(updatedList);
      
      const activeMon = updatedList.find(m => m.id === id) || selectedMonitor;
      if (activeMon) {
        setSelectedMonitor(activeMon);
        const runHistory = await api.getMonitorRuns(id);
        setRuns(runHistory);
        if (runHistory.length > 0) {
          setSelectedRun(runHistory[0]);
        }
      }
    } catch {
      toast.error("Monitor execution failed", { id: "monitor-run" });
    } finally {
      setRunningMonitorId(null);
    }
  };

  const formatSchedule = (sch: string) => {
    if (sch === "5m") return "Every 5 Minutes";
    if (sch === "15m") return "Every 15 Minutes";
    if (sch === "1h") return "Every Hour";
    if (sch === "1d") return "Every Day";
    return sch;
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
          <span className="text-sm font-medium">Uptime & Performance Monitors</span>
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

      {/* Main Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left pane: Monitors list */}
        <div className="w-80 border-r border-pm-border bg-pm-panel p-4 flex flex-col gap-4 overflow-y-auto">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-pm-textDim">
              Monitors
            </h2>
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-pm-orange hover:bg-pm-orangeDark text-white text-xs px-2.5 py-1.5 rounded font-medium transition-colors"
            >
              + Create Monitor
            </button>
          </div>

          {loading ? (
            <div className="text-xs text-pm-textDim py-4">Loading monitors...</div>
          ) : monitors.length === 0 ? (
            <div className="text-xs text-pm-textDim py-4 text-center">
              No monitors created yet. Monitor your collections.
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {monitors.map((m) => (
                <div
                  key={m.id}
                  onClick={() => handleSelectMonitor(m)}
                  className={`flex flex-col p-3 rounded border cursor-pointer transition-all ${
                    selectedMonitor?.id === m.id
                      ? "bg-pm-panel2 border-pm-border text-pm-text"
                      : "hover:bg-pm-panel2 border-transparent text-pm-textDim"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold truncate">{m.name}</span>
                    {m.last_run && (
                      <span className={`w-2.5 h-2.5 rounded-full ${
                        m.last_run.success ? "bg-pm-get" : "bg-pm-del"
                      }`} />
                    )}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-pm-textDim mt-1.5 border-t border-pm-border/30 pt-1.5">
                    <span>{formatSchedule(m.schedule)}</span>
                    <span>Col: {m.collection_name}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Center pane: Monitor runs history */}
        <div className="w-80 border-r border-pm-border p-4 flex flex-col gap-4 overflow-y-auto">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-pm-textDim">
            Run History
          </h3>

          {selectedMonitor ? (
            <div className="flex flex-col gap-3">
              <div className="flex gap-2">
                <button
                  onClick={() => handleRunMonitor(selectedMonitor.id)}
                  disabled={runningMonitorId === selectedMonitor.id}
                  className="flex-1 bg-pm-orange hover:bg-pm-orangeDark text-white text-xs py-2 rounded font-semibold transition-colors disabled:opacity-50"
                >
                  {runningMonitorId === selectedMonitor.id ? "Running..." : "Run Monitor Now"}
                </button>
                <button
                  onClick={() => handleDeleteMonitor(selectedMonitor.id)}
                  className="border border-pm-del text-pm-del hover:bg-pm-del hover:text-white text-xs px-3 rounded transition-all"
                >
                  Delete
                </button>
              </div>

              <div className="flex flex-col gap-1.5 mt-2">
                {runs.length === 0 ? (
                  <div className="text-xs text-pm-textDim text-center py-6">
                    No run logs recorded yet. Click "Run Monitor Now" to execute.
                  </div>
                ) : (
                  runs.map((r) => (
                    <div
                      key={r.id}
                      onClick={() => setSelectedRun(r)}
                      className={`p-3 rounded border cursor-pointer flex flex-col gap-1 transition-colors ${
                        selectedRun?.id === r.id
                          ? "bg-pm-panel border-pm-border text-pm-text"
                          : "hover:bg-pm-panel2 border-transparent text-pm-textDim"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-bold uppercase ${
                          r.success ? "text-pm-get" : "text-pm-del"
                        }`}>
                          {r.success ? "PASSED" : "FAILED"}
                        </span>
                        <span className="text-[10px] text-pm-textDim">
                          {new Date(r.created_at).toLocaleTimeString()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-pm-textDim mt-1">
                        <span>Time: {r.run_time_ms}ms</span>
                        <span>{new Date(r.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="text-xs text-pm-textDim text-center py-6">
              Select a monitor to view history.
            </div>
          )}
        </div>

        {/* Right pane: Run details */}
        <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-5">
          {selectedRun ? (
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-pm-border pb-3">
                <div className="flex flex-col">
                  <span className="text-xs text-pm-textDim">Run Results for {selectedMonitor?.name}</span>
                  <h2 className="text-base font-bold">
                    Logged at {new Date(selectedRun.created_at).toLocaleString()}
                  </h2>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-xs text-pm-textDim">
                    Total Time: <span className="font-semibold text-pm-text">{selectedRun.run_time_ms}ms</span>
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                    selectedRun.success
                      ? "bg-pm-get/10 text-pm-get"
                      : "bg-pm-del/10 text-pm-del"
                  }`}>
                    {selectedRun.success ? "Passed" : "Failed"}
                  </span>
                </div>
              </div>

              {/* Requests details */}
              <div className="flex flex-col gap-4">
                {selectedRun.results.map((res, idx) => (
                  <div key={idx} className="border border-pm-border rounded bg-pm-panel overflow-hidden">
                    <div className="flex items-center justify-between p-3 border-b border-pm-border bg-pm-panel/40 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`font-bold text-[9px] uppercase px-1.5 py-0.5 rounded text-white bg-pm-panel ${
                          res.method === "GET" ? "bg-pm-get" : res.method === "POST" ? "bg-pm-post" : "bg-pm-put"
                        }`}>
                          {res.method}
                        </span>
                        <span className="font-semibold truncate text-pm-text">{res.request_name}</span>
                        <span className="font-mono text-pm-textDim truncate text-[10px] hidden md:inline">
                          {res.url}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-4 text-[10px]">
                        <span className="text-pm-textDim">Time: {res.time_ms}ms</span>
                        {res.status_code ? (
                          <span className={`font-bold ${
                            res.status_code >= 200 && res.status_code < 300 ? "text-pm-get" : "text-pm-del"
                          }`}>
                            HTTP {res.status_code}
                          </span>
                        ) : (
                          <span className="text-pm-del font-semibold">Error</span>
                        )}
                      </div>
                    </div>

                    <div className="p-3 flex flex-col gap-2">
                      {res.error ? (
                        <div className="text-xs text-pm-del font-mono bg-pm-del/5 p-2 rounded border border-pm-del/20">
                          {res.error}
                        </div>
                      ) : res.tests && res.tests.length > 0 ? (
                        <div className="flex flex-col gap-1.5">
                          {res.tests.map((t, tIdx) => (
                            <div key={tIdx} className="flex items-start gap-2 text-xs">
                              <span className={`text-[10px] font-bold ${
                                t.passed ? "text-pm-get" : "text-pm-del"
                              }`}>
                                {t.passed ? "✓" : "✗"}
                              </span>
                              <div className="flex flex-col min-w-0">
                                <span className={t.passed ? "text-pm-text" : "text-pm-del font-medium"}>
                                  {t.name}
                                </span>
                                {t.error && (
                                  <span className="text-[10px] text-pm-textDim font-mono leading-relaxed mt-0.5 bg-pm-bg p-1.5 rounded border border-pm-border">
                                    Assertion Error: {t.error}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-pm-textDim italic">
                          No test scripts executed.
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <span className="text-4xl mb-2">📊</span>
              <h3 className="text-sm font-semibold">No Run Selected</h3>
              <p className="text-xs text-pm-textDim max-w-xs mt-1">
                Select a run from the history list to inspect detailed response status, timing logs, and individual script assertions.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Create Monitor Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-pm-panel border border-pm-border rounded-lg max-w-md w-full p-6 shadow-xl">
            <h3 className="text-base font-semibold mb-4">Create Uptime Monitor</h3>
            <form onSubmit={handleCreateMonitor} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-pm-textDim">Monitor Name</label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Daily API Health Check"
                  className="bg-pm-bg border border-pm-border rounded px-3 py-2 text-sm outline-none focus:border-pm-orange"
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-pm-textDim">Target Collection</label>
                <select
                  value={newColId}
                  onChange={(e) => setNewColId(e.target.value)}
                  className="bg-pm-bg border border-pm-border rounded px-3 py-2 text-sm outline-none focus:border-pm-orange"
                  required
                >
                  <option value="">-- Select Collection to Run --</option>
                  {collections.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-pm-textDim">Execution Environment (Optional)</label>
                <select
                  value={newEnvId}
                  onChange={(e) => setNewEnvId(e.target.value)}
                  className="bg-pm-bg border border-pm-border rounded px-3 py-2 text-sm outline-none focus:border-pm-orange"
                >
                  <option value="">No Environment (Global Variables only)</option>
                  {environments.map(e => (
                    <option key={e.id} value={e.id}>{e.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-pm-textDim">Execution Schedule</label>
                <select
                  value={newSchedule}
                  onChange={(e) => setNewSchedule(e.target.value)}
                  className="bg-pm-bg border border-pm-border rounded px-3 py-2 text-sm outline-none focus:border-pm-orange"
                >
                  <option value="5m">Every 5 Minutes</option>
                  <option value="15m">Every 15 Minutes</option>
                  <option value="1h">Every Hour</option>
                  <option value="1d">Every Day</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="border border-pm-border hover:bg-pm-panel2 px-4 py-2 rounded text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-pm-orange hover:bg-pm-orangeDark text-white px-4 py-2 rounded text-xs font-semibold"
                >
                  Create Monitor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
