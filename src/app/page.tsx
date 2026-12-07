"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { JobStatusView } from "@/components/JobStatus";
import { RepoForm, type RepoFormSubmit } from "@/components/RepoForm";
import { VideoResult } from "@/components/VideoResult";

interface JobPoll {
  id: string;
  status: string;
  progress: number;
  message: string;
  videoUrl?: string;
  error?: { message: string; details?: string[] };
}

export default function Home() {
  const [job, setJob] = useState<JobPoll | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  const startPolling = useCallback(
    (id: string) => {
      stopPolling();
      pollRef.current = setInterval(async () => {
        try {
          const res = await fetch(`/api/jobs/${id}`);
          if (!res.ok) return;
          const data = (await res.json()) as JobPoll;
          setJob(data);
          if (data.status === "done" || data.status === "failed") {
            setBusy(false);
            stopPolling();
          }
        } catch {
          // ignore transient poll errors
        }
      }, 1000);
    },
    [stopPolling],
  );

  async function handleSubmit(input: RepoFormSubmit) {
    setSubmitError(null);
    setBusy(true);
    setJob(null);
    stopPolling();

    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        setBusy(false);
        setSubmitError(
          typeof data.error === "string" ? data.error : "Failed to start job",
        );
        return;
      }
      setJob({
        id: data.id,
        status: data.status,
        progress: data.progress,
        message: data.message,
      });
      startPolling(data.id);
    } catch (err) {
      setBusy(false);
      setSubmitError(err instanceof Error ? err.message : "Network error");
    }
  }

  return (
    <div
      className="min-h-screen text-stone-100"
      style={{
        background:
          "radial-gradient(ellipse at top left, #1a2332 0%, #0f1419 55%, #0a0e12 100%)",
      }}
    >
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-10 px-5 py-12 sm:py-16">
        <header>
          <p
            className="mb-2 font-mono text-xs uppercase tracking-[0.2em]"
            style={{ color: "#e85d4c" }}
          >
            Repo Showcase
          </p>
          <h1 className="font-serif text-4xl font-bold tracking-tight sm:text-5xl">
            Compare GitHub repos as video
          </h1>
          <p className="mt-3 max-w-xl text-base text-slate-400">
            Paste 2–10 public repositories. Default mode is a classic star-growth
            bar chart race over the last N months; full multi-scene showcase is
            still available.
          </p>
        </header>

        <section aria-labelledby="form-heading">
          <h2 id="form-heading" className="sr-only">
            Repository input
          </h2>
          <RepoForm onSubmit={handleSubmit} disabled={busy} />
          {submitError && (
            <p className="mt-3 text-sm text-red-400" role="alert">
              {submitError}
            </p>
          )}
        </section>

        {job && (
          <section aria-labelledby="status-heading" className="flex flex-col gap-6">
            <h2 id="status-heading" className="text-lg font-semibold">
              Job status
            </h2>
            <JobStatusView
              status={job.status}
              progress={job.progress}
              message={job.message}
              error={job.error}
            />
            {job.status === "done" && job.videoUrl && (
              <VideoResult videoUrl={job.videoUrl} jobId={job.id} />
            )}
          </section>
        )}
      </main>
    </div>
  );
}
