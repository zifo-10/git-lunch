import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Utensils, Globe, FileText, Image, Facebook, Link2, Check, Loader2, AlertCircle, Sparkles } from "lucide-react";
import API from "../api/client";
import { Session, ResourceType } from "../types";
import { Countdown } from "../components/Countdown";
import { useToast } from "../components/Toast";
import { ConfirmationModal } from "../components/ConfirmationModal";
import confetti from "canvas-confetti";

export const PublicOrder: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Form states
  const [name, setName] = useState("");
  const [orderText, setOrderText] = useState("");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Local storage tracking: remembers the name this visitor submitted for this session
  const [mySavedName, setMySavedName] = useState<string>("");

  // Edit confirmation states
  const [showEditConfirm, setShowEditConfirm] = useState(false);
  const [editConfirmName, setEditConfirmName] = useState("");

  const { showToast } = useToast();

  const fetchSession = async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      // Fetch public session details (unauthenticated)
      const response = await API.get(`/public/${id}`);
      const s = response.data as Session;
      setSession(s);
      
      // Look up if we have a saved name for this session in local storage
      const savedNames = JSON.parse(localStorage.getItem("fooder_my_submissions") || "{}");
      const savedName = savedNames[id || ""] || "";
      setMySavedName(savedName);

      // Pre-fill form if we have a saved name and it exists in the session orders
      if (savedName) {
        const existingOrder = s.orders.find(o => o.name.toLowerCase() === savedName.toLowerCase());
        if (existingOrder) {
          setName(existingOrder.name);
          setOrderText(existingOrder.order_text);
          setNotes(existingOrder.notes || "");
        }
      }
    } catch (err: any) {
      showToast("Failed to load restaurant menu or session details.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast("Name is required.", "error");
      return;
    }
    if (!orderText.trim()) {
      showToast("Order details are required.", "error");
      return;
    }

    const trimmedName = name.trim();
    const isDeadlinePassed = session && new Date(session.deadline) <= new Date();
    if (session?.status === "closed" || isDeadlinePassed) {
      showToast("This order has already closed.", "error");
      return;
    }

    // Check duplicate name
    const existingOrder = session?.orders.find(
      (o) => o.name.toLowerCase() === trimmedName.toLowerCase()
    );

    // Scenario A: Order name exists, but it matches the visitor's locally saved name
    // -> This is an edit/update action, allow it directly.
    // Scenario B: Order name exists, but doesn't match visitor's locally saved name
    // -> Show confirmation modal asking: "An order with this name exists. Is this you? Clicking yes will update it."
    if (existingOrder && trimmedName.toLowerCase() !== mySavedName.toLowerCase()) {
      setEditConfirmName(trimmedName);
      setShowEditConfirm(true);
      return;
    }

    // Process submission directly (New order or Edit of own saved name)
    await submitOrderPayload(trimmedName, existingOrder !== undefined);
  };

  const submitOrderPayload = async (targetName: string, isUpdate: boolean) => {
    setIsSubmitting(true);
    try {
      const payload = {
        order_text: orderText.trim(),
        notes: notes.trim() || undefined,
      };

      if (isUpdate) {
        // PUT update order
        await API.put(`/sessions/${id}/orders/${encodeURIComponent(targetName)}`, payload);
        showToast("Your order was updated successfully!", "success");
      } else {
        // POST new order
        await API.post(`/sessions/${id}/orders`, {
          name: targetName,
          ...payload,
        });
        showToast("Your order was submitted successfully!", "success");
        
        // Throw some confetti on first success!
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.8 }
        });
      }

      // Save submission name to local storage
      const savedNames = JSON.parse(localStorage.getItem("fooder_my_submissions") || "{}");
      savedNames[id || ""] = targetName;
      localStorage.setItem("fooder_my_submissions", JSON.stringify(savedNames));
      setMySavedName(targetName);

      // Refresh list
      fetchSession(true);
    } catch (err: any) {
      const errMsg = err.response?.data?.detail || "Failed to submit order.";
      showToast(errMsg, "error");
    } finally {
      setIsSubmitting(false);
      setShowEditConfirm(false);
    }
  };

  const getResourceIcon = (type: ResourceType) => {
    switch (type) {
      case "image":
        return <Image className="w-4 h-4 text-orange-500" />;
      case "pdf":
        return <FileText className="w-4 h-4 text-red-500" />;
      case "website":
        return <Globe className="w-4 h-4 text-blue-500" />;
      case "facebook":
        return <Facebook className="w-4 h-4 text-indigo-500" />;
      default:
        return <Link2 className="w-4 h-4 text-slate-400" />;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
          <p className="text-sm text-slate-400 mt-2 font-medium">Loading menu details...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
        <div className="max-w-md">
          <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-700">Order session not found</h3>
          <p className="text-sm text-slate-400 mt-1">
            Please make sure the link is correct, or ask the moderator to share it again.
          </p>
        </div>
      </div>
    );
  }

  const isDeadlinePassed = new Date(session.deadline) <= new Date();
  const isClosed = session.status === "closed" || isDeadlinePassed;
  const isUpdatingOwn = mySavedName && name.toLowerCase() === mySavedName.toLowerCase();

  // Filter out image uploads to display them in a gallery/view
  const imageResources = session.resources.filter((r) => r.type === "image");
  const linkResources = session.resources.filter((r) => r.type !== "image");

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Public Header */}
      <header className="border-b border-slate-100 bg-white/80 backdrop-blur-md sticky top-0 z-40">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-500 text-white shadow-md shadow-primary-500/20">
              <Utensils className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-800">
              Food<span className="text-primary-500">er</span>
            </span>
          </div>
          <span className="text-xs font-semibold text-slate-400 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-full">
            🍴 Public Order Session
          </span>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT: RESTAURANT INFO, TIMER & MENU IMAGES (8 columns on large screens) */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Restaurant Detail Banner */}
            <div className="bg-white border border-slate-100 p-6 sm:p-8 rounded-3xl shadow-soft">
              <span className="text-[10px] uppercase tracking-wider font-bold text-primary-500">
                Ordering from
              </span>
              <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight mt-1 mb-6">
                {session.restaurant_name}
              </h1>

              {/* Countdown panel */}
              <div className="bg-slate-50 border border-slate-100 p-6 rounded-2xl flex flex-col items-center">
                <Countdown 
                  deadline={session.deadline} 
                  status={session.status} 
                  onExpire={() => fetchSession(true)}
                />
              </div>

              {/* Menu Links */}
              {linkResources.length > 0 && (
                <div className="mt-8 border-t border-slate-50 pt-6">
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-3">
                    Menu & Reference Links
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {linkResources.map((res, index) => (
                      <a
                        key={index}
                        href={res.value}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:border-primary-500/50 hover:bg-primary-50/20 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-bold transition-all shadow-soft"
                      >
                        {getResourceIcon(res.type)}
                        {res.name}
                        <span className="text-slate-400 font-normal">↗</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Menu Images Gallery */}
            {imageResources.length > 0 && (
              <div className="bg-white border border-slate-100 p-6 sm:p-8 rounded-3xl shadow-soft">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4">
                  Restaurant Menus ({imageResources.length})
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {imageResources.map((img, idx) => (
                    <div 
                      key={idx} 
                      className="group relative border border-slate-100 rounded-2xl overflow-hidden shadow-soft bg-slate-50 cursor-pointer"
                    >
                      <a href={img.value} target="_blank" rel="noreferrer" title="Click to view full size">
                        <img
                          src={img.value}
                          alt={img.name}
                          className="w-full h-auto max-h-[400px] object-contain group-hover:scale-[1.01] transition-transform duration-200"
                        />
                        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-between">
                          <span className="text-xs font-bold text-white truncate pr-2">{img.name}</span>
                          <span className="text-[10px] text-white/80 bg-white/20 px-2 py-0.5 rounded backdrop-blur-sm shrink-0">Zoom 🔍</span>
                        </div>
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: ORDER SUBMISSION FORM (4 columns on large screens) */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Submission card */}
            <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-soft sticky top-24">
              <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-50">
                <Sparkles className="w-5 h-5 text-primary-500" />
                <h3 className="text-lg font-extrabold text-slate-800">
                  {isClosed 
                    ? "Order Session Closed" 
                    : isUpdatingOwn 
                    ? "Modify Your Order" 
                    : "Add Your Order"}
                </h3>
              </div>

              {isClosed ? (
                <div className="space-y-4 text-center py-6">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-500">
                    <AlertCircle className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-700">This order has already closed.</h4>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      The deadline has passed or the session has been closed manually by the moderator.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Name field */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ahmed, Sara..."
                      className="block w-full px-3.5 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-slate-800 placeholder-slate-400 text-sm transition-all"
                    />
                    {mySavedName && name.toLowerCase() === mySavedName.toLowerCase() && (
                      <p className="text-[10px] text-emerald-600 mt-1 font-semibold">
                        ✨ Editing your submitted order
                      </p>
                    )}
                  </div>

                  {/* Order field */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Your Order
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={orderText}
                      onChange={(e) => setOrderText(e.target.value)}
                      placeholder="e.g. Chicken Shawarma, extra garlic sauce, large fries..."
                      className="block w-full px-3.5 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-slate-800 placeholder-slate-400 text-sm transition-all resize-none"
                    />
                  </div>

                  {/* Notes field */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Notes / Customization (Optional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g. No onions, Pepsi instead of Miranda..."
                      className="block w-full px-3.5 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-slate-800 placeholder-slate-400 text-sm transition-all"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full flex justify-center items-center gap-1.5 py-3 border border-transparent rounded-xl text-sm font-semibold text-white bg-primary-500 hover:bg-primary-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 shadow-md shadow-primary-500/25 transition-all disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <Check className="w-5 h-5" />
                        {isUpdatingOwn ? "Update Order" : "Submit Order"}
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>

            {/* List of orders submitted so far */}
            <div className="bg-white border border-slate-100 p-6 rounded-3xl shadow-soft">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 pb-2 border-b border-slate-50">
                Submissions ({session.orders.length})
              </h4>
              {session.orders.length === 0 ? (
                <p className="text-xs text-slate-400 font-medium">Be the first to submit an order!</p>
              ) : (
                <ul className="divide-y divide-slate-50 max-h-60 overflow-y-auto pr-1">
                  {session.orders.map((o, idx) => (
                    <li key={idx} className="py-2 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-xs font-extrabold text-slate-800 truncate block">
                          {o.name}
                        </span>
                        <span className="text-[10px] text-slate-500 block truncate">
                          {o.order_text}
                        </span>
                      </div>
                      {mySavedName && o.name.toLowerCase() === mySavedName.toLowerCase() && (
                        <span className="text-[9px] font-extrabold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 shrink-0">
                          Yours
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Edit Confirmation Modal */}
      <ConfirmationModal
        isOpen={showEditConfirm}
        title="Edit Existing Order?"
        message={`An order by "${editConfirmName}" already exists. If this is you, click "Edit Order" to replace the existing order details.`}
        confirmText="Yes, Edit Order"
        cancelText="Cancel"
        onConfirm={() => submitOrderPayload(editConfirmName, true)}
        onCancel={() => setShowEditConfirm(false)}
        isDanger={false}
      />
    </div>
  );
};
