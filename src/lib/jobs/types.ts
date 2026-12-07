import type { RepoRef } from "../github/types";
import type { Storyboard } from "../storyboard/types";

export type JobStatus =
  | "queued"
  | "fetching"
  | "analyzing"
  | "rendering"
  | "done"
  | "failed";

export type VideoMode = "showcase" | "star-race";
export type StarRaceMetric = "total" | "gained";

export interface JobError {
  message: string;
  details?: string[];
}

export interface VideoJob {
  id: string;
  status: JobStatus;
  /** 0–100 */
  progress: number;
  message: string;
  refs: RepoRef[];
  createdAt: string;
  updatedAt: string;
  storyboard?: Storyboard;
  videoPath?: string;
  videoUrl?: string;
  error?: JobError;
  resolution: "720p" | "1080p";
  mode: VideoMode;
  /** Lookback window for star-race mode (default 6). */
  months: number;
  /** Star-race metric (default total). */
  metric: StarRaceMetric;
}

export interface CreateJobInput {
  repos: string[];
  resolution?: "720p" | "1080p";
  mode?: VideoMode;
  months?: number;
  metric?: StarRaceMetric;
}
