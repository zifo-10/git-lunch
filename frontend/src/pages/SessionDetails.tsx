import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, Copy, Clock, Globe, FileText, Image, Facebook, Link2, 
  Settings2, Download, List, Grid3X3, X, AlertCircle, Loader2 
} from "lucide-react";
import API from "../api/client";
import { Session, ResourceType } from "../types";
import { Navbar } from "../components/Navbar";
import { useToast } from "../components/Toast";
import { Countdown } from "../components/Countdown";
import confetti from "canvas-confetti";


export const SessionDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"normal" | "grouped">("normal");

  // Reopen states
  const [isReopening, setIsReopening] = useState(false);
  const [newDeadline, setNewDeadline] = useState("");
  const [isSubmittingReopen, setIsSubmittingReopen] = useState(false);

  const navigate = useNavigate();
  const { showToast } = useToast();

  const fetchSession = async () => {
    try {
      const response = await API.get(`/sessions/${id}`);
      setSession(response.data);
    } catch (err: any) {
      showToast("Failed to load session details.", "error");
      navigate("/dashboard");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, [id]);

  const handleCopyLink = () => {
    const publicUrl = `${window.location.origin}/order/${id}`;
    navigator.clipboard.writeText(publicUrl);
    showToast("Public link copied to clipboard!", "success");
  };

  const handleCloseSession = async () => {
    try {
      const response = await API.post(`/sessions/${id}/close`);
      setSession(response.data);
      showToast("Session closed manually.", "success");
      
      // Fun visual cue!
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch (err: any) {
      showToast("Failed to close session.", "error");
    }
  };

  const handleOpenReopenForm = () => {
    const d = new Date();
    d.setHours(d.getHours() + 1); // default reopen is +1 hour
    const tzoffset = d.getTimezoneOffset() * 60000;
    setNewDeadline(new Date(d.getTime() - tzoffset).toISOString().slice(0, 16));
    setIsReopening(true);
  };

  const handleReopenSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeadline) return;

    const deadlineDate = new Date(newDeadline);
    if (deadlineDate <= new Date()) {
      showToast("Deadline must be in the future to reopen.", "error");
      return;
    }

    setIsSubmittingReopen(true);
    try {
      const response = await API.post(`/sessions/${id}/reopen`, {
        deadline: deadlineDate.toISOString(),
      });
      setSession(response.data);
      setIsReopening(false);
      showToast("Session reopened and deadline extended!", "success");
    } catch (err: any) {
      const errMsg = err.response?.data?.detail || "Failed to reopen session.";
      showToast(errMsg, "error");
    } finally {
      setIsSubmittingReopen(false);
    }
  };

  const handleExport = async (format: "csv" | "excel" | "text") => {
    try {
      const response = await API.get(`/export/${format}/${id}`, {
        responseType: "blob",
      });
      const contentType = response.headers["content-type"];
      const blob = new Blob([response.data], {
        type: typeof contentType === "string" ? contentType : "application/octet-stream"
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      
      const ext = format === "excel" ? "xlsx" : format === "text" ? "txt" : "csv";
      const safeName = session?.restaurant_name.replace(/[^a-z0-9]/gi, "_").toLowerCase() || "orders";
      link.setAttribute("download", `orders_${safeName}.${ext}`);
      
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast(`Exported successfully as ${format.toUpperCase()}`, "success");
    } catch (err: any) {
      showToast("Failed to export orders.", "error");
    }
  };

  // Grouped items logic
  const getGroupedOrders = (): { item: string; count: number }[] => {
    if (!session) return [];
    const counts: { [key: string]: number } = {};
    session.orders.forEach((order) => {
      // Group by exact item text (trimmed, lowercased for better matching, or display raw)
      const cleanItem = order.order_text.trim();
      counts[cleanItem] = (counts[cleanItem] || 0) + 1;
    });
    
    return Object.entries(counts)
      .map(([item, count]) => ({ item, count }))
      .sort((a, b) => b.count - a.count); // Most popular first
  };

  const getResourceIcon = (type: ResourceType) => {
    switch (type) {
      case "image":
        return <Image className="w-5 h-5 text-orange-500" />;
      case "pdf":
        return <FileText className="w-5 h-5 text-red-500" />;
      case "website":
        return <Globe className="w-5 h-5 text-blue-500" />;
      case "facebook":
        return <Facebook className="w-5 h-5 text-indigo-500" />;
      default:
        return <Link2 className="w-5 h-5 text-slate-400" />;
    }
  };

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
          <p className="text-sm text-slate-400 mt-2 font-medium">Loading session details...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
          <AlertCircle className="w-12 h-12 text-slate-300 mb-3" />
          <h3 className="text-lg font-bold text-slate-700">Session not found</h3>
          <Link to="/dashboard" className="text-sm text-primary-500 font-semibold mt-2 hover:underline">
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const isClosed = session.status === "closed" || new Date(session.deadline) <= new Date();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Navigation & Actions Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all shadow-soft"
            >
              <Copy className="w-4 h-4" />
              Copy Public Link
            </button>
            <Link
              to={`/edit/${session.id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all shadow-soft"
            >
              <Settings2 className="w-4 h-4 text-slate-500" />
              Edit Session
            </Link>
          </div>
        </div>

        {/* Dashboard grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT COLUMN: SESSION STATS & DETAILS */}
          <div className="lg:col-span-1 space-y-6">
            {/* Session Card */}
            <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-soft">
              <div className="flex justify-between items-start mb-4">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                    !isClosed
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}
                >
                  {!isClosed ? "🟢 Open" : "🔴 Closed"}
                </span>
                
                <span className="text-xs font-bold text-slate-400 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-lg">
                  ID: {session.id}
                </span>
              </div>

              <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight mb-4">
                {session.restaurant_name}
              </h2>

              {/* Countdown Component */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 mb-6">
                <Countdown deadline={session.deadline} status={session.status} />
              </div>

              {/* Status toggles */}
              <div className="space-y-2">
                {!isClosed ? (
                  <button
                    onClick={handleCloseSession}
                    className="w-full flex items-center justify-center gap-1.5 px-4 py-3 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold transition-all"
                  >
                    <X className="w-4 h-4" />
                    Close Session Manually
                  </button>
                ) : (
                  <div>
                    {!isReopening ? (
                      <button
                        onClick={handleOpenReopenForm}
                        className="w-full flex items-center justify-center gap-1.5 px-4 py-3 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 rounded-xl text-xs font-bold transition-all"
                      >
                        <Clock className="w-4 h-4" />
                        Reopen & Extend Deadline
                      </button>
                    ) : (
                      <form onSubmit={handleReopenSession} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mt-3 space-y-3">
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          New Deadline Date/Time
                        </label>
                        <input
                          type="datetime-local"
                          required
                          value={newDeadline}
                          onChange={(e) => setNewDeadline(e.target.value)}
                          className="block w-full px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-slate-800 text-xs transition-all"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setIsReopening(false)}
                            className="flex-1 py-1.5 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={isSubmittingReopen}
                            className="flex-1 py-1.5 text-xs font-bold text-white bg-primary-500 hover:bg-primary-600 rounded-lg shadow-sm"
                          >
                            {isSubmittingReopen ? "Saving..." : "Reopen"}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Resources list */}
            <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-soft">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4">
                Resources & Menus
              </h3>
              {session.resources.length === 0 ? (
                <p className="text-xs text-slate-400 font-medium">No resources or menus uploaded.</p>
              ) : (
                <ul className="space-y-3">
                  {session.resources.map((res, index) => (
                    <li key={index} className="flex items-center justify-between p-2.5 rounded-xl border border-slate-50 bg-slate-50 hover:bg-slate-100 transition-colors">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {getResourceIcon(res.type)}
                        <span className="text-xs font-bold text-slate-700 truncate">{res.name}</span>
                      </div>
                      <a
                        href={res.value}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-primary-500 hover:text-primary-600 font-bold shrink-0 ml-3"
                      >
                        Open ↗
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Exports */}
            <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-soft">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4">
                Export Orders
              </h3>
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={() => handleExport("csv")}
                  className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-slate-100 text-slate-700 transition-colors"
                >
                  <Download className="w-4 h-4 text-emerald-500 mb-1" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">CSV</span>
                </button>
                <button
                  onClick={() => handleExport("excel")}
                  className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-slate-100 text-slate-700 transition-colors"
                >
                  <Download className="w-4 h-4 text-blue-500 mb-1" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">Excel</span>
                </button>
                <button
                  onClick={() => handleExport("text")}
                  className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-slate-100 text-slate-700 transition-colors"
                >
                  <Download className="w-4 h-4 text-indigo-500 mb-1" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">TXT</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: ORDERS LIST */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white border border-slate-100 p-6 sm:p-8 rounded-3xl shadow-soft">
              {/* Order List Header */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-50 mb-6">
                <div>
                  <h3 className="text-xl font-bold text-slate-800">
                    Submitted Orders ({session.orders.length})
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Orders listed in chronological order
                  </p>
                </div>

                {/* View toggles */}
                <div className="inline-flex rounded-xl bg-slate-100 p-1">
                  <button
                    onClick={() => setViewMode("normal")}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      viewMode === "normal"
                        ? "bg-white text-slate-800 shadow-soft"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    List View
                  </button>
                  <button
                    onClick={() => setViewMode("grouped")}
                    className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      viewMode === "grouped"
                        ? "bg-white text-slate-800 shadow-soft"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Grid3X3 className="w-3.5 h-3.5" />
                    Grouped View
                  </button>
                </div>
              </div>

              {/* Order display */}
              {session.orders.length === 0 ? (
                <div className="text-center py-16">
                  <AlertCircle className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <h4 className="text-sm font-bold text-slate-700">No orders submitted yet</h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
                    Share the public link with your team to collect orders.
                  </p>
                </div>
              ) : viewMode === "normal" ? (
                <div className="space-y-4">
                  {session.orders.map((order, idx) => (
                    <div
                      key={idx}
                      className="p-5 rounded-2xl border border-slate-50 bg-slate-50/50 hover:bg-slate-50 transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="text-base font-extrabold text-slate-800">
                            {order.name}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {formatDate(order.submitted_at)}
                          </span>
                        </div>
                        <p className="text-sm text-slate-700 font-semibold leading-relaxed">
                          {order.order_text}
                        </p>
                        {order.notes && (
                          <div className="text-xs text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-100/50 inline-block">
                            💡 <span className="font-medium">Note:</span> {order.notes}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* Grouped View */
                <div className="space-y-4">
                  <div className="bg-primary-50/30 border border-primary-100/40 rounded-2xl p-4 mb-4">
                    <p className="text-xs text-primary-800 font-semibold leading-relaxed">
                      💡 Grouped view aggregates identical items to make placing the master restaurant order simple.
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {getGroupedOrders().map((group, idx) => (
                      <div
                        key={idx}
                        className="p-4 bg-white border border-slate-100 rounded-2xl shadow-soft flex items-center justify-between"
                      >
                        <span className="text-sm font-bold text-slate-800 pr-3 leading-relaxed">
                          {group.item}
                        </span>
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700 font-extrabold text-sm shadow-inner shadow-primary-200/20">
                          {group.count}x
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
