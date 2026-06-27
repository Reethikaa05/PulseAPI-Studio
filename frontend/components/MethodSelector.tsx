"use client";

import { Method, METHOD_COLORS } from "@/lib/types";

const METHODS: Method[] = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];

export default function MethodSelector({
  value,
  onChange,
}: {
  value: Method;
  onChange: (m: Method) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as Method)}
      className={`bg-pm-panel border border-pm-border rounded px-2 py-2 font-bold text-sm outline-none cursor-pointer ${METHOD_COLORS[value]}`}
    >
      {METHODS.map((m) => (
        <option key={m} value={m} className="bg-pm-panel text-pm-text">
          {m}
        </option>
      ))}
    </select>
  );
}
