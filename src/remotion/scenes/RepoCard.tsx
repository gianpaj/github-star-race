import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { RepoCardScene, StoryboardTheme } from "@/lib/storyboard/types";

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export const RepoCardSceneView: React.FC<{
  scene: RepoCardScene;
  theme: StoryboardTheme;
}> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = scene.props;

  const enter = interpolate(frame, [0, fps * 0.35], [0, 1], {
    extrapolateRight: "clamp",
  });
  const slide = interpolate(frame, [0, fps * 0.4], [40, 0], {
    extrapolateRight: "clamp",
  });

  const metrics = [
    { label: "Stars", value: formatCount(p.stars) },
    { label: "Forks", value: formatCount(p.forks) },
    { label: "Issues", value: formatCount(p.openIssues) },
    { label: "Commits (3mo)", value: formatCount(p.recentCommits) },
  ];

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.background,
        color: theme.foreground,
        fontFamily: theme.fontFamily,
        padding: 80,
        opacity: enter,
        transform: `translateX(${slide}px)`,
      }}
    >
      <div
        style={{
          fontSize: 16,
          color: theme.muted,
          fontFamily: theme.fontFamilyMono,
          marginBottom: 24,
        }}
      >
        {p.index + 1} / {p.total}
      </div>
      <h1 style={{ fontSize: 56, margin: 0, fontWeight: 700 }}>{p.fullName}</h1>
      <p
        style={{
          fontSize: 26,
          color: theme.muted,
          marginTop: 20,
          maxWidth: 900,
          lineHeight: 1.4,
        }}
      >
        {p.description}
      </p>
      <div
        style={{
          marginTop: 28,
          display: "inline-block",
          backgroundColor: theme.accent,
          color: theme.foreground,
          padding: "8px 16px",
          fontSize: 18,
          fontFamily: theme.fontFamilyMono,
        }}
      >
        {p.topLanguage}
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 24,
          marginTop: 64,
        }}
      >
        {metrics.map((m, i) => {
          const start = fps * 0.3 + i * 3;
          const o = interpolate(frame, [start, start + 8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <div
              key={m.label}
              style={{
                opacity: o,
                backgroundColor: theme.backgroundAlt,
                padding: 24,
              }}
            >
              <div
                style={{
                  fontSize: 14,
                  color: theme.muted,
                  textTransform: "uppercase",
                  letterSpacing: 1,
                  marginBottom: 8,
                }}
              >
                {m.label}
              </div>
              <div style={{ fontSize: 36, fontWeight: 700 }}>{m.value}</div>
            </div>
          );
        })}
      </div>
      {p.topics.length > 0 && (
        <div style={{ marginTop: 40, display: "flex", gap: 10, flexWrap: "wrap" }}>
          {p.topics.map((t) => (
            <span
              key={t}
              style={{
                fontSize: 16,
                color: theme.accentSecondary,
                fontFamily: theme.fontFamilyMono,
              }}
            >
              #{t}
            </span>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};
