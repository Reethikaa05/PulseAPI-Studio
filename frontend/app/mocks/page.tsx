"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import * as api from "@/lib/api";
import { MockServer, Collection, RequestConfig, KV } from "@/lib/types";
import { useTheme } from "@/lib/theme";
import KeyValueEditor from "@/components/KeyValueEditor";

export default function MockServersPage() {
  const { theme, toggle: toggleTheme } = useTheme();
  const [mocks, setMocks] = useState<MockServer[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Selection
  const [selectedMock, setSelectedMock] = useState<MockServer | null>(null);
  const [mockCollection, setMockCollection] = useState<Collection | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<RequestConfig | null>(null);
  
  // Editing response mock settings
  const [mockCode, setMockCode] = useState(200);
  const [mockBody, setMockBody] = useState("");
  const [mockHeaders, setMockHeaders] = useState<KV[]>([]);
  const [savingRequest, setSavingRequest] = useState(false);

  // Forms
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newMockName, setNewMockName] = useState("");
  const [newMockColId, setNewMockColId] = useState("");
  const [newMockDesc, setNewMockDesc] = useState("");

  const backendUrl = api.API_BASE; // http://localhost:8000

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [mockList, colList] = await Promise.all([
        api.getMocks(),
        api.getCollections()
      ]);
      setMocks(mockList);
      setCollections(colList);
      
      if (mockList.length > 0) {
        handleSelectMock(mockList[0], colList);
      }
    } catch {
      toast.error("Failed to load mock server data");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMock = (mock: MockServer, allCols = collections) => {
    setSelectedMock(mock);
    const col = allCols.find(c => c.id === mock.collection_id) || null;
    setMockCollection(col);
    setSelectedRequest(null);
  };

  const handleSelectRequest = (req: RequestConfig) => {
    setSelectedRequest(req);
    setMockCode(req.mock_response_code ?? 200);
    setMockBody(req.mock_response_body ?? '{"message": "Mock response"}');
    
    // Headers setup: if empty, add default content-type
    const headers = req.mock_response_headers ?? [];
    setMockHeaders(headers.length > 0 ? headers : [{ key: "Content-Type", value: "application/json", enabled: true }]);
  };

  const handleSaveMockSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !mockCollection || !selectedMock) return;
    
    try {
      setSavingRequest(true);
      const updatedRequest = await api.updateSavedRequest(selectedRequest.id!, {
        ...selectedRequest,
        mock_response_code: mockCode,
        mock_response_body: mockBody,
        mock_response_headers: mockHeaders
      });
      
      // Update collections and local selection
      const updatedCols = collections.map(c => {
        if (c.id === mockCollection.id) {
          return {
            ...c,
            requests: c.requests.map(r => r.id === selectedRequest.id ? updatedRequest : r)
          };
        }
        return c;
      });
      
      setCollections(updatedCols);
      const activeCol = updatedCols.find(c => c.id === selectedMock.collection_id) || null;
      setMockCollection(activeCol);
      setSelectedRequest(updatedRequest);
      
      toast.success("Mock response settings saved");
    } catch {
      toast.error("Failed to save mock response settings");
    } finally {
      setSavingRequest(false);
    }
  };

  const handleCreateMock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMockName.trim() || !newMockColId) {
      toast.error("Name and Collection are required");
      return;
    }
    try {
      const mock = await api.createMock(newMockName, newMockColId, newMockDesc);
      toast.success("Mock server created");
      setShowCreateModal(false);
      setNewMockName("");
      setNewMockColId("");
      setNewMockDesc("");
      
      const updatedMocks = await api.getMocks();
      setMocks(updatedMocks);
      handleSelectMock(mock, collections);
    } catch {
      toast.error("Failed to create mock server");
    }
  };

  const handleDeleteMock = async (id: string) => {
    if (!confirm("Are you sure you want to delete this mock server?")) return;
    try {
      await api.deleteMock(id);
      toast.success("Mock server deleted");
      setSelectedMock(null);
      setMockCollection(null);
      setSelectedRequest(null);
      loadData();
    } catch {
      toast.error("Failed to delete mock server");
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!");
  };

  return (
    <div className="min-h-screen flex flex-col bg-pm-bg text-pm-text font-sans">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-pm-border bg-pm-panel">
        <div className="flex items-center gap-6">
          <Link href="/workspace" className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-pm-orange flex items-center justify-center font-bold text-xs text-white">
              A
            </div>
            <span className="font-semibold text-sm">APIClient</span>
          </Link>
          <span className="text-xs text-pm-textDim">/</span>
          <span className="text-sm font-medium">Mock Servers</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/workspace" className="text-xs text-pm-orange hover:underline">
            Back to Workspace
          </Link>
          <button
            onClick={toggleTheme}
            className="text-pm-textDim hover:text-pm-text text-sm border border-pm-border rounded px-2.5 py-1"
          >
            {theme === "dark" ? "🌙 Dark" : "☀️ Light"}
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left column: Mock servers list */}
        <div className="w-80 border-r border-pm-border bg-pm-panel p-4 flex flex-col gap-4 overflow-y-auto">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-pm-textDim">
              Mock Servers
            </h2>
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-pm-orange hover:bg-pm-orangeDark text-white text-xs px-2.5 py-1.5 rounded font-medium transition-colors"
            >
              + Create Mock
            </button>
          </div>

          {loading ? (
            <div className="text-xs text-pm-textDim py-4">Loading mock servers...</div>
          ) : mocks.length === 0 ? (
            <div className="text-xs text-pm-textDim py-4 text-center">
              No mock servers created. Create one from a collection.
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {mocks.map((m) => (
                <div
                  key={m.id}
                  onClick={() => handleSelectMock(m)}
                  className={`flex items-center justify-between p-3 rounded cursor-pointer transition-colors ${
                    selectedMock?.id === m.id
                      ? "bg-pm-panel2 border border-pm-border text-pm-text"
                      : "hover:bg-pm-panel2 border border-transparent text-pm-textDim"
                  }`}
                >
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium truncate">{m.name}</span>
                    <span className="text-xs text-pm-textDim truncate">
                      Col: {collections.find(c => c.id === m.collection_id)?.name || "Deleted Collection"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Center column: Mocked collection endpoints */}
        <div className="w-96 border-r border-pm-border p-4 flex flex-col gap-4 overflow-y-auto">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-pm-textDim">
            Mock Endpoints
          </h3>
          
          {selectedMock ? (
            mockCollection ? (
              <div className="flex flex-col gap-2">
                <div className="text-xs text-pm-textDim border border-pm-border rounded p-2.5 bg-pm-panel flex flex-col gap-1.5">
                  <span className="font-semibold text-pm-text">Mock URL Base:</span>
                  <div className="flex items-center gap-1">
                    <span className="font-mono truncate bg-pm-bg px-1.5 py-1 rounded border border-pm-border text-[11px] select-all flex-1">
                      {backendUrl}/mock/{selectedMock.id}
                    </span>
                    <button
                      onClick={() => copyToClipboard(`${backendUrl}/mock/${selectedMock.id}`)}
                      className="text-pm-orange hover:text-white text-xs px-2 py-1 rounded"
                    >
                      Copy
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1 mt-2">
                  {mockCollection.requests.length === 0 ? (
                    <div className="text-xs text-pm-textDim text-center py-6">
                      No requests in this collection. Add requests in the workspace to mock them.
                    </div>
                  ) : (
                    mockCollection.requests.map((r) => {
                      // Extract suffix path for preview
                      const suffix = r.url ? r.url.replace(/^https?:\/\/[^/]+/,'').replace(/^\{\{[^}]+\}\}/,'').replace(/^\//,'') : '';
                      return (
                        <div
                          key={r.id}
                          onClick={() => handleSelectRequest(r)}
                          className={`p-3 rounded border cursor-pointer flex flex-col gap-1 transition-colors ${
                            selectedRequest?.id === r.id
                              ? "bg-pm-panel border-pm-border text-pm-text"
                              : "hover:bg-pm-panel2 border-transparent text-pm-textDim"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[10px] text-pm-orange uppercase bg-pm-panel px-1.5 py-0.5 rounded">
                              {r.method}
                            </span>
                            <span className="text-xs font-medium truncate flex-1">{r.name}</span>
                          </div>
                          <span className="font-mono text-[10px] truncate text-pm-textDim">
                            /{suffix || ""}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="text-xs text-pm-textDim text-center py-6">
                Associated collection not found.
              </div>
            )
          ) : (
            <div className="text-xs text-pm-textDim text-center py-6">
              Select a mock server to view endpoints.
            </div>
          )}
        </div>

        {/* Right column: Edit mock response settings */}
        <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-4">
          {selectedMock ? (
            selectedRequest ? (
              <form onSubmit={handleSaveMockSettings} className="flex flex-col gap-5">
                <div className="flex items-center justify-between border-b border-pm-border pb-3">
                  <div className="flex flex-col">
                    <span className="text-xs text-pm-textDim">Editing Mock Response for</span>
                    <h2 className="text-base font-bold text-pm-text">
                      {selectedRequest.name}
                    </h2>
                  </div>
                  <button
                    type="submit"
                    disabled={savingRequest}
                    className="bg-pm-orange hover:bg-pm-orangeDark text-white text-xs px-4 py-2 rounded font-semibold transition-colors"
                  >
                    {savingRequest ? "Saving..." : "Save Mock Settings"}
                  </button>
                </div>

                {/* HTTP Status Code */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-pm-textDim">
                    Mock Response HTTP Status Code
                  </label>
                  <input
                    type="number"
                    value={mockCode}
                    onChange={(e) => setMockCode(parseInt(e.target.value) || 200)}
                    className="w-32 bg-pm-panel border border-pm-border rounded px-3 py-2 text-sm outline-none focus:border-pm-orange"
                    required
                  />
                </div>

                {/* Mock Headers */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-pm-textDim">
                    Mock Response Headers
                  </label>
                  <div className="border border-pm-border rounded bg-pm-panel">
                    <KeyValueEditor rows={mockHeaders} onChange={setMockHeaders} />
                  </div>
                </div>

                {/* Mock Response Body */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-pm-textDim">
                    Mock Response Body
                  </label>
                  <textarea
                    value={mockBody}
                    onChange={(e) => setMockBody(e.target.value)}
                    placeholder='{"status": "success", "data": []}'
                    className="font-mono text-xs bg-pm-panel border border-pm-border rounded px-3 py-2 outline-none focus:border-pm-orange h-48 resize-y"
                  />
                </div>

                <div className="border border-pm-border rounded p-3 bg-pm-panel/40 text-xs text-pm-textDim flex flex-col gap-1 leading-relaxed">
                  <span className="font-semibold text-pm-text">How to test this endpoint:</span>
                  <span>Make a request to:</span>
                  <span className="font-mono bg-pm-bg p-1.5 rounded border border-pm-border text-[10px] text-pm-orange select-all overflow-x-auto whitespace-nowrap mt-1">
                    {backendUrl}/mock/{selectedMock.id}/{selectedRequest.url ? selectedRequest.url.replace(/^https?:\/\/[^/]+/,'').replace(/^\{\{[^}]+\}\}/,'').replace(/^\//,'') : ''}
                  </span>
                </div>
              </form>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <span className="text-3xl mb-2">⚙️</span>
                <h3 className="text-sm font-semibold">Select an Endpoint</h3>
                <p className="text-xs text-pm-textDim max-w-xs mt-1">
                  Choose a mock endpoint from the center column to configure its custom HTTP status code, response headers, and response body.
                </p>
              </div>
            )
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="flex items-center justify-between w-full max-w-md border-b border-pm-border pb-4 mb-4">
                <h1 className="text-lg font-bold">No Mock Server Selected</h1>
              </div>
              <span className="text-4xl mb-2">🌐</span>
              <p className="text-xs text-pm-textDim max-w-xs mt-1">
                Select a mock server from the left list to view urls, configure mock payloads, and test API responses.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Create Mock Server Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-pm-panel border border-pm-border rounded-lg max-w-md w-full p-6 shadow-xl">
            <h3 className="text-base font-semibold mb-4">Create New Mock Server</h3>
            <form onSubmit={handleCreateMock} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-pm-textDim">Mock Server Name</label>
                <input
                  value={newMockName}
                  onChange={(e) => setNewMockName(e.target.value)}
                  placeholder="My Mock Server"
                  className="bg-pm-bg border border-pm-border rounded px-3 py-2 text-sm outline-none focus:border-pm-orange"
                  required
                />
              </div>
              
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-pm-textDim">Source Collection</label>
                <select
                  value={newMockColId}
                  onChange={(e) => setNewMockColId(e.target.value)}
                  className="bg-pm-bg border border-pm-border rounded px-3 py-2 text-sm outline-none focus:border-pm-orange"
                  required
                >
                  <option value="">-- Select a Collection --</option>
                  {collections.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-pm-textDim">Description</label>
                <textarea
                  value={newMockDesc}
                  onChange={(e) => setNewMockDesc(e.target.value)}
                  placeholder="Simulating public REST API..."
                  className="bg-pm-bg border border-pm-border rounded px-3 py-2 text-sm outline-none focus:border-pm-orange h-20 resize-none"
                />
              </div>
              
              <div className="flex justify-end gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="border border-pm-border hover:bg-pm-panel2 px-4 py-2 rounded text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-pm-orange hover:bg-pm-orangeDark text-white px-4 py-2 rounded text-xs font-semibold"
                >
                  Create Mock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
