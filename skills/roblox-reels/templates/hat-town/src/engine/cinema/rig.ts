import * as THREE from "three";
import {faceTex, type Expr} from "../../hat/chars";
import {box, toon, geo, ink} from "../../hat/kit";
import type {Wardrobe} from "./types";

const group = (parent: THREE.Group, x: number, y: number, z = 0) => {
  const part = new THREE.Group();
  part.position.set(x, y, z);
  parent.add(part);
  return part;
};

export class Rig {
  root = new THREE.Group();
  torso: THREE.Group;
  head: THREE.Group;
  arms: [THREE.Group, THREE.Group];
  elbows: [THREE.Group, THREE.Group];
  legs: [THREE.Group, THREE.Group];
  knees: [THREE.Group, THREE.Group];
  hands: [THREE.Group, THREE.Group];
  face: THREE.MeshToonMaterial;
  readonly height: number;

  constructor(readonly look: Wardrobe) {
    const {skin, shirt, pants, hair, shoes} = look;
    const accent = look.accent ?? "#e0b063";
    const size = look.proportions ?? {};
    this.height = 4.65 * (size.height ?? 1);
    this.root.scale.set(size.width ?? 1, size.height ?? 1, size.width ?? 1);
    this.torso = group(this.root, 0, 2.05);
    box(this.torso, 1.56, 1.52, .83, shirt, 0, .76, 0, .026);
    box(this.torso, 1.54, .17, .86, accent, 0, .13, 0, .018);
    if (look.clothing === "hoodie") {
      box(this.torso, 1.05, .39, .68, shirt, 0, 1.5, -.21);
      box(this.torso, .68, .29, .07, accent, 0, .46, .44, .018);
      for (const x of [-.21, .21]) box(this.torso, .04, .44, .035, accent, x, 1.17, .43, false);
    } else if (look.clothing === "jacket" || look.clothing === "uniform") {
      box(this.torso, .055, 1.19, .034, accent, 0, .81, .433, false);
      for (const side of [-1, 1]) {
        const lapel = box(this.torso, .16, .4, .045, accent, side * .21, 1.27, .435, false);
        lapel.rotation.z = side * .38;
      }
      box(this.torso, .31, .065, .063, accent, -.47, .88, .437, false);
    }
    if (look.accessories?.includes("backpack")) {
      box(this.torso, 1.03, 1.07, .41, accent, 0, .78, -.57);
      for (const x of [-.55, .55]) box(this.torso, .12, 1.16, .05, accent, x, .81, .438, false);
    }

    this.head = group(this.torso, 0, 1.48);
    this.head.scale.setScalar(size.head ?? 1);
    const faceBase = toon(skin) as THREE.MeshToonMaterial;
    this.face = new THREE.MeshToonMaterial({color: "#fff", gradientMap: faceBase.gradientMap});
    this.setFace("neutral", false, false);
    const head = new THREE.Mesh(geo(1.22, 1.19, 1.12), [faceBase, faceBase, faceBase, faceBase, this.face, faceBase]);
    head.position.y = .64;
    ink(head, 1.22, 1.19, 1.12, .031);
    head.castShadow = true;
    this.head.add(head);
    for (const x of [-.65, .65]) box(this.head, .19, .29, .31, skin, x, .61, 0, .02);
    if (look.hairstyle !== "bald") {
      box(this.head, 1.29, .23, 1.18, hair, 0, 1.22, -.025, .023);
      box(this.head, 1.24, .49, .20, hair, 0, 1.02, -.53, .018);
    }
    if (look.hairstyle === "curls") {
      for (let i = 0; i < 7; i++) {
        const curl = box(this.head, .36, .3 + (i % 3) * .08, .43, hair, ((i % 4) - 1.5) * .31, 1.34, i < 4 ? .39 : -.13, .025);
        curl.rotation.z = (i % 2 ? 1 : -1) * .16;
      }
    }
    if (look.hairstyle === "sweep") {
      const sweep = box(this.head, 1.05, .35, .49, hair, -.10, 1.37, .31);
      sweep.rotation.z = -.15;
    }
    if (look.hairstyle === "braids") {
      for (const side of [-1, 1]) for (let i = 0; i < 5; i++)
        box(this.head, .24, .27, .25, i === 4 ? accent : hair, side * .58, 1.11 - .2 * i, -.30, .018);
    }
    if (look.hairstyle === "bun") box(this.head, .72, .48, .58, hair, 0, 1.40, -.52);
    if (look.accessories?.includes("glasses")) {
      for (const x of [-.23, .23]) {
        for (const y of [.59, .91]) box(this.head, .38, .04, .06, "#271e32", x, y, .59, false);
        for (const offset of [-.19, .19]) box(this.head, .044, .35, .06, "#271e32", x + offset, .75, .59, false);
      }
      box(this.head, .11, .045, .062, "#271e32", 0, .77, .59, false);
    }
    if (look.accessories?.includes("bandage")) box(this.head, .18, .072, .032, "#f3bf93", .43, .44, .571, false).rotation.z = -.24;
    if (look.accessories?.includes("earrings"))
      for (const x of [-.68, .68]) box(this.head, .11, .16, .11, "#f2cc76", x, .43, .08, .015);

    const sides: [-1, 1] = [-1, 1];
    this.arms = sides.map((side) => group(this.torso, side * .99, 1.37)) as typeof this.arms;
    this.elbows = this.arms.map((arm) => {
      box(arm, .49, .65, .55, shirt, 0, -.28);
      return group(arm, 0, -.61);
    }) as typeof this.elbows;
    this.hands = this.elbows.map((elbow) => {
      box(elbow, .40, .55, .47, skin, 0, -.23);
      return group(elbow, 0, -.53, .09);
    }) as typeof this.hands;
    this.legs = sides.map((side) => group(this.root, side * .40, 2.0)) as typeof this.legs;
    this.knees = this.legs.map((leg) => {
      box(leg, .69, .92, .72, pants, 0, -.43);
      const knee = group(leg, 0, -.87);
      box(knee, .62, .78, .67, pants, 0, -.4);
      box(knee, .70, .33, .94, shoes, 0, -.96, .13, .026);
      box(knee, .72, .087, .96, "#dbd4c5", 0, -1.10, .13, .012);
      return knee;
    }) as typeof this.knees;
  }

  setFace(expression: Expr, talking: boolean, blink: boolean) {
    const texture = faceTex(this.look.skin, expression, talking, blink);
    if (!this.face.map) this.face.needsUpdate = true;
    this.face.map = texture;
  }
}
