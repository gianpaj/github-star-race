import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import type { Storyboard } from "@/lib/storyboard/types";
import { ComparisonSceneView } from "./scenes/Comparison";
import { IntroSceneView } from "./scenes/Intro";
import { OutroSceneView } from "./scenes/Outro";
import { RepoCardSceneView } from "./scenes/RepoCard";
import { StarRaceSceneView } from "./scenes/StarRace";

export interface ShowcaseProps {
  storyboard: Storyboard;
}

export const Showcase: React.FC<ShowcaseProps> = ({ storyboard }) => {
  let from = 0;

  return (
    <AbsoluteFill style={{ backgroundColor: storyboard.theme.background }}>
      {storyboard.scenes.map((scene) => {
        const start = from;
        from += scene.durationInFrames;

        let content: React.ReactNode = null;
        switch (scene.type) {
          case "intro":
            content = (
              <IntroSceneView scene={scene} theme={storyboard.theme} />
            );
            break;
          case "repo-card":
            content = (
              <RepoCardSceneView scene={scene} theme={storyboard.theme} />
            );
            break;
          case "comparison":
            content = (
              <ComparisonSceneView scene={scene} theme={storyboard.theme} />
            );
            break;
          case "outro":
            content = (
              <OutroSceneView scene={scene} theme={storyboard.theme} />
            );
            break;
          case "star-race":
            content = (
              <StarRaceSceneView scene={scene} theme={storyboard.theme} />
            );
            break;
          default: {
            const _exhaustive: never = scene;
            return _exhaustive;
          }
        }

        return (
          <Sequence
            key={scene.id}
            from={start}
            durationInFrames={scene.durationInFrames}
            name={scene.id}
          >
            {content}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
