import * as THREE from "three";
import {box, sign, toon} from "../../hat/kit";
import {makeSet} from "../sets";
import type {CinemaShot, Environment} from "./types";

const palettes = {
  day: {sky: "#c5dcea", key: "#fff0dc", fill: "#e6f2ff", intensity: 2.4},
  warm: {sky: "#a6a6b6", key: "#ffd09f", fill: "#d6dafa", intensity: 2.5},
  night: {sky: "#374860", key: "#ffca91", fill: "#9ec5ff", intensity: 1.8},
  golden: {sky: "#e7b993", key: "#ffddb4", fill: "#ffdecb", intensity: 2.65},
};

function room(root: THREE.Group, bedroom: boolean) {
  const wall = bedroom ? "#576e86" : "#759184";
  box(root, 34, .28, 30, "#9d735d", 0, -.15, 0, false);
  for (let x = -15; x <= 15; x += 1.4) box(root, .019, .008, 29, "#745746", x, .001, 0, false);
  box(root, 32, 13, .35, wall, 0, 6.5, -10, false);
  box(root, .36, 13, 26, "#846b61", -12, 6.5, 2, false);
  box(root, 31, .47, .27, "#344749", 0, .24, -9.75, false);
  box(root, 5.08, 4.62, .18, "#493c3b", 5, 5.8, -9.75);
  box(root, 4.68, 4.18, .18, toon(bedroom ? "#6e8cbf" : "#b4d8df", .33), 5, 5.8, -9.60);
  for (const x of [3.41, 5, 6.59]) box(root, .11, 4.16, .23, "#523e3b", x, 5.8, -9.48, false);
  box(root, 4.72, .10, .22, "#523e3b", 5, 5.53, -9.48, false);
  for (const x of [2.45, 7.55]) {
    box(root, .58, 4.75, .28, bedroom ? "#cb9279" : "#d7bd94", x, 5.67, -9.43);
    for (const dx of [-.21, .21]) box(root, .085, 4.70, .11, "#ae927e", x + dx, 5.67, -9.23, false);
  }
  box(root, 10, .043, 5.0, bedroom ? "#697787" : "#b98268", -1, .023, -3.5, false);
  for (const z of [-5.76, -1.24]) box(root, 10, .046, .11, "#d2aa8b", -1, .023, z, false);
  if (bedroom) {
    box(root, 3.9, .57, 5.3, "#52414a", -6.4, .55, -6);
    box(root, 3.85, .55, 5.05, "#bcb0a0", -6.4, 1.11, -6);
    box(root, 3.87, .26, 3.45, "#557389", -6.4, 1.44, -5.35);
    box(root, 1.99, .37, 1.0, "#dad0bc", -6.4, 1.52, -7.72);
    box(root, 4.0, 2.12, .29, "#5a4852", -6.4, 1.17, -8.70);
  } else {
    box(root, 1.60, .18, 1.42, "#b3825c", -1.8, 1.06, -3.74);
    for (const x of [-2.38, -1.22]) for (const z of [-4.22, -3.26])
      box(root, .16, 1.0, .16, "#644958", x, .49, z, .018);
    box(root, 4.9, .55, 1.98, "#846259", -6.4, .87, -7.9);
    box(root, 4.9, 1.55, .59, "#a78873", -6.4, 1.48, -8.65);
    for (const x of [-8.6, -4.2]) box(root, .56, .93, 2.03, "#a78873", x, 1.15, -7.86);
    for (const x of [-7.8, -5.7]) box(root, .83, .62, .20, "#c8ad94", x, 1.52, -8.28);
  }
  box(root, 5.3, .22, 2.0, "#b3825c", 0, 2.29, -5.45);
  for (const x of [-2.35, 2.35]) box(root, .25, 2.22, 1.55, "#57464a", x, 1.11, -5.45);
  for (const [i, color] of ["#9a685c", "#af9a75", "#536b75", "#bc8f58"].entries()) {
    box(root, .35, 1.2 - i * .14, .53, color, -3.7 + i * .42, 4.25 - i * .07, -9.43, .015);
  }
  box(root, 2.76, .14, .75, "#856b5c", -3.27, 3.59, -9.32);
}

