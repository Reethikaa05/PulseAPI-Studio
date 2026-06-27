"use client";

import { useEffect, useState } from "react";
import { Cookie } from "@/lib/types";
import * as api from "@/lib/api";
import toast from "react-hot-toast";

export default function CookieManagerModal({ onClose }: { onClose: () => void }) {
  const [cookies, setCookies] = useState<Cookie[]>([]);
  const [domain, setDomain] = useState("");
  const [name, setName] = useState("");
  const [value, setValue] = useState("");

  const load = () => api.getCookies().then(setCookies);

  useEffect(() => {
    load();
  }, []);

  const add = async () => {
    if (!domain || !name) return toast.error("Domain and name are required");
    await api.upsertCookie({ domain, name, value });
    setDomain("");
    setName("");
    setValue("");
    toast.success("Cookie saved");
    load();
  };

  const remove = async (id: string) => {
    await api.deleteCookie(id);
    load();
  };

  const grouped = cookies.reduce<Record<string, Cookie[]>>((acc, c) => {
    (acc[c.domain] ||= []).push(c);
    return acc;
  }, {});

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-pm-panel border border-pm-border rounded-lg w-[560px] max-h-[80vh] flex flex-col p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold">Cookies</h3>
          <button onClick={onClose} className="text-pm-textDim hover:text-pm-text">✕</button>
        </div>

        <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 mb-4">
          <input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="domain.com"
            className="bg-pm-bg border border-pm-border rounded px-2 py-1.5 text-sm" />
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="cookie_name"
            className="bg-pm-bg border border-pm-border rounded px-2 py-1.5 text-sm" />
          <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="value"
            className="bg-pm-bg border border-pm-border rounded px-2 py-1.5 text-sm" />
          <button onClick={add} className="bg-pm-orange hover:bg-pm-orangeDark text-white text-sm px-3 rounded">
            Add
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {Object.keys(grouped).length === 0 && (
            <p className="text-xs text-pm-textDim">
              No cookies stored yet. Cookies are captured automatically from response{" "}
              <code>Set-Cookie</code> headers and sent back on matching domains.
            </p>
          )}
          {Object.entries(grouped).map(([d, items]) => (
            <div key={d} className="mb-3">
              <div className="text-xs font-semibold text-pm-orange mb-1">{d}</div>
              {items.map((c) => (
                <div key={c.id} className="flex items-center justify-between text-sm py-1 border-b border-pm-border/50">
                  <span className="font-mono truncate">{c.name}={c.value}</span>
                  <button onClick={() => remove(c.id)} className="text-pm-textDim hover:text-pm-del text-xs">
                    🗑
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
