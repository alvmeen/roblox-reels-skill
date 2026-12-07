import React, {useMemo} from "react";
import * as THREE from "three";
import {useFrame, useThree} from "@react-three/fiber";
import {ThreeCanvas} from "@remotion/three";
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from "remotion";
import {Char} from "../hat/chars";
import {box, canvasTex, smooth, toon} from "../hat/kit";
import {batchSet, makeSet, meshCount} from "./sets";
import {FPS, type EngineProps, type Motion, type Profile, type Story, type Vector} from "./types";

const sampleMotion = (motion: Motion, progress: number): Vector => {
  const delay = motion.delay ?? 0;
  const normalized = THREE.MathUtils.clamp((progress - delay) / (1 - delay), 0, 1);
  const u = motion.ease === "linear" ? normalized : smooth(normalized);
  const target = motion.to ?? motion.from;
  return [
    THREE.MathUtils.lerp(motion.from[0], target[0], u),
    THREE.MathUtils.lerp(motion.from[1], target[1], u),
    THREE.MathUtils.lerp(motion.from[2], target[2], u),
  ];
};

export const duration = (story: {shots: {seconds: number}[]}) => story.shots.reduce((total, shot) => total + Math.round(shot.seconds * FPS), 0);
const selectShot = (story: Story, frame: number) => {
  let start = 0;
  const shot = story.shots.find((item) => {
    const frames = Math.round(item.seconds * FPS);
    if (frame < start + frames) return true;
    start += frames;
    return false;
  });
  if (!shot) throw new Error(`No shot at frame ${frame}`);
  const localFrame = frame - start;
  return {shot, localFrame, progress: localFrame / (Math.round(shot.seconds * FPS) - 1)};
};

const contactMaterial = () => new THREE.MeshBasicMaterial({
  color: "#39303a",
  map: canvasTex(48, 48, (context) => {
    const ramp = context.createRadialGradient(24, 24, 3, 24, 24, 24);
    ramp.addColorStop(0, "rgba(255,255,255,0.47)");
    ramp.addColorStop(0.5, "rgba(255,255,255,0.23)");
    ramp.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = ramp;
    context.fillRect(0, 0, 48, 48);
  }),
  transparent: true,
  depthWrite: false,
});

const createScene = (story: Story, profile: Profile, diagnostics: boolean) => {
  const {root, sun, background} = makeSet(story.environment);
  const sceneMeshes = meshCount(root);
  if (profile === "no-ink") {
    const outlines: THREE.Object3D[] = [];
    root.traverse((object) => {
      if (object instanceof THREE.Mesh && !Array.isArray(object.material) && object.material.side === THREE.BackSide
        && object.material instanceof THREE.MeshBasicMaterial) outlines.push(object);
    });
    outlines.forEach((object) => object.removeFromParent());
  }
  if (profile !== "unbatched") batchSet(root);
  const staticDrawables = meshCount(root);
  const dynamic = profile === "dynamic";
  sun.castShadow = profile !== "no-shadows";
  sun.shadow.autoUpdate = dynamic;
  sun.shadow.needsUpdate = true;

  const material = contactMaterial();
  const shadowGeometry = new THREE.PlaneGeometry(4.6, 3.2);
  const cast = Object.entries(story.characters).map(([id, look]) => {
    const hats = Math.max(0, ...story.shots.map((shot) => shot.actors[id]?.hats ?? 0));
    const actor = new Char(look, hats);
    const shadow = new THREE.Mesh(shadowGeometry, material);
    shadow.rotation.x = -Math.PI / 2;
    shadow.receiveShadow = false;
    root.add(actor.root, shadow);
    if (!dynamic) actor.root.traverse((object) => { object.castShadow = false; });
    // The texture slot stays populated across expressions, so swapping cached maps does not require a different shader.
    actor.setFace("neutral");
    return {id, actor, shadow};
  });
  const props = Object.entries(story.props ?? {}).map(([id, definition]) => {
    const [w, h, d] = definition.size;
    const mesh = box(root, w, h, d, definition.color, 0, 0, 0, definition.outline === false ? false : 0.035);
    mesh.castShadow = dynamic;
    return {id, definition, mesh};
  });
  if (diagnostics) console.info(`scene profile=${profile} staticMeshes=${sceneMeshes} activeStaticMeshes=${staticDrawables} actors=${cast.length} props=${props.length}`);
  return {root, background, cast, props, dynamic};
};

