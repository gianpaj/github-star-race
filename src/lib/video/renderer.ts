import path from "node:path";
import fs from "node:fs/promises";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import type { Storyboard } from "@/lib/storyboard/types";

export interface RenderProgress {
  progress: number;
}

export interface VideoRendererOptions {
  outputPath: string;
  onProgress?: (info: RenderProgress) => void;
  browserExecutable?: string;
}

let bundleLocationPromise: Promise<string> | null = null;

function resolveBrowserExecutable(): string | undefined {
  return (
    process.env.REMOTION_BROWSER_EXECUTABLE ||
    process.env.PUPPETEER_EXECUTABLE_PATH ||
    (process.platform === "linux" ? "/usr/bin/google-chrome" : undefined)
  );
}

async function getBundle(): Promise<string> {
  if (!bundleLocationPromise) {
    const entry = path.join(process.cwd(), "src/remotion/index.ts");
    bundleLocationPromise = bundle({
      entryPoint: entry,
      webpackOverride: (config) => {
        config.resolve = config.resolve ?? {};
        config.resolve.alias = {
          ...(config.resolve.alias ?? {}),
          "@": path.join(process.cwd(), "src"),
        };
        return config;
      },
    });
  }
  return bundleLocationPromise;
}

/** Reset cached webpack bundle (tests / hot reload). */
export function resetBundleCache(): void {
  bundleLocationPromise = null;
}

export class VideoRenderer {
  async render(
    storyboard: Storyboard,
    options: VideoRendererOptions,
  ): Promise<string> {
    await fs.mkdir(path.dirname(options.outputPath), { recursive: true });

    const serveUrl = await getBundle();
    const browserExecutable =
      options.browserExecutable ?? resolveBrowserExecutable();

    const inputProps = { storyboard };

    const composition = await selectComposition({
      serveUrl,
      id: "Showcase",
      inputProps,
      browserExecutable,
    });

    await renderMedia({
      composition: {
        ...composition,
        durationInFrames: storyboard.meta.durationInFrames,
        fps: storyboard.meta.fps,
        width: storyboard.meta.width,
        height: storyboard.meta.height,
      },
      serveUrl,
      codec: "h264",
      outputLocation: options.outputPath,
      inputProps,
      browserExecutable,
      onProgress: ({ progress }) => {
        options.onProgress?.({ progress });
      },
    });

    return options.outputPath;
  }
}
