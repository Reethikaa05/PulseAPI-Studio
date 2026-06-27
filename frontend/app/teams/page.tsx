"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import * as api from "@/lib/api";
import { Team, TeamMember, Collection } from "@/lib/types";
import { useTheme } from "@/lib/theme";

export default function TeamsPage() {
  const { theme, toggle: toggleTheme } = useTheme();
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Selection & detail state
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  
  // Forms state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTeamName, setNewTeamName] = useState("");
  const [newTeamDesc, setNewTeamDesc] = useState("");
  
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberRole, setNewMemberRole] = useState("member");

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    try {
      setLoading(true);
      const data = await api.getTeams();
      setTeams(data);
      if (data.length > 0 && !selectedTeam) {
        handleSelectTeam(data[0]);
      }
    } catch (e) {
      toast.error("Failed to load teams");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTeam = async (team: Team) => {
    setSelectedTeam(team);
    try {
      const [mList, cList] = await Promise.all([
        api.getTeamMembers(team.id),
        api.getCollections(team.id),
      ]);
      setMembers(mList);
      setCollections(cList);
    } catch {
      toast.error("Failed to load team details");
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) return;
    try {
      const team = await api.createTeam(newTeamName, newTeamDesc);
      toast.success("Team created successfully");
      setShowCreateModal(false);
      setNewTeamName("");
      setNewTeamDesc("");
      
      const updated = await api.getTeams();
      setTeams(updated);
      handleSelectTeam(team);
    } catch {
      toast.error("Failed to create team");
    }
  };

  const handleDeleteTeam = async (id: string) => {
    if (!confirm("Are you sure you want to delete this team? collections in it will be un-assigned.")) return;
    try {
      await api.deleteTeam(id);
      toast.success("Team deleted");
      setSelectedTeam(null);
      setMembers([]);
      setCollections([]);
      loadTeams();
    } catch {
      toast.error("Failed to delete team");
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam || !newMemberEmail.trim()) return;
    try {
      await api.addTeamMember(selectedTeam.id, newMemberEmail, newMemberRole);
      toast.success("Member added to team");
      setNewMemberEmail("");
      
      const mList = await api.getTeamMembers(selectedTeam.id);
      setMembers(mList);
    } catch {
      toast.error("Failed to add team member");
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!selectedTeam) return;
    try {
      await api.removeTeamMember(selectedTeam.id, memberId);
      toast.success("Member removed");
      
      const mList = await api.getTeamMembers(selectedTeam.id);
      setMembers(mList);
    } catch {
      toast.error("Failed to remove member");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-pm-bg text-pm-text font-sans">
      {/* Header bar */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-pm-border bg-pm-panel">
        <div className="flex items-center gap-6">
          <Link href="/workspace" className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-pm-orange flex items-center justify-center font-bold text-xs text-white">
              A
            </div>
            <span className="font-semibold text-sm">APIClient</span>
          </Link>
          <span className="text-xs text-pm-textDim">/</span>
          <span className="text-sm font-medium">Team Workspaces</span>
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
        {/* Left Side: Team List */}
        <div className="w-80 border-r border-pm-border bg-pm-panel p-4 flex flex-col gap-4 overflow-y-auto">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-pm-textDim">
              Your Teams
            </h2>
            <button
              onClick={() => setShowCreateModal(true)}
              className="bg-pm-orange hover:bg-pm-orangeDark text-white text-xs px-2.5 py-1.5 rounded font-medium transition-colors"
            >
              + Create Team
            </button>
          </div>

          {loading ? (
            <div className="text-xs text-pm-textDim py-4">Loading teams...</div>
          ) : teams.length === 0 ? (
            <div className="text-xs text-pm-textDim py-4 text-center">
              You are not a member of any teams yet.
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {teams.map((t) => (
                <div
                  key={t.id}
                  onClick={() => handleSelectTeam(t)}
                  className={`flex items-center justify-between p-3 rounded cursor-pointer transition-colors ${
                    selectedTeam?.id === t.id
                      ? "bg-pm-panel2 border border-pm-border text-pm-text"
                      : "hover:bg-pm-panel2 border border-transparent text-pm-textDim"
                  }`}
                >
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium truncate">{t.name}</span>
                    <span className="text-xs text-pm-textDim truncate">{t.description || "No description"}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Side: Team details */}
        <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-6">
          {selectedTeam ? (
            <>
              {/* Team Info Header */}
              <div className="flex items-start justify-between border-b border-pm-border pb-4">
                <div className="flex flex-col gap-1">
                  <h1 className="text-xl font-bold">{selectedTeam.name}</h1>
                  <p className="text-sm text-pm-textDim">{selectedTeam.description || "No description provided."}</p>
                  <span className="text-xs text-pm-textDim">Created: {new Date(selectedTeam.created_at).toLocaleDateString()}</span>
                </div>
                <button
                  onClick={() => handleDeleteTeam(selectedTeam.id)}
                  className="border border-pm-del hover:bg-pm-del hover:text-white text-pm-del text-xs px-3 py-1.5 rounded font-medium transition-all"
                >
                  Delete Team
                </button>
              </div>

              {/* Grid: Members & Collections */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Team Members */}
                <div className="bg-pm-panel border border-pm-border rounded p-4 flex flex-col gap-4">
                  <h3 className="font-semibold text-sm border-b border-pm-border pb-2">
                    Members ({members.length})
                  </h3>
                  
                  {/* Add Member Form */}
                  <form onSubmit={handleAddMember} className="flex gap-2">
                    <input
                      type="email"
                      value={newMemberEmail}
                      onChange={(e) => setNewMemberEmail(e.target.value)}
                      placeholder="teammate@example.com"
                      className="flex-1 bg-pm-bg border border-pm-border rounded px-3 py-1.5 text-xs outline-none focus:border-pm-orange"
                      required
                    />
                    <select
                      value={newMemberRole}
                      onChange={(e) => setNewMemberRole(e.target.value)}
                      className="bg-pm-bg border border-pm-border rounded px-2 text-xs outline-none"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      type="submit"
                      className="bg-pm-orange hover:bg-pm-orangeDark text-white px-3 py-1.5 rounded text-xs font-semibold"
                    >
                      Add
                    </button>
                  </form>

                  {/* Members list */}
                  <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto">
                    {members.map((m) => (
                      <div key={m.id} className="flex items-center justify-between bg-pm-bg p-2.5 rounded border border-pm-border text-xs">
                        <div className="flex flex-col">
                          <span className="font-medium">{m.email}</span>
                          <span className="text-[10px] text-pm-orange capitalize">{m.role}</span>
                        </div>
                        {members.length > 1 && (
                          <button
                            onClick={() => handleRemoveMember(m.id)}
                            className="text-pm-textDim hover:text-pm-del"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Team Collections */}
                <div className="bg-pm-panel border border-pm-border rounded p-4 flex flex-col gap-4">
                  <h3 className="font-semibold text-sm border-b border-pm-border pb-2">
                    Team Collections ({collections.length})
                  </h3>

                  <div className="flex flex-col gap-2 max-h-[350px] overflow-y-auto">
                    {collections.length === 0 ? (
                      <div className="text-xs text-pm-textDim py-4 text-center">
                        No collections assigned to this team. You can create one or switch to this workspace to add collections.
                      </div>
                    ) : (
                      collections.map((c) => (
                        <div key={c.id} className="flex items-center justify-between bg-pm-bg p-3 rounded border border-pm-border text-xs">
                          <div className="flex flex-col min-w-0">
                            <span className="font-medium truncate">{c.name}</span>
                            <span className="text-[10px] text-pm-textDim truncate">{c.description || "No description"}</span>
                          </div>
                          <span className="text-[10px] bg-pm-panel px-2 py-0.5 rounded text-pm-textDim">
                            {c.requests.length} requests
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
              <span className="text-4xl mb-2">👥</span>
              <h2 className="text-base font-semibold">No Team Selected</h2>
              <p className="text-xs text-pm-textDim max-w-xs mt-1">
                Select a team from the sidebar or create a new team to collaborate with others.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Create Team Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-pm-panel border border-pm-border rounded-lg max-w-md w-full p-6 shadow-xl">
            <h3 className="text-base font-semibold mb-4">Create New Team</h3>
            <form onSubmit={handleCreateTeam} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-pm-textDim">Team Name</label>
                <input
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  placeholder="Engineering, Marketing, etc."
                  className="bg-pm-bg border border-pm-border rounded px-3 py-2 text-sm outline-none focus:border-pm-orange"
                  required
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-pm-textDim">Description</label>
                <textarea
                  value={newTeamDesc}
                  onChange={(e) => setNewTeamDesc(e.target.value)}
                  placeholder="Collaborate on API endpoints..."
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
                  Create Team
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