function street(root: THREE.Group) {
  box(root, 42, .4, 38, "#646e7b", 0, -.27, 0, false);
  box(root, 37, .24, 13, "#beafa2", 0, -.13, -5.8, false);
  box(root, 38, .28, .22, "#ded0bd", 0, -.025, .8);
  for (const x of [-15, -9, -3, 3, 9, 15]) box(root, 2.6, .006, .15, "#e4cfa5", x, -.055, 4.8, false);
  for (const [i, x] of [-15, -7.5, 0, 7.5, 15].entries()) {
    const h = 9 + (i % 3) * 2.4;
    box(root, 7.2, h, 4, ["#636887", "#778995", "#ad897a", "#817b96", "#718c8a"][i], x, h / 2, -12.5, .035);
    box(root, 7.35, .31, 4.22, "#596070", x, h + .09, -12.5);
    for (const dx of [-2.0, 0, 2.0]) {
      for (let y = 4.5; y < h - .6; y += 2) {
        box(root, 1.34, 1.22, .11, "#444966", x + dx, y, -10.44, false);
        box(root, 1.12, 1.01, .081, toon(y % 4 < 1 ? "#d0e6ef" : "#ffda9f", .33), x + dx, y, -10.38, false);
      }
    }
    box(root, 5.95, 2.64, .13, "#485d73", x, 1.53, -10.43);
    for (const dx of [-2.1, 0, 2.1]) box(root, .075, 2.5, .15, "#d3b59d", x + dx, 1.53, -10.30, false);
  }
  sign(root, "OPEN WORKSHOP", "#543d59", "#ffe2b3", 6.7, 1.16, 0, 3.48, -10.15, 0, 45);
  for (const x of [-8, 0, 8]) {
    box(root, .30, 6.8, .30, "#313347", x, 3.4, -7.9);
    box(root, 1.42, .20, .80, "#313347", x + .46, 6.67, -7.9);
    box(root, .90, .38, .64, toon("#ffce7e", .83), x + .54, 6.38, -7.9);
    const halo = new THREE.PointLight("#ffc078", 15, 7, 2);
    halo.position.set(x + .54, 5.95, -7.9);
    root.add(halo);
  }
  for (const x of [-6.8, 6.8]) {
    box(root, 2.04, .73, 1.25, "#65576b", x, .36, -5.9);
    for (const dx of [-.62, 0, .62]) box(root, .59, .63 + Math.abs(dx), .64, "#72836a", x + dx, .93, -5.9);
  }
}

export function location(environment: Environment, lighting: NonNullable<CinemaShot["lighting"]>) {
  const palette = palettes[lighting];
  const fallback = environment === "classroom" || environment === "town-square" ? makeSet(environment) : undefined;
  const root = fallback?.root ?? new THREE.Group();
  const key = fallback?.sun ?? new THREE.DirectionalLight(palette.key, palette.intensity);
  const oldFill = root.children.find((item) => item instanceof THREE.HemisphereLight);
  oldFill?.removeFromParent();
  key.color.set(palette.key);
  key.intensity = palette.intensity;
  key.position.set(6, 11, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.camera.left = key.shadow.camera.bottom = -14;
  key.shadow.camera.right = key.shadow.camera.top = 14;
  key.shadow.camera.near = .2;
  key.shadow.camera.far = 45;
  key.shadow.bias = -.0005;
  key.shadow.normalBias = .025;
  key.shadow.autoUpdate = false;
  key.shadow.needsUpdate = true;
  const rim = new THREE.DirectionalLight(lighting === "night" ? "#a2cbff" : "#eed3ff", .68);
  rim.position.set(-4, 5, -6);
  root.add(key, key.target, rim, new THREE.HemisphereLight(palette.fill, "#947277", lighting === "night" ? .94 : 1.34));
  if (environment === "house" || environment === "bedroom") room(root, environment === "bedroom");
  if (environment === "modern-street") street(root);
  if (environment === "classroom") {
    for (const x of [-4.65, 4.65]) {
      box(root, .62, .092, .52, "#e7b37b", x, 2.22, -3.2);
      box(root, .59, .075, .49, "#b98575", x, 2.29, -3.2);
    }
  }
  return {root, sky: palette.sky};
}
