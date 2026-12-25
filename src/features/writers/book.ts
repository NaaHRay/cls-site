// One book: back board, right page block, a left block that grows as the book opens, a cover
// hinged at the spine, and four leaves that turn like paper (leaf.ts). Spine at x = 0, pages face +z.
import * as THREE from "three";
import { newLeaf, SEGS, stepLeaf } from "./leaf";
import { LEAVES } from "./timeline";
import { bookPages, coverArt, titlePage, type Project } from "./art";

export const W = 1.75, H = 2.45; // one page
const BLOCK = 0.05; // page block thickness
const STEP = 0.004; // gap between stacked leaves
const COVER_D = 0.04;
const COVER_TOP = BLOCK + STEP * (LEAVES + 1) + COVER_D / 2; // closed: just above the top leaf
const COVER_LOW = -0.032; // open: under the left block, beside the back board
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const mat = (map: THREE.Texture, side: THREE.Side = THREE.FrontSide) => new THREE.MeshStandardMaterial({ map, roughness: 0.9, side });

const ROWS = 6;

/** A page: leaf.ts gives its cross-section; the lower corner runs a little ahead, as if a finger had it. */
function makeLeaf(front: THREE.Texture, back: THREE.Texture, k: number) {
  const geo = new THREE.PlaneGeometry(W, H, SEGS, ROWS);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  back.wrapS = THREE.RepeatWrapping;
  back.repeat.x = -1;
  back.offset.x = 1;
  const group = new THREE.Group();
  const mats = [mat(front), mat(back, THREE.BackSide)];
  for (const m of mats) {
    m.emissive.set("#ffd9a0"); // lamplight coming through the thin sheet while it stands up
    m.emissiveMap = m.map;
    m.emissiveIntensity = 0;
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false; // its shape changes; the first bounds would cull it wrongly
    group.add(mesh);
  }
  const leaf = newLeaf();
  let last = -1, moving = true;
  const set = (f: number, dt: number, lift: number, under?: Float32Array) => {
    group.position.z = BLOCK + STEP * lerp(LEAVES - k, k + 1, f);
    if (f === last && !moving && !lift) return;
    last = f;
    stepLeaf(leaf, f, dt, lift, under);
    moving = leaf.w.some((w) => Math.abs(w) > 1e-3);
    const up = Math.sin((leaf.a[SEGS >> 1])); // 0 lying down, 1 standing
    for (let r = 0; r <= ROWS; r++) {
      const ahead = (r / ROWS - 0.5) * 0.55 * up;
      let x = 0, z = up * 0.05;
      pos.setXYZ(r * (SEGS + 1), x, pos.getY(r * (SEGS + 1)), z);
      for (let i = 0; i < SEGS; i++) {
        const a = Math.min(Math.PI, Math.max(0, leaf.a[i] + (ahead * (i + 1)) / SEGS));
        x += (Math.cos(a) * W) / SEGS;
        z += (Math.sin(a) * W) / SEGS;
        pos.setXYZ(r * (SEGS + 1) + i + 1, x, pos.getY(r * (SEGS + 1) + i + 1), z);
      }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    for (const m of mats) m.emissiveIntensity = 0.16 * up;
  };
  set(0, 0, 0);
  return { group, leaf, set };
}

export function makeBook(p: Project) {
  const root = new THREE.Group();
  const pose = new THREE.Group();
  root.add(pose);
  const cream = new THREE.MeshStandardMaterial({ color: new THREE.Color("#d2c09e"), roughness: 0.95 });
  const coverColour = new THREE.Color(p.cover);
  const inside = new THREE.MeshStandardMaterial({ color: coverColour.clone().multiplyScalar(0.28), roughness: 0.8 });
  const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[]) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  const pages = bookPages(p);

  const board = box(W + 0.06, H + 0.08, 0.05, new THREE.MeshStandardMaterial({ color: coverColour, roughness: 0.7 }));
  board.position.set(W / 2, 0, -0.03);
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z. The right block's top is spread 5's right page.
  const right = box(W, H, BLOCK, [cream, cream, cream, cream, mat(pages[7]), cream]);
  right.position.set(W / 2, 0, BLOCK / 2);
  // Left block: its top is the inside cover (spread 1's left page); the open cover lies beneath it.
  const left = box(W, H, BLOCK, [cream, cream, cream, cream, inside, cream]);
  left.position.x = -W / 2;
  pose.add(board, right, left);

  const cover = new THREE.Group();
  const coverMesh = box(W + 0.06, H + 0.08, COVER_D, [cream, cream, cream, cream, mat(coverArt(p)), inside]);
  coverMesh.position.x = W / 2;
  cover.add(coverMesh);
  pose.add(cover);

  // Leaf k: back = spread k+2's left page; front = title page (k = 0) or spread k+1's right page.
  const leaves = Array.from({ length: LEAVES }, (_, k) => makeLeaf(k === 0 ? titlePage(p) : pages[2 * k - 1], pages[2 * k], k));
  leaves.forEach((l) => pose.add(l.group));

  // A fixed spot on spread 5's right page, where the CTA link sits (pose space).
  const ctaPoint = new THREE.Vector3(W / 2, -H * 0.36, BLOCK + 0.002);

  const lid = new Float32Array(SEGS);
  return {
    root,
    pose,
    ctaPoint,
    /** angle: cover fold 0..1; turns: per-leaf turn 0..1; dt: seconds since the last call (0: no motion, just be
        there); draught 0..1 stirs the free edges of the top pages. Returns how hard the pages push the air
        (signed: + to the left). */
    set(angle: number, turns: number[], dt: number, time: number, draught: number) {
      cover.rotation.y = -angle * Math.PI;
      cover.position.z = lerp(COVER_TOP, COVER_LOW, angle);
      // Only once the cover has nearly landed: its inside face is the same colour, so there is no pop.
      left.visible = angle > 0.97;
      left.position.z = BLOCK / 2;
      lid.fill(angle * Math.PI);
      const turned = turns.filter((f) => f > 0.5).length;
      let push = 0;
      leaves.forEach((l, k) => {
        // only the top page of each pile is free to lift
        const free = angle > 0.97 && (k === turned || k === turned - 1);
        const lift = dt && free ? draught * (0.1 + 0.08 * Math.sin(time * 1.7 + k * 2) + 0.05 * Math.sin(time * 4.3 + k)) : 0;
        l.set(turns[k], dt, lift, k ? leaves[k - 1].leaf.a : lid);
        push += l.leaf.w[SEGS - 4];
      });
      pose.position.x = -(W / 2) * (1 - angle); // a closed book is centred; an open one sits on its spine
      return dt ? push : 0;
    },
  };
}
