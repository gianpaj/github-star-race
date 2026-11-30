import { describe, expect, it } from "vitest";
import {
  parseGitHubRepoInput,
  parseRepoList,
  validateRepoCount,
} from "@/lib/github/parse-url";

describe("parseGitHubRepoInput", () => {
  it("parses owner/repo", () => {
    expect(parseGitHubRepoInput("facebook/react")).toEqual({
      owner: "facebook",
      repo: "react",
    });
  });

  it("parses full https URLs", () => {
    expect(
      parseGitHubRepoInput("https://github.com/vercel/next.js"),
    ).toEqual({ owner: "vercel", repo: "next.js" });
  });

  it("strips .git and trailing path segments after repo", () => {
    expect(
      parseGitHubRepoInput("https://github.com/vuejs/core.git"),
    ).toEqual({ owner: "vuejs", repo: "core" });
    expect(
      parseGitHubRepoInput("https://github.com/vuejs/core/tree/main"),
    ).toEqual({ owner: "vuejs", repo: "core" });
  });

  it("accepts www and protocol-less hosts", () => {
    expect(parseGitHubRepoInput("www.github.com/sveltejs/svelte")).toEqual({
      owner: "sveltejs",
      repo: "svelte",
    });
  });

  it("rejects non-GitHub hosts and junk", () => {
    expect(parseGitHubRepoInput("https://gitlab.com/foo/bar")).toBeNull();
    expect(parseGitHubRepoInput("not a repo")).toBeNull();
    expect(parseGitHubRepoInput("")).toBeNull();
  });
});

describe("parseRepoList", () => {
  it("dedupes case-insensitively and collects errors", () => {
    const { refs, errors } = parseRepoList([
      "facebook/react",
      "https://github.com/Facebook/React",
      "bad",
      "",
    ]);
    expect(refs).toEqual([{ owner: "facebook", repo: "react" }]);
    expect(errors).toHaveLength(2);
  });
});

describe("validateRepoCount", () => {
  it("enforces 2–10", () => {
    expect(validateRepoCount(1)).toMatch(/at least 2/i);
    expect(validateRepoCount(11)).toMatch(/at most 10/i);
    expect(validateRepoCount(5)).toBeNull();
  });
});
