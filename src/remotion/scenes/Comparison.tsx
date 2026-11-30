import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { ComparisonScene, StoryboardTheme } from "@/lib/storyboard/types";

export const ComparisonSceneView: React.FC<{
  scene: ComparisonScene;
  theme: StoryboardTheme;
}> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { title, bars } = scene.props;

  const titleOpacity = interpolate(frame, [0, 10], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.background,
        color: theme.foreground,
        fontFamily: theme.fontFamily,
        padding: 80,
      }}
    >
      <h1
        style={{
          fontSize: 48,
          margin: 0,
          opacity: titleOpacity,
          marginBottom: 48,
        }}
      >
        {title}
      </h1>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {bars.map((bar, i) => {
          const start = 8 + i * 4;
          const progress = interpolate(frame, [start, start + fps * 0.8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const widthPct = Math.max(bar.normalized * 100 * progress, 2);

          return (
            <div key={bar.label}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 8,
                  fontFamily: theme.fontFamilyMono,
                  fontSize: 20,
                }}
              >
                <span>{bar.label}</span>
                <span style={{ color: theme.muted }}>{bar.displayValue}</span>
              </div>
              <div
                style={{
                  height: 28,
                  backgroundColor: theme.barTrack,
                  borderRadius: 2,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${widthPct}%`,
                    backgroundColor:
                      i % 2 === 0 ? theme.accent : theme.accentSecondary,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
