import { NextResponse } from "next/server";
import { enqueueJob, JobValidationError } from "@/lib/jobs/runner";
import type { StarRaceMetric, VideoMode } from "@/lib/jobs/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      repos?: string[];
      resolution?: "720p" | "1080p";
      mode?: VideoMode;
      months?: number;
      metric?: StarRaceMetric;
    };

    if (!body.repos || !Array.isArray(body.repos)) {
      return NextResponse.json(
        { error: "Body must include repos: string[]" },
        { status: 400 },
      );
    }

    const job = await enqueueJob({
      repos: body.repos,
      resolution: body.resolution,
      mode: body.mode,
      months: body.months,
      metric: body.metric,
    });

    return NextResponse.json({
      id: job.id,
      status: job.status,
      progress: job.progress,
      message: job.message,
      mode: job.mode,
      months: job.months,
      metric: job.metric,
    });
  } catch (err) {
    if (err instanceof JobValidationError) {
      return NextResponse.json(
        { error: err.message, details: err.details },
        { status: 400 },
      );
    }
    console.error(err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create job" },
      { status: 500 },
    );
  }
}
