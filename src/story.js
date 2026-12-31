import * as T from "three";
import { texture } from "./town";
const pi = Math.PI;
export function cracker(scene) {
  const group = new T.Group();
  group.position.set(0, 1.2, 13);
  scene.add(group);
  const label = texture(1024, (g) => {
    g.fillStyle = "#981927";
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 31000; i++) {
      g.fillStyle = Math.random() < 0.5 ? "#3e040827" : "#ffe99619";
      g.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 5);
    }
    g.textAlign = "center";
    g.fillStyle = "#ffdd77";
    for (const y of [40, 65, 168, 853, 950, 974]) g.fillRect(0, y, 1024, 9);
    for (let i = 0; i < 16; i++) {
      g.save();
      g.translate(512, 380);
      g.rotate((i * pi) / 8);
      g.beginPath();
      g.moveTo(-9, 85);
      g.lineTo(0, i % 2 ? 122 : 158);
      g.lineTo(9, 85);
      g.fill();
      g.restore();
    }
    g.beginPath();
    g.arc(512, 380, 66, 0, 7);
    g.fill();
    g.font = "bold 60px Georgia";
    g.fillText("HARING", 512, 641);
    g.font = "bold 40px Georgia";
    g.fillText("DAGUNDONG", 512, 710);
    g.font = "bold 21px system-ui";
    g.fillText("B A G O N G   T A O N", 512, 798);
  });
  function part(geo, mat, y) {
    const m = new T.Mesh(geo, mat);
    m.position.y = y;
    group.add(m);
    return m;
  }
  const relief = texture(512, (g) => {
    g.fillStyle = "#888";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 28000; i++) {
      g.fillStyle = Math.random() < 0.5 ? "#5556" : "#ccc5";
      g.fillRect(
        Math.random() * 512,
        Math.random() * 512,
        Math.random() * 5,
        1,
      );
    }
    g.fillStyle = "white";
    for (const y of [20, 32, 84, 426, 475, 487]) g.fillRect(0, y, 512, 5);
    g.font = "bold 30px Georgia";
    g.textAlign = "center";
    g.fillText("HARING", 256, 320);
  });
  const paper = new T.MeshStandardMaterial({
    map: label,
    bumpMap: relief,
    bumpScale: 0.004,
    roughness: 0.58,
    metalness: 0.12,
  });
  const body = part(new T.CylinderGeometry(0.44, 0.44, 1.6, 96), paper, 0);
  body.rotation.y = pi;
  const brass = new T.MeshStandardMaterial({
    color: 0xf3b347,
    roughness: 0.22,
    metalness: 0.72,
  });
  const cord = new T.MeshStandardMaterial({ color: 0xe3be82, roughness: 0.9 });
  for (const sign of [-1, 1]) {
    part(new T.CylinderGeometry(0.451, 0.451, 0.056, 64), brass, sign * 0.81);
    for (const i of [0, 1, 2]) {
      const ring = part(
        new T.TorusGeometry(0.442, 0.011, 7, 84),
        i === 1 ? cord : brass,
        sign * (0.79 - i * 0.023),
      );
      ring.rotation.x = pi / 2;
    }
    for (const y of [0.54, 0.568]) {
      part(
        new T.TorusGeometry(0.44, 0.006, 6, 84),
        brass,
        y * sign,
      ).rotation.x = pi / 2;
    }
  }
  // A low turned stand grounds the close-up on the plaza.
  const base = new T.MeshStandardMaterial({ color: 0x5d261c, roughness: 0.5 });
  part(new T.CylinderGeometry(0.6, 0.72, 0.35, 56), base, -1.023);
  part(new T.CylinderGeometry(0.67, 0.66, 0.05, 56), brass, -0.859);
  part(new T.CylinderGeometry(0.085, 0.13, 0.07, 32), brass, 0.86);
  const path = new T.QuadraticBezierCurve3(
    new T.Vector3(0, 0.82, 0),
    new T.Vector3(0.19, 1.45, 0),
    new T.Vector3(0.57, 1.1, 0),
  );
  const fuse = part(new T.TubeGeometry(path, 60, 0.026, 7), cord, 0);
  const ember = texture(64, (g) => {
    const soft = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    soft.addColorStop(0, "#fff");
    soft.addColorStop(0.23, "#fff7a7");
    soft.addColorStop(0.52, "#ff712399");
    soft.addColorStop(1, "#ffc45500");
    g.fillStyle = soft;
    g.fillRect(0, 0, 64, 64);
  });
  const sparks = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      color: 0xffdb71,
      size: 0.054,
      map: ember,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  const attr = new T.Float32BufferAttribute(new Float32Array(240 * 3), 3);
  sparks.geometry.setAttribute("position", attr);
  group.add(sparks);
  sparks.frustumCulled = false;
  const light = new T.PointLight(0xff872a, 2, 4);
  group.add(light);
  const flame = new T.Sprite(
    new T.SpriteMaterial({
      map: ember,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  group.add(flame);
  group.visible = false;
  return (t, reduce) => {
    group.visible = t >= 0 && t < 3;
    if (!group.visible) return;
    group.rotation.y = reduce ? 0 : 0.53 * (t / 3 - 0.5);
    const v = 1 - t / 3;
    fuse.geometry.setDrawRange(0, 42 * Math.ceil(v * 60));
    sparks.position.copy(path.getPoint(v));
    light.position.copy(sparks.position);
    flame.position.copy(sparks.position);
    flame.scale.setScalar(0.21 + 0.03 * Math.sin(t * 14));
    light.intensity = 0.52 + 0.09 * Math.sin(17 * t);
    for (let i = 0; i < 240; i++) {
      const f = (t * 3 + i * 0.123) % 1,
        r = f * f * 0.42;
      attr.setXYZ(
        i,
        r * Math.sin(i * 4),
        r * Math.cos(i * 4) + 0.2 * f,
        r * Math.sin(i * 2),
      );
    }
  };
}
export function serpent(scene) {
  const dragon = new T.Group();
  scene.add(dragon);
  const jade = 0x15777f,
    ink = 0x122843,
    gold = 0xffb346;
  const ball = new T.SphereGeometry(1, 16, 12),
    spike = new T.ConeGeometry(1, 1, 8);
  function part(parent, x, y, z, w, h, d, c, cone = false, angle = 0) {
    const m = new T.Mesh(
      cone ? spike : ball,
      new T.MeshStandardMaterial({
        color: c,
        roughness: 0.32,
        metalness: 0.36,
        emissive: c,
        emissiveIntensity: c === 0xffab29 ? 1.4 : c === gold ? 0.45 : 0.13,
        fog: false,
      }),
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.rotation.z = angle;
    parent.add(m);
    return m;
  }
  const segments = [];
  for (let i = 0; i < 38; i++) {
    const g = new T.Group(),
      r = 1 - i / 40;
    dragon.add(g);
    segments.push(g);
    part(g, 0, 0, 0, 3 * r, 4 * r, 3 * r, ink);
    part(g, 0, -0.2, 0.65, 2.8 * r, 3.7 * r, 3 * r, i % 2 ? 0x105065 : jade);
    part(g, 0, -2.65 * r, 2 * r, 1.55 * r, 1.4 * r, 1.5 * r, 0xc77c43);
    part(g, 0, 4 * r, 0, 1.4 * r, 4.5 * r, r, gold, true, 0.63);
  }
  const head = new T.Group();
  dragon.add(head);
  part(head, -4, 0, 0, 5.6, 6, 4, ink);
  for (let i = 0; i < 6; i++)
    part(
      head,
      -7 + i * 0.55,
      1 + i * 0.7,
      1,
      1.25,
      9 - i * 0.5,
      1,
      i % 2 ? jade : gold,
      true,
      1.9 - i * 0.23,
    );
  const jaws = [];
  for (const s of [-1, 1]) {
    const jaw = new T.Group();
    head.add(jaw);
    jaws.push(jaw);
    part(jaw, 5, s * 1.32, 0, 7.6, 1.95, 3, ink);
    part(jaw, 5, s * 1.57, 1, 7.15, 1.46, 2.6, jade);
    part(jaw, 5, s * 0.38, 3, 7, 0.28, 0.64, gold);
    for (let i = 0; i < 6; i++)
      part(
        jaw,
        2 + i * 1.75,
        -s * 0.45,
        2,
        0.52,
        i === 4 ? 2.8 : 1.55,
        0.6,
        0xffebc5,
        true,
        s > 0 ? pi : 0,
      );
  }
  part(head, -1.3, 2, 3, 3.7, 2.8, 2, jade);
  part(head, -0.3, 2, 5, 1.6, 0.86, 0.45, 0xffab29).rotation.z = -0.32;
  part(head, 0.11, 2, 5.5, 0.29, 0.74, 0.22, ink);
  part(head, -1, 3.42, 4, 3.8, 0.36, 0.6, gold).rotation.z = -0.29;
  const goldRidge = new T.MeshStandardMaterial({
    color: 0xffc569,
    emissive: 0x8e4212,
    metalness: 0.61,
    roughness: 0.26,
    fog: false,
  });
  function sweep(parent, points, radius, material) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    const mesh = new T.Mesh(new T.TubeGeometry(path, 26, radius, 7), material);
    parent.add(mesh);
    return mesh;
  }
  for (const s of [-1, 1]) {
    sweep(
      head,
      [
        [-1, 3, 3 * s],
        [-4, 6, 3.5 * s],
        [-9, 7.5, 3 * s],
        [-12, 10, s],
      ],
      0.37,
      goldRidge,
    );
    sweep(
      jaws[1],
      [
        [10, 2.2, s * 2.3],
        [9, 4, s * 3.1],
        [3, 5, s * 4],
        [-6, 7, s * 5],
        [-14, 5.8, s * 3],
        [-18, 8, 2 * s],
      ],
      0.105,
      goldRidge,
    );
    part(jaws[1], 10.9, 2, 1.3 * s, 1.14, 1, 0.93, ink);
    part(jaws[1], 11.3, 2.5, 1.85 * s, 0.45, 0.31, 0.36, gold);
  }
  sweep(
    head,
    [
      [-3, 1.7, 4.2],
      [-4, -2, 4.65],
      [-8, -4, 4.7],
      [-13, -6, 4],
      [-19, -4.6, 3],
    ],
    0.19,
    goldRidge,
  );
  part(head, 0.54, 2.21, 5.52, 0.24, 0.22, 0.15, 0xffffbe);
  dragon.visible = false;
  return (t, escape, camera, center) => {
    dragon.visible = t >= 0 && escape < 2.4;
    if (!dragon.visible) return;
    dragon.position.copy(center);
    dragon.quaternion.copy(camera.quaternion);
    const x =
      -5 -
      78 * Math.max(0, 1 - t / 2) ** 2 -
      80 * Math.max(0, escape - 0.35) ** 2;
    head.position.set(x, 0, 4);
    head.rotation.y = -0.23 + 0.22 * Math.sin(t * 2);
    head.rotation.z = 0.09 * Math.cos(t * 2);
    dragon.scale.setScalar(Math.min(1.42, 0.89 + camera.aspect * 0.36));
    jaws.forEach(
      (j, i) =>
        (j.rotation.z =
          (i ? 1 : -1) *
          0.96 *
          Math.max(0, Math.min(1, (2.65 - t) * 2.1), Math.min(1, escape * 3))),
    );
    segments.forEach((g, i) =>
      g.position.set(
        x - 7 - i * 1.58,
        Math.sin(i * 0.32) * 6 * Math.sin(t * 2 - i * 0.15) - i * 0.68,
        -i * 0.29 + Math.sin(i * 0.32 + t * 1.3) * 4,
      ),
    );
  };
}
