import type {Vector} from "../types";
import type {Camera, CastPose, CinemaShot, Wardrobe} from "../cinema/types";

export type Human = Wardrobe & {kind: "human"};
export type Creature = {kind: "creature"; shell: string; trim: string; eyes: string; scale?: number; voice?: string};
export type Actor = Human | Creature;
export type NoirPose = Omit<CastPose, "action"> & {
  action: CastPose["action"] | "prowl" | "loom" | "recoil";
  reveal?: {start: number; end: number};
};
export type Cue = {
  type: "footprints" | "energy" | "particles" | "cracks";
  at: number; duration: number; color: string;
  positions?: Vector[];
  position?: Vector;
  actor?: string;
  interval?: number;
  size?: number;
  count?: number;
};
export type NoirShot = {
  seconds: number;
  dialogue: CinemaShot["dialogue"];
  effects?: CinemaShot["effects"];
  camera: Omit<Camera, "preset"> & {preset: Camera["preset"] | "low-angle"; position?: Vector; focus?: number; aperture?: number};
  actors: Record<string, NoirPose>;
  visuals?: Cue[];
};
export type NoirStory = {
  version: 3;
  title: string;
  environment: "medieval-night";
  look: {fog: number; exposure: number; bloom: number; occlusion: number; wetness: number};
  characters: Record<string, Actor>;
  shots: NoirShot[];
};
