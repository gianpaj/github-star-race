"use client";

export interface VideoResultProps {
  videoUrl: string;
  jobId: string;
}

export function VideoResult({ videoUrl, jobId }: VideoResultProps) {
  return (
    <div className="flex flex-col gap-3">
      <video
        key={videoUrl}
        src={videoUrl}
        controls
        className="w-full bg-black"
        style={{ aspectRatio: "16 / 9" }}
      />
      <a
        href={videoUrl}
        download={`repo-showcase-${jobId}.mp4`}
        className="inline-flex w-fit items-center justify-center rounded px-4 py-2 text-sm font-semibold text-stone-50"
        style={{ backgroundColor: "#3d9cf0" }}
      >
        Download MP4
      </a>
    </div>
  );
}
