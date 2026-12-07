import * as THREE from "three";
import {Reflector} from "three/addons/objects/Reflector.js";
import {rng} from "../../hat/kit";
import {batchSet} from "../sets";
import {block, emit, surface} from "./materials";

const timber = () => surface("#4b3030", "timber", .86);
const iron = () => surface("#283240", undefined, .36, .55);

function windowFrame(root: THREE.Group, x: number, y: number, front: number, arch: boolean) {
  const frame = timber(), dark = surface("#443c49", "masonry");
  block(root, dark, 1.45, 1.67, .20, x, y, front);
  block(root, emit("#ffb463", arch ? 2.2 : 1.30), 1.13, 1.35, .10, x, y, front + .14);
  for (const u of [-.60, 0, .60]) block(root, frame, .09, 1.44, .13, x + u, y, front + .23);
  for (const v of [-.72, 0, .72]) block(root, frame, 1.28, .09, .13, x, y + v, front + .23);
  block(root, surface("#7c7062", "masonry"), 1.49, .16, .37, x, y - .79, front + .17);
}

function dwelling(parent: THREE.Group, x: number, z: number, right: boolean, seed: number) {
  const home = new THREE.Group();
  home.position.set(x, 0, z);
  home.rotation.y = right ? -Math.PI / 2 : Math.PI / 2;
  parent.add(home);
  const plaster = surface(["#b39577", "#87959b", "#ac978b"][seed % 3], "plaster", .91, 0, [2, 2]);
  const stone = surface("#575566", "masonry", .83, 0, [2, 2]);
  const wood = timber();
  const roof = surface(["#464862", "#57424d", "#4c4656"][seed % 3], "tile", .48, .05, [2, 2]);
  const height = 6.8 + seed % 3;
  block(home, stone, 6.2, 1.55, 5.0, 0, .775, 0);
  block(home, plaster, 5.95, height - 1.52, 4.85, 0, (height + 1.52) / 2, 0);
  block(home, plaster, 6.45, 2.6, 5.45, 0, 4.95, .07);
  // Two overlapping, textured sloped panels and a ridge cap.
  for (const face of [-1, 1]) {
    const panel = block(home, roof, 6.94, .26, 3.29, 0, height + .72, face * 1.38);
    panel.rotation.x = face * .52;
    block(home, wood, 6.98, .24, .22, 0, height - .08, face * 2.79);
  }
  block(home, roof, 7.04, .28, .38, 0, height + 1.57, 0);
  block(home, stone, .83, 2.1, .88, 1.92, height + 1.13, -.45);
  block(home, stone, 1.07, .20, 1.1, 1.92, height + 2.26, -.45);
  for (const y of [1.59, 3.66, 6.22]) block(home, wood, 6.49, .24, .23, 0, y, 2.80);
  for (const u of [-3.16, 0, 3.16]) block(home, wood, .22, 2.61, .21, u, 4.91, 2.80);
  for (const side of [-1, 1]) {
    const brace = block(home, wood, .16, 2.28, .24, side * 2.43, 4.87, 2.81);
    brace.rotation.z = side * .58;
    windowFrame(home, side * 1.40, 5.0, 2.84, seed % 2 === 0);
  }
  block(home, stone, 1.73, 2.85, .25, -.55, 1.44, 2.47);
  block(home, surface("#79504a", "timber", .65), 1.44, 2.55, .16, -.55, 1.34, 2.66);
  for (const u of [-1.09, -.75, -.41, -.07]) block(home, wood, .036, 2.48, .050, u, 1.34, 2.75);
  block(home, iron(), .15, .16, .105, -.075, 1.24, 2.78);
  for (const y of [.90, 1.91]) block(home, iron(), 1.37, .08, .064, -.55, y, 2.78);
  block(home, stone, 1.90, .18, .55, -.55, .085, 2.83);
  windowFrame(home, 1.85, 2.27, 2.52, false);
}

