import type { VideoJob } from "./types";

export interface JobStore {
  create(job: VideoJob): Promise<VideoJob>;
  get(id: string): Promise<VideoJob | null>;
  update(id: string, patch: Partial<VideoJob>): Promise<VideoJob | null>;
  list(): Promise<VideoJob[]>;
}

class InMemoryJobStore implements JobStore {
  private jobs = new Map<string, VideoJob>();

  async create(job: VideoJob): Promise<VideoJob> {
    this.jobs.set(job.id, job);
    return job;
  }

  async get(id: string): Promise<VideoJob | null> {
    return this.jobs.get(id) ?? null;
  }

  async update(id: string, patch: Partial<VideoJob>): Promise<VideoJob | null> {
    const existing = this.jobs.get(id);
    if (!existing) return null;
    const next: VideoJob = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.jobs.set(id, next);
    return next;
  }

  async list(): Promise<VideoJob[]> {
    return [...this.jobs.values()];
  }
}

let store: JobStore | null = null;

export function getJobStore(): JobStore {
  if (!store) store = new InMemoryJobStore();
  return store;
}

export function resetJobStore(next?: JobStore): void {
  store = next ?? new InMemoryJobStore();
}
