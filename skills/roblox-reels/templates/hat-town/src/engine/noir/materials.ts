import * as THREE from "three";
import {rng} from "../../hat/kit";

type Pattern = "cobble" | "plaster" | "timber" | "tile" | "cloth" | "masonry";
const maps = new Map<Pattern, {map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture}>();

function textures(pattern: Pattern) {
  const cached = maps.get(pattern);
  if (cached) return cached;
  const size = 256;
  const paint = (height: boolean) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const g = canvas.getContext("2d")!;
    const random = rng(328 + pattern.length);
    const gray = (value: number) => `rgb(${value},${value},${value})`;
    const noise = (strength: number, count = 4500) => {
      for (let i = 0; i < count; i++) {
        g.fillStyle = `rgba(${random() > .5 ? "255,255,255" : "0,0,0"},${random() * strength})`;
        g.fillRect(random() * size, random() * size, 1 + random() * 3, 1 + random() * 3);
      }
    };
    g.fillStyle = gray(height ? 125 : 210);
    g.fillRect(0, 0, size, size);
    if (pattern === "cobble" || pattern === "tile" || pattern === "masonry") {
      const width = pattern === "masonry" ? 64 : pattern === "tile" ? 42.6667 : 51.2;
      const depth = pattern === "tile" ? 32 : pattern === "masonry" ? 42.6667 : 32;
      g.fillStyle = gray(height ? 43 : 73);
      g.fillRect(0, 0, size, size);
      for (let row = -1; row <= Math.ceil(size / depth); row++) {
        for (let column = -1; column <= Math.ceil(size / width); column++) {
          const x = width * (column + (row % 2 ? .5 : 0)) + 2 + random() * 2;
          const y = depth * row + 2 + random() * 2;
          const w = width - 4 - random() * 2;
          const h = depth - 4 - random() * 2;
          const tone = (height ? 165 : 177) + Math.floor(random() * 64);
          const bevel = g.createLinearGradient(x, y, x + w, y + h);
          bevel.addColorStop(0, gray(Math.min(255, tone + 19)));
          bevel.addColorStop(.2, gray(tone));
          bevel.addColorStop(.76, gray(tone));
          bevel.addColorStop(1, gray(Math.max(0, tone - 41)));
          g.fillStyle = bevel;
          g.beginPath();
          g.roundRect(x, y, w, h, pattern === "cobble" ? 7 : 3);
          g.fill();
        }
      }
    }
    if (pattern === "plaster") {
      for (let j = 0; j < 38; j++) {
        const x = random() * size, y = random() * size;
        const radius = 8 + random() * 32;
        const patch = g.createRadialGradient(x, y, 0, x, y, radius);
        patch.addColorStop(0, height ? "rgba(60,60,60,.15)" : "rgba(72,59,41,.19)");
        patch.addColorStop(1, "rgba(55,50,44,0)");
        g.fillStyle = patch;
        g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
    }
    if (pattern === "timber") {
      for (let j = 0; j < 56; j++) {
        const x = random() * size;
        g.strokeStyle = `rgba(31,25,25,${.10 + random() * .30})`;
        g.lineWidth = 1 + random() * 2;
        g.beginPath(); g.moveTo(x, 0);
        g.bezierCurveTo(x + 16, 63, x - 14, 159, x + 5, size); g.stroke();
      }
    }
    if (pattern === "cloth") {
      for (let h = 0; h < size; h += 7) {
        g.fillStyle = "rgba(29,26,36,.12)"; g.fillRect(h, 0, 2, size);
        g.fillStyle = "rgba(255,255,255,.19)"; g.fillRect(0, h, size, 1.5);
      }
    }
    noise(pattern === "cloth" ? .18 : .27);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = height ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  };
  const value = {map: paint(false), bumpMap: paint(true)};
  maps.set(pattern, value);
  return value;
}

const materials = new Map<string, THREE.MeshStandardMaterial>();
export function surface(color: string, pattern?: Pattern, roughness = .72, metalness = 0, repeat: [number, number] = [1, 1]) {
  const key = [color, pattern, roughness, metalness, ...repeat].join("|");
  const cached = materials.get(key);
  if (cached) return cached;
  const mat = new THREE.MeshStandardMaterial({color, roughness, metalness});
  if (pattern) {
    const source = textures(pattern);
    mat.map = source.map.clone(); mat.map.repeat.set(...repeat);
    mat.bumpMap = source.bumpMap.clone(); mat.bumpMap.repeat.set(...repeat);
    mat.bumpScale = pattern === "cobble" ? .105 : pattern === "cloth" ? .026 : .069;
    if (pattern === "cobble" || pattern === "masonry") {
      mat.aoMap = mat.bumpMap;
      mat.aoMapIntensity = .42;
    }
  }
  materials.set(key, mat);
  return mat;
}

export function emit(color: string, intensity: number) {
  return new THREE.MeshStandardMaterial({color, emissive: color, emissiveIntensity: intensity, roughness: .36});
}

const shapes = new Map<string, THREE.BoxGeometry>();
export function block(parent: THREE.Object3D, material: THREE.Material, width: number, height: number, depth: number,
  x = 0, y = 0, z = 0) {
  const key = [width, height, depth].join("|");
  let geo = shapes.get(key);
  if (!geo) {
    geo = new THREE.BoxGeometry(width, height, depth);
    shapes.set(key, geo);
  }
  const box = new THREE.Mesh(geo, material);
  box.position.set(x, y, z);
  box.castShadow = true; box.receiveShadow = true;
  parent.add(box);
  return box;
}
