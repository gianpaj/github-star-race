/**
 * Versioned storyboard schema.
 * The renderer only consumes this JSON — design/theme/motion can evolve
 * without changing DataFetcher or RepoAnalyzer.
 */
export const STORYBOARD_VERSION = 1 as const;

export interface StoryboardTheme {
  id: string;
  background: string;
  backgroundAlt: string;
  foreground: string;
  muted: string;
  accent: string;
  accentSecondary: string;
  barTrack: string;
  fontFamily: string;
  fontFamilyMono: string;
}

export interface IntroScene {
  type: "intro";
  id: string;
  durationInFrames: number;
  props: {
    title: string;
    subtitle: string;
    repoNames: string[];
  };
}

export interface RepoCardScene {
  type: "repo-card";
  id: string;
  durationInFrames: number;
  props: {
    index: number;
    total: number;
    fullName: string;
    description: string;
    stars: number;
    forks: number;
    openIssues: number;
    topLanguage: string;
    recentCommits: number;
    contributorCount: number | null;
    topics: string[];
  };
}

export interface ComparisonBar {
  label: string;
  value: number;
  displayValue: string;
  /** 0–1 relative height/width */
  normalized: number;
}

export interface ComparisonScene {
  type: "comparison";
  id: string;
  durationInFrames: number;
  props: {
    title: string;
    metric: "stars" | "activity" | "forks";
    bars: ComparisonBar[];
  };
}

export interface OutroScene {
  type: "outro";
  id: string;
  durationInFrames: number;
  props: {
    title: string;
    summaryLines: string[];
    repoCount: number;
  };
}

/** Horizontal bar race: stars over a shared time window. */
export interface StarRaceScene {
  type: "star-race";
  id: string;
  durationInFrames: number;
  props: {
    title: string;
    subtitle: string;
    months: number;
    windowStart: string;
    windowEnd: string;
    /** `total` = cumulative stars; `gained` = stars added since window start. */
    metric: "total" | "gained";
    /**
     * `fixed-final-max` — bar width / final max (stable axis; default).
     * `dynamic-max` — bar width / max among repos at the current time.
     */
    scaleMode: "fixed-final-max" | "dynamic-max";
    scaleMax: number;
    timeline: Array<{ t: string; label: string }>;
    series: Array<{
      id: string;
      label: string;
      owner: string;
      /** GitHub avatar URL (org/user). */
      avatarUrl: string;
      colorIndex: number;
      /** Values at each timeline index; gaps carry the last value forward. */
      values: number[];
    }>;
  };
}

export type StoryboardScene =
  | IntroScene
  | RepoCardScene
  | ComparisonScene
  | OutroScene
  | StarRaceScene;

export interface StoryboardMeta {
  title: string;
  fps: number;
  width: number;
  height: number;
  durationInFrames: number;
  createdAt: string;
}

export interface Storyboard {
  version: typeof STORYBOARD_VERSION;
  meta: StoryboardMeta;
  theme: StoryboardTheme;
  scenes: StoryboardScene[];
}

export const DEFAULT_THEME: StoryboardTheme = {
  id: "slate-coral",
  background: "#0f1419",
  backgroundAlt: "#1a2332",
  foreground: "#f4f1ea",
  muted: "#9aa5b5",
  accent: "#e85d4c",
  accentSecondary: "#3d9cf0",
  barTrack: "#2a3544",
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontFamilyMono: "Menlo, Monaco, 'Courier New', monospace",
};
