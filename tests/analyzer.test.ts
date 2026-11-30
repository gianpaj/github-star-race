import { describe, expect, it } from "vitest";
import { RepoAnalyzer } from "@/lib/analyzer/analyze";
import type { RepoData } from "@/lib/github/types";

function stubRepo(partial: Partial<RepoData> & Pick<RepoData, "name" | "stars">): RepoData {
  return {
    owner: "org",
    fullName: `org/${partial.name}`,
    url: `https://github.com/org/${partial.name}`,
    description: partial.description ?? null,
    topics: [],
    forks: 0,
    openIssues: 0,
    watchers: 0,
    primaryLanguage: "TypeScript",
    languages: [{ name: "TypeScript", bytes: 100, percent: 100 }],
    createdAt: "2020-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
    pushedAt: "2024-01-01T00:00:00Z",
    recentCommitCount: 10,
    contributorCount: 5,
    license: "MIT",
    fetchedAt: "2024-01-01T00:00:00Z",
    ...partial,
  };
}

describe("RepoAnalyzer", () => {
  it("normalizes metrics and ranks repos", () => {
    const analyzer = new RepoAnalyzer();
    const result = analyzer.analyze([
      stubRepo({ name: "big", stars: 100, recentCommitCount: 10 }),
      stubRepo({ name: "busy", stars: 50, recentCommitCount: 100 }),
    ]);

    expect(result.repos).toHaveLength(2);
    expect(result.repos[0].starsNormalized).toBe(1);
    expect(result.repos[1].starsNormalized).toBe(0.5);
    expect(result.repos[1].activityNormalized).toBe(1);
    expect(result.ranking.byStars[0]).toBe("org/big");
    expect(result.ranking.byActivity[0]).toBe("org/busy");
    expect(result.totals.stars).toBe(150);
  });

  it("truncates long descriptions", () => {
    const analyzer = new RepoAnalyzer();
    const long = "x".repeat(200);
    const result = analyzer.analyze([
      stubRepo({ name: "a", stars: 1, description: long }),
      stubRepo({ name: "b", stars: 1 }),
    ]);
    expect(result.repos[0].oneLineDescription.length).toBeLessThanOrEqual(100);
    expect(result.repos[0].oneLineDescription.endsWith("…")).toBe(true);
    expect(result.repos[1].oneLineDescription).toBe("No description provided.");
  });
});
