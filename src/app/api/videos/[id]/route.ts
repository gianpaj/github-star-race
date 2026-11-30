import fs from "node:fs";
import path from "node:path";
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

  const filePath =
    job?.videoPath ?? path.join(process.cwd(), "data", "videos", `${id}.mp4`);

  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "Video not found" }, { status: 404 });
  }

  const buffer = fs.readFileSync(filePath);
  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": "video/mp4",
      "Content-Length": String(buffer.length),
      "Content-Disposition": `inline; filename="repo-showcase-${id}.mp4"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
