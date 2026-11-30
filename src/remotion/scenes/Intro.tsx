import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { IntroScene, StoryboardTheme } from "@/lib/storyboard/types";

export const IntroSceneView: React.FC<{
  scene: IntroScene;
  theme: StoryboardTheme;
}> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { title, subtitle, repoNames } = scene.props;

  const titleOpacity = interpolate(frame, [0, fps * 0.4], [0, 1], {
    extrapolateRight: "clamp",
  });
  const titleY = interpolate(frame, [0, fps * 0.5], [24, 0], {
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
      }}
    >
      <div
        style={{
          opacity: titleOpacity,
          transform: `translateY(${titleY}px)`,
        }}
      >
        <div
          style={{
            fontSize: 18,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: theme.accent,
            marginBottom: 16,
            fontFamily: theme.fontFamilyMono,
          }}
        >
          Repo Showcase
        </div>
        <h1 style={{ fontSize: 72, margin: 0, fontWeight: 700 }}>{title}</h1>
        <p style={{ fontSize: 28, color: theme.muted, marginTop: 16 }}>
          {subtitle}
        </p>
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 12,
          marginTop: 48,
        }}
      >
        {repoNames.map((name, i) => {
          const start = fps * 0.5 + i * 4;
          const opacity = interpolate(frame, [start, start + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <div
              key={name}
              style={{
                opacity,
                backgroundColor: theme.backgroundAlt,
                border: `1px solid ${theme.barTrack}`,
                padding: "10px 18px",
                fontSize: 20,
                fontFamily: theme.fontFamilyMono,
                color: theme.foreground,
              }}
            >
              {name}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
