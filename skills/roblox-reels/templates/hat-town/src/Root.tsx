import React from "react";
import { Composition } from "remotion";
import { HatTown } from "./hat/HatTown";
import { TOTAL, FPS } from "./hat/story";
import { Lantern, DURATION, FPS as LANTERN_FPS, WIDTH, HEIGHT } from "./lantern/Lantern";

export const Root: React.FC = () => (
  <>
    <Composition id="HatTown" component={HatTown} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
    <Composition id="LastLantern" component={Lantern} durationInFrames={DURATION} fps={LANTERN_FPS} width={WIDTH} height={HEIGHT} />
  </>
);
