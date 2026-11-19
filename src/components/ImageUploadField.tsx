"use client";

import { useRef, useState } from "react";
import { authFetch } from "@/utils/authFetch";
import ErrorBlock, { toErrorMessage } from "@/components/ErrorBlock";

interface ImageUploadFieldProps {
  label: string;
  /** Storage folder; must be one the upload route allows. */
  folder: "npcs" | "pcs" | "deities" | "factions" | "items" | "maps";
  value: string;
  onChange: (url: string) => void;
  placeholder?: string;
  inputClassName?: string;
}

/** URL text input plus an Upload button that stores the file and fills in the resulting URL. */
export default function ImageUploadField({
  label,
  folder,
  value,
  onChange,
  placeholder,
  inputClassName = "grim-input",
}: ImageUploadFieldProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setUploading(true);
    setError(null);
    try {
      const body = new FormData();
      body.set("file", file);
      body.set("folder", folder);
      const res = await authFetch("/api/data/upload", { method: "POST", body });
      const text = await res.text();
      let data: { url?: string; error?: string } = {};
      try {
        data = JSON.parse(text);
      } catch {
        // Non-JSON body (e.g. a platform error page); reported below with the raw text.
      }
      if (!res.ok) throw new Error(data.error ?? `Upload failed (HTTP ${res.status}): ${text}`);
      if (!data.url) throw new Error(`Upload response did not include a url: ${text}`);
      onChange(data.url);
    } catch (e) {
      setError(toErrorMessage(e));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div>
      <div className="grim-label mb-1.5">{label}</div>
      <div className="flex gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder ?? "https://… or upload"}
          className={`${inputClassName} flex-1`}
        />
        <button
          type="button"
          className="grim-btn is-ghost"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
        >
          {uploading ? "Uploading…" : "Upload"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          className="hidden"
          aria-label={`Upload ${label}`}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
      </div>
      {error && (
        <div className="mt-2">
          <ErrorBlock error={error} onDismiss={() => setError(null)} />
        </div>
      )}
    </div>
  );
}
