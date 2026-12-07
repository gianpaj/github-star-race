import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { StarRaceScene, StoryboardTheme } from "@/lib/storyboard/types";

const BAR_COLORS = [
  "#e85d4c",
  "#3d9cf0",
  "#5ecf8a",
  "#f0c14a",
  "#c084fc",
  "#f472b6",
  "#38bdf8",
  "#fb923c",
  "#a3e635",
  "#94a3b8",
  "#2dd4bf",
  "#e879f9",
];

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}k`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(2)}k`;
  return String(Math.round(n));
}

function smoothstep(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

/** Interpolate value + blend ranks between neighboring timeline samples. */
function sampleRace(
  series: StarRaceScene["props"]["series"],
  progress: number,
): {
  values: Map<string, number>;
  ranks: Map<string, number>;
  timelineIndex: number;
  frac: number;
} {
  const n = series[0]?.values.length ?? 1;
  if (n <= 1) {
    const values = new Map<string, number>();
    const ranked = [...series].sort(
      (a, b) =>
        (b.values[0] ?? 0) - (a.values[0] ?? 0) || a.id.localeCompare(b.id),
    );
    const ranks = new Map<string, number>();
    ranked.forEach((s, i) => ranks.set(s.id, i));
    series.forEach((s) => values.set(s.id, s.values[0] ?? 0));
    return { values, ranks, timelineIndex: 0, frac: 0 };
  }

  const pos = progress * (n - 1);
  const i0 = Math.floor(pos);
  const i1 = Math.min(n - 1, i0 + 1);
  const frac = smoothstep(pos - i0);

  const values = new Map<string, number>();
  for (const s of series) {
    const v0 = s.values[i0] ?? s.values[s.values.length - 1] ?? 0;
    const v1 = s.values[i1] ?? v0;
    values.set(s.id, v0 * (1 - frac) + v1 * frac);
  }

  const rankAt = (index: number) => {
    const ranked = [...series].sort(
      (a, b) =>
        (b.values[index] ?? 0) - (a.values[index] ?? 0) ||
        a.id.localeCompare(b.id),
    );
    const map = new Map<string, number>();
    ranked.forEach((s, i) => map.set(s.id, i));
    return map;
  };

  const r0 = rankAt(i0);
  const r1 = rankAt(i1);
  const ranks = new Map<string, number>();
  for (const s of series) {
    const a = r0.get(s.id) ?? 0;
    const b = r1.get(s.id) ?? a;
    ranks.set(s.id, a * (1 - frac) + b * frac);
  }

  return { values, ranks, timelineIndex: i1, frac };
}

export const StarRaceSceneView: React.FC<{
  scene: StarRaceScene;
  theme: StoryboardTheme;
}> = ({ scene, theme }) => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps, height, width } = useVideoConfig();
  const p = scene.props;
  const count = Math.max(1, Math.min(12, p.series.length));

  const holdFrames = Math.min(Math.round(fps * 1.2), Math.floor(durationInFrames * 0.1));
  const raceFrames = Math.max(1, durationInFrames - holdFrames);
  const progress = interpolate(frame, [0, raceFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const { values, ranks, timelineIndex } = sampleRace(p.series, progress);
  const dateLabel =
    p.timeline[Math.min(timelineIndex, Math.max(0, p.timeline.length - 1))]
      ?.label ?? "";

  const currentMax = Math.max(...[...values.values()], 1);
  const scaleDenom =
    p.scaleMode === "dynamic-max" ? currentMax : Math.max(p.scaleMax, 1);

  const topPad = 140;
  const bottomPad = 48;
  const rowPitch = Math.min(
    110,
    Math.max(56, (height - topPad - bottomPad) / count),
  );
  const barHeight = Math.min(52, rowPitch * 0.62);
  const labelWidth = 280;
  const barAreaWidth = width - 120 - labelWidth - 160;

  const titleOpacity = interpolate(frame, [0, 10], [0, 1], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: theme.background,
        color: theme.foreground,
        fontFamily: theme.fontFamily,
      }}
    >
      {/* Giant ticking period label (background clock) */}
      <div
        style={{
          position: "absolute",
          right: 48,
          bottom: 36,
          fontSize: Math.min(160, width * 0.11),
          fontWeight: 700,
          color: theme.foreground,
          opacity: 0.08,
          fontFamily: theme.fontFamily,
          lineHeight: 1,
          pointerEvents: "none",
          userSelect: "none",
        }}
      >
        {dateLabel}
      </div>

      <div style={{ padding: "56px 64px 40px", opacity: titleOpacity }}>
        <div
          style={{
            fontSize: 14,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: theme.accent,
            fontFamily: theme.fontFamilyMono,
            marginBottom: 12,
          }}
        >
          Bar chart race
        </div>
        <h1 style={{ fontSize: 42, margin: 0, fontWeight: 700 }}>{p.title}</h1>
        <p
          style={{
            fontSize: 22,
            color: theme.muted,
            marginTop: 10,
            fontFamily: theme.fontFamilyMono,
          }}
        >
          {p.subtitle}
          {p.metric === "gained" ? " · gained since start" : ""}
        </p>
      </div>

      {/* Corner date (readable) */}
      <div
        style={{
          position: "absolute",
          top: 56,
          right: 64,
          textAlign: "right",
        }}
      >
        <div
          style={{
            fontSize: 48,
            fontWeight: 700,
            fontFamily: theme.fontFamilyMono,
            color: theme.foreground,
          }}
        >
          {dateLabel}
        </div>
        <div style={{ fontSize: 14, color: theme.muted, marginTop: 4 }}>
          {p.metric === "gained" ? "Stars gained" : "Total stars"}
        </div>
      </div>

      <div style={{ position: "absolute", left: 64, right: 64, top: topPad }}>
        {p.series.map((series) => {
          const value = values.get(series.id) ?? 0;
          const rank = ranks.get(series.id) ?? 0;
          const y = rank * rowPitch;
          const widthPct = Math.max(0.8, (value / scaleDenom) * 100);
          const color = BAR_COLORS[series.colorIndex % BAR_COLORS.length];

          return (
            <div
              key={series.id}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: y,
                height: rowPitch,
                display: "flex",
                alignItems: "center",
                gap: 16,
              }}
            >
              <div
                style={{
                  width: labelWidth,
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  flexShrink: 0,
                }}
              >
                <Img
                  src={series.avatarUrl}
                  style={{
                    width: Math.min(48, barHeight),
                    height: Math.min(48, barHeight),
                    borderRadius: 8,
                    backgroundColor: theme.backgroundAlt,
                  }}
                />
                <div
                  style={{
                    fontSize: 22,
                    fontFamily: theme.fontFamilyMono,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {series.label}
                </div>
              </div>

              <div
                style={{
                  width: barAreaWidth,
                  height: barHeight,
                  backgroundColor: theme.barTrack,
                  position: "relative",
                  overflow: "visible",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${widthPct}%`,
                    backgroundColor: color,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: `calc(${widthPct}% + 12px)`,
                    top: "50%",
                    transform: "translateY(-50%)",
                    fontFamily: theme.fontFamilyMono,
                    fontSize: 22,
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                    color: theme.foreground,
                  }}
                >
                  {formatCount(value)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
