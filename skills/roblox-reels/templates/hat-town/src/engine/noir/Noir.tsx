import React, {useEffect, useMemo} from "react";
import * as THREE from "three";
import {useThree, useFrame} from "@react-three/fiber";
import {ThreeCanvas} from "@remotion/three";
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from "remotion";
import {smooth} from "../../hat/kit";
import {FPS, type Profile, type Vector} from "../types";
import type {Word} from "../cinema/types";
import {makeCreature, makeHuman, poseActor, type ShowActor} from "./actors";
import {makeCue} from "./effects";
import {postPipeline} from "./post";
import {buildTown} from "./town";
import type {NoirPose, NoirShot, NoirStory} from "./types";

type Props = {story: NoirStory; words?: Word[]; profile?: Profile};
type View = {focus: number; aperture: number};
const locations = {"medieval-night": buildTown};
const defaultOffsets: Record<NoirShot["camera"]["preset"], Vector> = {
  "close-up": [0, .20, 5.0], tracking: [1.6, 1.06, 7.8], "over-shoulder": [.77, .65, 3.35],
  wide: [0, 3.3, 14], "dramatic-zoom": [0, .63, 9.2], "low-angle": [0, -2, 7.4],
};

function move(actor: ShowActor, track: NoirPose, progress: number) {
  const delay = track.delay ?? 0;
  const raw = THREE.MathUtils.clamp((progress - delay) / (1 - delay), 0, 1);
  const phase = track.ease === "linear" ? raw : smooth(raw);
  const [x, y, z] = track.from.map((start, i) => THREE.MathUtils.lerp(start, (track.to ?? track.from)[i], phase));
  actor.root.position.set(x, y, z);
  actor.root.rotation.y = track.yaw;
  if (actor.kind === "creature" && track.reveal) {
    const fraction = smooth((raw - 0.02) / .72);
    actor.root.position.y -= (1 - fraction) * .14;
  }
}

function aim(camera: THREE.PerspectiveCamera, shot: NoirShot, actors: Record<string, ShowActor>, phase: number): View {
  const c = shot.camera;
  const focusActor = c.subject ? actors[c.subject] : undefined;
  const target = c.target ? new THREE.Vector3(...c.target) :
    focusActor ? focusActor.root.position.clone().add(new THREE.Vector3(0, focusActor.height * .81, 0)) :
      new THREE.Vector3(0, 2.4, -10);
  const shoulder = c.shoulder ? actors[c.shoulder] : undefined;
  const anchor = c.preset === "over-shoulder" && shoulder
    ? shoulder.root.position.clone().add(new THREE.Vector3(0, shoulder.height * .85, 0))
    : target.clone();
  const drift = new THREE.Vector3(...(c.drift ?? [0, 0, -.48]));
  if (c.position) camera.position.set(...c.position);
  else camera.position.copy(anchor).add(new THREE.Vector3(...(c.offset ?? defaultOffsets[c.preset])));
  camera.position.addScaledVector(drift, smooth(phase));
  camera.fov = (c.fov ?? 43) - (c.preset === "dramatic-zoom" ? 4 * smooth(phase) : 0);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  return {focus: c.focus ?? camera.position.distanceTo(target), aperture: c.aperture ?? .24};
}

function sceneFor(story: NoirStory, scene: THREE.Scene, gl: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera,
  width: number, height: number) {
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = story.look.exposure;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.background = new THREE.Color("#111a34");
  scene.fog = new THREE.FogExp2("#233353", story.look.fog);
  const rig = locations[story.environment](story.look.wetness);
  const cast = Object.fromEntries(Object.entries(story.characters).map(([id, appearance]) =>
    [id, appearance.kind === "human" ? makeHuman(appearance) : makeCreature(appearance)]));
  Object.values(cast).forEach((actor) => rig.root.add(actor.root));
  const key = new THREE.SpotLight("#d6e1f4", 61, 19, .64, .87, 2);
  key.position.set(0, 4.4, 3);
  rig.root.add(key, key.target);
  const cyan = new THREE.PointLight("#58e7ff", 16, 8, 2);
  rig.root.add(cyan);
  const post = postPipeline(gl, scene, camera, width, height, story.look.bloom, story.look.occlusion);
  return {...rig, cast, key, cyan, post};
}