const Inner: React.FC<Required<EngineProps>> = ({story, profile, diagnostics}) => {
  const frame = useCurrentFrame();
  const {camera, scene, gl} = useThree();
  const world = useMemo(() => {
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    const state = createScene(story, profile, diagnostics);
    scene.fog = new THREE.Fog(state.background, 70, 320);
    return state;
  }, [gl, scene, story, profile, diagnostics]);
  const {shot, localFrame, progress} = selectShot(story, frame);

  useFrame(() => {
    if (diagnostics && gl.info.render.frame > 0) {
      console.info(`renderer frame=${frame} calls=${gl.info.render.calls} triangles=${gl.info.render.triangles} textures=${gl.info.memory.textures} geometries=${gl.info.memory.geometries} buffer=${gl.domElement.width}x${gl.domElement.height}`);
    }
  });

  const view = camera as THREE.PerspectiveCamera;
  view.position.set(...sampleMotion(shot.camera, progress));
  view.fov = shot.camera.fov;
  view.lookAt(...sampleMotion({from: shot.camera.target, to: shot.camera.targetTo, ease: shot.camera.ease}, progress));
  view.updateProjectionMatrix();

  world.cast.forEach(({id, actor, shadow}, index) => {
    const pose = shot.actors[id];
    actor.root.visible = Boolean(pose);
    shadow.visible = Boolean(pose) && !world.dynamic;
    if (!pose) return;
    const [x, y, z] = sampleMotion(pose, progress);
    actor.root.position.set(x, y, z);
    actor.root.rotation.y = pose.yaw;
    const moving = pose.action === "walk" || pose.action === "run" || pose.action === "climb";
    const lifting = pose.action === "reach" || pose.action === "point";
    const cheer = pose.action === "cheer";
    const cycle = Math.sin(localFrame * (pose.action === "walk" ? 0.23 : 0.34));
    const bob = moving ? (pose.action === "climb" ? 0.45 : 0.20) * Math.abs(cycle) : 0.035 * Math.sin(frame * 0.10 + index);
    actor.hips.position.y = bob;
    actor.armL.rotation.set(moving ? 0.65 * cycle : 0, 0, cheer ? -2.1 + 0.18 * cycle : -0.12);
    actor.armR.rotation.set(moving ? -0.65 * cycle : lifting ? -1.6 : 0, 0, cheer ? 2.1 - 0.18 * cycle : 0.12);
    actor.legL.rotation.x = moving ? -0.8 * cycle : 0;
    actor.legR.rotation.x = moving ? 0.8 * cycle : 0;
    actor.head.rotation.x = lifting ? -0.12 : 0.04 * Math.sin(frame * 0.08);
    const talking = shot.dialogue.speaker === id && localFrame > 10 && Math.floor(localFrame / 4) % 2 === 0;
    actor.setFace(pose.expression, talking, (frame + index * 23) % 92 < 3);
    actor.setHat(pose.hats);
    shadow.position.set(x, 0.012, z);
  });

  world.props.forEach(({id, definition, mesh}) => {
    const pose = shot.props?.[id];
    mesh.visible = Boolean(pose) && progress >= (pose?.delay ?? 0) && progress < (pose?.until ?? 2);
    if (!mesh.visible || !pose) return;
    mesh.position.set(...sampleMotion(pose, progress));
    mesh.position.y += (pose.bob ?? 0) * Math.sin(frame * 0.18);
    const [x, y, z] = pose.spin ?? [0, 0, 0];
    mesh.rotation.set(frame * x, frame * y, frame * z);
    const growth = smooth((progress - (pose.delay ?? 0)) / Math.min(0.28, 1 - (pose.delay ?? 0)));
    mesh.scale.y = THREE.MathUtils.lerp(pose.scaleFrom ?? 1, 1, growth);
    const glow = pose.flicker && frame % 12 >= 8 ? 0 : pose.emissive ?? 0;
    mesh.material = toon(definition.color, glow);
  });

  return <primitive object={world.root} dispose={null} />;
};

export const StoryScene: React.FC<EngineProps> = ({story, profile = "optimized", diagnostics = false}) => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const {shot, localFrame} = selectShot(story, frame);
  const dpr = profile === "scale-matched" && typeof window !== "undefined" ? window.devicePixelRatio : undefined;
  return (
    <AbsoluteFill style={{background: story.environment === "classroom" ? "#bddbd5" : "#b8d0ec", fontFamily: "DejaVu Sans, sans-serif"}}>
      <ThreeCanvas width={width} height={height} dpr={dpr} shadows={profile !== "no-shadows"}
        gl={{antialias: profile === "msaa" || profile === "dynamic", preserveDrawingBuffer: true}}
        camera={{fov: 48, near: 0.2, far: 1500}}>
        <Inner story={story} profile={profile} diagnostics={diagnostics} />
      </ThreeCanvas>
      {frame < 65 && (
        <div style={{position: "absolute", inset: "150px 110px auto", textAlign: "center", fontWeight: 800,
          fontSize: 76, color: "#ffdf79", textShadow: "0 6px 14px #201827"}}>
          {story.title}
        </div>
      )}
      <div style={{position: "absolute", inset: "auto 145px 300px", textAlign: "center", fontWeight: 700,
        fontSize: 55, color: "#fff7e2", textShadow: "0 3px 7px #120d18", opacity: smooth(localFrame / 7)}}>
        <span style={{backgroundColor: "#241b2a", padding: "4px 16px", boxDecorationBreak: "clone",
          WebkitBoxDecorationBreak: "clone", borderRadius: 12, lineHeight: 1.4}}>
          {shot.dialogue.text}
        </span>
      </div>
    </AbsoluteFill>
  );
};
