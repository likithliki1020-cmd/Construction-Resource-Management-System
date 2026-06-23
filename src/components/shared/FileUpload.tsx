"use client";

import { useState } from "react";
import { Upload, X, FileText, CheckCircle } from "lucide-react";
import { useMutation } from "convex/react";
import { api } from "@/lib/convex-api";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  entityType: string;
  entityId: string;
  onUploadComplete?: (url: string) => void;
  accept?: string;
  className?: string;
}

export function FileUpload({ entityType, entityId, onUploadComplete, accept = ".pdf,.jpg,.png", className }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState<{ name: string; url: string } | null>(null);
  const saveFile = useMutation(api.files.save);

  const handleFile = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/uploadthing", { method: "POST", body: formData });
      const data = await res.json();
      const url = data?.data?.[0]?.url ?? "";

      await saveFile({
        fileName: file.name,
        fileUrl: url,
        fileKey: data?.data?.[0]?.key ?? "",
        fileSize: file.size,
        mimeType: file.type,
        entityType,
        entityId,
      });

      setUploaded({ name: file.name, url });
      onUploadComplete?.(url);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div className={cn("", className)}>
      {uploaded ? (
        <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
          <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
          <p className="text-sm font-medium text-emerald-800 truncate">{uploaded.name}</p>
          <button onClick={() => setUploaded(null)} className="ml-auto shrink-0">
            <X className="h-3.5 w-3.5 text-emerald-600" />
          </button>
        </div>
      ) : (
        <label
          className={cn(
            "flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-6 transition-colors text-center",
            isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/30"
          )}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <input type="file" className="sr-only" accept={accept} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
          {uploading ? (
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          ) : (
            <Upload className="h-5 w-5 text-muted-foreground" />
          )}
          <div>
            <p className="text-sm font-medium">{uploading ? "Uploading…" : "Click or drag to upload"}</p>
            <p className="text-xs text-muted-foreground">{accept.toUpperCase().replace(/\./g, "").replace(/,/g, ", ")} up to 8MB</p>
          </div>
        </label>
      )}
    </div>
  );
}
