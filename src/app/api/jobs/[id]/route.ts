import { NextResponse } from "next/server";
import { getJobStore } from "@/lib/jobs/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const job = await getJobStore().get(id);
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: job.id,
    status: job.status,
    progress: job.progress,
    message: job.message,
    refs: job.refs,
    resolution: job.resolution,
    mode: job.mode,
    months: job.months,
    metric: job.metric,
    videoUrl: job.videoUrl,
    error: job.error,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
    durationInFrames: job.storyboard?.meta.durationInFrames,
    fps: job.storyboard?.meta.fps,
  });
}
