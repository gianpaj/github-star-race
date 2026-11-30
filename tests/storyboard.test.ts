import { describe, expect, it } from "vitest";
import { RepoAnalyzer } from "@/lib/analyzer/analyze";
import type { RepoData } from "@/lib/github/types";
import { StoryboardBuilder } from "@/lib/storyboard/builder";
import { STORYBOARD_VERSION } from "@/lib/storyboard/types";

function stub(name: string, stars: number, commits: number): RepoData {
  return {
    owner: "org",
    name,
    fullName: `org/${name}`,
    url: `https://github.com/org/${name}`,
    description: `${name} description`,
    topics: ["oss"],
    stars,
    forks: 1,
    openIssues: 1,
    watchers: 1,
    primaryLanguage: "Go",
    languages: [{ name: "Go", bytes: 10, percent: 100 }],
    createdAt: "2019-01-01T00:00:00Z",
    updatedAt: "2024-01-01T00:00:00Z",
    pushedAt: "2024-01-01T00:00:00Z",
    recentCommitCount: commits,
    contributorCount: 3,
    license: "Apache-2.0",
    fetchedAt: "2024-06-01T00:00:00Z",
  };
}

describe("StoryboardBuilder", () => {
  it("builds versioned scenes with correct duration math", () => {
    const analysis = new RepoAnalyzer().analyze([
      stub("alpha", 10, 5),
      stub("beta", 20, 50),
      stub("gamma", 5, 1),
    ]);

    const fps = 30;
    const board = new StoryboardBuilder().build(analysis, {
      fps,
      width: 1280,
      height: 720,
      introSeconds: 4,
      repoCardSeconds: 4,
      comparisonSeconds: 5,
      outroSeconds: 4,
    });

    expect(board.version).toBe(STORYBOARD_VERSION);
    expect(board.meta.width).toBe(1280);
    expect(board.meta.height).toBe(720);

    const types = board.scenes.map((s) => s.type);
    expect(types[0]).toBe("intro");
    expect(types.filter((t) => t === "repo-card")).toHaveLength(3);
    expect(types.filter((t) => t === "comparison")).toHaveLength(2);
    expect(types.at(-1)).toBe("outro");

    const expected =
      4 * fps + 3 * 4 * fps + 2 * 5 * fps + 4 * fps;
    expect(board.meta.durationInFrames).toBe(expected);
    expect(
      board.scenes.reduce((s, sc) => s + sc.durationInFrames, 0),
    ).toBe(expected);

    const stars = board.scenes.find((s) => s.id === "compare-stars");
    expect(stars?.type).toBe("comparison");
    if (stars?.type === "comparison") {
      expect(stars.props.bars).toHaveLength(3);
      expect(Math.max(...stars.props.bars.map((b) => b.normalized))).toBe(1);
    }
  });
});
