import React, {useMemo} from "react";
import * as THREE from "three";
import {useThree} from "@react-three/fiber";
import {ThreeCanvas} from "@remotion/three";
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from "remotion";
import {box, canvasTex, smooth, toon} from "../../hat/kit";
import {FPS, type Motion, type Profile, type Vector} from "../types";
import {location} from "./locations";
import {animate} from "./motion";
import {Rig} from "./rig";
import type {Camera, CinemaShot, CinemaStory, Environment, Word} from "./types";

type SceneProps = {story: CinemaStory; profile?: Profile; words?: Word[]};
type StageProps = {
  story: CinemaStory; shot: CinemaShot; environment: Environment; local: number;
  progress: number; speaking: boolean;
};

const settle = (motion: Motion, progress: number): Vector => {
  const delay = motion.delay ?? 0;
  const t = Math.min(1, Math.max(0, (progress - delay) / (1 - delay)));
  const u = motion.ease === "linear" ? t : smooth(t);
  return motion.from.map((v, i) => THREE.MathUtils.lerp(v, (motion.to ?? motion.from)[i], u)) as Vector;
};

type RigMap = Record<string, Rig>;
const cameraOffsets: Record<Camera["preset"], Vector> = {
  "close-up": [0, .34, 6.1],
  tracking: [2.2, 1.7, 10.0],
  "over-shoulder": [0.75, .45, 3.3],
  wide: [0, 3.0, 13.0],
  "dramatic-zoom": [.7, 1.0, 8.6],
};

function directCamera(view: THREE.PerspectiveCamera, shot: CinemaShot, rigs: RigMap, progress: number) {
  const frame = shot.camera;
  const lead = frame.subject ? rigs[frame.subject] : undefined;
  const target = new THREE.Vector3();
  if (frame.target) target.set(...frame.target);
  else if (lead) target.copy(lead.root.position).add(new THREE.Vector3(0, lead.height * .84, 0));
  else target.set(0, 3.3, -4);
  const anchor = target.clone();
  if (frame.preset === "over-shoulder" && frame.shoulder) {
    const shoulder = rigs[frame.shoulder];
    anchor.copy(shoulder.root.position);
    anchor.y += shoulder.height * .83;
  }
  const offset = frame.offset ?? cameraOffsets[frame.preset];
  const drift = frame.drift ?? (frame.preset === "dramatic-zoom" ? [-.24, -.25, -2.6] : [-.22, -.08, -.32]);
  const move = smooth(progress);
  view.position.copy(anchor).add(new THREE.Vector3(...offset)).addScaledVector(new THREE.Vector3(...drift), move);
  view.fov = (frame.fov ?? (frame.preset === "wide" ? 46 : 45)) - (frame.preset === "dramatic-zoom" ? 8 * move : 0);
  view.up.set(0, 1, 0);
  view.lookAt(target);
  view.updateProjectionMatrix();
}

