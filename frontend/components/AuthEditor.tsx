"use client";

import { AuthType } from "@/lib/types";

export default function AuthEditor({
  authType,
  authData,
  onChange,
}: {
  authType: AuthType;
  authData: Record<string, string>;
  onChange: (type: AuthType, data: Record<string, string>) => void;
}) {
  return (
    <div className="p-3 space-y-3">
      <div className="flex items-center gap-2">
        <label className="text-xs text-pm-textDim">Type</label>
        <select
          value={authType}
          onChange={(e) => onChange(e.target.value as AuthType, authData)}
          className="bg-pm-panel border border-pm-border rounded px-2 py-1 text-sm"
        >
          <option value="none">No Auth</option>
          <option value="bearer">Bearer Token</option>
          <option value="basic">Basic Auth</option>
        </select>
      </div>

      {authType === "bearer" && (
        <div>
          <label className="text-xs text-pm-textDim block mb-1">Token</label>
          <input
            value={authData.token || ""}
            onChange={(e) => onChange(authType, { ...authData, token: e.target.value })}
            placeholder="{{access_token}}"
            className="w-full bg-pm-panel border border-pm-border rounded px-2 py-1.5 text-sm font-mono"
          />
        </div>
      )}

      {authType === "basic" && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-pm-textDim block mb-1">Username</label>
            <input
              value={authData.username || ""}
              onChange={(e) => onChange(authType, { ...authData, username: e.target.value })}
              className="w-full bg-pm-panel border border-pm-border rounded px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-pm-textDim block mb-1">Password</label>
            <input
              type="password"
              value={authData.password || ""}
              onChange={(e) => onChange(authType, { ...authData, password: e.target.value })}
              className="w-full bg-pm-panel border border-pm-border rounded px-2 py-1.5 text-sm"
            />
          </div>
        </div>
      )}

      {authType === "none" && (
        <p className="text-xs text-pm-textDim">This request does not use any authorization.</p>
      )}
    </div>
  );
}
