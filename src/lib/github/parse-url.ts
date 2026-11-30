import type { RepoRef } from "./types";

const OWNER_REPO = /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/;

/**
 * Accepts `owner/repo` or full GitHub URLs (https/http/www, with optional .git / trailing slash / tree paths).
 */
export function parseGitHubRepoInput(input: string): RepoRef | null {
  const raw = input.trim();
  if (!raw) return null;

  if (OWNER_REPO.test(raw) && !raw.includes("://")) {
    const [owner, repo] = raw.split("/");
    if (!owner || !repo || owner === "." || repo === ".") return null;
    return { owner, repo: stripGitSuffix(repo) };
  }

  let url: URL;
  try {
    const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    url = new URL(withProtocol);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./i, "").toLowerCase();
  if (host !== "github.com") return null;

  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length < 2) return null;

  const owner = parts[0];
  const repo = stripGitSuffix(parts[1]);
  if (!owner || !repo) return null;
  if (!/^[a-zA-Z0-9_.-]+$/.test(owner) || !/^[a-zA-Z0-9_.-]+$/.test(repo)) {
    return null;
  }

  return { owner, repo };
}

function stripGitSuffix(name: string): string {
  return name.replace(/\.git$/i, "");
}

export function parseRepoList(inputs: string[]): {
  refs: RepoRef[];
  errors: { input: string; message: string }[];
} {
  const refs: RepoRef[] = [];
  const errors: { input: string; message: string }[] = [];
  const seen = new Set<string>();

  for (const input of inputs) {
    const trimmed = input.trim();
    if (!trimmed) continue;
    const ref = parseGitHubRepoInput(trimmed);
    if (!ref) {
      errors.push({
        input: trimmed,
        message: "Not a valid GitHub owner/repo or URL",
      });
      continue;
    }
    const key = `${ref.owner.toLowerCase()}/${ref.repo.toLowerCase()}`;
    if (seen.has(key)) {
      errors.push({ input: trimmed, message: "Duplicate repository" });
      continue;
    }
    seen.add(key);
    refs.push(ref);
  }

  return { refs, errors };
}

export function validateRepoCount(count: number): string | null {
  if (count < 2) return "Provide at least 2 repositories";
  if (count > 10) return "Provide at most 10 repositories";
  return null;
}
