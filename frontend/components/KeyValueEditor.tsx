"use client";

import { KV } from "@/lib/types";

interface Props {
  rows: KV[];
  onChange: (rows: KV[]) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
}

export default function KeyValueEditor({
  rows,
  onChange,
  keyPlaceholder = "Key",
  valuePlaceholder = "Value",
}: Props) {
  const update = (idx: number, field: keyof KV, value: any) => {
    const next = rows.map((r, i) => (i === idx ? { ...r, [field]: value } : r));
    // ensure trailing empty row
    if (idx === rows.length - 1 && (field === "key" || field === "value") && value) {
      next.push({ key: "", value: "", enabled: true });
    }
    onChange(next);
  };

  const remove = (idx: number) => {
    const next = rows.filter((_, i) => i !== idx);
    onChange(next.length ? next : [{ key: "", value: "", enabled: true }]);
  };

  return (
    <div className="kv-table w-full text-sm">
      <div className="grid grid-cols-[28px_1fr_1fr_28px] gap-2 px-2 py-1 text-pm-textDim text-xs border-b border-pm-border">
        <span></span>
        <span>{keyPlaceholder}</span>
        <span>{valuePlaceholder}</span>
        <span></span>
      </div>
      {rows.map((row, idx) => (
        <div
          key={idx}
          className="grid grid-cols-[28px_1fr_1fr_28px] gap-2 px-2 py-1 border-b border-pm-border/50 items-center"
        >
          <input
            type="checkbox"
            checked={row.enabled}
            onChange={(e) => update(idx, "enabled", e.target.checked)}
            className="accent-pm-orange"
          />
          <input
            value={row.key}
            placeholder={keyPlaceholder}
            onChange={(e) => update(idx, "key", e.target.value)}
            className="text-pm-text px-1 py-0.5 rounded"
          />
          <input
            value={row.value}
            placeholder={valuePlaceholder}
            onChange={(e) => update(idx, "value", e.target.value)}
            className="text-pm-text px-1 py-0.5 rounded"
          />
          <button
            onClick={() => remove(idx)}
            className="text-pm-textDim hover:text-pm-del text-xs"
            title="Remove"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}
