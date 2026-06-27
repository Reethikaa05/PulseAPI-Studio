"use client";

import { useState } from "react";
import { Environment, EnvVariable } from "@/lib/types";
import KeyValueEditor from "./KeyValueEditor";
import * as api from "@/lib/api";
import toast from "react-hot-toast";

export default function EnvironmentBar({
  environments,
  activeId,
  onActiveChange,
  onRefresh,
}: {
  environments: Environment[];
  activeId: string | null;
  onActiveChange: (id: string | null) => void;
  onRefresh: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="flex items-center gap-2">
        <select
          value={activeId || ""}
          onChange={(e) => onActiveChange(e.target.value || null)}
          className="bg-pm-panel border border-pm-border rounded px-2 py-1.5 text-sm"
        >
          <option value="">No Environment</option>
          {environments.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        <button
          onClick={() => setOpen(true)}
          className="text-pm-textDim hover:text-pm-text text-sm"
          title="Manage Environments"
        >
          ⚙
        </button>
      </div>

      {open && (
        <EnvironmentModal
          environments={environments}
          onClose={() => setOpen(false)}
          onRefresh={onRefresh}
        />
      )}
    </>
  );
}

function EnvironmentModal({
  environments,
  onClose,
  onRefresh,
}: {
  environments: Environment[];
  onClose: () => void;
  onRefresh: () => void;
}) {
  const [selected, setSelected] = useState<string | null>(environments[0]?.id || null);
  const [name, setName] = useState(environments[0]?.name || "");
  const [vars, setVars] = useState<EnvVariable[]>(
    environments[0]?.variables.length
      ? environments[0].variables
      : [{ key: "", value: "", enabled: true }]
  );

  const select = (env: Environment) => {
    setSelected(env.id);
    setName(env.name);
    setVars(env.variables.length ? env.variables : [{ key: "", value: "", enabled: true }]);
  };

  const save = async () => {
    if (!name.trim()) return toast.error("Environment name is required");
    const cleanVars = vars.filter((v) => v.key.trim());
    try {
      if (selected) {
        await api.updateEnvironment(selected, name, cleanVars);
      } else {
        await api.createEnvironment(name, cleanVars);
      }
      toast.success("Environment saved");
      onRefresh();
    } catch {
      toast.error("Failed to save environment");
    }
  };

  const remove = async () => {
    if (!selected) return;
    if (!confirm("Delete this environment?")) return;
    await api.deleteEnvironment(selected);
    toast.success("Environment deleted");
    setSelected(null);
    setName("");
    setVars([{ key: "", value: "", enabled: true }]);
    onRefresh();
  };

  const createNew = () => {
    setSelected(null);
    setName("New Environment");
    setVars([{ key: "", value: "", enabled: true }]);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-pm-panel border border-pm-border rounded-lg w-[700px] max-h-[80vh] flex overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-48 border-r border-pm-border p-2 overflow-y-auto">
          <button
            onClick={createNew}
            className="w-full text-left text-xs text-pm-orange px-2 py-1.5 hover:bg-pm-panel2 rounded mb-1"
          >
            + New Environment
          </button>
          {environments.map((e) => (
            <button
              key={e.id}
              onClick={() => select(e)}
              className={`w-full text-left text-sm px-2 py-1.5 rounded ${
                selected === e.id ? "bg-pm-panel2 text-pm-orange" : "hover:bg-pm-panel2"
              }`}
            >
              {e.name}
            </button>
          ))}
        </div>
        <div className="flex-1 flex flex-col p-4">
          <div className="flex items-center justify-between mb-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-pm-bg border border-pm-border rounded px-2 py-1.5 text-sm font-semibold flex-1 mr-2"
            />
            <button onClick={onClose} className="text-pm-textDim hover:text-pm-text">
              ✕
            </button>
          </div>
          <div className="flex-1 overflow-y-auto border border-pm-border rounded">
            <KeyValueEditor rows={vars} onChange={setVars} keyPlaceholder="Variable" valuePlaceholder="Value" />
          </div>
          <div className="flex justify-between mt-3">
            {selected && (
              <button onClick={remove} className="text-xs text-pm-del">
                Delete Environment
              </button>
            )}
            <button
              onClick={save}
              className="bg-pm-orange hover:bg-pm-orangeDark text-white text-sm px-4 py-1.5 rounded ml-auto"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