function lantern(root: THREE.Group, x: number, z: number) {
  const post = iron();
  block(root, post, .22, 5.6, .22, x, 2.8, z);
  block(root, post, .77, .30, .77, x, .15, z);
  block(root, post, .80, .18, .58, x * .94, 5.52, z);
  const lightX = x - Math.sign(x) * .53;
  block(root, emit("#ffc67b", 4.8), .46, .63, .46, lightX, 5.12, z);
  for (const y of [4.78, 5.46]) block(root, post, .64, .12, .64, lightX, y, z);
  for (const u of [-.255, .255]) for (const v of [-.255, .255])
    block(root, post, .053, .65, .053, lightX + u, 5.12, z + v);
  return new THREE.Vector3(lightX, 4.97, z);
}

const rippleShader = {
  uniforms: {tDiffuse: {value: null}, color: {value: new THREE.Color("#566783")}, textureMatrix: {value: new THREE.Matrix4()},
    wetness: {value: .8}, time: {value: 0}},
  vertexShader: `
    uniform mat4 textureMatrix;
    varying vec4 mirrored;
    varying vec2 streetUv;
    void main() {
      streetUv = uv;
      mirrored = textureMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float wetness;
    uniform float time;
    varying vec4 mirrored;
    varying vec2 streetUv;
    void main() {
      vec2 uv = mirrored.xy / mirrored.w;
      vec2 jitter = vec2(sin(streetUv.y * 380.0 + time * 2.0), cos(streetUv.x * 134.0 - time)) * .0017;
      vec3 scene = texture2D(tDiffuse, uv + jitter).rgb * .55;
      scene += texture2D(tDiffuse, uv + jitter + vec2(0.003, 0.001)).rgb * .225;
      scene += texture2D(tDiffuse, uv + jitter - vec2(0.003, 0.001)).rgb * .225;
      float pooled = smoothstep(.15, .74, sin(streetUv.y * 55.0 + 2.0 * sin(streetUv.x * 13.0))
                                  * cos(streetUv.x * 14.0 + streetUv.y * 12.0) * .5 + .51);
      float rim = smoothstep(0.0, .14, streetUv.x) * smoothstep(0.0, .14, 1.0 - streetUv.x);
      gl_FragColor = vec4(scene * vec3(.72,.83,.99), pooled * rim * wetness * .58);
    }`,
};

