// The flythrough's WebGL strip: one mesh per page snapshot, bent by the shader in curve.glsl.ts.
// Sizes are read once per flight (setTiles) and held, so a resize mid-flight can't stretch it.
import * as THREE from "three";
import { canvasDpr, lowPower } from "@/lib/device";
import { FRAG, VERT } from "./curve.glsl";
import { SHAPE, cameraAt, flatDistance, fovFor, tmFor } from "./math";

/** A page snapshot on the strip: page `index` covers page px [index*innerHeight, (index+1)*innerHeight). */
export type Tile = { index: number; bitmap: ImageBitmap };

/** What the chrome needs to draw in step with the strip. */
export type View = { w: number; h: number; upx: number; tm: number; camera: THREE.PerspectiveCamera };

const ROWS = 200;

export function createStage(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPower, alpha: true });
  renderer.debug.checkShaderErrors = import.meta.env.DEV; // the check stalls on each shader compile
  renderer.setClearColor(0x000000, 0); // the void is the chrome canvas behind this one
  renderer.setPixelRatio(canvasDpr(2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(51, 1, 0.05, 100);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // Shared by every tile's material.
  const U = {
    uScroll: { value: 0 }, uAnchor: { value: 0 }, uUPX: { value: 1 }, uA: { value: SHAPE.A }, uRAD: { value: SHAPE.RAD },
    uTM: { value: SHAPE.TM }, uMorph: { value: 0 }, uVH: { value: 1 }, uHW: { value: SHAPE.HW },
  };
  const view: View = { w: 1, h: 1, upx: 1, tm: SHAPE.TM, camera };
  let D = 1;
  let meshes: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>[] = [];

  function size() {
    const w = innerWidth, h = innerHeight, aspect = w / h, fov = fovFor(aspect);
    renderer.setSize(w, h, false);
    camera.fov = fov;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    Object.assign(view, { w, h, upx: w / (2 * SHAPE.HW), tm: tmFor(aspect) });
    D = flatDistance(h, view.upx, fov);
    U.uUPX.value = view.upx;
    U.uAnchor.value = 0.75 * SHAPE.A * view.upx;
    U.uVH.value = h / view.upx;
    U.uTM.value = view.tm;
  }

  function tileMesh({ index, bitmap }: Tile) {
    const top = index * view.h, n = (ROWS + 1) * 2;
    const aPy = new Float32Array(n), aU = new Float32Array(n), idx: number[] = [];
    for (let j = 0; j <= ROWS; j++) {
      const py = top + (view.h * j) / ROWS;
      aPy[j * 2] = aPy[j * 2 + 1] = py;
      aU[j * 2 + 1] = 1;
      if (j < ROWS) { const a = j * 2; idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); // placed by the shader
    geo.setAttribute("aPy", new THREE.BufferAttribute(aPy, 1));
    geo.setAttribute("aU", new THREE.BufferAttribute(aU, 1));
    geo.setIndex(idx);
    const tex = new THREE.Texture(bitmap);
    tex.flipY = false; // the bitmap was flipped when it was made
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      side: THREE.DoubleSide,
      uniforms: { ...U, map: { value: tex }, uTileTop: { value: top }, uTileH: { value: view.h } },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false; // positions live in the shader
    return mesh;
  }

  function clear() {
    for (const m of meshes) {
      scene.remove(m);
      m.geometry.dispose();
      (m.material.uniforms.map.value as THREE.Texture).dispose();
      m.material.dispose();
    }
    meshes = [];
  }

  return {
    view,
    /** Replace the strip's pages (and read the viewport size for this flight). Bitmaps stay the caller's. */
    setTiles(tiles: Tile[]) {
      clear();
      if (!tiles.length) return;
      size();
      meshes = tiles.map(tileMesh);
      for (const m of meshes) scene.add(m);
    },
    /** Swap one page's picture (the target, once it has been captured). */
    setBitmap(index: number, bitmap: ImageBitmap) {
      const m = meshes.find((x) => x.material.uniforms.uTileTop.value === index * view.h);
      if (!m) return;
      const old = m.material.uniforms.map.value as THREE.Texture;
      const tex = old.clone();
      tex.image = bitmap;
      tex.needsUpdate = true;
      m.material.uniforms.map.value = tex;
      old.dispose();
    },
    frame(scroll: number, morph: number) {
      U.uScroll.value = scroll;
      U.uMorph.value = morph;
      const c = cameraAt(morph, D);
      camera.position.set(...c.pos);
      camera.lookAt(...c.target);
      camera.updateMatrixWorld();
      renderer.render(scene, camera);
    },
    setLowPower() {
      renderer.setPixelRatio(1);
    },
    textures: () => renderer.info.memory.textures,
    dispose() {
      clear();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

export type Stage = ReturnType<typeof createStage>;
