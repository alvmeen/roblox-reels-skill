import * as THREE from "three";
import {Rig} from "../cinema/rig";
import {animate} from "../cinema/motion";
import type {CastPose} from "../cinema/types";
import {smooth} from "../../hat/kit";
import {block, emit, surface} from "./materials";
import type {Creature, Human, NoirPose} from "./types";

export function makeHuman(data: Human) {
  const rig = new Rig(data);
  const face = new THREE.MeshStandardMaterial({map: rig.face.map, roughness: .74});
  const standard = (material: THREE.Material) => {
    if (material === rig.face) return face;
    if (!(material instanceof THREE.MeshToonMaterial)) return material;
    const hex = "#" + material.color.getHexString();
    if ([data.shirt, data.pants, data.accent].includes(hex)) return surface(hex, "cloth", .76, .01, [2, 2]);
    if (hex === data.hair) return surface(hex, "timber", .57, 0, [2, 1]);
    return surface(hex, undefined, .70);
  };
  rig.root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) return;
    node.material = Array.isArray(node.material) ? node.material.map(standard) : standard(node.material);
    node.receiveShadow = true;
  });
  const buckle = surface("#a99879", undefined, .39, .58);
  block(rig.torso, buckle, .14, .16, .07, -.54, .74, .487);
  block(rig.torso, buckle, .14, .16, .07, .54, .74, .487);
  return {kind: "human" as const, root: rig.root, rig, face, height: rig.height};
}

export function makeCreature(data: Creature) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const shell = surface(data.shell, "masonry", .51, .28, [2, 2]);
  const trim = surface(data.trim, "timber", .42, .25);
  const socket = surface("#111520", undefined, .64);
  const glow = emit(data.eyes, 2.8);
  block(body, shell, 2.35, 1.51, 3.38, 0, 1.96, -.47);
  block(body, trim, 1.94, .58, 1.93, 0, 2.72, -.75);
  block(body, shell, 1.82, .57, 1.78, 0, 3.17, .57).rotation.x = -.19;
  block(body, shell, 1.83, 1.12, 1.64, 0, 2.66, 1.08);
  block(body, trim, 1.37, .37, 1.28, 0, 2.00, 1.51).rotation.x = .17;
  for (const side of [-1, 1]) {
    const brow = block(body, trim, .70, .24, .12, side * .48, 2.86, 1.96);
    brow.rotation.z = side * -.19;
    block(body, socket, .61, .43, .12, side * .49, 2.62, 1.934);
    block(body, glow, .34, .117, .09, side * .49, 2.66, 2.015).rotation.z = side * -.18;
    block(body, glow, .11, .075, .075, side * .29, 2.37, 2.008);
    const horn = block(body, trim, .28, .89, .28, side * .76, 3.42, .78);
    horn.rotation.set(-.31, 0, -side * .36);
    for (let i = 0; i < 3; i++) {
      block(body, trim, .24, .69, .58, side * 1.15, 2.24, .44 - i * .62).rotation.x = -.44;
      block(body, glow, .06, .42, .12, side * 1.286, 2.21, .51 - i * .62).rotation.x = -.44;
    }
  }
  for (const z of [-1.43, -.75, -.18]) block(body, trim, .35, .57, .58, 0, 3.04, z).rotation.x = .34;
  const legs = [-1, 1].flatMap((side) => [-1.38, -.28, .83].map((z, index) => {
    const hip = new THREE.Group(); hip.position.set(side * .99, 1.83, z); body.add(hip);
    const upper = block(hip, shell, 1.15, .39, .43, side * .50, -.28);
    upper.rotation.z = side * -.52;
    const knee = new THREE.Group(); knee.position.set(side * .98, -.55, 0); hip.add(knee);
    const lower = block(knee, trim, .34, 1.52, .38, side * .19, -.68);
    lower.rotation.z = side * .23;
    block(knee, shell, .47, .26, .77, side * .34, -1.23, .20);
    block(knee, glow, .07, .11, .43, side * .38, -1.22, .39);
    return {side,index,hip,knee};
  }));
  root.scale.setScalar(data.scale ?? 1);
  return {kind: "creature" as const, root, body, legs, glow, height: 3.7 * (data.scale ?? 1), size: data.scale ?? 1};
}

export type ShowActor = ReturnType<typeof makeHuman> | ReturnType<typeof makeCreature>;

export function poseActor(actor: ShowActor, pose: NoirPose, local: number) {
  if (actor.kind === "human") {
    animate(actor.rig, pose as CastPose, local);
    actor.rig.setFace(pose.expression, false, Math.floor(local * 30) % 107 < 3 && local > .18);
    actor.face.map = actor.rig.face.map;
    return;
  }
  const reveal = pose.reveal ? smooth((local - pose.reveal.start) / (pose.reveal.end - pose.reveal.start)) : 1;
  actor.root.scale.set(actor.size * (.52 + reveal * .48), actor.size * (.16 + .84 * reveal), actor.size * (.56 + .44 * reveal));
  actor.glow.emissiveIntensity = .20 + 2.6 * reveal;
  const walking = pose.action === "prowl";
  const lift = pose.action === "loom" ? smooth(local / 1.2) * .30 : 0;
  const pull = pose.action === "recoil" ? smooth(local / .62) * .42 : 0;
  actor.body.position.y = .046 * Math.sin(local * 4) + lift - pull;
  actor.body.rotation.x = -.17 * lift + pull * .21;
  actor.body.rotation.z = .05 * Math.sin(local * 3);
  for (const {side, index, hip, knee} of actor.legs) {
    const cycle = Math.sin(local * 10 + index * 2.0 + (side > 0 ? Math.PI : 0));
    hip.rotation.set(walking ? .21 * cycle : .04 * Math.sin(local * 4 + index), 0, side * (.20 * pull - .17 * (1 - reveal)));
    knee.rotation.x = walking ? .54 * Math.max(0, cycle) : .11 * pull;
  }
}
