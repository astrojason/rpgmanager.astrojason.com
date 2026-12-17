"use client";

import { useState } from "react";
import ErrorBlock, { toErrorMessage } from "@/components/ErrorBlock";
import SuccessBlock from "@/components/SuccessBlock";
import { createBackup } from "@/utils/backup";
import { downloadTextFile } from "@/utils/download";
import pkg from "../../package.json";

/** Admin tool: download every campaign dataset as one JSON file. Read-only; changes nothing. */
export default function BackupTile() {
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState("");

  const run = async () => {
    setError(null);
    setSuccess("");
    setProgress({ done: 0, total: 1 });
    try {
      const backup = await createBackup({
        appVersion: pkg.version,
        onProgress: (done, total) => setProgress({ done, total }),
      });
      const stamp = backup.exportedAt.slice(0, 10);
      downloadTextFile(`campaign-backup-${stamp}.json`, JSON.stringify(backup, null, 2), "application/json");
      setSuccess(`Backup saved as campaign-backup-${stamp}.json`);
      setTimeout(() => setSuccess(""), 3000);
    } catch (e) {
      setError(toErrorMessage(e));
    } finally {
      setProgress(null);
    }
  };

  const busy = progress !== null;
  return (
    <div>
      {error && <ErrorBlock error={error} onDismiss={() => setError(null)} />}
      {success && <SuccessBlock message={success} />}
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="grim-tome py-5 px-5.5 w-full text-left cursor-pointer flex gap-4 items-center relative disabled:cursor-wait"
      >
        <div className="w-13 h-13 shrink-0 flex items-center justify-center font-display text-4xl border border-grim-moss text-grim-moss">⇩</div>
        <div className="flex-1 min-w-0">
          <div className="font-head text-xl tracking-wider uppercase text-grim-ink">Download Backup</div>
          <div className="grim-mono text-sm tracking-wider-2 text-grim-ink-3 uppercase mt-1">
            {busy ? `Gathering tomes… ${progress.done}/${progress.total}` : "Every record, as one JSON file"}
          </div>
        </div>
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40" aria-hidden="true">
            <span className="grim-flame" />
          </div>
        )}
      </button>
    </div>
  );
}
