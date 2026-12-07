"use client";

import { useState } from "react";
import type { StarRaceMetric, VideoMode } from "@/lib/jobs/types";

const RACE_PRESETS = [
  "sveltejs/svelte",
  "vercel/next.js",
  "cloudflare/vinext",
  "vitejs/vite",
];

const SHOWCASE_PRESETS = [
  "react/react",
  "vercel/next.js",
  "vuejs/core",
  "sveltejs/svelte",
  "angular/angular",
];

export interface RepoFormSubmit {
  repos: string[];
  resolution: "720p" | "1080p";
  mode: VideoMode;
  months: number;
  metric: StarRaceMetric;
}

export interface RepoFormProps {
  onSubmit: (input: RepoFormSubmit) => void;
  disabled?: boolean;
}

export function RepoForm({ onSubmit, disabled }: RepoFormProps) {
  const [mode, setMode] = useState<VideoMode>("star-race");
  const [text, setText] = useState(RACE_PRESETS.join("\n"));
  const [resolution, setResolution] = useState<"720p" | "1080p">("1080p");
  const [months, setMonths] = useState(6);
  const [metric, setMetric] = useState<StarRaceMetric>("total");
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
    onSubmit({ repos, resolution, mode, months, metric });
  }

  function loadPreset() {
    setText((mode === "star-race" ? RACE_PRESETS : SHOWCASE_PRESETS).join("\n"));
    setLocalError(null);
  }

  function switchMode(next: VideoMode) {
    setMode(next);
    setText((next === "star-race" ? RACE_PRESETS : SHOWCASE_PRESETS).join("\n"));
    setResolution(next === "star-race" ? "1080p" : "720p");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <fieldset className="flex flex-wrap gap-4">
        <legend className="mb-2 text-sm font-medium text-stone-200">Mode</legend>
        {(
          [
            ["star-race", "Star growth race"],
            ["showcase", "Full showcase"],
          ] as const
        ).map(([value, label]) => (
          <label key={value} className="flex items-center gap-2 text-sm text-stone-200">
            <input
              type="radio"
              name="mode"
              value={value}
              checked={mode === value}
              disabled={disabled}
              onChange={() => switchMode(value)}
            />
            {label}
          </label>
        ))}
      </fieldset>

      <div>
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <label htmlFor="repos" className="text-sm font-medium text-stone-200">
            GitHub repositories (2–10)
          </label>
          <button
            type="button"
            onClick={loadPreset}
            className="text-sm underline-offset-2 hover:underline"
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
          className="w-full resize-y rounded border border-slate-600 bg-slate-900 px-3 py-2 font-mono text-sm text-stone-100 outline-none placeholder:text-slate-500 focus:ring-2"
          style={{ ["--tw-ring-color" as string]: "#e85d4c" }}
        />
        <p className="mt-1 text-xs text-slate-400">
          One per line. Accepts owner/repo or full github.com URLs.
        </p>
      </div>

      {mode === "star-race" && (
        <div className="flex flex-wrap gap-6">
          <label className="flex flex-col gap-1 text-sm text-stone-200">
            <span className="font-medium">Lookback (months)</span>
            <input
              type="number"
              min={1}
              max={24}
              value={months}
              disabled={disabled}
              onChange={(e) => setMonths(Number(e.target.value) || 6)}
              className="w-24 rounded border border-slate-600 bg-slate-900 px-2 py-1.5 font-mono"
            />
          </label>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-sm font-medium text-stone-200">Metric</legend>
            {(
              [
                ["total", "Total stars"],
                ["gained", "Stars gained in window"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2 text-sm text-stone-200">
                <input
                  type="radio"
                  name="metric"
                  value={value}
                  checked={metric === value}
                  disabled={disabled}
                  onChange={() => setMetric(value)}
                />
                {label}
              </label>
            ))}
          </fieldset>
        </div>
      )}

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
        {disabled
          ? "Generating…"
          : mode === "star-race"
            ? "Generate star race video"
            : "Generate comparison video"}
      </button>
    </form>
  );
}
