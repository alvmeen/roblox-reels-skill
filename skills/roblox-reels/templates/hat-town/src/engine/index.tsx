import React from "react";
import {Composition, registerRoot} from "remotion";
import {StoryScene, duration} from "./StoryScene";
import {FPS, type EngineProps} from "./types";
import {CinematicStory} from "./cinema/Cinema";
import type {CinemaStory, Word} from "./cinema/types";
import {NightStory} from "./noir/Noir";
import type {NoirStory} from "./noir/types";
import townStory from "../../stories/last-lantern.json";

type RenderProps = Omit<EngineProps, "story"> & {story: EngineProps["story"] | CinemaStory | NoirStory; words?: Word[]};

const RenderStory: React.FC<RenderProps> = ({story, profile, diagnostics, words}) =>
  story.version === 3 ? <NightStory story={story} profile={profile} words={words} />
    : story.version === 2 ? <CinematicStory story={story} profile={profile} words={words} />
    : <StoryScene story={story} profile={profile} diagnostics={diagnostics} />;

const defaultProps: RenderProps = {story: townStory as unknown as EngineProps["story"]};
const EngineRoot = () => (
  <Composition
    id="StoryEngine" component={RenderStory} fps={FPS} width={1080} height={1920}
    durationInFrames={duration(defaultProps.story)} defaultProps={defaultProps}
    calculateMetadata={({props}) => ({durationInFrames: duration(props.story)})}
  />
);
registerRoot(EngineRoot);