const contactShadow = () => new THREE.MeshBasicMaterial({
  map: canvasTex(48, 48, (context) => {
    const gradient = context.createRadialGradient(24, 24, 1, 24, 24, 24);
    gradient.addColorStop(0, "rgba(42,34,51,.62)");
    gradient.addColorStop(.52, "rgba(42,34,51,.36)");
    gradient.addColorStop(1, "rgba(42,34,51,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 48, 48);
  }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
});

function makeProp(root: THREE.Group, def: NonNullable<CinemaStory["props"]>[string]) {
  const node = new THREE.Group();
  root.add(node);
  const [w, h, d] = def.size;
  const material = box(node, w, h, d, def.color);
  if (def.style === "lamp") {
    material.scale.set(.82, .71, .82);
    for (const y of [-h * .40, h * .40]) box(node, w, h * .16, d, "#503e51", 0, y);
    for (const x of [-w * .42, w * .42]) {
      for (const z of [-d * .40, d * .40]) box(node, .055, h * .89, .055, "#775263", x, 0, z, false);
    }
    box(node, w * .32, h * .12, d * .40, "#46354d", 0, h * .54);
  } else if (def.style === "shoe") {
    box(node, w * 1.04, h * .23, d * 1.05, "#ddd0be", 0, -.49 * h, 0, .012);
    box(node, w * .60, h * .17, d * .13, "#d3ba9d", 0, h * .52, d * .18, false);
  } else if (def.style === "cardboard") {
    box(node, w * .18, h * 1.01, d * 1.014, "#dcc29d", 0, .003, 0, false);
  } else if (def.style === "award") {
    box(node, w * 1.12, .14, d, "#48374e", 0, -.56 * h, 0);
  }
  return {node, material, color: def.color, isLamp: def.style === "lamp"};
}

function build(story: CinemaStory, environment: Environment, lighting: NonNullable<CinemaShot["lighting"]>) {
  const {root, sky} = location(environment, lighting);
  const rigs: RigMap = {};
  const shadows: Record<string, THREE.Mesh> = {};
  const shadowMat = contactShadow();
  const shadowGeo = new THREE.PlaneGeometry(3.5, 2.8);
  for (const [id, appearance] of Object.entries(story.characters)) {
    const rig = new Rig(appearance);
    // Reuse scenery shadows and draw soft actor contacts independently of the key's shadow pass.
    rig.root.traverse((node) => { node.castShadow = false; });
    rigs[id] = rig;
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadows[id] = shadow;
    root.add(rig.root, shadow);
  }
  const props = Object.fromEntries(Object.entries(story.props ?? {}).map(([id, data]) => [id, makeProp(root, data)]));
  for (const prop of Object.values(props)) prop.node.traverse((node) => { node.castShadow = false; });
  const practical = new THREE.PointLight("#ffc777", 0, 8, 2);
  root.add(practical);
  return {root, sky, rigs, props, shadows, practical};
}

const Stage: React.FC<StageProps> = ({story, shot, environment, local, progress, speaking}) => {
  const {camera, scene, gl} = useThree();
  const lighting = shot.lighting ?? "day";
  const set = useMemo(() => {
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    const stage = build(story, environment, lighting);
    scene.background = new THREE.Color(stage.sky);
    scene.fog = new THREE.Fog(stage.sky, 14, environment === "modern-street" ? 51 : 48);
    return stage;
  }, [story, environment, lighting, scene, gl]);

  for (const [id, rig] of Object.entries(set.rigs)) {
    const track = shot.actors[id];
    rig.root.visible = Boolean(track);
    const shadow = set.shadows[id];
    shadow.visible = Boolean(track);
    if (!track) continue;
    rig.root.position.set(...settle(track, progress));
    rig.root.rotation.y = track.yaw;
    const activity = animate(rig, track, local / FPS);
    const talking = speaking && shot.dialogue.speaker === id && Math.floor(local / 3) % 3 !== 0;
    rig.setFace(track.expression, talking, activity === "laugh" || (local + id.length * 8) % 101 < 3);
    shadow.position.set(rig.root.position.x, .057, rig.root.position.z);
    shadow.scale.setScalar(Math.max(.58, 1 - Math.max(0, rig.root.position.y) * .28));
  }
  for (const [id, track] of Object.entries(shot.actors)) {
    const rig = set.rigs[id];
    const target = track.lookAt ? set.rigs[track.lookAt] : undefined;
    const difference = target ? target.root.position.clone().sub(rig.root.position) : undefined;
    const yaw = difference ? Math.atan2(difference.x, difference.z) - rig.root.rotation.y : 0;
    rig.head.rotation.y = THREE.MathUtils.clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)), -.56, .56);
  }
  set.practical.intensity = 0;
  Object.entries(set.props).forEach(([id, prop]) => {
    const pose = shot.props?.[id];
    prop.node.visible = Boolean(pose) && progress >= (pose?.delay ?? 0) && progress < (pose?.until ?? 2);
    if (!pose || !prop.node.visible) return;
    if (pose.hold) {
      const heldPosition = (attachment: NonNullable<typeof pose.hold>) => {
        const hand = set.rigs[attachment.actor].hands[attachment.hand === "right" ? 1 : 0];
        return hand.localToWorld(new THREE.Vector3(...(attachment.offset ?? [0, 0, .14])));
      };
      const position = heldPosition(pose.hold);
      let yaw = set.rigs[pose.hold.actor].root.rotation.y;
      if (pose.handoff) {
        const amount = smooth((progress - pose.handoff.at) / pose.handoff.duration);
        position.lerp(heldPosition(pose.handoff), amount);
        position.y += .22 * Math.sin(Math.PI * amount);
        yaw = THREE.MathUtils.lerp(yaw, set.rigs[pose.handoff.actor].root.rotation.y, amount);
      }
      prop.node.position.copy(position);
      prop.node.rotation.set(0, yaw, 0);
    } else {
      prop.node.position.set(...settle(pose, progress));
      prop.node.position.y += (pose.bob ?? 0) * Math.sin(local * .18);
      const [x, y, z] = pose.spin ?? [0, 0, 0];
      prop.node.rotation.set(x * local, y * local, z * local);
    }
    prop.node.scale.y = THREE.MathUtils.lerp(pose.scaleFrom ?? 1, 1, smooth(progress / .25));
    const glow = pose.flicker && local % 12 >= 8 ? 0 : pose.emissive ?? 0;
    prop.material.material = toon(prop.color, glow);
    if (prop.isLamp && glow && !set.practical.intensity) {
      set.practical.intensity = glow * 12;
      set.practical.position.copy(prop.node.position).add(new THREE.Vector3(0, .27, .42));
    }
  });
  directCamera(camera as THREE.PerspectiveCamera, shot, set.rigs, progress);
  return <primitive object={set.root} dispose={null} />;
};

