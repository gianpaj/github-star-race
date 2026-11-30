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

export type StoryboardScene =
  | IntroScene
  | RepoCardScene
  | ComparisonScene
  | OutroScene;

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
