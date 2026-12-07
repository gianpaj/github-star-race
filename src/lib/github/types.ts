/** Normalized repository data used across analyzer → storyboard → renderer. */
export interface RepoRef {
  owner: string;
  repo: string;
}

export interface LanguageShare {
  name: string;
  bytes: number;
  percent: number;
}

/** One calendar week from GitHub's `/stargazers/history` endpoint. */
export interface StarWeekBucket {
  /** Unix seconds at the start of the week. */
  week: number;
  /** Stars gained that week. */
  total: number;
  /** Daily increments Sun→Sat (length 7). */
  days: number[];
}

/**
 * Raw star-history payload stored on RepoData.
 * Fetched by DataFetcher; bucketed into a shared timeline by RepoAnalyzer.
 */
export interface StarHistoryRaw {
  method: "github_history_api";
  /** ISO window requested when fetching. */
  windowStart: string;
  windowEnd: string;
  months: number;
  /** Weeks newest-first as returned by GitHub (may extend slightly past window). */
  weeks: StarWeekBucket[];
  /** True if pagination stopped early (should be rare for ≤12 months). */
  truncated: boolean;
  notes?: string;
}

export interface RepoData {
  owner: string;
  name: string;
  fullName: string;
  url: string;
  description: string | null;
  topics: string[];
  stars: number;
  forks: number;
  openIssues: number;
  watchers: number;
  primaryLanguage: string | null;
  languages: LanguageShare[];
  createdAt: string;
  updatedAt: string;
  pushedAt: string | null;
  /** Commits in the last ~3 months (approximate when paginated). */
  recentCommitCount: number;
  contributorCount: number | null;
  license: string | null;
  fetchedAt: string;
  /** Present when history was requested (star-race mode). */
  starHistory?: StarHistoryRaw;
}

export interface FetchRepoResult {
  ok: true;
  data: RepoData;
}

export interface FetchRepoError {
  ok: false;
  ref: RepoRef;
  reason: "not_found" | "private" | "rate_limited" | "forbidden" | "error";
  message: string;
}

export type FetchOutcome = FetchRepoResult | FetchRepoError;
