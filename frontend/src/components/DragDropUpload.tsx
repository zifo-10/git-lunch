import React, { useState, useRef } from "react";
import { Upload, X, FileText, CheckCircle2, Loader2 } from "lucide-react";
import API from "../api/client";
import { useToast } from "./Toast";

interface DragDropUploadProps {
  onUploadSuccess: (savedName: string, originalName: string, url: string) => void;
  allowedTypes?: string[];
  maxSizeMB?: number;
}

export const DragDropUpload: React.FC<DragDropUploadProps> = ({
  onUploadSuccess,
  allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/webp", "application/pdf"],
  maxSizeMB = 5,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fileDetails, setFileDetails] = useState<{ name: string; size: string; type: string } | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const processFile = async (file: File) => {
    if (!allowedTypes.includes(file.type)) {
      showToast("Invalid file type. Please upload an image or PDF.", "error");
      return;
    }

    if (file.size > maxSizeMB * 1024 * 1024) {
      showToast(`File is too large. Max size is ${maxSizeMB}MB.`, "error");
      return;
    }

    const sizeStr = (file.size / (1024 * 1024)).toFixed(2) + " MB";
    setFileDetails({ name: file.name, size: sizeStr, type: file.type });
    setIsUploading(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await API.post("/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        onUploadProgress: (progressEvent) => {
          const percent = progressEvent.total
            ? Math.round((progressEvent.loaded * 100) / progressEvent.total)
            : 0;
          setUploadProgress(percent);
        },
      });

      const { saved_name, filename, url } = response.data;
      onUploadSuccess(saved_name, filename, url);
      showToast("File uploaded successfully!", "success");
    } catch (err: any) {
      const errMsg = err.response?.data?.detail || "Failed to upload file.";
      showToast(errMsg, "error");
      setFileDetails(null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const triggerFileBrowser = () => {
    fileInputRef.current?.click();
  };

  const clearFile = () => {
    setFileDetails(null);
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="w-full">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept={allowedTypes.join(",")}
      />

      {!fileDetails ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={triggerFileBrowser}
          className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-200 ${
            isDragging
              ? "border-primary-500 bg-primary-50/50 scale-[0.99]"
              : "border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300"
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-soft text-slate-400 group-hover:scale-105 transition-transform mb-3">
            <Upload className="h-6 w-6 text-primary-500" />
          </div>
          <p className="text-sm font-semibold text-slate-700">
            Drag & drop menu image or PDF here
          </p>
          <p className="text-xs text-slate-400 mt-1">
            or <span className="text-primary-500 font-medium">browse file</span> from your device
          </p>
          <p className="text-[10px] text-slate-400 mt-2 font-mono">
            Supports JPEG, PNG, WEBP, PDF (max. {maxSizeMB}MB)
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-between p-4 rounded-xl border border-slate-100 bg-white shadow-soft">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800 truncate">
                {fileDetails.name}
              </p>
              <p className="text-xs text-slate-400">
                {fileDetails.size}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 ml-4">
            {isUploading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                <span className="text-xs font-semibold text-slate-500">
                  {uploadProgress}%
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-emerald-600">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span className="text-xs font-semibold hidden sm:inline">Uploaded</span>
              </div>
            )}

            {!isUploading && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  clearFile();
                }}
                className="p-1 rounded-lg hover:bg-slate-50 text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