const Stage: React.FC<{story: NoirStory; shot: NoirShot; frame: number; local: number; length: number}> =
  ({story, shot, frame, local, length}) => {
    const {scene, camera, gl} = useThree();
    const {width, height} = useVideoConfig();
    const view = camera as THREE.PerspectiveCamera;
    const s = useMemo(() => sceneFor(story, scene, gl, view, width, height), [story, scene, gl, view, width, height]);
    const cueRoot = useMemo(() => new THREE.Group(), [shot]);
    const effects = useMemo(() => (shot.visuals ?? []).map((cue) => makeCue(cue, cueRoot)), [shot, cueRoot]);
    useEffect(() => () => effects.forEach((effect) => effect.dispose()), [effects]);
    useEffect(() => () => {s.post.dispose(); s.reflection.dispose();}, [s]);
    const progress = local / (length - 1), time = local / FPS;
    for (const [id, actor] of Object.entries(s.cast)) {
      const track = shot.actors[id];
      actor.root.visible = Boolean(track);
      if (!track) continue;
      move(actor, track, progress);
      poseActor(actor, track, time);
    }
    for (const [id, track] of Object.entries(shot.actors)) {
      const actor = s.cast[id];
      if (actor.kind !== "human") continue;
      const target = track.lookAt ? s.cast[track.lookAt] : undefined;
      const diff = target?.root.position.clone().sub(actor.root.position);
      const yaw = diff ? Math.atan2(diff.x, diff.z) - actor.root.rotation.y : 0;
      actor.rig.head.rotation.y = THREE.MathUtils.clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -.63, .63);
    }
    for (const effect of effects) effect.update(time, s.cast);
    const settings = aim(view, shot, s.cast, progress);
    const center = shot.camera.subject ? s.cast[shot.camera.subject].root.position : new THREE.Vector3(0, 0, -8);
    const ranked = [...s.lampPositions].sort((a, b) => a.distanceToSquared(center) - b.distanceToSquared(center));
    s.lamps.forEach((lamp, i) => {
      lamp.position.copy(ranked[i]);
      lamp.intensity = (i === 0 ? 85 : 64) * (1 + Math.sin(frame * .21 + i) * .035);
    });
    s.key.position.copy(view.position).add(new THREE.Vector3(-.7, 2, -.2));
    s.key.target.position.copy(center).add(new THREE.Vector3(0, 2.5, 0));
    const activeTrail = (shot.visuals ?? []).some((cue) => cue.type === "footprints" && time >= cue.at);
    s.cyan.position.set(center.x + .8, .65, center.z - 1.7);
    s.cyan.intensity = activeTrail ? 14 : 7;
    s.dust.position.y = Math.sin(frame * .008) * .4;
    s.puddles.uniforms.time.value = frame / FPS;
    useFrame(() => s.post.render(frame, settings.focus, settings.aperture), 1);
    return <><primitive object={s.root} dispose={null} /><primitive object={cueRoot} dispose={null} /></>;
  };

export const NightStory: React.FC<Props> = ({story, words = [], profile}) => {
  const frame = useCurrentFrame();
  let beginning = 0;
  const shot = story.shots.find((part) => {
    if (frame < beginning + Math.round(part.seconds * FPS)) return true;
    beginning += Math.round(part.seconds * FPS);
    return false;
  });
  if (!shot) throw new Error(`Missing night shot at frame ${frame}`);
  const length = Math.round(shot.seconds * FPS);
  const now = frame / FPS;
  const timed = words.find((word) => word.start <= now && word.end > now);
  const dpr = profile === "scale-matched" && typeof window !== "undefined" ? window.devicePixelRatio : undefined;
  const {width, height} = useVideoConfig();
  const strength = timed ? smooth((now - timed.start) / .065) : 1;
  const caption = timed?.text || (!words.length ? shot.dialogue.text : "");
  return (
    <AbsoluteFill style={{background: "#10182d"}}>
      <ThreeCanvas width={width} height={height} dpr={dpr} gl={{preserveDrawingBuffer: true, antialias: true}}
        shadows camera={{fov: 43, near: .18, far: 88}}>
        <Stage story={story} shot={shot} frame={frame} local={frame - beginning} length={length} />
      </ThreeCanvas>
      {caption && <div style={{position: "absolute", bottom: 285, left: 135, right: 135, textAlign: "center",
        fontFamily: "DejaVu Sans, Arial, sans-serif", fontWeight: 900, fontSize: 89, color: "#ffe23e",
        WebkitTextStroke: "13px #0a090e", paintOrder: "stroke fill", textShadow: "0 8px 18px #0b0914",
        transform: `scale(${.93 + .10 * strength})`}}>{caption}</div>}
    </AbsoluteFill>
  );
};
