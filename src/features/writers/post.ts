// Full-screen pass: depth-of-field blur (golden-angle spiral), a background sunshine shaft with haze
// and dust, vignette and grain. The scene renders into `rt` (with a depth texture) first.
import * as THREE from "three";

export const FOG = [12, 46]; // scene fog near / far, shared with the glow below
const vertexShader = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";
const fragmentShader = /* glsl */ `
  #include <packing>
  varying vec2 vUv;
  uniform sampler2D tColor, tDepth;
  uniform vec2 uRes; uniform float uNear, uFar, uFocus, uK, uMaxR, uTime;
  float dist(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, uNear, uFar); }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  // Blur grows with 1/distance, like a lens: far pages soften a little, near ones a lot.
  float coc(float d){ return clamp(max(0., abs(1. / d - 1. / uFocus) - 0.05) * uK, 0., uMaxR) * uRes.x / 1000.; }
  void main(){
    float d = dist(vUv), r = coc(d);
    vec3 col = texture2D(tColor, vUv).rgb; float wsum = 1.;
    for (int i = 1; i < SAMPLES; i++) {
      float fi = float(i), a = fi * 2.399963, rr = sqrt(fi / float(SAMPLES));
      vec2 uv = vUv + vec2(cos(a), sin(a)) * rr * r / uRes;
      float sd = dist(uv), sr = coc(sd);
      float w = sr >= rr * r * 0.9 ? 1. : 0.; // only blurry neighbours spread: the sharp book keeps clean edges
      col += texture2D(tColor, uv).rgb * w; wsum += w;
    }
    col /= wsum;
    // Glow fades in with the scene fog, so a fogged book matches the wall instead of a dark silhouette.
    float open = mix(0.3, 1., clamp((d - FOG_NEAR) / (FOG_FAR - FOG_NEAR), 0., 1.));
    vec2 p = vUv - 0.5;
    float sway = sin(uTime * 0.1) * 0.02;
    // Soft columns of light from above, brightest upper-left of centre, fading to the floor.
    float beam = exp(-pow((p.x + 0.12 + sway) / 0.2, 2.)) + 0.5 * exp(-pow((p.x - 0.18 + sway) / 0.12, 2.));
    beam *= smoothstep(-0.6, 0.5, p.y);
    col += vec3(1., .93, .84) * (beam * 0.018 + 0.006 * smoothstep(0.8, 0., length(p))) * open;
    col *= 1. - 0.25 * smoothstep(0.5, 1., length(p) * 1.4); // light vignette
    gl_FragColor = vec4(col, 1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb += (hash(vUv * uRes + uTime) - 0.5) * 0.012; // faint grain, after sRGB so the darks stay clean
  }`;

export function makePost(camera: THREE.PerspectiveCamera, light: boolean) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { samples: light ? 0 : 4 });
  rt.depthTexture = new THREE.DepthTexture(1, 1);
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    defines: { SAMPLES: light ? 12 : 28, FOG_NEAR: FOG[0].toFixed(1), FOG_FAR: FOG[1].toFixed(1) },
    depthTest: false,
    uniforms: {
      tColor: { value: rt.texture },
      tDepth: { value: rt.depthTexture },
      uRes: { value: new THREE.Vector2() },
      uNear: { value: camera.near },
      uFar: { value: camera.far },
      uFocus: { value: 9 },
      uK: { value: 35 },
      uMaxR: { value: 9 },
      uTime: { value: 0 },
    },
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    rt,
    u: material.uniforms,
    resize(w: number, h: number) {
      rt.setSize(w, h);
      material.uniforms.uRes.value.set(w, h);
    },
    /** Builds every shader in the background, for the same targets render() draws to. */
    compile(renderer: THREE.WebGLRenderer, world: THREE.Scene, worldCam: THREE.Camera) {
      renderer.setRenderTarget(rt);
      const first = renderer.compileAsync(world, worldCam);
      renderer.setRenderTarget(null);
      return Promise.all([first, renderer.compileAsync(scene, cam)]);
    },
    render(renderer: THREE.WebGLRenderer, world: THREE.Scene, worldCam: THREE.Camera) {
      renderer.setRenderTarget(rt);
      renderer.render(world, worldCam);
      renderer.setRenderTarget(null);
      renderer.render(scene, cam);
    },
    dispose() {
      rt.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
}
