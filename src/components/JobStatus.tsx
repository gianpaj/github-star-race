"use client";

export interface JobStatusViewProps {
  status: string;
  progress: number;
  message: string;
  error?: { message: string; details?: string[] } | null;
}

const STATUS_LABELS: Record<string, string> = {
  queued: "Queued",
  fetching: "Fetching data",
  analyzing: "Analyzing",
  rendering: "Rendering",
  done: "Done",
  failed: "Failed",
};

export function JobStatusView({
  status,
  progress,
  message,
  error,
}: JobStatusViewProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-stone-100">
          {STATUS_LABELS[status] ?? status}
        </span>
        <span className="font-mono text-slate-400">{progress}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded bg-slate-700">
        <div
          className="h-full transition-all duration-300"
          style={{
            width: `${Math.min(100, Math.max(0, progress))}%`,
            backgroundColor: status === "failed" ? "#f87171" : "#e85d4c",
          }}
        />
      </div>
      <p className="text-sm text-slate-300">{message}</p>
      {error && (
        <div className="rounded border border-red-800/60 bg-red-950/40 p-3 text-sm text-red-200">
          <p>{error.message}</p>
          {error.details && error.details.length > 0 && (
            <ul className="mt-2 list-inside list-disc text-red-300/90">
              {error.details.filter(Boolean).map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
