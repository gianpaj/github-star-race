"use client";

import { useState } from "react";

const PRESETS = [
  "react/react",
  "vercel/next.js",
  "vuejs/core",
  "sveltejs/svelte",
  "angular/angular",
];

export interface RepoFormProps {
  onSubmit: (repos: string[], resolution: "720p" | "1080p") => void;
  disabled?: boolean;
}

export function RepoForm({ onSubmit, disabled }: RepoFormProps) {
  const [text, setText] = useState(PRESETS.join("\n"));
  const [resolution, setResolution] = useState<"720p" | "1080p">("720p");
  const [localError, setLocalError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const repos = text
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (repos.length < 2 || repos.length > 10) {
      setLocalError("Enter between 2 and 10 repository URLs or owner/repo paths.");
      return;
    }
    setLocalError(null);
    onSubmit(repos, resolution);
  }

  function loadPreset() {
    setText(PRESETS.join("\n"));
    setLocalError(null);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <label htmlFor="repos" className="text-sm font-medium text-stone-200">
            GitHub repositories (2–10)
          </label>
          <button
            type="button"
            onClick={loadPreset}
            className="text-sm text-coral-400 underline-offset-2 hover:underline"
            style={{ color: "#e85d4c" }}
          >
            Load example set
          </button>
        </div>
        <textarea
          id="repos"
          rows={8}
          value={text}
          disabled={disabled}
          onChange={(e) => setText(e.target.value)}
          placeholder={"owner/repo\nhttps://github.com/owner/repo"}
          className="w-full resize-y rounded border border-slate-600 bg-slate-900 px-3 py-2 font-mono text-sm text-stone-100 outline-none ring-coral-500 placeholder:text-slate-500 focus:ring-2"
          style={{ ["--tw-ring-color" as string]: "#e85d4c" }}
        />
        <p className="mt-1 text-xs text-slate-400">
          One per line. Accepts owner/repo or full github.com URLs.
        </p>
      </div>

      <fieldset className="flex flex-wrap gap-4">
        <legend className="sr-only">Resolution</legend>
        {(["720p", "1080p"] as const).map((r) => (
          <label key={r} className="flex items-center gap-2 text-sm text-stone-200">
            <input
              type="radio"
              name="resolution"
              value={r}
              checked={resolution === r}
              disabled={disabled}
              onChange={() => setResolution(r)}
            />
            {r}
          </label>
        ))}
      </fieldset>

      {localError && (
        <p className="text-sm text-red-400" role="alert">
          {localError}
        </p>
      )}

      <button
        type="submit"
        disabled={disabled}
        className="rounded px-4 py-2.5 text-sm font-semibold text-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
        style={{ backgroundColor: "#e85d4c" }}
      >
        {disabled ? "Generating…" : "Generate comparison video"}
      </button>
    </form>
  );
}
