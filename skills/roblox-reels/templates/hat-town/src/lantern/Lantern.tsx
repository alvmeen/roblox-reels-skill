import React, {useMemo} from "react";
import * as THREE from "three";
import {useThree} from "@react-three/fiber";
import {ThreeCanvas} from "@remotion/three";
import {AbsoluteFill, useCurrentFrame} from "remotion";
import type {Expr} from "../hat/chars";
import {box, smooth, toon} from "../hat/kit";
import {SKY_HOR, World} from "../hat/world";
import data from "./story.json";

type XYZ = [number, number, number];
type Actor = {
  from: XYZ;
  to?: XYZ;
  face: number;
  expression: Expr;
  hats: number;
  action?: "run" | "reach" | "climb" | "cheer";
};
type Shot = {
  seconds: number;
  caption: string;
  camera: {from: XYZ; to: XYZ; target: XYZ; fov: number};
  actors: Record<string, Actor>;
  spark: {from: XYZ; to?: XYZ; delay?: number; hidden?: boolean};
  lamp: "flicker" | "off" | "relight" | "on";
  steps: number;
  buildSteps?: boolean;
};
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
const isVector = (value: number[]) => value.length === 3 && value.every(Number.isFinite);
const expressions: readonly string[] = ["neutral", "smile", "smug", "grin", "suspicious", "proud", "shocked", "awe", "nervous", "bored", "wink", "worried"];
const actions: readonly string[] = ["run", "reach", "climb", "cheer"];
const actors: readonly string[] = ["hero", "pip", "mayor"];
const shots = data.shots.map((shot, index) => {
  const {camera, spark} = shot;
  const vectors = [camera.from, camera.to, camera.target, spark.from];
  if (spark.to) vectors.push(spark.to);
  const validActors = Object.entries(shot.actors).every(([id, actor]) =>
    actors.includes(id) && isVector(actor.from) && (!actor.to || isVector(actor.to))
    && expressions.includes(actor.expression) && Number.isFinite(actor.face)
    && Number.isInteger(actor.hats) && actor.hats >= 0 && actor.hats <= 8
    && (!actor.action || actions.includes(actor.action))
  );
  if (!Number.isFinite(shot.seconds) || Math.round(shot.seconds * FPS) < 2 || !shot.caption.trim()
    || !vectors.every(isVector) || !validActors || !(camera.fov >= 20 && camera.fov <= 85)
    || (spark.delay !== undefined && !(spark.delay >= 0 && spark.delay < 1))
    || !["flicker", "off", "relight", "on"].includes(shot.lamp)
    || !Number.isInteger(shot.steps) || shot.steps < 0 || shot.steps > 4) {
    throw new Error(`Invalid lantern story shot ${index + 1}`);
  }
  return shot as unknown as Shot;
});
if (!shots.length) throw new Error("A lantern story needs at least one shot");
let frameCount = 0;
const timeline = shots.map((shot) => {
  const start = frameCount;
  frameCount += Math.round(shot.seconds * FPS);
  return {...shot, start, end: frameCount};
});
export const DURATION = frameCount;

const sample = (frame: number) => {
  const shot = timeline.find(({end}) => frame < end) ?? timeline[timeline.length - 1];
  return {shot, frameInShot: frame - shot.start, progress: (frame - shot.start) / (shot.end - shot.start - 1)};
};

const interpolate = (from: XYZ, to: XYZ, progress: number): XYZ => [
  THREE.MathUtils.lerp(from[0], to[0], progress),
  THREE.MathUtils.lerp(from[1], to[1], progress),
  THREE.MathUtils.lerp(from[2], to[2], progress),
];

const buildScene = () => {
  const world = new World();
  world.tower.visible = false;
  world.sun.shadow.mapSize.set(1024, 1024);
  world.extras.forEach((actor) => { actor.root.visible = false; });
  world.queue.forEach((actor) => { actor.root.visible = false; });
  world.falling.forEach((block) => { block.visible = false; });
  box(world.root, 0.55, 6.8, 0.55, "#342840", 0, 3.4, -7, 0.06);
  box(world.root, 1.34, 0.22, 1.34, "#342840", 0, 7.92, -7, 0.05);
  box(world.root, 1.15, 0.22, 1.15, "#342840", 0, 6.73, -7, 0.05);
  const dark = toon("#624842");
  const lit = toon("#ffca57", 0.8);
  const bulb = box(world.root, 0.91, 0.97, 0.91, dark, 0, 7.32, -7, 0.04);
  const spark = box(world.root, 0.48, 0.48, 0.48, toon("#ffdb5a", 0.9), 0, 0, 0, 0.025);
  const light = new THREE.PointLight("#ffb335", 90, 16);
  light.position.set(0, 7.3, -6.15);
  world.root.add(light);
  const steps = Array.from({length: 4}, (_, index) => {
    const height = (index + 1) * 0.92;
    const color = ["#3a6b5a", "#71889c", "#c96455", "#9b7942"][index];
    return box(world.root, 1.25, height, 1.5, color, 4.45 - index * 1.13, height / 2, -6.3, 0.04);
  });
  return {world, bulb, lit, dark, spark, light, steps};
};

