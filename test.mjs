import assert from "node:assert/strict";
import {
  breathGate,
  chargeMeter,
  full,
  launchInterval,
  particleBudget,
} from "./src/rules.js";
import { shell, names, traceJeep } from "./src/fire.js";
import { readFile } from "node:fs/promises";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
const glb = await readFile(new URL("./public/plaza.glb", import.meta.url));
const { scene } = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(
    glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength),
    "",
  );
for (const part of scene.children) {
  const color = part.geometry.getAttribute("color");
  assert(
    color && color.getY(0) < 0.999,
    part.name + " needs its baked vertex colors",
  );
}
traceJeep(scene);
let varied = 0,
  repeated = 0;
for (let i = 0; i < 8; i++) {
  varied = chargeMeter(varied, (i - 1) % 7, i % 7);
  repeated = chargeMeter(repeated, i ? 0 : -1, 0);
}
assert.equal(varied, full);
assert(repeated < full);
assert.equal(chargeMeter(full, 1, 2), full);
assert(launchInterval > 0.5);
assert.equal(names.length, 8);
for (let quality = 0; quality < 3; quality++) {
  for (let k = -2; k < names.length; k++) {
    const n = Math.floor(particleBudget(quality) / 7);
    const obj = shell(k, n, 16);
    for (const attr of Object.values(obj.geometry.attributes)) {
      assert.equal(attr.count, n);
      assert(attr.array.every(Number.isFinite));
    }
  }
}

// The cinematic binds these joints and the luminous eyes by name.
const dragonBytes = await readFile(
  new URL("./public/dragon.glb", import.meta.url),
);
const { scene: dragon } = await new GLTFLoader()
  .setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(
    dragonBytes.buffer.slice(
      dragonBytes.byteOffset,
      dragonBytes.byteOffset + dragonBytes.byteLength,
    ),
    "",
  );
for (const joint of [
  "Skull",
  "Jaw",
  "Frill",
  "Beard",
  "Silk",
  ...Array.from({ length: 22 }, (_, i) => "Vertebra" + i),
])
  assert(dragon.getObjectByName(joint)?.isBone, joint);
const finishes = new Set();
dragon.traverse((mesh) => {
  if (!mesh.isSkinnedMesh) return;
  assert(mesh.geometry.hasAttribute("color"));
  finishes.add(mesh.material.name);
});
for (const name of ["Iris", "Mane", "Gilt", "Scales"])
  assert(finishes.has(name), name);

const detect = breathGate();
function samples(volume, n) {
  return Array.from({ length: n }, () => detect(volume, 0.02)).filter(Boolean)
    .length;
}
assert.equal(samples(0.001, 30), 0);
assert.equal(samples(0.15, 2), 0);
assert.equal(samples(0.001, 25), 0);
assert.equal(samples(0.11, 100), 1);
assert.equal(samples(0.001, 25), 0);
assert.equal(samples(0.11, 14), 1);
const kit = await readFile(new URL("./public/rocket.glb", import.meta.url));
const { scene: launcher } = await new GLTFLoader().parseAsync(
  kit.buffer.slice(kit.byteOffset, kit.byteOffset + kit.byteLength),
  "",
);
assert(launcher.getObjectByName("Socket"));
assert(launcher.getObjectByName("Rocket").getObjectByProperty("isMesh", true));