function shaft(parent: THREE.Group, point: THREE.Vector3, blue = false) {
  const material = new THREE.ShaderMaterial({
    uniforms: {tint: {value: new THREE.Color(blue ? "#9bd9ff" : "#ffae69")}, strength: {value: blue ? .105 : .096}},
    vertexShader: `
      varying vec2 beam;
      varying vec3 beamNormal;
      varying vec3 towardCamera;
      void main() {
        beam = uv;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        beamNormal = normalMatrix * normal;
        towardCamera = -view.xyz;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      uniform vec3 tint;
      uniform float strength;
      varying vec2 beam;
      varying vec3 beamNormal;
      varying vec3 towardCamera;
      void main() {
        float edge = pow(abs(dot(normalize(beamNormal), normalize(towardCamera))), 1.5);
        float envelope = smoothstep(0.03, 0.38, beam.y) * (1.0 - smoothstep(0.7, 1.0, beam.y));
        float scatter = .6 + .4 * sin(beam.x * 3.14159) * sin(beam.x * 3.14159);
        gl_FragColor = vec4(tint, envelope * scatter * strength * edge);
      }
    `,
    side: THREE.FrontSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(blue ? 2.2 : 1.44, blue ? 9 : 4.5, 20, 1, true), material);
  cone.position.copy(point).add(new THREE.Vector3(0, blue ? -4.3 : -2.22, 0));
  if (blue) cone.rotation.z = -.48;
  parent.add(cone);
}

export function buildTown(wetness: number) {
  const root = new THREE.Group();
  const streetMaterial = surface("#636b82", "cobble", .26, .22, [4, 21]);
  block(root, streetMaterial, 12, .25, 66, 0, -.14, -13);
  const sidewalk = surface("#757383", "masonry", .62, 0, [2, 15]);
  for (const side of [-1, 1]) {
    block(root, sidewalk, 1.58, .30, 65, side * 4.98, -.061, -13);
    block(root, surface("#77798b", "masonry", .58), .14, .12, 65, side * 4.18, .081, -13);
    for (let row = 0; row < 7; row++) dwelling(root, side * (7.86 + row * .045), 11 - row * 7.5, side > 0, row + (side > 0 ? 4 : 0));
  }
  // A recessed gate closes the alley, with a narrow slit of moonlight behind it.
  const gate = surface("#59637a", "masonry", .78, 0, [2, 2]);
  block(root, gate, 6.0, 1.72, 1.28, 0, 7.3, -28.5);
  for (const x of [-3.0, 3.0]) block(root, gate, 1.65, 8.05, 2.05, x, 4.025, -28.5);
  for (const x of [-2.0, 2.0]) {
    const lintel = block(root, gate, 2.48, .83, 1.36, x, 5.97, -28.5);
    lintel.rotation.z = Math.sign(x) * .74;
  }
  block(root, surface("#242b46", "plaster"), 13, 10, 1.1, 0, 5, -34);
  const lampPositions = [[-3.88, 7], [3.92, 1], [-3.83, -6], [3.91, -12], [-3.88, -20], [3.91, -26]]
    .map(([x, z]) => lantern(root, x, z));
  const crate = surface("#5e4845", "timber", .78);
  for (const [x, z] of [[5.0, -4], [-5.12, -11], [5.0, -21], [-4.88, 2.5]]) {
    block(root, crate, .89, .91, .86, x, .47, z).rotation.y = .22;
    block(root, crate, .67, .62, .66, x + .24, .32, z - .92).rotation.y = -.31;
  }
  // Preserve sub-mesh shadow and material state while reducing static submissions.
  batchSet(root);
  const reflection = new Reflector(new THREE.PlaneGeometry(8.27, 58), {
    textureWidth: 448, textureHeight: 796, clipBias: .002, multisample: 0, shader: rippleShader,
  });
  reflection.rotation.x = -Math.PI / 2;
  reflection.position.set(0, .007, -12);
  const puddles = reflection.material as THREE.ShaderMaterial;
  puddles.transparent = true;
  puddles.depthWrite = false;
  puddles.uniforms.wetness.value = wetness;
  reflection.renderOrder = 1;
  reflection.visible = wetness > 0;
  root.add(reflection);
  for (const point of lampPositions) shaft(root, point);
  shaft(root, new THREE.Vector3(-1.6, 9.8, -23), true);
  const moon = new THREE.DirectionalLight("#b8d9ff", 2.0);
  moon.position.set(-8, 14, -14);
  moon.target.position.set(0, 0, -9);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1536, 1536);
  moon.shadow.camera.left = moon.shadow.camera.bottom = -14;
  moon.shadow.camera.right = moon.shadow.camera.top = 14;
  moon.shadow.camera.far = 55;
  moon.shadow.normalBias = .025; moon.shadow.bias = -.0002;
  moon.shadow.radius = 3;
  const fill = new THREE.HemisphereLight("#adcaff", "#655263", 1.08);
  const rim = new THREE.DirectionalLight("#79a6f7", .70);
  rim.position.set(6, 6, 15);
  const lamps = [new THREE.PointLight("#ffbc77", 69, 12, 2), new THREE.PointLight("#ffab69", 50, 11, 2)];
  root.add(moon, moon.target, rim, fill, ...lamps);
  const haze = rng(117);
  const positions = new Float32Array(95 * 3);
  for (let j = 0; j < positions.length; j += 3) {
    positions[j] = (haze() - .5) * 11;
    positions[j + 1] = haze() * 6 + .03;
    positions[j + 2] = 9 - haze() * 40;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const dust = new THREE.Points(mistGeo, new THREE.PointsMaterial({color: "#a5c8ee", size: .033,
    transparent: true, opacity: .21, depthWrite: false}));
  root.add(dust);
  return {root, reflection, puddles, lampPositions, lamps, dust};
}
