import * as THREE from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {box, sign} from "../hat/kit";
import {SKY_HOR, World} from "../hat/world";

export const makeSet = (name: "town-square" | "classroom") => {
  if (name === "town-square") {
    const town = new World();
    [...Object.values(town.cast), ...town.extras, ...town.queue].forEach((actor) => actor.root.removeFromParent());
    town.falling.forEach((prop) => prop.removeFromParent());
    town.sun.shadow.mapSize.set(1024, 1024);
    return {root: town.root, sun: town.sun, background: SKY_HOR};
  }

  const root = new THREE.Group();
  const sun = new THREE.DirectionalLight("#fff0d5", 2.2);
  sun.position.set(8, 14, 10);
  sun.castShadow = true;
  const camera = sun.shadow.camera;
  camera.left = camera.bottom = -19;
  camera.right = camera.top = 19;
  camera.far = 55;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.025;
  root.add(sun, sun.target, new THREE.HemisphereLight("#f1f8ff", "#a08c84", 1.35));

  box(root, 36, 0.3, 38, "#ba8b65", 0, -0.16, 0, false);
  for (let x = -16; x <= 16; x += 2) {
    box(root, 0.024, 0.012, 36, "#966646", x, 0.001, 0, false);
  }
  box(root, 36, 13, 0.5, "#b5dbd7", 0, 6.5, -13, false);
  box(root, 0.5, 13, 32, "#ddd8ac", -15, 6.5, 2, false);
  box(root, 0.5, 13, 32, "#e6d9ba", 15, 6.5, 2, false);
  box(root, 35, 0.8, 0.3, "#678e88", 0, 0.4, -12.65);
  box(root, 14, 5.4, 0.32, "#b27853", 0, 6, -12.43);
  sign(root, "SCIENCE LAB", "#224f4c", "#e8f6cd", 13.2, 4.55, 0, 6, -12.2, 0, 58);
  for (const x of [-11.5, 11.5]) {
    box(root, 4.5, 6.5, 0.25, "#f4d8aa", x, 6, -12.55);
    for (const dx of [-1, 1]) {
      for (const y of [4.6, 7.5]) box(root, 1.8, 2.45, 0.04, "#8ecde7", x + dx, y, -12.4, 0.02);
    }
  }
  for (const x of [-8.8, 8.8]) {
    for (const z of [-6.5, -0.5, 5.5]) {
      box(root, 3.5, 0.28, 2, "#cf9b62", x, 2.15, z);
      for (const dx of [-1.4, 1.4]) {
        for (const dz of [-0.73, 0.73]) box(root, 0.25, 2.1, 0.25, "#4e6662", x + dx, 1, z + dz);
      }
      box(root, 1.46, 0.22, 1.3, "#739993", x, 1.17, z + 1.85);
      box(root, 1.46, 1.2, 0.22, "#739993", x, 1.77, z + 2.4);
    }
  }
  box(root, 7.7, 0.34, 2.9, "#d5a06a", 0, 2.7, -7.3);
  for (const x of [-3.35, 3.35]) box(root, 0.33, 2.7, 2.5, "#506c69", x, 1.35, -7.3);
  return {root, sun, background: "#bddbd5"};
};

export function meshCount(group: THREE.Object3D) {
  let count = 0;
  group.traverse((object) => { if (object instanceof THREE.Mesh && object.layers.mask !== 0) count++; });
  return count;
}

// Bake only static, single-material, opaque meshes. Keep sign material groups and other special meshes intact.
// Spatial buckets retain coarse frustum culling instead of submitting the entire town in one draw.
export function batchSet(root: THREE.Group) {
  root.updateMatrixWorld(true);
  const groups = new Map<string, THREE.Mesh[]>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !object.visible || Array.isArray(object.material)) return;
    const material = object.material;
    if (material.transparent || material instanceof THREE.ShaderMaterial) return;
    const position = new THREE.Vector3().setFromMatrixPosition(object.matrixWorld);
    const key = [material.id, object.castShadow, object.receiveShadow, object.geometry.index !== null,
      Object.keys(object.geometry.attributes).sort().join(","), Math.floor((position.x + 16) / 32),
      Math.floor((position.z + 16) / 32)].join("|");
    const meshes = groups.get(key);
    if (meshes) meshes.push(object);
    else groups.set(key, [object]);
  });
  for (const meshes of groups.values()) {
    if (meshes.length < 2) continue;
    const geometries = meshes.map((mesh) => mesh.geometry.clone().applyMatrix4(mesh.matrixWorld));
    const geometry = mergeGeometries(geometries);
    geometries.forEach((item) => item.dispose());
    if (!geometry) continue;
    const first = meshes[0];
    const batch = new THREE.Mesh(geometry, first.material);
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    root.add(batch);
    // A mesh may own an outline. Leave original nodes attached so unmatched children preserve their transforms.
    meshes.forEach((mesh) => { mesh.layers.disableAll(); });
  }
}
