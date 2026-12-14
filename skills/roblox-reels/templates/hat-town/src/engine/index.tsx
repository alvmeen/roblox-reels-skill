import React from "react";
import {Composition, registerRoot} from "remotion";
import {StoryScene, duration} from "./StoryScene";
import {FPS, type EngineProps} from "./types";
import townStory from "../../stories/last-lantern.json";

const defaultProps: EngineProps = {story: townStory as unknown as EngineProps["story"]};
const EngineRoot = () => (
  <Composition
    id="StoryEngine" component={StoryScene} fps={FPS} width={1080} height={1920}
    durationInFrames={duration(defaultProps.story)} defaultProps={defaultProps}
    calculateMetadata={({props}) => ({durationInFrames: duration(props.story)})}
  />
);
registerRoot(EngineRoot);
