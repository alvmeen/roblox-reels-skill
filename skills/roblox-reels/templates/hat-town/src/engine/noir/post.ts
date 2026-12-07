import * as THREE from "three";
import {EffectComposer} from "three/addons/postprocessing/EffectComposer.js";
import {RenderPass} from "three/addons/postprocessing/RenderPass.js";
import {UnrealBloomPass} from "three/addons/postprocessing/UnrealBloomPass.js";
import {ShaderPass} from "three/addons/postprocessing/ShaderPass.js";
import {OutputPass} from "three/addons/postprocessing/OutputPass.js";
import {FXAAShader} from "three/addons/shaders/FXAAShader.js";

const focalGrade = {
  uniforms: {
    tDiffuse: {value: null}, tDepth: {value: null}, texel: {value: new THREE.Vector2()},
    focus: {value: 8}, aperture: {value: .12}, occlusion: {value: .22}, frame: {value: 0},
    nearPlane: {value: .18}, farPlane: {value: 88},
  },
  vertexShader: `
    varying vec2 coords;
    void main() { coords = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: `
    #include <packing>
    varying vec2 coords;
    uniform sampler2D tDiffuse;
    uniform sampler2D tDepth;
    uniform vec2 texel;
    uniform float focus, aperture, occlusion, frame, nearPlane, farPlane;

    float distanceFromCamera(vec2 uv) {
      return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, nearPlane, farPlane);
    }
    vec2 spoke(int index) {
      float angle = float(index) * .78539816;
      return vec2(cos(angle), sin(angle));
    }
    void main() {
      float depth = distanceFromCamera(coords);
      vec3 center = texture2D(tDiffuse, coords).rgb;
      // Distance-sensitive circle of confusion. Foreground occluders have their own depth test.
      float blur = min(9.0, abs(depth - focus) / max(depth, 1.0) * aperture * 29.0);
      vec3 color = center * 2.0;
      float total = 2.0;
      float blocked = 0.0;
      for (int i = 0; i < 8; i++) {
        vec2 direction = spoke(i);
        vec2 tap = coords + direction * texel * blur;
        float sampleDepth = distanceFromCamera(tap);
        float weight = smoothstep(-.44, .14, sampleDepth - depth);
        color += texture2D(tDiffuse, tap).rgb * weight;
        total += weight;
        float nearDepth = distanceFromCamera(coords + texel * direction * 4.75);
        float difference = depth - nearDepth;
        blocked += smoothstep(.045, .26, difference) * (1.0 - smoothstep(.50, 1.55, difference));
      }
      color /= total;
      color *= 1.0 - occlusion * blocked * .125;
      float energy = dot(color, vec3(.2126, .7152, .0722));
      color = mix(color * vec3(.78, 1.02, 1.14), color * vec3(1.07, 1.01, .94), smoothstep(.04, .68, energy));
      vec2 q = (coords - .5) * vec2(1.13, .88);
      color *= 1.0 - smoothstep(.29, .68, length(q)) * .38;
      float noise = fract(sin(dot(floor(coords / texel), vec2(13.17, 91.47)) + frame * .128) * 43758.5453);
      color = max(vec3(0.0), color + (noise - .5) * .012);
      gl_FragColor = vec4(color, 1.0);
    }`,
};

class FocalPass extends ShaderPass {
  render(renderer: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget,
    delta: number, mask: boolean) {
    this.uniforms.tDepth.value = read.depthTexture;
    super.render(renderer, write, read, delta, mask);
  }
}

export function postPipeline(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera,
  width: number, height: number, bloom: number, occlusion: number) {
  const target = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType, samples: Math.min(2, gl.capabilities.maxSamples),
    depthTexture: new THREE.DepthTexture(width, height, THREE.UnsignedIntType),
  });
  const composer = new EffectComposer(gl, target);
  composer.setPixelRatio(1);
  const analysis = new FocalPass(focalGrade);
  analysis.uniforms.occlusion.value = occlusion;
  const fxaa = new ShaderPass(FXAAShader);
  const glow = new UnrealBloomPass(new THREE.Vector2(width, height), bloom, .64, .82);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(analysis);
  composer.addPass(glow);
  composer.addPass(new OutputPass());
  composer.addPass(fxaa);
  let lastWidth = 0, lastHeight = 0;
  const actual = new THREE.Vector2();

  return {
    render(frame: number, focus: number, aperture: number) {
      gl.getDrawingBufferSize(actual);
      if (actual.x !== lastWidth || actual.y !== lastHeight) {
        lastWidth = actual.x; lastHeight = actual.y;
        composer.setSize(actual.x, actual.y);
        analysis.uniforms.texel.value.set(1 / actual.x, 1 / actual.y);
        fxaa.uniforms.resolution.value.set(1 / actual.x, 1 / actual.y);
      }
      analysis.uniforms.focus.value = focus;
      analysis.uniforms.aperture.value = aperture;
      analysis.uniforms.frame.value = frame;
      analysis.uniforms.nearPlane.value = camera.near;
      analysis.uniforms.farPlane.value = camera.far;
      composer.render(1 / 30);
    },
    dispose() {
      for (const pass of composer.passes) pass.dispose();
      composer.dispose();
    },
  };
}
