import axios from "axios";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

// Collections
export const getCollections = (teamId?: string) =>
  api.get("/api/collections", { params: teamId ? { team_id: teamId } : {} }).then((r) => r.data);
export const createCollection = (name: string, description = "", teamId?: string) =>
  api.post("/api/collections", { name, description, team_id: teamId }).then((r) => r.data);
export const renameCollection = (id: string, name: string, description = "") =>
  api.put(`/api/collections/${id}`, { name, description }).then((r) => r.data);
export const deleteCollection = (id: string) =>
  api.delete(`/api/collections/${id}`).then((r) => r.data);

export const createSavedRequest = (collectionId: string, payload: any) =>
  api.post(`/api/collections/${collectionId}/requests`, payload).then((r) => r.data);
export const updateSavedRequest = (requestId: string, payload: any) =>
  api.put(`/api/collections/requests/${requestId}`, payload).then((r) => r.data);
export const deleteSavedRequest = (requestId: string) =>
  api.delete(`/api/collections/requests/${requestId}`).then((r) => r.data);

// Environments
export const getEnvironments = () => api.get("/api/environments").then((r) => r.data);
export const createEnvironment = (name: string, variables: any[] = []) =>
  api.post("/api/environments", { name, variables }).then((r) => r.data);
export const updateEnvironment = (id: string, name: string, variables: any[]) =>
  api.put(`/api/environments/${id}`, { name, variables }).then((r) => r.data);
export const deleteEnvironment = (id: string) =>
  api.delete(`/api/environments/${id}`).then((r) => r.data);

// History
export const getHistory = () => api.get("/api/history").then((r) => r.data);
export const deleteHistoryEntry = (id: string) =>
  api.delete(`/api/history/${id}`).then((r) => r.data);
export const clearHistory = () => api.delete("/api/history").then((r) => r.data);

// Send
export const sendRequest = (payload: any) =>
  api.post("/api/send", payload).then((r) => r.data);

// Cookies
export const getCookies = () => api.get("/api/cookies").then((r) => r.data);
export const upsertCookie = (payload: { domain: string; name: string; value: string; path?: string }) =>
  api.post("/api/cookies", payload).then((r) => r.data);
export const deleteCookie = (id: string) => api.delete(`/api/cookies/${id}`).then((r) => r.data);
export const clearCookies = (domain?: string) =>
  api.delete("/api/cookies", { params: domain ? { domain } : {} }).then((r) => r.data);

// Import / Export
export const exportCollection = (collectionId: string) =>
  api.get(`/api/collections/${collectionId}/export`).then((r) => r.data);
export const importCollection = (postman_json: any) =>
  api.post("/api/collections/import", { postman_json }).then((r) => r.data);

// Teams API
export const getTeams = () => api.get("/api/teams").then((r) => r.data);
export const createTeam = (name: string, description = "") =>
  api.post("/api/teams", { name, description }).then((r) => r.data);
export const deleteTeam = (id: string) => api.delete(`/api/teams/${id}`).then((r) => r.data);
export const getTeamMembers = (teamId: string) =>
  api.get(`/api/teams/${teamId}/members`).then((r) => r.data);
export const addTeamMember = (teamId: string, email: string, role = "member") =>
  api.post(`/api/teams/${teamId}/members`, { email, role }).then((r) => r.data);
export const removeTeamMember = (teamId: string, memberId: string) =>
  api.delete(`/api/teams/${teamId}/members/${memberId}`).then((r) => r.data);

// Mock Servers API
export const getMocks = () => api.get("/api/mocks").then((r) => r.data);
export const createMock = (name: string, collectionId: string, description = "") =>
  api.post("/api/mocks", { name, collection_id: collectionId, description }).then((r) => r.data);
export const deleteMock = (id: string) => api.delete(`/api/mocks/${id}`).then((r) => r.data);

// Monitors API
export const getMonitors = () => api.get("/api/monitors").then((r) => r.data);
export const createMonitor = (payload: { name: string; collection_id: string; environment_id?: string | null; schedule?: string; active?: boolean }) =>
  api.post("/api/monitors", payload).then((r) => r.data);
export const deleteMonitor = (id: string) => api.delete(`/api/monitors/${id}`).then((r) => r.data);
export const runMonitor = (id: string) => api.post(`/api/monitors/${id}/run`).then((r) => r.data);
export const getMonitorRuns = (id: string) => api.get(`/api/monitors/${id}/runs`).then((r) => r.data);
