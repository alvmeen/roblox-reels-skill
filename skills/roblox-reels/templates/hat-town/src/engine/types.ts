import type {Expr, Look} from "../hat/chars";

export type Vector = [number, number, number];
export type Action = "idle" | "walk" | "run" | "reach" | "climb" | "cheer" | "point";
export type Ease = "linear" | "smooth";
export type Motion = {from: Vector; to?: Vector; delay?: number; ease?: Ease};
export type ActorPose = Motion & {yaw: number; expression: Expr; hats: number; action?: Action};
export type PropPose = Motion & {
  until?: number;
  scaleFrom?: number;
  emissive?: number;
  spin?: Vector;
  bob?: number;
  flicker?: boolean;
};
export type Shot = {
  seconds: number;
  camera: Motion & {target: Vector; targetTo?: Vector; fov: number};
  actors: Record<string, ActorPose>;
  props?: Record<string, PropPose>;
  dialogue: {text: string; speaker?: string};
  effects?: {at: number; sound: "chime" | "whoosh" | "tap"}[];
};
export type Story = {
  version: 1;
  title: string;
  environment: "town-square" | "classroom";
  characters: Record<string, Look>;
  props?: Record<string, {size: Vector; color: string; outline?: boolean}>;
  shots: Shot[];
};
export type Profile = "optimized" | "dynamic" | "unbatched" | "no-ink" | "no-shadows" | "msaa" | "scale-matched";
export type EngineProps = {story: Story; profile?: Profile; diagnostics?: boolean};
export const FPS = 30;
