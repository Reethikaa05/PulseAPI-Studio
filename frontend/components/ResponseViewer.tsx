"use client";

import { useState, useMemo } from "react";
import { SendResult } from "@/lib/types";

function statusColor(status?: number) {
  if (!status) return "text-pm-textDim";
  if (status < 300) return "text-pm-get";
  if (status < 400) return "text-pm-post";
  return "text-pm-del";
}

function formatBytes(n?: number) {
  if (n === undefined) return "—";
  if (n < 1024) return `${n} B`;
  return `${(n / 1024).toFixed(2)} KB`;
}

function PrettyJSON({ text }: { text: string }) {
  const formatted = useMemo(() => {
    try {
      return JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      return null;
    }
  }, [text]);

  if (formatted === null) {
    return <pre className="font-mono text-sm whitespace-pre-wrap text-pm-text p-3">{text}</pre>;
  }

  const highlighted = formatted
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"([^"]+)":/g, '<span style="color:#9CDCFE">"$1"</span>:')
    .replace(/: "([^"]*)"/g, ': <span style="color:#CE9178">"$1"</span>')
    .replace(/: (\d+(\.\d+)?)/g, ': <span style="color:#B5CEA8">$1</span>')
    .replace(/: (true|false|null)/g, ': <span style="color:#569CD6">$1</span>');

  return (
    <pre
      className="font-mono text-sm whitespace-pre-wrap p-3"
      dangerouslySetInnerHTML={{ __html: highlighted }}
    />
  );
}

export default function ResponseViewer({ result, loading }: { result: SendResult | null; loading: boolean }) {
  const [tab, setTab] = useState<"pretty" | "raw" | "headers">("pretty");

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-pm-textDim text-sm">
        Sending request…
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex items-center justify-center h-full text-pm-textDim text-sm">
        Click <span className="text-pm-orange font-semibold mx-1">Send</span> to get a response.
      </div>
    );
  }

  if (!result.ok) {
    return (
      <div className="p-4">
        <div className="text-pm-del font-semibold mb-2">Request failed</div>
        <div className="text-sm text-pm-textDim">{result.error}</div>
        {result.time_ms !== undefined && (
          <div className="text-xs text-pm-textDim mt-2">Time: {result.time_ms} ms</div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-4 px-3 py-2 border-b border-pm-border text-xs">
        <span>
          Status: <span className={`font-bold ${statusColor(result.status_code)}`}>{result.status_code} {result.status_text}</span>
        </span>
        <span>
          Time: <span className="font-bold text-pm-text">{result.time_ms} ms</span>
        </span>
        <span>
          Size: <span className="font-bold text-pm-text">{formatBytes(result.size_bytes)}</span>
        </span>
      </div>

      <div className="flex items-center gap-4 px-3 border-b border-pm-border text-sm">
        {(["pretty", "raw", "headers"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`py-2 capitalize ${tab === t ? "tab-active" : "text-pm-textDim"}`}
          >
            {t} {t === "headers" && result.headers ? `(${Object.keys(result.headers).length})` : ""}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto">
        {tab === "pretty" && <PrettyJSON text={result.body || ""} />}
        {tab === "raw" && (
          <pre className="font-mono text-sm whitespace-pre-wrap p-3 text-pm-text">{result.body}</pre>
        )}
        {tab === "headers" && (
          <div className="p-3 text-sm">
            {Object.entries(result.headers || {}).map(([k, v]) => (
              <div key={k} className="grid grid-cols-[200px_1fr] gap-2 py-1 border-b border-pm-border/50">
                <span className="text-pm-textDim">{k}</span>
                <span className="text-pm-text font-mono">{v}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
