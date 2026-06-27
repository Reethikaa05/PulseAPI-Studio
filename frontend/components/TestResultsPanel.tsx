"use client";

import { TestResult } from "@/lib/scriptRunner";

export default function TestResultsPanel({ results, error }: { results: TestResult[]; error?: string }) {
  if (!results.length && !error) {
    return <div className="p-4 text-sm text-pm-textDim">No test script ran for this request.</div>;
  }
  const passed = results.filter((r) => r.passed).length;

  return (
    <div className="p-3 text-sm">
      {error && <div className="text-pm-del mb-2">Script error: {error}</div>}
      {results.length > 0 && (
        <div className="text-xs text-pm-textDim mb-2">
          {passed}/{results.length} passed
        </div>
      )}
      {results.map((r, i) => (
        <div key={i} className="flex items-center gap-2 py-1 border-b border-pm-border/50">
          <span className={r.passed ? "text-pm-get" : "text-pm-del"}>{r.passed ? "✓" : "✕"}</span>
          <span className="text-pm-text">{r.name}</span>
          {!r.passed && r.error && <span className="text-pm-textDim text-xs">— {r.error}</span>}
        </div>
      ))}
    </div>
  );
}
