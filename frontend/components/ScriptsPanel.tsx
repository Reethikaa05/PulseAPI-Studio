"use client";

import { useState } from "react";

export default function ScriptsPanel({
  preRequestScript,
  testScript,
  onPreRequestChange,
  onTestChange,
}: {
  preRequestScript: string;
  testScript: string;
  onPreRequestChange: (v: string) => void;
  onTestChange: (v: string) => void;
}) {
  const [sub, setSub] = useState<"pre" | "test">("pre");

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-4 px-3 py-2 border-b border-pm-border text-xs">
        <button
          onClick={() => setSub("pre")}
          className={sub === "pre" ? "text-pm-text font-semibold" : "text-pm-textDim"}
        >
          Pre-request Script
        </button>
        <button
          onClick={() => setSub("test")}
          className={sub === "test" ? "text-pm-text font-semibold" : "text-pm-textDim"}
        >
          Tests
        </button>
      </div>
      {sub === "pre" ? (
        <textarea
          value={preRequestScript}
          onChange={(e) => onPreRequestChange(e.target.value)}
          placeholder={`// Runs before the request is sent.\n// pm.environment.set("token", "abc123")`}
          className="flex-1 bg-pm-bg text-pm-text font-mono text-sm p-3 outline-none resize-none"
          spellCheck={false}
        />
      ) : (
        <textarea
          value={testScript}
          onChange={(e) => onTestChange(e.target.value)}
          placeholder={`// Runs after the response is received.\npm.test("Status is 200", function () {\n  pm.expect(pm.response.code).to.equal(200);\n});`}
          className="flex-1 bg-pm-bg text-pm-text font-mono text-sm p-3 outline-none resize-none"
          spellCheck={false}
        />
      )}
    </div>
  );
}
