import * as THREE from "three";
import {rng, smooth} from "../../hat/kit";
import type {ShowActor} from "./actors";
import type {Cue} from "./types";

function luminous(color: string, power: number, opacity = 1) {
  return new THREE.MeshBasicMaterial({color: new THREE.Color(color).multiplyScalar(power), transparent: true,
    opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending});
}

const pointShader = {
  vertexShader: `
    uniform float pointSize;
    varying float fade;
    attribute float phase;
    void main(){
      vec4 view = modelViewMatrix * vec4(position,1.0);
      gl_PointSize = clamp(pointSize / -view.z, 1.0, 18.0);
      fade = .48 + .52 * fract(phase);
      gl_Position = projectionMatrix * view;
    }`,
  fragmentShader: `
    uniform vec3 hue;
    uniform float opacity;
    varying float fade;
    void main(){
      float falloff = 1.0 - smoothstep(0.0,.48,distance(gl_PointCoord,vec2(.5)));
      gl_FragColor = vec4(hue,falloff * fade * opacity);
    }`,
};

export function makeCue(cue: Cue, parent: THREE.Object3D) {
  const root = new THREE.Group(); parent.add(root);
  const tint = cue.color;
  const size = cue.size ?? 1;
  const paint = luminous(tint, 2.05);
  const layers = [] as THREE.Group[];
  const rings: THREE.Mesh[] = [];
  let motes: THREE.Points | undefined;
  let data: Float32Array | undefined;
  let seeds: number[][] = [];
  const noise = rng(1402 + Math.floor(cue.at * 100));
  if (cue.type === "footprints") {
    for (const [i, point] of (cue.positions ?? []).entries()) {
      const footprint = new THREE.Group();
      footprint.position.set(...point);
      footprint.rotation.y = i % 2 ? -.13 : .13;
      const fore = new THREE.Mesh(new THREE.CircleGeometry(.31 * size, 17), luminous(tint, 1.72));
      fore.rotation.x = -Math.PI / 2; fore.position.z = -.20 * size; fore.scale.set(.8, 1.23, 1);
      const heel = new THREE.Mesh(new THREE.CircleGeometry(.18 * size, 14), fore.material);
      heel.rotation.x = -Math.PI / 2; heel.position.z = .29 * size; heel.scale.set(.92, 1.16, 1);
      footprint.add(fore, heel);
      for (let digit = 0; digit < 3; digit++) {
        const toe = new THREE.Mesh(new THREE.CircleGeometry((.071 + digit * .011) * size, 10), fore.material);
        toe.rotation.x = -Math.PI / 2;
        toe.position.set((digit - 1) * .13 * size, .001, (-.51 + digit * .018) * size);
        footprint.add(toe);
      }
      layers.push(footprint); root.add(footprint);
    }
  } else if (cue.type === "cracks") {
    const paths = [
      [[-.76, .72, .9], [-.29, .25, 1.0], [-.50, -.13, 1.02], [-.11, -.57, .93]],
      [[-.29, .25, 1.0], [.17, .29, 1.1], [.47, .58, 1.05], [.86, .47, .98]],
      [[.17, .29, 1.1], [.27, -.09, 1.02], [.75, -.32, .96]],
    ];
    for (const path of paths) {
      for (let i = 1; i < path.length; i++) {
        const a = new THREE.Vector3(...path[i - 1]), b = new THREE.Vector3(...path[i]);
        const grain = new THREE.Mesh(new THREE.CylinderGeometry(.034, .023, a.distanceTo(b), 7), paint);
        grain.position.copy(a).lerp(b, .5);
        grain.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        root.add(grain);
      }
    }
  } else {
    if (cue.type === "energy") {
      const ringGeometry = new THREE.TorusGeometry(size * 1.12, .029, 6, 42);
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(ringGeometry, luminous(tint, 1.15));
        ring.rotation.x = .75 + .42 * i;
        rings.push(ring); root.add(ring);
      }
    }
    const count = cue.count ?? (cue.type === "energy" ? 56 : 105);
    data = new Float32Array(count * 3);
    seeds = Array.from({length: count}, () => [noise() * Math.PI * 2, noise(), noise(), noise()]);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(data, 3));
    geometry.setAttribute("phase", new THREE.Float32BufferAttribute(seeds.map((seed) => seed[1]), 1));
    motes = new THREE.Points(geometry, new THREE.ShaderMaterial({...pointShader,
      uniforms: {hue: {value: new THREE.Color(tint).multiplyScalar(1.45)}, opacity: {value: .9}, pointSize: {value: 33 * size}},
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false}));
    motes.frustumCulled = false;
    root.add(motes);
  }
  const base = new THREE.Vector3(...(cue.position ?? [0, 0, 0]));
  const update = (seconds: number, actors: Record<string, ShowActor>) => {
    const t = seconds - cue.at;
    root.visible = t >= 0 && t < cue.duration;
    if (!root.visible) return;
    const strength = smooth(t / .13) * smooth((cue.duration - t) / .32);
    if (cue.type === "footprints") {
      layers.forEach((layer, index) => {
        const dt = t - index * (cue.interval ?? .22);
        layer.visible = dt >= 0;
        if (layer.visible) {
          const pulse = smooth(dt / .12) * (.72 + .28 * Math.sin(dt * 6.4 + index * .44) ** 2);
          const material = (layer.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
          material.opacity = pulse * strength;
        }
      });
      return;
    }
    root.position.copy(base);
    if (cue.actor) {
      const anchor = actors[cue.actor].root;
      if (cue.type === "cracks") {
        anchor.localToWorld(root.position);
        root.rotation.y = anchor.rotation.y;
        root.scale.copy(anchor.scale);
      } else {
        root.position.add(anchor.position);
      }
    }
    paint.opacity = strength * (.64 + .31 * Math.sin(t * 11) ** 2);
    for (const [i, ring] of rings.entries()) {
      ring.rotation.set(.72 + i * .46, t * (i % 2 ? .87 : -.76) + i, t * .48);
      ring.scale.setScalar((.60 + t * .44) * (1 + i * .18));
      (ring.material as THREE.MeshBasicMaterial).opacity = strength * (.55 - i * .115);
    }
    if (motes && data) {
      seeds.forEach(([angle, radius, phase, pace], i) => {
        const life = (phase + t * (.5 + pace * .5)) % 1;
        const spiral = angle + t * (cue.type === "energy" ? 2.7 : .27);
        const r = (.3 + radius * 1.7 + life * .46) * size;
        data![3 * i] = Math.sin(spiral) * r;
        data![3 * i + 1] = (life * 2.55 + .09 * Math.sin(t * 7 + angle)) * size;
        data![3 * i + 2] = Math.cos(spiral) * r;
      });
      motes.geometry.attributes.position.needsUpdate = true;
      (motes.material as THREE.ShaderMaterial).uniforms.opacity.value = strength;
    }
  };
  return {update, dispose: () => {
    root.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
        object.geometry.dispose();
        (object.material as THREE.Material).dispose();
      }
    });
    root.removeFromParent();
  }};
}
