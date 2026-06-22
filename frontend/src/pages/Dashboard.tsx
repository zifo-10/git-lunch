import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, Plus, Trash2, Copy, Eye, Calendar, Users, AlertCircle, Loader2 } from "lucide-react";
import API from "../api/client";
import { Session } from "../types";
import { Navbar } from "../components/Navbar";
import { ConfirmationModal } from "../components/ConfirmationModal";
import { useToast } from "../components/Toast";
import { Countdown } from "../components/Countdown";

export const Dashboard: React.FC = () => {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  
  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);
  const [sessionToDeleteName, setSessionToDeleteName] = useState("");

  const navigate = useNavigate();
  const { showToast } = useToast();

  const fetchSessions = async (searchQuery = "") => {
    try {
      const response = await API.get("/sessions", {
        params: searchQuery ? { search: searchQuery } : {},
      });
      setSessions(response.data);
    } catch (err: any) {
      showToast("Failed to load sessions. Please try again.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearch(val);
    fetchSessions(val);
  };

  const handleDuplicate = async (id: string) => {
    try {
      const response = await API.post(`/sessions/${id}/duplicate`);
      showToast("Session duplicated successfully! Configure the deadline to publish.", "success");
      // Redirect to edit/publish page of the duplicated session
      navigate(`/edit/${response.data.id}`);
    } catch (err: any) {
      showToast("Failed to duplicate session.", "error");
    }
  };

  const openDeleteModal = (id: string, name: string) => {
    setSessionToDelete(id);
    setSessionToDeleteName(name);
    setDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    if (!sessionToDelete) return;
    try {
      await API.delete(`/sessions/${sessionToDelete}`);
      showToast("Session deleted successfully.", "success");
      setSessions((prev) => prev.filter((s) => s.id !== sessionToDelete));
    } catch (err: any) {
      showToast("Failed to delete session.", "error");
    } finally {
      setDeleteModalOpen(false);
      setSessionToDelete(null);
    }
  };

  const formatDate = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">
              Moderator Dashboard
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Manage your team food ordering sessions
            </p>
          </div>
          <Link
            to="/create"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold text-white bg-primary-500 hover:bg-primary-600 shadow-md shadow-primary-500/25 transition-all"
          >
            <Plus className="w-5 h-5" />
            Create New Session
          </Link>
        </div>

        {/* Search Bar */}
        <div className="mb-6 max-w-md">
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
              <Search className="w-5 h-5" />
            </span>
            <input
              type="text"
              placeholder="Search sessions by restaurant..."
              value={search}
              onChange={handleSearchChange}
              className="block w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-slate-800 placeholder-slate-400 text-sm shadow-soft transition-all"
            />
          </div>
        </div>

        {/* Sessions list */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
            <p className="text-sm text-slate-400 mt-2 font-medium">Loading sessions...</p>
          </div>
        ) : sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 bg-white rounded-3xl border border-slate-100 shadow-soft text-center py-20">
            <AlertCircle className="w-12 h-12 text-slate-300 mb-3" />
            <h3 className="text-lg font-bold text-slate-700">No sessions found</h3>
            <p className="text-sm text-slate-400 mt-1 max-w-xs">
              {search ? "Try searching for another restaurant name." : "Create your first food ordering session to get started!"}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="group relative flex flex-col justify-between p-6 bg-white border border-slate-100 rounded-3xl shadow-soft hover:shadow-soft-lg hover:-translate-y-0.5 transition-all duration-300"
              >
                <div>
                  {/* Card Header */}
                  <div className="flex justify-between items-start mb-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                        session.status === "open"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-rose-50 text-rose-700 border-rose-200"
                      }`}
                    >
                      {session.status === "open" ? "🟢 Open" : "🔴 Closed"}
                    </span>
                    
                    <span className="text-xs font-semibold text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-lg">
                      ID: {session.id}
                    </span>
                  </div>

                  {/* Title & info */}
                  <h3 className="text-xl font-bold text-slate-800 truncate mb-1">
                    {session.restaurant_name}
                  </h3>

                  <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-4 font-medium">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Created {formatDate(session.created_at)}</span>
                  </div>

                  {/* Countdown display */}
                  <div className="mb-6">
                    <span className="block text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1.5">
                      Deadline Timer
                    </span>
                    <Countdown deadline={session.deadline} status={session.status} compact />
                  </div>
                </div>

                <div>
                  {/* Metrics */}
                  <div className="flex items-center gap-4 py-3 border-t border-b border-slate-50 mb-6 text-slate-500 text-sm font-medium">
                    <div className="flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-slate-400" />
                      <span>{session.order_count} {session.order_count === 1 ? "order" : "orders"}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/session/${session.id}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-50 border border-slate-200 transition-colors flex-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      View
                    </Link>

                    <button
                      onClick={() => handleDuplicate(session.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-primary-600 hover:text-primary-700 hover:bg-primary-50 border border-transparent transition-colors flex-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Duplicate
                    </button>

                    <button
                      onClick={() => openDeleteModal(session.id, session.restaurant_name)}
                      className="inline-flex items-center justify-center p-2 rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                      title="Delete Session"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteModalOpen}
        title="Delete Ordering Session?"
        message={`Are you sure you want to delete the ordering session for "${sessionToDeleteName}"? This action is permanent and all submitted orders will be lost.`}
        confirmText="Delete Session"
        onConfirm={handleDelete}
        onCancel={() => setDeleteModalOpen(false)}
        isDanger={true}
      />
    </div>
  );
};
