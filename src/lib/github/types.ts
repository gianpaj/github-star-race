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
