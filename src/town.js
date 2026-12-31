import { plaza, pavement } from "./plaza";
import * as T from "three";
const rand = T.MathUtils.seededRandom,
  pi = Math.PI;
export function texture(size, paint) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  paint(c.getContext("2d"), size);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
export async function town(scene) {
  scene.fog = new T.FogExp2(0x343059, 0.0125);
  scene.add(new T.HemisphereLight(0xb2beff, 0xe49665, 1.4));
  const key = new T.DirectionalLight(0xffdcaf, 2.4);
  key.position.set(-8, 8, 8);
  scene.add(key);
  const lights = Array.from({ length: 4 }, () => {
    const l = new T.PointLight(0, 0, 140, 1.45);
    scene.add(l);
    return l;
  });
  const blocks = [[], []],
    wood = 0x542f35,
    dark = 0x231928,
    amber = 0xffb74e;
  function box(x, y, z, w, h, d, color, lit = 0, rx = 0, rz = 0) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz));
    m.scale(new T.Vector3(w, h, d));
    m.setPosition(x, y, z);
    blocks[lit].push([m, color]);
  }
  function wire(a, b, width, col, lit = 0) {
    const p = new T.Vector3(...a),
      q = new T.Vector3(...b),
      v = q.clone().sub(p);
    const m = new T.Matrix4().makeRotationFromQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        v.clone().normalize(),
      ),
    );
    m.scale(new T.Vector3(width, v.length(), width));
    m.setPosition(p.lerp(q, 0.5));
    blocks[lit].push([m, col]);
  }
  const glow = texture(128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grad.addColorStop(0, "#fff");
    grad.addColorStop(0.13, "#ffcc73aa");
    grad.addColorStop(0.5, "#ff902932");
    grad.addColorStop(1, "#ff551100");
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });
  const beams = new T.SpriteMaterial({
    map: glow,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  function flare(x, y, z, r) {
    const o = new T.Sprite(beams);
    o.position.set(x, y, z);
    o.scale.setScalar(r);
    scene.add(o);
  }
  await plaza(scene, flare);
  for (const s of [-1, 1]) {
    box(s * 10.8, 0.065, -26, 9.5, 0.13, 96, 0x55485a);
    for (let i = 0; i < 8; i++) {
      const z = 10.95 - i * 9.78;
      for (let j = 0; j < 10; j++)
        box(s * 6.12, 0.072, z + j * 0.972 - 4.85, 0.22, 0.17, 0.958, 0x746274);
      const pole = s * 6.29;
      box(pole, 1.81, z - 2.65, 0.085, 3.62, 0.085, dark);
      box(pole, 3.54, z - 2.65, 0.33, 0.58, 0.33, amber, 1);
      for (const t of [-1, 1])
        box(pole, 3.54 + 0.32 * t, z - 2.65, 0.44, 0.074, 0.44, dark);
      flare(pole, 3.54, z - 2.42, 2.24);
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          box(
            pole + a * 0.16,
            3.54,
            z - 2.65 + b * 0.16,
            0.039,
            0.61,
            0.039,
            dark,
          );
      box(pole, 0.27, z - 2.65, 0.26, 0.51, 0.26, dark);
      box(pole, 0.63, z - 2.65, 0.17, 0.27, 0.17, dark);
      if (i % 3 === 0) {
        box(s * 5.89, 4, z, 0.16, 8, 0.16, dark);
        box(s * 5.89, 7.8, z, 1.6, 0.12, 0.12, dark);
        for (const u of [-0.5, 0, 0.5]) {
          const v = (j) => [
            s * 5.89 + u,
            7.94 - 1.1 * Math.sin((j * pi) / 10),
            z - j * 2.934,
          ];
          for (let j = 0; j < 10; j++) wire(v(j), v(j + 1), 0.024, 0x100f1c);
        }
      }
    }
  }
  // A canopy of leaves and bougainvillea trails over the near balconies.
  const leaves = [];
  for (const s of [-1, 1]) {
    for (const [z, y] of [
      [s === 1 ? 11.7 : 13.9, 3.44],
      [-3.4, 3.4],
      [-13.1, 2.82],
    ]) {
      const vine = z > 0;
      for (let i = 0; i < (vine ? 8 : 13); i++) {
        const x = s * (vine ? 7.52 : 5.71) + rand() * 0.54 - 0.27,
          zz = z + (rand() - 0.5) * 3.9,
          yy = y + (rand() - 0.48) * (vine ? 0.52 : 1.56);
        if (!vine) wire([x, 0.12, zz], [x, yy, zz], 0.086, wood);
        for (let j = 0; j < 48; j++) {
          const a = rand() * pi * 2,
            r = Math.sqrt(rand()) * (vine ? 0.7 : 1.43);
          const flower = vine && j % 3 === 0;
          const scale =
            (flower ? 0.064 : vine ? 0.117 : 0.26) * (0.67 + rand() * 0.61);
          const m = new T.Matrix4().makeRotationFromEuler(
            new T.Euler(rand() * 2, a, rand() * pi),
          );
          m.scale(new T.Vector3(scale * 1.86, scale * 0.62, scale)).setPosition(
            x + Math.cos(a) * r - s * (flower ? 0.2 : 0),
            yy + (rand() - 0.5) * r * 0.86,
            zz + Math.sin(a) * r,
          );
          leaves.push([
            m,
            flower
              ? rand() > 0.42
                ? 0xe11d59
                : 0xff5884
              : [0x255132, 0x377547, 0x1a372c, 0x536526][j % 4],
          ]);
        }
      }
    }
  }
  const garden = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshLambertMaterial(),
    leaves.length,
  );
  leaves.forEach(([m, c], i) => {
    garden.setMatrixAt(i, m);
    garden.setColorAt(i, new T.Color(c));
  });
  scene.add(garden);
  // Successive mountain silhouettes recede into the mist.
  for (let layer = 0; layer < 3; layer++) {
    const ridge = new T.Shape();
    ridge.moveTo(-255, -30);
    for (let i = -255; i < 256; i++) {
      const x = i + layer * 73;
      ridge.lineTo(
        i,
        9 +
          layer * 13 +
          5 * Math.sin(x * 0.11) +
          6 * Math.sin(x * 0.038) +
          Math.sin(x * 0.47) +
          rand() * 1.2,
      );
    }
    ridge.lineTo(256, -30);
    const m = new T.Mesh(
      new T.ShapeGeometry(ridge),
      new T.MeshBasicMaterial({
        color: [0x11152e, 0x201d40, 0x352b4d][layer],
        fog: false,
      }),
    );
    m.position.z = -101 - 26 * layer;
    scene.add(m);
  }
  for (let i = 0; i < 27; i++) {
    const x = (i - 13) * 0.55,
      y = 5.3 + 0.032 * x * x;
    box(x, y, -9, 0.56, 0.035, 0.04, dark, 0, 0, 0.064 * x);
    box(x, y - 0.13, -9, 0.114, 0.17, 0.114, i % 3 ? 0xffce73 : 0xff6d31, 1);
    if (i % 2) flare(x, y - 0.1, -8.9, 1.1);
  }
  blocks.forEach((list, i) => {
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      i ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial(),
      list.length,
    );
    list.forEach(([matrix, c], j) => {
      mesh.setMatrixAt(j, matrix);
      mesh.setColorAt(j, new T.Color(c));
    });
    scene.add(mesh);
  });
  const moonTint = new T.Color(0xa5d5ff);
  const road = pavement(scene);
  return (shots, time, reduce, quality, eclipse) => {
    key.intensity = 2.4 - 1.56 * eclipse;
    key.color.set(0xffdcaf).lerp(moonTint, eclipse);
    const width = [320, 512, 768][quality];
    road.getRenderTarget().setSize(width, (width * 9) / 16);
    lights.forEach((l) => (l.intensity = 0));
    let j = 0;

    for (const s of shots) {
      if (s.pos || j >= lights.length) continue;
      const t = time - s.start,
        f = (1 - Math.exp(-t * 10)) * Math.exp(-t * 1.8) * (reduce ? 0.19 : 1);
      const l = lights[j++];
      l.position.copy(s.mesh.position);
      l.position.y *= 0.55;
      l.color.set(
        s.mesh.material.uniforms.kind.value === -2 ? 0xff3761 : s.color,
      );
      l.intensity = (2400 + 3600 * eclipse) * f;
    }
  };
}

