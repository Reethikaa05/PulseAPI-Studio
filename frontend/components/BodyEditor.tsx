"use client";

import { BodyMode, KV } from "@/lib/types";
import KeyValueEditor from "./KeyValueEditor";

export default function BodyEditor({
  mode,
  rawValue,
  rawType,
  formRows,
  onModeChange,
  onRawChange,
  onRawTypeChange,
  onFormChange,
}: {
  mode: BodyMode;
  rawValue: string;
  rawType: "json" | "text";
  formRows: KV[];
  onModeChange: (m: BodyMode) => void;
  onRawChange: (v: string) => void;
  onRawTypeChange: (t: "json" | "text") => void;
  onFormChange: (rows: KV[]) => void;
}) {
  const modes: BodyMode[] = ["none", "raw", "form-data", "x-www-form-urlencoded"];

  return (
    <div>
      <div className="flex items-center gap-4 px-3 py-2 border-b border-pm-border">
        {modes.map((m) => (
          <label key={m} className="flex items-center gap-1.5 text-xs cursor-pointer">
            <input
              type="radio"
              checked={mode === m}
              onChange={() => onModeChange(m)}
              className="accent-pm-orange"
            />
            <span className={mode === m ? "text-pm-text" : "text-pm-textDim"}>{m}</span>
          </label>
        ))}
        {mode === "raw" && (
          <select
            value={rawType}
            onChange={(e) => onRawTypeChange(e.target.value as "json" | "text")}
            className="ml-auto bg-pm-panel border border-pm-border rounded px-2 py-0.5 text-xs"
          >
            <option value="json">JSON</option>
            <option value="text">Text</option>
          </select>
        )}
      </div>

      {mode === "none" && (
        <p className="text-xs text-pm-textDim p-4">This request does not have a body.</p>
      )}

      {mode === "raw" && (
        <textarea
          value={rawValue}
          onChange={(e) => onRawChange(e.target.value)}
          placeholder={rawType === "json" ? '{\n  "key": "value"\n}' : "Raw body text"}
          className="w-full h-48 bg-pm-bg text-pm-text font-mono text-sm p-3 outline-none resize-none"
          spellCheck={false}
        />
      )}

      {(mode === "form-data" || mode === "x-www-form-urlencoded") && (
        <KeyValueEditor rows={formRows} onChange={onFormChange} />
      )}
    </div>
  );
}
