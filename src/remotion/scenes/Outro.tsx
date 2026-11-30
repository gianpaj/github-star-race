import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { OutroScene, StoryboardTheme } from "@/lib/storyboard/types";

export const OutroSceneView: React.FC<{
  scene: OutroScene;
  theme: StoryboardTheme;
}> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { title, summaryLines } = scene.props;

  const opacity = interpolate(frame, [0, fps * 0.4], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.background,
        color: theme.foreground,
        fontFamily: theme.fontFamily,
        padding: 80,
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
        opacity,
      }}
    >
      <div
        style={{
          fontSize: 16,
          letterSpacing: 3,
          textTransform: "uppercase",
          color: theme.accent,
          marginBottom: 16,
          fontFamily: theme.fontFamilyMono,
        }}
      >
        Repo Showcase
      </div>
      <h1 style={{ fontSize: 64, margin: 0 }}>{title}</h1>
      <div style={{ marginTop: 40, display: "flex", flexDirection: "column", gap: 12 }}>
        {summaryLines.map((line, i) => {
          const start = fps * 0.4 + i * 6;
          const lineOpacity = interpolate(frame, [start, start + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <p
              key={line}
              style={{
                fontSize: 26,
                color: theme.muted,
                margin: 0,
                opacity: lineOpacity,
              }}
            >
              {line}
            </p>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
