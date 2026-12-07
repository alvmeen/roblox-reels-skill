import type {Expr} from "../../hat/chars";
import type {Motion, PropPose, Story, Vector} from "../types";

export type Preset = "idle" | "walk" | "run" | "jump" | "sit" | "talk" | "cry" | "laugh" | "point" | "wave" | "fall" | "celebrate";
export type Environment = Story["environment"] | "house" | "bedroom" | "modern-street";
export type Wardrobe = {
  skin: string; shirt: string; pants: string; hair: string; shoes: string;
  accent?: string;
  hairstyle?: "crop" | "curls" | "braids" | "sweep" | "bun" | "bald";
  clothing?: "tee" | "hoodie" | "jacket" | "uniform";
  accessories?: ("glasses" | "backpack" | "bandage" | "earrings")[];
  proportions?: {height?: number; width?: number; head?: number};
  voice?: string;
};
export type CastPose = Motion & {
  yaw: number; expression: Expr; action: Preset;
  blendFrom?: Preset; blend?: number;
  actions?: {at: number; action: Preset; blend?: number}[];
  lookAt?: string;
};
export type Camera = {
  preset: "close-up" | "tracking" | "over-shoulder" | "wide" | "dramatic-zoom";
  subject?: string;
  shoulder?: string;
  offset?: Vector;
  target?: Vector;
  drift?: Vector;
  fov?: number;
};
export type CinematicProp = PropPose & {
  hold?: {actor: string; hand: "left" | "right"; offset?: Vector};
  handoff?: {actor: string; hand: "left" | "right"; offset?: Vector; at: number; duration: number};
};
export type CinemaShot = {
  seconds: number; environment?: Environment;
  lighting?: "day" | "warm" | "night" | "golden";
  camera: Camera;
  actors: Record<string, CastPose>;
  props?: Record<string, CinematicProp>;
  dialogue: Story["shots"][number]["dialogue"];
  effects?: Story["shots"][number]["effects"];
  card?: string;
};
export type CinemaStory = {
  version: 2; title: string; environment: Environment;
  characters: Record<string, Wardrobe>;
  props?: Record<string, {size: Vector; color: string; style?: "block" | "lamp" | "shoe" | "cardboard" | "award"}>;
  shots: CinemaShot[];
};
export type Word = {text: string; start: number; end: number};
