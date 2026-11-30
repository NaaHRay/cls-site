// One book: back board, right page block, a left block that grows as the book opens, a cover
// hinged at the spine, and four leaves that bend as they turn. Spine at x = 0, pages face +z.
import * as THREE from "three";
import { LEAVES } from "./timeline";
import { coverArt, editionLeft, editionRight, titlePage, type Project } from "./art";

export const W = 1.75, H = 2.45; // one page
const BLOCK = 0.05; // page block thickness
const STEP = 0.004; // gap between stacked leaves
const COVER_D = 0.04;
const COVER_TOP = BLOCK + STEP * (LEAVES + 1) + COVER_D / 2; // closed: just above the top leaf
const COVER_LOW = -0.032; // open: under the left block, beside the back board
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const mat = (map: THREE.Texture, side: THREE.Side = THREE.FrontSide) => new THREE.MeshStandardMaterial({ map, roughness: 0.9, side });

/** A leaf bends along x with the closed-form curl; front and back share one geometry. */
function makeLeaf(front: THREE.Texture, back: THREE.Texture, k: number) {
  const geo = new THREE.PlaneGeometry(W, H, 18, 1);
  geo.translate(W / 2, 0, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const s0 = Array.from({ length: pos.count }, (_, i) => pos.getX(i));
  back.wrapS = THREE.RepeatWrapping;
  back.repeat.x = -1;
  back.offset.x = 1;
  const group = new THREE.Group();
  for (const m of [mat(front), mat(back, THREE.BackSide)]) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  let last = -1;
  const set = (f: number) => {
    group.position.z = BLOCK + STEP * lerp(LEAVES - k, k + 1, f);
    if (f === last) return;
    last = f;
    // Keep this sign: the opposite one swings the page into the book and the turn is invisible.
    const th = f * Math.PI, b = -0.5 * Math.sin(Math.PI * f);
    for (let i = 0; i < s0.length; i++) {
      const s = s0[i];
      const x = Math.abs(b) < 1e-4 ? s * Math.cos(th) : (Math.sin(th + b * s) - Math.sin(th)) / b;
      const z = Math.abs(b) < 1e-4 ? s * Math.sin(th) : -(Math.cos(th + b * s) - Math.cos(th)) / b;
      pos.setXYZ(i, x, pos.getY(i), z + Math.sin(Math.PI * f) * 0.07);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
  set(0);
  return { group, set };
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
  const [e1, e2, e3, e4] = p.editions;

  const board = box(W + 0.06, H + 0.08, 0.05, new THREE.MeshStandardMaterial({ color: coverColour, roughness: 0.7 }));
  board.position.set(W / 2, 0, -0.03);
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z. The right block's top is spread 5's right page.
  const right = box(W, H, BLOCK, [cream, cream, cream, cream, mat(editionRight(p, e4, 9)), cream]);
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

  // Leaf k: back = edition k's left page; front = title page (k = 0) or edition k-1's right page.
  const eds = [e1, e2, e3, e4];
  const leaves = Array.from({ length: LEAVES }, (_, k) =>
    makeLeaf(k === 0 ? titlePage(p) : editionRight(p, eds[k - 1], 2 * k + 1), editionLeft(eds[k], 2 * k + 2), k),
  );
  leaves.forEach((l) => pose.add(l.group));

  // A fixed spot on spread 5's right page, where the CTA link sits (pose space).
  const ctaPoint = new THREE.Vector3(W / 2, -H * 0.36, BLOCK + 0.002);

  return {
    root,
    pose,
    ctaPoint,
    /** angle: cover fold 0..1; turns: per-leaf turn 0..1. */
    set(angle: number, turns: number[]) {
      cover.rotation.y = -angle * Math.PI;
      cover.position.z = lerp(COVER_TOP, COVER_LOW, angle);
      // Only once the cover has nearly landed: its inside face is the same colour, so there is no pop.
      left.visible = angle > 0.97;
      left.position.z = BLOCK / 2;
      leaves.forEach((l, k) => l.set(turns[k]));
      pose.position.x = -(W / 2) * (1 - angle); // a closed book is centred; an open one sits on its spine
    },
  };
}
