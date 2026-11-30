import type { RepoData } from "../github/types";

export interface AnalyzedRepo {
  repo: RepoData;
  /** Stars relative to the max in the set (0–1). */
  starsNormalized: number;
  /** Recent commits relative to the max in the set (0–1). */
  activityNormalized: number;
  /** Forks relative to the max in the set (0–1). */
  forksNormalized: number;
  oneLineDescription: string;
  topLanguage: string;
  ageDays: number;
}

export interface AnalysisResult {
  repos: AnalyzedRepo[];
  totals: {
    stars: number;
    forks: number;
    recentCommits: number;
  };
  ranking: {
    byStars: string[];
    byActivity: string[];
  };
  analyzedAt: string;
}

function truncateDescription(description: string | null, max = 100): string {
  if (!description || !description.trim()) {
    return "No description provided.";
  }
  const cleaned = description.trim().replace(/\s+/g, " ");
  if (cleaned.length <= max) return cleaned;
  return `${cleaned.slice(0, max - 1).trimEnd()}…`;
}

function daysSince(iso: string): number {
  const ms = Date.now() - new Date(iso).getTime();
  return Math.max(0, Math.floor(ms / (24 * 60 * 60 * 1000)));
}

export class RepoAnalyzer {
  analyze(repos: RepoData[]): AnalysisResult {
    if (repos.length === 0) {
      return {
        repos: [],
        totals: { stars: 0, forks: 0, recentCommits: 0 },
        ranking: { byStars: [], byActivity: [] },
        analyzedAt: new Date().toISOString(),
      };
    }

    const maxStars = Math.max(...repos.map((r) => r.stars), 1);
    const maxActivity = Math.max(...repos.map((r) => r.recentCommitCount), 1);
    const maxForks = Math.max(...repos.map((r) => r.forks), 1);

    const analyzed: AnalyzedRepo[] = repos.map((repo) => ({
      repo,
      starsNormalized: repo.stars / maxStars,
      activityNormalized: repo.recentCommitCount / maxActivity,
      forksNormalized: repo.forks / maxForks,
      oneLineDescription: truncateDescription(repo.description),
      topLanguage: repo.primaryLanguage ?? repo.languages[0]?.name ?? "Unknown",
      ageDays: daysSince(repo.createdAt),
    }));

    const byStars = [...analyzed]
      .sort((a, b) => b.repo.stars - a.repo.stars)
      .map((a) => a.repo.fullName);
    const byActivity = [...analyzed]
      .sort((a, b) => b.repo.recentCommitCount - a.repo.recentCommitCount)
      .map((a) => a.repo.fullName);

    return {
      repos: analyzed,
      totals: {
        stars: repos.reduce((s, r) => s + r.stars, 0),
        forks: repos.reduce((s, r) => s + r.forks, 0),
        recentCommits: repos.reduce((s, r) => s + r.recentCommitCount, 0),
      },
      ranking: { byStars, byActivity },
      analyzedAt: new Date().toISOString(),
    };
  }
}