// Reuse a small cloud bank. Each shell leaves a slowly expanding wisp in the wind.
export function haze(scene) {
  const map = texture(256, (g) => {
    for (let i = 0; i < 260; i++) {
      const a = 6.28 * rand(),
        r = rand() * 86,
        x = 128 + r * Math.cos(a),
        y = 128 + r * Math.sin(a),
        s = 10 + rand() * 30;
      const v = g.createRadialGradient(x, y, 1, x, y, s);
      v.addColorStop(0, "#ffffff2a");
      v.addColorStop(1, "#ffffff00");
      g.fillStyle = v;
      g.fillRect(x - s, y - s, s * 2, s * 2);
    }
  });
  const clouds = Array.from({ length: 10 }, () => {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map,
        fog: false,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    sprite.visible = false;
    scene.add(sprite);
    return { sprite, origin: new T.Vector3(), birth: -20 };
  });
  const mist = Array.from({ length: 6 }, (_, i) => {
    const cloud = new T.Sprite(
      new T.SpriteMaterial({
        map,
        fog: false,
        depthWrite: false,
        color: i % 2 ? 0x495786 : 0x1a2141,
      }),
    );
    cloud.scale.set(59 + 5 * i, 13 + 3 * i, 1);
    scene.add(cloud);
    return cloud;
  });
  let i = 0;
  return {
    emit(position, color, time) {
      const cloud = clouds[i++ % clouds.length];
      cloud.origin.copy(position);
      cloud.birth = time;
      cloud.sprite.material.color.set(color).lerp(new T.Color(0xaaaadc), 0.55);
    },
    update(now, reduce, eclipse, center, t) {
      mist.forEach((cloud, i) => {
        cloud.visible = !reduce && eclipse > 0;
        if (!cloud.visible) return;
        const side = i % 2 ? 1 : -1;
        const part = T.MathUtils.smoothstep(t, 1.3, 4.8);
        cloud.position.copy(center);
        cloud.position.x +=
          side * (i * 5 + part * 27 + 4 * Math.sin(0.26 * t + i));
        cloud.position.y += (i - 2.5) * 3 + 2 * Math.cos(0.42 * t + i);
        cloud.material.opacity =
          (0.69 - 0.33 * part) * Math.min(1, eclipse * 4);
        cloud.material.rotation = 0.08 * side;
      });
      for (const { sprite, origin, birth } of clouds) {
        const t = now - birth;
        sprite.visible = t < 8 && !reduce;
        if (!sprite.visible) continue;
        sprite.position.copy(origin);
        sprite.position.x += t * 1.5;
        sprite.position.y += t * 0.68;
        sprite.scale.set(9 + 6 * t, 8 + 3 * t, 1);
        sprite.material.rotation = 0.3 * t;
        sprite.material.opacity = 0.24 * (1 - Math.exp(-t * 2)) * (1 - t / 8);
      }
    },
  };
}
