"use client";

import { useState } from "react";
import { RequestConfig } from "@/lib/types";
import { generateSnippet, SnippetLang } from "@/lib/snippets";
import toast from "react-hot-toast";

const LANGS: { id: SnippetLang; label: string }[] = [
  { id: "curl", label: "cURL" },
  { id: "fetch", label: "JS Fetch" },
  { id: "python", label: "Python" },
];

export default function CodeSnippetPanel({ request }: { request: RequestConfig }) {
  const [lang, setLang] = useState<SnippetLang>("curl");
  const code = generateSnippet(lang, request);

  const copy = () => {
    navigator.clipboard.writeText(code);
    toast.success("Copied to clipboard");
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-pm-border">
        {LANGS.map((l) => (
          <button
            key={l.id}
            onClick={() => setLang(l.id)}
            className={`text-xs px-2.5 py-1 rounded ${
              lang === l.id ? "bg-pm-orange text-white" : "text-pm-textDim hover:bg-pm-panel2"
            }`}
          >
            {l.label}
          </button>
        ))}
        <button onClick={copy} className="ml-auto text-xs text-pm-textDim hover:text-pm-text">
          Copy
        </button>
      </div>
      <pre className="flex-1 overflow-auto font-mono text-sm p-3 whitespace-pre-wrap text-pm-text">{code}</pre>
    </div>
  );
}