const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const {camera, scene, gl} = useThree();
  const {world, bulb, lit, dark, spark, light, steps} = useMemo(() => {
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    scene.fog = new THREE.Fog(SKY_HOR, 70, 320);
    return buildScene();
  }, [gl, scene]);
  const {shot, frameInShot, progress} = sample(frame);
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...interpolate(shot.camera.from, shot.camera.to, smooth(progress)));
  cam.fov = shot.camera.fov;
  cam.lookAt(...shot.camera.target);
  cam.updateProjectionMatrix();

  Object.entries(world.cast).forEach(([id, actor], index) => {
    const pose = shot.actors[id];
    actor.root.visible = Boolean(pose);
    if (!pose) return;
    actor.root.position.set(...interpolate(pose.from, pose.to ?? pose.from, smooth(progress)));
    actor.root.rotation.y = pose.face;
    const gait = Math.sin(frameInShot * 0.34);
    const moving = pose.action === "run" || pose.action === "climb";
    const jumping = pose.action === "climb";
    const cheer = pose.action === "cheer";
    actor.hips.position.y = moving ? (jumping ? 0.45 : 0.20) * Math.abs(gait) : 0.035 * Math.sin(frame * 0.10 + index);
    actor.armL.rotation.set(moving ? 0.65 * gait : 0, 0, cheer ? -2.1 + 0.18 * gait : -0.12);
    actor.armR.rotation.set(moving ? -0.65 * gait : pose.action === "reach" ? -1.6 : 0, 0, cheer ? 2.1 - 0.18 * gait : 0.12);
    actor.legL.rotation.x = moving ? -0.8 * gait : 0;
    actor.legR.rotation.x = moving ? 0.8 * gait : 0;
    actor.head.rotation.x = pose.action === "reach" ? -0.12 : 0.04 * Math.sin(frame * 0.08);
    actor.setFace(pose.expression, false, (frame + index * 23) % 92 < 3);
    actor.setHat(pose.hats);
  });

  const delay = shot.spark.delay ?? 0;
  const sparkProgress = smooth((progress - delay) / (1 - delay));
  spark.position.set(...interpolate(shot.spark.from, shot.spark.to ?? shot.spark.from, sparkProgress));
  spark.position.y += 0.18 * Math.sin(frame * 0.18);
  spark.rotation.set(frame * 0.08, frame * 0.11, frame * 0.04);
  spark.visible = !shot.spark.hidden && progress >= delay && !(shot.lamp === "relight" && progress > 0.88);
  const isLit = shot.lamp === "on" || (shot.lamp === "relight" && progress > 0.88)
    || (shot.lamp === "flicker" && progress < delay && frame % 12 < 8);
  bulb.material = isLit ? lit : dark;
  light.visible = isLit;
  steps.forEach((step, index) => {
    const rise = shot.buildSteps
      ? Math.max(0, smooth((progress - index * 0.14) / 0.29)) : 1;
    step.visible = index < shot.steps && rise > 0;
    step.scale.y = rise;
    step.position.y = (index + 1) * 0.46 * rise;
  });

  return <primitive object={world.root} dispose={null} />;
};

export const Lantern: React.FC = () => {
  const frame = useCurrentFrame();
  const {shot, frameInShot} = sample(frame);
  return (
    <AbsoluteFill style={{background: SKY_HOR, fontFamily: "DejaVu Sans, sans-serif"}}>
      <ThreeCanvas width={WIDTH} height={HEIGHT} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, near: 0.2, far: 1500}}>
        <Scene />
      </ThreeCanvas>
      {frame < 65 && (
        <div style={{position: "absolute", left: 110, right: 110, top: 150, textAlign: "center", fontWeight: 800, fontSize: 76, color: "#ffdf79", textShadow: "0 6px 14px #201827"}}>
          {data.title}
        </div>
      )}
      <div style={{position: "absolute", left: 145, right: 145, bottom: 300, textAlign: "center", fontWeight: 700, fontSize: 55, color: "#fff7e2", textShadow: "0 3px 7px #120d18", opacity: smooth(frameInShot / 7)}}>
        <span style={{backgroundColor: "#241b2a", padding: "4px 16px", boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone", borderRadius: 12, lineHeight: 1.4}}>{shot.caption}</span>
      </div>
    </AbsoluteFill>
  );
};
