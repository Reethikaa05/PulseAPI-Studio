"use client";

import { useState } from "react";
import { Collection } from "@/lib/types";

export default function SaveRequestModal({
  collections,
  defaultName,
  onClose,
  onSave,
}: {
  collections: Collection[];
  defaultName: string;
  onClose: () => void;
  onSave: (collectionId: string, name: string) => void;
}) {
  const [name, setName] = useState(defaultName);
  const [collectionId, setCollectionId] = useState(collections[0]?.id || "");

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-pm-panel border border-pm-border rounded-lg w-[420px] p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-sm font-semibold mb-3">Save Request</h3>
        <label className="text-xs text-pm-textDim block mb-1">Request name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full bg-pm-bg border border-pm-border rounded px-2 py-1.5 text-sm mb-3"
        />
        <label className="text-xs text-pm-textDim block mb-1">Collection</label>
        <select
          value={collectionId}
          onChange={(e) => setCollectionId(e.target.value)}
          className="w-full bg-pm-bg border border-pm-border rounded px-2 py-1.5 text-sm mb-4"
        >
          {collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="text-sm px-3 py-1.5 text-pm-textDim">
            Cancel
          </button>
          <button
            onClick={() => collectionId && onSave(collectionId, name)}
            disabled={!collectionId}
            className="bg-pm-orange hover:bg-pm-orangeDark text-white text-sm px-4 py-1.5 rounded disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
