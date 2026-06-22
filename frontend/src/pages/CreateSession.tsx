import React, { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { Utensils, Link2, Plus, Trash2, Calendar, FileText, Globe, Facebook, Image, Check, Loader2, ArrowLeft } from "lucide-react";
import API from "../api/client";
import { Resource, ResourceType } from "../types";
import { Navbar } from "../components/Navbar";
import { DragDropUpload } from "../components/DragDropUpload";
import { useToast } from "../components/Toast";

export const CreateSession: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const isEditMode = !!id;

  const [restaurantName, setRestaurantName] = useState("");
  
  // Set default deadline to +2 hours from now
  const getDefaultDeadline = () => {
    const d = new Date();
    d.setHours(d.getHours() + 2);
    // Convert to local YYYY-MM-DDTHH:MM
    const tzoffset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - tzoffset).toISOString().slice(0, 16);
  };
  const [deadline, setDeadline] = useState(getDefaultDeadline());

  const [resources, setResources] = useState<Resource[]>([]);
  
  // Temporary resource form states
  const [resName, setResName] = useState("");
  const [resType, setResType] = useState<ResourceType>("url");
  const [resValue, setResValue] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(false);

  const navigate = useNavigate();
  const { showToast } = useToast();

  useEffect(() => {
    if (isEditMode) {
      const fetchSessionData = async () => {
        setIsFetching(true);
        try {
          // If we are editing, we are moderator so we fetch the moderator details
          const response = await API.get(`/sessions/${id}`);
          const s = response.data;
          setRestaurantName(s.restaurant_name);
          
          // Format deadline to local datetime-local string
          const d = new Date(s.deadline);
          const tzoffset = d.getTimezoneOffset() * 60000;
          setDeadline(new Date(d.getTime() - tzoffset).toISOString().slice(0, 16));
          
          setResources(s.resources || []);
        } catch (err: any) {
          showToast("Failed to load session details for editing.", "error");
          navigate("/dashboard");
        } finally {
          setIsFetching(false);
        }
      };
      fetchSessionData();
    }
  }, [id, isEditMode, navigate]);

  const handleAddResourceLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resName.strip() || !resValue.strip()) {
      showToast("Please enter both a resource name and a valid URL/link.", "error");
      return;
    }

    // Basic URL validation
    let url = resValue.trim();
    if (!/^https?:\/\//i.test(url)) {
      url = "https://" + url;
    }

    const newResource: Resource = {
      name: resName.trim(),
      type: resType,
      value: url,
    };

    setResources((prev) => [...prev, newResource]);
    
    // Reset inputs
    setResName("");
    setResValue("");
  };

  const handleUploadSuccess = (_savedName: string, originalName: string, url: string) => {
    // Append the uploaded file as a resource of type image or pdf
    const type: ResourceType = originalName.toLowerCase().endsWith(".pdf") ? "pdf" : "image";
    const newResource: Resource = {
      name: originalName,
      type: type,
      value: url, // Relative path, e.g. /uploads/filename.png
    };
    setResources((prev) => [...prev, newResource]);
  };

  const handleRemoveResource = (index: number) => {
    setResources((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!restaurantName.trim()) {
      showToast("Restaurant name is required.", "error");
      return;
    }
    if (!deadline) {
      showToast("Deadline date and time are required.", "error");
      return;
    }

    const selectedDeadline = new Date(deadline);
    if (selectedDeadline <= new Date() && !isEditMode) {
      showToast("Deadline must be in the future.", "error");
      return;
    }

    setIsLoading(true);
    const payload = {
      restaurant_name: restaurantName.trim(),
      deadline: selectedDeadline.toISOString(),
      resources: resources,
    };

    try {
      if (isEditMode) {
        await API.put(`/sessions/${id}`, payload);
        showToast("Session updated successfully!", "success");
        navigate(`/session/${id}`);
      } else {
        const response = await API.post("/sessions", payload);
        showToast("Session created successfully!", "success");
        navigate(`/session/${response.data.id}`);
      }
    } catch (err: any) {
      const errMsg = err.response?.data?.detail || "Failed to save session.";
      showToast(errMsg, "error");
    } finally {
      setIsLoading(false);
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


  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <div className="bg-white border border-slate-100 p-6 sm:p-10 rounded-3xl shadow-soft">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight">
              {isEditMode ? "Edit Session" : "Create Food Order Session"}
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Configure restaurant details, resources, and deadline
            </p>
          </div>

          {isFetching ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
              <p className="text-sm text-slate-400 mt-2 font-medium">Fetching details...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 space-y-8">
              {/* Restaurant Name */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Restaurant Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                    <Utensils className="h-5 w-5" />
                  </div>
                  <input
                    type="text"
                    required
                    value={restaurantName}
                    onChange={(e) => setRestaurantName(e.target.value)}
                    placeholder="e.g. McDonald's, Shawarma House..."
                    className="block w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-slate-800 placeholder-slate-400 text-sm transition-all"
                  />
                </div>
              </div>

              {/* Deadline */}
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Order Deadline
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
                    <Calendar className="h-5 w-5" />
                  </div>
                  <input
                    type="datetime-local"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="block w-full pl-10 pr-3 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-slate-800 placeholder-slate-400 text-sm transition-all"
                  />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  Once this time is reached, the session closes automatically and visitors can no longer order.
                </p>
              </div>

              {/* Resource Upload Section */}
              <div className="border-t border-slate-50 pt-6">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  Upload Menu Image / PDF
                </label>
                <DragDropUpload onUploadSuccess={handleUploadSuccess} />
              </div>

              {/* Resource Link Add Section */}
              <div className="border-t border-slate-50 pt-6">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                  Add External Resource Link
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      placeholder="Display Name (e.g. Website)"
                      value={resName}
                      onChange={(e) => setResName(e.target.value)}
                      className="block w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-slate-800 text-xs transition-all"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <select
                      value={resType}
                      onChange={(e) => setResType(e.target.value as ResourceType)}
                      className="block w-full px-2 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-slate-800 text-xs transition-all"
                    >
                      <option value="url">External Link</option>
                      <option value="website">Restaurant Website</option>
                      <option value="facebook">Facebook Menu</option>
                      <option value="drive">Google Drive Link</option>
                    </select>
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      type="text"
                      placeholder="Link URL"
                      value={resValue}
                      onChange={(e) => setResValue(e.target.value)}
                      className="block w-full px-3 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 text-slate-800 text-xs transition-all"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <button
                      type="button"
                      onClick={handleAddResourceLink}
                      className="w-full h-full flex items-center justify-center p-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 transition-colors"
                      title="Add Link"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Added Resources List */}
              {resources.length > 0 && (
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    Configured Resources ({resources.length})
                  </span>
                  <ul className="space-y-2">
                    {resources.map((res, index) => (
                      <li
                        key={index}
                        className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-100"
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 min-w-0">
                          {getResourceIcon(res.type)}
                          <span className="truncate">{res.name}</span>
                          <span className="text-[10px] text-slate-400 truncate max-w-[200px] font-mono">
                            ({res.value})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveResource(index)}
                          className="p-1 rounded-md text-rose-500 hover:bg-rose-50 transition-colors"
                          title="Remove Resource"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-6">
                <Link
                  to="/dashboard"
                  className="px-5 py-2.5 text-sm font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-primary-500 hover:bg-primary-600 shadow-md shadow-primary-500/25 transition-all disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      {isEditMode ? "Save Changes" : "Create Session"}
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};
// Quick String strip fallback for older browsers just in case
if (!String.prototype.strip) {
  String.prototype.strip = function() { return this.trim(); };
}

// Declaring string strip globally to satisfy compiler
declare global {
  interface String {
    strip(): string;
  }
}
