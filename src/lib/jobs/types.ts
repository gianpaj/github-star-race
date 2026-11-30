import type { RepoRef } from "../github/types";
import type { Storyboard } from "../storyboard/types";

export type JobStatus =
  | "queued"
  | "fetching"
  | "analyzing"
  | "rendering"
  | "done"
  | "failed";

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
}

export interface CreateJobInput {
  repos: string[];
  resolution?: "720p" | "1080p";
}
