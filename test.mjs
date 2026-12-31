import assert from "node:assert/strict";
import {
  chargeMeter,
  full,
  launchInterval,
  particleBudget,
} from "./src/rules.js";
import { shell, names } from "./src/fire.js";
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
