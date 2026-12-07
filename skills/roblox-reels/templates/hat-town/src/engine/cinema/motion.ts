import * as THREE from "three";
import {smooth} from "../../hat/kit";
import type {Rig} from "./rig";
import type {CastPose, Preset} from "./types";

type Pose = {lift: number; drop: number; tilt: number; nod: number; roll: number;
  shoulders: [number, number]; elbows: [number, number]; spread: [number, number];
  thighs: [number, number]; knees: [number, number]};

function sample(action: Preset, time: number): Pose {
  const sway = Math.sin(time * 3);
  const pose: Pose = {
    lift: .025 * sway, drop: 0, tilt: .025 * sway, nod: .03 * sway, roll: 0,
    shoulders: [0, 0], elbows: [-.12, -.12], spread: [-.12, .12], thighs: [0, 0], knees: [0, 0],
  };
  switch (action) {
    case "walk":
    case "run": {
      const fast = action === "run";
      const step = Math.sin(time * (fast ? 16 : 9));
      const swing = (fast ? .94 : .6) * step;
      return {...pose, lift: (fast ? .19 : .085) * Math.abs(step), tilt: fast ? .23 : .08,
        shoulders: [swing, -swing], elbows: fast ? [-1.19, -1.19] : [-.28, -.28],
        thighs: [-swing, swing], knees: [Math.max(0, step) * .73, Math.max(0, -step) * .73]};
    }
    case "jump": {
      const p = Math.min(1, time / .85);
      const arc = Math.sin(Math.PI * p);
      return {...pose, lift: 1.02 * arc, shoulders: [-1.6 * arc, -1.6 * arc],
        thighs: [-.63 * arc, -.42 * arc], knees: [arc, arc]};
    }
    case "sit": return {...pose, drop: .83, tilt: -.08, thighs: [-1.46, -1.46], knees: [1.41, 1.41], shoulders: [-.31, -.31]};
    case "talk": return {...pose, shoulders: [-.28 + .12 * sway, -.46 - .23 * sway], elbows: [-.52, -.8], nod: .07 * sway};
    case "cry": return {...pose, tilt: .23, nod: .34 + .07 * sway, shoulders: [-.94, -.83], elbows: [-1.32, -1.24], lift: .035 * Math.sin(time * 17)};
    case "laugh": return {...pose, lift: .075 * Math.abs(Math.sin(time * 16)), tilt: .15 + .12 * sway, nod: -.22, shoulders: [-.43, -.43], elbows: [-1.16, -1.07]};
    case "point": return {...pose, shoulders: [-.15, -1.54], elbows: [-.22, -.12]};
    case "wave": return {...pose, shoulders: [0, -1.54], spread: [-.12, 1.24 + .22 * Math.sin(time * 12)], elbows: [-.12, -1.09]};
    case "fall": {
      const u = smooth(time / .7);
      return {...pose, drop: 1.45 * u, tilt: .9 * u, roll: .75 * u,
        shoulders: [-1.24 * u, -1.34 * u], spread: [-.65 * u, .65 * u], knees: [.82 * u, .91 * u]};
    }
    case "celebrate": return {...pose, lift: .14 * Math.abs(Math.sin(time * 8)), nod: -.14,
      spread: [-2.26 - .15 * sway, 2.26 + .15 * sway], elbows: [-.3, -.3]};
    case "idle": return pose;
  }
}

function blend(a: Pose, b: Pose, amount: number): Pose {
  const mix = (x: number, y: number) => THREE.MathUtils.lerp(x, y, amount);
  const pair = (x: [number, number], y: [number, number]): [number, number] => [mix(x[0], y[0]), mix(x[1], y[1])];
  return {
    lift: mix(a.lift, b.lift), drop: mix(a.drop, b.drop), tilt: mix(a.tilt, b.tilt),
    nod: mix(a.nod, b.nod), roll: mix(a.roll, b.roll),
    shoulders: pair(a.shoulders, b.shoulders), elbows: pair(a.elbows, b.elbows),
    spread: pair(a.spread, b.spread), thighs: pair(a.thighs, b.thighs), knees: pair(a.knees, b.knees),
  };
}

function transition(from: (time: number) => Pose, action: Preset, start: number, duration: number) {
  return (time: number) => {
    const elapsed = time - start;
    const current = sample(action, elapsed);
    return duration === 0 || elapsed >= duration ? current : blend(from(time), current, smooth(elapsed / duration));
  };
}

export function animate(rig: Rig, track: CastPose, seconds: number) {
  let current = track.action;
  let evaluate = transition((time) => sample(track.blendFrom ?? track.action, time),
    current, 0, track.blend ?? .24);
  for (const cue of track.actions ?? []) {
    if (seconds < cue.at) break;
    current = cue.action;
    evaluate = transition(evaluate, current, cue.at, cue.blend ?? .24);
  }
  const pose = evaluate(seconds);
  rig.root.position.y += (pose.lift - pose.drop) * rig.root.scale.y;
  rig.torso.rotation.set(pose.tilt, 0, pose.roll);
  rig.head.rotation.x = pose.nod;
  for (const side of [0, 1] as const) {
    rig.arms[side].rotation.set(pose.shoulders[side], 0, pose.spread[side]);
    rig.elbows[side].rotation.x = pose.elbows[side];
    rig.legs[side].rotation.x = pose.thighs[side];
    rig.knees[side].rotation.x = pose.knees[side];
  }
  return current;
}
