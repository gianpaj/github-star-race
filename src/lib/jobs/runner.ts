import path from "node:path";
import { v4 as uuidv4 } from "uuid";
import { RepoAnalyzer } from "../analyzer/analyze";
import { buildStarRaceAnalysis } from "../analyzer/star-race";
import { DataFetcher } from "../github/fetcher";
import {
  parseRepoList,
  validateRepoCount,
} from "../github/parse-url";
import { StoryboardBuilder } from "../storyboard/builder";
import { VideoRenderer } from "../video/renderer";
import { getJobStore } from "./store";
import type { CreateJobInput, VideoJob } from "./types";

const VIDEO_DIR = path.join(process.cwd(), "data", "videos");

function resolutionSize(resolution: "720p" | "1080p"): {
  width: number;
  height: number;
} {
  return resolution === "1080p"
    ? { width: 1920, height: 1080 }
    : { width: 1280, height: 720 };
}

function clampMonths(months: number | undefined): number {
  const n = months ?? 6;
  if (!Number.isFinite(n)) return 6;
  return Math.min(24, Math.max(1, Math.round(n)));
}

export async function enqueueJob(input: CreateJobInput): Promise<VideoJob> {
  const { refs, errors } = parseRepoList(input.repos);
  const countError = validateRepoCount(refs.length);

  if (errors.length > 0 || countError) {
    const messages = [
      ...(countError ? [countError] : []),
      ...errors.map((e) => `${e.input}: ${e.message}`),
    ];
    throw new JobValidationError(messages.join("; "), messages);
  }

  const mode = input.mode ?? "star-race";
  const resolution =
    input.resolution ?? (mode === "star-race" ? "1080p" : "720p");
  const months = clampMonths(input.months);
  const metric = input.metric === "gained" ? "gained" : "total";
  const id = uuidv4();
  const now = new Date().toISOString();
  const job: VideoJob = {
    id,
    status: "queued",
    progress: 0,
    message: "Queued",
    refs,
    createdAt: now,
    updatedAt: now,
    resolution,
    mode,
    months,
    metric,
  };

  await getJobStore().create(job);

  void runJob(id).catch(async (err) => {
    await getJobStore().update(id, {
      status: "failed",
      progress: 100,
      message: "Failed",
      error: {
        message: err instanceof Error ? err.message : "Unknown failure",
      },
    });
  });

  return job;
}

export class JobValidationError extends Error {
  details: string[];
  constructor(message: string, details: string[]) {
    super(message);
    this.name = "JobValidationError";
    this.details = details;
  }
}

export async function runJob(id: string): Promise<void> {
  const store = getJobStore();
  const job = await store.get(id);
  if (!job) throw new Error(`Job ${id} not found`);

  await store.update(id, {
    status: "fetching",
    progress: 5,
    message:
      job.mode === "star-race"
        ? `Fetching repos + ${job.months}-month star history…`
        : "Fetching repository data from GitHub…",
  });

  const fetcher = new DataFetcher();
  const outcomes = await fetcher.fetchMany(job.refs, {
    historyMonths: job.mode === "star-race" ? job.months : undefined,
  });
  const failures = outcomes.filter((o) => !o.ok);
  const successes = outcomes.filter((o) => o.ok);

  if (successes.length < 2) {
    await store.update(id, {
      status: "failed",
      progress: 100,
      message: "Not enough public repositories could be fetched",
      error: {
        message: "Need at least 2 public repositories with successful fetches",
        details: failures.map((f) =>
          f.ok ? "" : `${f.ref.owner}/${f.ref.repo}: ${f.message}`,
        ),
      },
    });
    return;
  }

  await store.update(id, {
    status: "analyzing",
    progress: 35,
    message:
      failures.length > 0
        ? `Analyzing ${successes.length} repos (${failures.length} skipped)…`
        : `Analyzing ${successes.length} repositories…`,
  });

  const repos = successes.map((s) => s.data);
  const { width, height } = resolutionSize(job.resolution);
  const builder = new StoryboardBuilder();

  const storyboard =
    job.mode === "star-race"
      ? builder.buildStarRace(
          buildStarRaceAnalysis(repos, {
            months: job.months,
            scaleMode: "fixed-final-max",
            metric: job.metric,
          }),
          { width, height, fps: 30, durationSeconds: 22 },
        )
      : builder.build(new RepoAnalyzer().analyze(repos), {
          width,
          height,
          fps: 30,
        });

  await store.update(id, {
    status: "rendering",
    progress: 45,
    message: "Rendering video…",
    storyboard,
  });

  const outputPath = path.join(VIDEO_DIR, `${id}.mp4`);
  const renderer = new VideoRenderer();

  await renderer.render(storyboard, {
    outputPath,
    onProgress: ({ progress }) => {
      const mapped = 45 + Math.round(progress * 50);
      void store.update(id, {
        progress: Math.min(mapped, 95),
        message: `Rendering video… ${Math.round(progress * 100)}%`,
      });
    },
  });

  await store.update(id, {
    status: "done",
    progress: 100,
    message: "Complete",
    videoPath: outputPath,
    videoUrl: `/api/videos/${id}`,
  });
}