const findShot = (story: CinemaStory, frame: number) => {
  let start = 0;
  for (const shot of story.shots) {
    const length = Math.round(shot.seconds * FPS);
    if (frame < start + length) return {shot, start, length, local: frame - start};
    start += length;
  }
  throw new Error(`No cinematic shot for frame ${frame}`);
};

export const CinematicStory: React.FC<SceneProps> = ({story, profile, words = []}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const {shot, start, length, local} = findShot(story, frame);
  const environment = shot.environment ?? story.environment;
  const now = frame / FPS;
  const shotWords = words.filter((word) => word.start >= start / FPS && word.start < (start + length) / FPS);
  const active = shotWords.findIndex((word) => now >= word.start && now < word.end);
  const mostRecent = shotWords.reduce((last, word, index) => now >= word.start ? index : last, -1);
  const group = Math.floor(Math.max(0, mostRecent) / 3) * 3;
  const visible = mostRecent !== -1 && now < shotWords[Math.min(group + 2, shotWords.length - 1)].end + .25;
  const dpr = profile === "scale-matched" && typeof window !== "undefined" ? window.devicePixelRatio : undefined;
  return (
    <AbsoluteFill style={{background: "#252238", fontFamily: "DejaVu Sans, Arial, sans-serif"}}>
      <ThreeCanvas width={width} height={height} dpr={dpr} shadows gl={{antialias: true, preserveDrawingBuffer: true}}
        camera={{fov: 45, near: .2, far: 125}}>
        <Stage story={story} shot={shot} environment={environment} local={local}
          progress={local / (length - 1)} speaking={active >= 0} />
      </ThreeCanvas>
      <AbsoluteFill style={{pointerEvents: "none",
        background: "radial-gradient(ellipse at 50% 42%, transparent 48%, rgba(26,21,43,.34) 100%), linear-gradient(transparent 63%, rgba(21,17,34,.29) 100%)"}} />
      {frame < 78 && <div style={{position: "absolute", inset: "126px 130px auto",
        color: "#fff1d1", textShadow: "0 3px 13px #272035", fontSize: 60, fontWeight: 800, textAlign: "center",
        opacity: smooth(frame / 6) * smooth((78 - frame) / 12)}}>{story.title}</div>}
      {shot.card && local < 65 && <div style={{position: "absolute", top: 137, left: 100, right: 100,
        textAlign: "center", fontSize: 36, fontWeight: 800, color: "#fce1ae", letterSpacing: 7,
        textShadow: "0 4px 14px #3c2647", opacity: smooth(local / 9) * smooth((65 - local) / 12)}}>{shot.card}</div>}
      {(visible || !shotWords.length) && <div style={{position: "absolute", bottom: 282, left: 92, right: 118,
        textAlign: "center", fontSize: 58, fontWeight: 800, color: "#fff6e5",
        textShadow: "0 4px 3px #251c37, 0 0 10px #251c37"}}>
        {visible ? shotWords.slice(group, group + 3).map((word, index) => {
          const emphasis = active === group + index;
          const pop = emphasis ? Math.sin(Math.PI * smooth((now - word.start) / .17)) * .13 : 0;
          return <React.Fragment key={word.start}><span style={{
            display: "inline-block", color: emphasis ? "#ffda85" : "inherit", transform: `scale(${1 + pop})`,
          }}>{word.text}</span>{" "}</React.Fragment>;
        }) : shot.dialogue.text}
      </div>}
    </AbsoluteFill>
  );
};
