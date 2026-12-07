import path from "node:path";
import { Octokit } from "@octokit/rest";
import {
  DEFAULT_CACHE_TTL_SECONDS,
  getCache,
  repoCacheKey,
  type CacheStore,
} from "./cache";
import { fetchStarHistory } from "./star-history";
import type {
  FetchOutcome,
  LanguageShare,
  RepoData,
  RepoRef,
} from "./types";

const THREE_MONTHS_MS = 90 * 24 * 60 * 60 * 1000;

export interface FetchOptions {
  /** When set, also fetch `/stargazers/history` for the given months. */
  historyMonths?: number;
}

export interface DataFetcherOptions {
  token?: string;
  cache?: CacheStore;
  cacheTtlSeconds?: number;
  /** Injected for tests. */
  octokit?: Octokit;
  diskCacheDir?: string;
}

export class DataFetcher {
  private octokit: Octokit;
  private cache: CacheStore;
  private cacheTtlSeconds: number;
  private diskCacheDir: string;

  constructor(options: DataFetcherOptions = {}) {
    this.octokit =
      options.octokit ??
      new Octokit({
        auth: options.token ?? process.env.GITHUB_TOKEN,
        userAgent: "repo-showcase-video/1.0",
      });
    this.cache = options.cache ?? getCache();
    this.cacheTtlSeconds = options.cacheTtlSeconds ?? DEFAULT_CACHE_TTL_SECONDS;
    this.diskCacheDir =
      options.diskCacheDir ?? path.join(process.cwd(), "data", "cache");
  }

  async fetchMany(
    refs: RepoRef[],
    options: FetchOptions = {},
  ): Promise<FetchOutcome[]> {
    const results: FetchOutcome[] = [];
    for (const ref of refs) {
      results.push(await this.fetchOne(ref, options));
    }
    return results;
  }

  async fetchOne(
    ref: RepoRef,
    options: FetchOptions = {},
  ): Promise<FetchOutcome> {
    const key = repoCacheKey(ref.owner, ref.repo, {
      historyMonths: options.historyMonths,
    });
    const cached = await this.cache.get(key);
    if (cached) {
      // Cache hit only valid if history requirement matches.
      if (!options.historyMonths || cached.starHistory) {
        return { ok: true, data: cached };
      }
    }

    try {
      const data = await this.loadRepo(ref, options);
      await this.cache.set(key, data, this.cacheTtlSeconds);
      return { ok: true, data };
    } catch (err) {
      return this.mapError(ref, err);
    }
  }

  private async loadRepo(
    ref: RepoRef,
    options: FetchOptions,
  ): Promise<RepoData> {
    const { data: repo } = await this.octokit.repos.get({
      owner: ref.owner,
      repo: ref.repo,
    });

    if (repo.private) {
      const error = new Error("Repository is private") as Error & {
        status: number;
      };
      error.status = 403;
      throw error;
    }

    const [languages, recentCommitCount, contributorCount, starHistory] =
      await Promise.all([
        this.fetchLanguages(ref),
        this.fetchRecentCommitCount(ref),
        this.fetchContributorCount(ref),
        options.historyMonths && options.historyMonths > 0
          ? fetchStarHistory(this.octokit, ref, {
              months: options.historyMonths,
              diskCacheDir: this.diskCacheDir,
            })
          : Promise.resolve(undefined),
      ]);

    const totalBytes = languages.reduce((sum, l) => sum + l.bytes, 0);
    const languageShares: LanguageShare[] = languages
      .map((l) => ({
        ...l,
        percent: totalBytes > 0 ? (l.bytes / totalBytes) * 100 : 0,
      }))
      .sort((a, b) => b.bytes - a.bytes);

    return {
      owner: repo.owner.login,
      name: repo.name,
      fullName: repo.full_name,
      url: repo.html_url,
      description: repo.description,
      topics: repo.topics ?? [],
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      openIssues: repo.open_issues_count,
      watchers: repo.watchers_count,
      primaryLanguage: repo.language,
      languages: languageShares,
      createdAt: repo.created_at,
      updatedAt: repo.updated_at,
      pushedAt: repo.pushed_at,
      recentCommitCount,
      contributorCount,
      license: repo.license?.spdx_id ?? repo.license?.name ?? null,
      fetchedAt: new Date().toISOString(),
      starHistory,
    };
  }

  private async fetchLanguages(
    ref: RepoRef,
  ): Promise<{ name: string; bytes: number }[]> {
    const { data } = await this.octokit.repos.listLanguages({
      owner: ref.owner,
      repo: ref.repo,
    });
    return Object.entries(data).map(([name, bytes]) => ({
      name,
      bytes: Number(bytes),
    }));
  }

  private async fetchRecentCommitCount(ref: RepoRef): Promise<number> {
    const since = new Date(Date.now() - THREE_MONTHS_MS).toISOString();
    try {
      const response = await this.octokit.repos.listCommits({
        owner: ref.owner,
        repo: ref.repo,
        since,
        per_page: 100,
        page: 1,
      });

      const link = response.headers.link;
      if (link) {
        const last = /[?&]page=(\d+)>;\s*rel="last"/.exec(link);
        if (last) {
          const lastPage = Number(last[1]);
          if (lastPage > 1) {
            const lastPageRes = await this.octokit.repos.listCommits({
              owner: ref.owner,
              repo: ref.repo,
              since,
              per_page: 100,
              page: lastPage,
            });
            return (lastPage - 1) * 100 + lastPageRes.data.length;
          }
        }
      }
      return response.data.length;
    } catch {
      return 0;
    }
  }

  private async fetchContributorCount(ref: RepoRef): Promise<number | null> {
    try {
      const response = await this.octokit.repos.listContributors({
        owner: ref.owner,
        repo: ref.repo,
        per_page: 1,
        anon: "true",
      });
      const link = response.headers.link;
      if (link) {
        const last = /[?&]page=(\d+)>;\s*rel="last"/.exec(link);
        if (last) return Number(last[1]);
      }
      return response.data.length;
    } catch {
      return null;
    }
  }

  private mapError(ref: RepoRef, err: unknown): FetchOutcome {
    const status =
      typeof err === "object" &&
      err !== null &&
      "status" in err &&
      typeof (err as { status: unknown }).status === "number"
        ? (err as { status: number }).status
        : undefined;
    const message =
      err instanceof Error ? err.message : "Unknown error fetching repository";

    if (status === 404) {
      return {
        ok: false,
        ref,
        reason: "not_found",
        message: `Repository ${ref.owner}/${ref.repo} not found`,
      };
    }
    if (status === 403 && /rate limit/i.test(message)) {
      return {
        ok: false,
        ref,
        reason: "rate_limited",
        message:
          "GitHub API rate limit exceeded. Set GITHUB_TOKEN to increase limits.",
      };
    }
    if (status === 403) {
      return {
        ok: false,
        ref,
        reason: message.toLowerCase().includes("private")
          ? "private"
          : "forbidden",
        message,
      };
    }
    if (status === 401) {
      return {
        ok: false,
        ref,
        reason: "forbidden",
        message: "GitHub authentication failed",
      };
    }
    return { ok: false, ref, reason: "error", message };
  }
}
