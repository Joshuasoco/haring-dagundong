import * as T from "three";

export function serpent(scene) {
  const dragon = new T.Group(),
    head = new T.Group();
  scene.add(dragon);
  dragon.add(head);
  function enamel(color, glow = 0.19, metalness = 0.27) {
    return new T.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: glow,
      metalness,
      roughness: 0.36,
      fog: false,
    });
  }
  const jade = enamel(0x119e97),
    deep = enamel(0x084456),
    ink = enamel(0x100f22),
    gold = enamel(0xffb441, 0.57, 0.48),
    ivory = enamel(0xffedbf, 0.48),
    vermilion = enamel(0xd62c27, 0.37),
    ember = enamel(0xff6727, 0.58),
    eye = enamel(0xffac26, 2.6);
  const sphere = new T.SphereGeometry(1, 20, 14);
  function oval(parent, mat, x, y, z, w, h, d, angle = 0) {
    const mesh = new T.Mesh(sphere, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.rotation.z = angle;
    parent.add(mesh);
  }
  // Each knot carries a radius. Interpolate by curve parameter so the
  // narrow tips stay aligned with the bends, even on asymmetric horns.
  function carve(parent, mat, points, depth = 1) {
    const path = new T.CatmullRomCurve3(
      points.map(([x, y, z]) => new T.Vector3(x, y, z)),
    );
    const steps = (points.length - 1) * 5;
    const geo = new T.TubeGeometry(path, steps, 1, 10);
    const { position, normal } = geo.attributes;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        f = path.getUtoTmapping(u) * (points.length - 1);
      const k = Math.min(points.length - 2, Math.floor(f));
      const r = T.MathUtils.lerp(points[k][3], points[k + 1][3], f - k);
      const p = path.getPointAt(u);
      for (let j = i * 11; j < (i + 1) * 11; j++)
        position.setXYZ(
          j,
          p.x + r * normal.getX(j),
          p.y + r * normal.getY(j),
          p.z + r * depth * normal.getZ(j),
        );
    }
    geo.computeVertexNormals();
    parent.add(new T.Mesh(geo, mat));
  }

  // Overlapping lacquer scales, with a pale segmented underside.
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#063046";
  ctx.fillRect(0, 0, 1024, 512);
  for (let i = 33; i >= 0; i--)
    for (let j = -1; j <= 16; j++) {
      const x = i * 32,
        y = j * 32 + (i % 2) * 16;
      const belly = y > 290 && y < 470;
      const fill = ctx.createLinearGradient(x - 20, y, x + 28, y);
      fill.addColorStop(0, belly ? "#9c491b" : "#052d48");
      fill.addColorStop(1, belly ? "#ffde82" : j % 2 ? "#18c5ad" : "#118d95");
      ctx.fillStyle = fill;
      ctx.strokeStyle = belly ? "#ffe8a5" : "#51dabc";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - 22, y - 16);
      ctx.quadraticCurveTo(x + 16, y - 20, x + 29, y);
      ctx.quadraticCurveTo(x + 16, y + 20, x - 22, y + 16);
      ctx.fill();
      ctx.stroke();
    }
  const scales = new T.CanvasTexture(canvas);
  scales.colorSpace = T.SRGBColorSpace;
  const skin = enamel(0xffffff, 0.28);
  skin.map = skin.emissiveMap = scales;
  const body = new T.Group();
  dragon.add(body);
  carve(body, skin, [
    [-3, 0, 0, 0.2],
    [-7, 0, 0, 4.7],
    [-19, 0, 0, 4.1],
    [-38, 0, 0, 3],
    [-55, 0, 0, 1.8],
    [-72, 0, 0, 0],
  ]);
  for (let i = 0; i < 20; i++) {
    const x = -8 - i * 3.1,
      r = 1 - i / 22;
    carve(
      body,
      i % 3 === 0 ? gold : ember,
      [
        [x, 3 * r, 0, 1.65 * r],
        [x - 1.7 * r, 6 * r, 0, 1.1 * r],
        [x - 5 * r, 8 * r, 0, 0],
      ],
      0.55,
    );
  }
  const rest = body.children.map((m) =>
    m.geometry.attributes.position.array.slice(),
  );

  oval(head, deep, -3.6, 0, 0, 6.3, 5.3, 4.4);
  oval(head, jade, -2, 1, 0, 5.2, 4.4, 4.3);
  const jaws = [new T.Group(), new T.Group()];
  const [lower, upper] = jaws;
  head.add(...jaws);
  carve(
    upper,
    jade,
    [
      [-3, 2, 0, 0.1],
      [0, 2.4, 0, 2.7],
      [5, 1.55, 0, 1.6],
      [9, 2, 0, 2],
      [11, 2.4, 0, 2.2],
      [13, 2.6, 0, 0],
    ],
    1.38,
  );
  carve(
    lower,
    deep,
    [
      [-4, -1, 0, 0],
      [0, -1.5, 0, 2.1],
      [6, -2.1, 0, 1.15],
      [10, -1.7, 0, 1.4],
      [12, -0.8, 0, 0],
    ],
    1.65,
  );
  for (const s of [-1, 1]) {
    const jaw = s > 0 ? upper : lower;
    for (let i = 0; i < 6; i++) {
      const x = 2 + i * 1.58,
        h = i === 5 ? 3.3 : i === 0 ? 2.1 : 1.25;
      carve(jaw, ivory, [
        [x, s * 0.95, 1.55, 0.68],
        [x, s * 0.1, 1.6, 0.48],
        [x - 0.62, -s * h, 1.65, 0],
      ]);
    }
    carve(jaw, gold, [
      [-1, s * 0.48, 3, 0.15],
      [3, s * 0.55, 2.65, 0.38],
      [7, s * 0.68, 2.3, 0.24],
      [11, s * 0.42, 2.4, 0.4],
      [12.4, s * 1.34, 1, 0.02],
    ]);
  }
  // Flame-shaped mane with gilded edges.
  for (let i = 0; i < 10; i++) {
    const a = 1.18 + i * 0.35,
      c = Math.cos(a),
      v = Math.sin(a),
      length = 10 + (i % 3) * 1.8;
    const locks = [
      [-3 + c * 3, v * 3, 1, 0.2],
      [-4 + c * 6, v * 6, 1.7, 2.2],
      [-6 + c * 8, v * 8 + 1, 1.5, 1.45],
      [-8 + c * length, v * length + 2.5, 1, 0],
    ];
    carve(head, i % 2 ? vermilion : ember, locks);
    carve(
      head,
      gold,
      locks.map(([x, y, z, r]) => [x, y, z + r, r * 0.105]),
    );
  }
  for (const s of [-1, 1]) {
    const lift = s > 0 ? 1 : 4;
    carve(head, gold, [
      [-2, 4, s * 2, 1.45],
      [-6, 7, s * 3, 1.1],
      [-11, 8 + lift, s * 4, 0.98],
      [-16, 10 + lift, s * 4, 0.65],
      [-19, 14 + lift, s * 3, 0],
    ]);
    carve(head, gold, [
      [-9, 7.7 + lift, s * 4, 0.98],
      [-10, 10 + lift, s * 4, 0.49],
      [-9.5, 13 + lift, s * 4, 0],
    ]);
    oval(upper, deep, 11, 3, s * 1.65, 1.5, 1.15, 1, 0.38);
    oval(upper, ink, 11.6, 3.4, s * 2.46, 0.75, 0.42, 0.33, 0.52);
  }
  // Cheek armour, an inset eye and a ridged brow.
  for (let i = 0; i < 3; i++) {
    const y = 1 - i * 1.95;
    carve(
      head,
      i % 2 ? deep : jade,
      [
        [-0.5, y, 3, 0.1],
        [-4, y - 0.6, 4, 1.38],
        [-8, y, 4, 1],
        [-12, y + 2, 3, 0],
      ],
      0.68,
    );
  }
  oval(head, ink, -0.45, 2, 4.16, 2.55, 1.38, 0.68, -0.35);
  oval(head, eye, -0.24, 1.97, 4.74, 1.65, 0.81, 0.34, -0.35);
  oval(head, ink, 0.22, 1.88, 5.05, 0.25, 0.77, 0.17, 0.12);
  oval(head, ivory, 0.64, 2.16, 5.22, 0.2, 0.19, 0.1);
  carve(head, gold, [
    [2.6, 1.9, 3.9, 0],
    [1, 2.72, 4.8, 0.52],
    [-2.8, 4, 4.6, 0.82],
    [-6, 4.4, 4, 0.43],
    [-9, 6, 4, 0],
  ]);
  carve(head, jade, [
    [2, 3, 3, 0],
    [-2, 4.8, 3.5, 1.1],
    [-6, 5.6, 3, 0.75],
    [-8, 7, 3, 0],
  ]);
  carve(head, gold, [
    [-1, -0.3, 5, 0.04],
    [-5, -2, 5.4, 0.36],
    [-9, -1.6, 5, 0.24],
    [-13, 0, 4, 0],
  ]);
  carve(lower, ember, [
    [7, -2, 0, 1.2],
    [4, -4, 0, 1.4],
    [0, -6, 0, 0.86],
    [-6, -7, 0, 0],
  ]);
  const whiskers = new T.Group();
  upper.add(whiskers);
  whiskers.position.set(10, 2.6, 3);
  carve(whiskers, gold, [
    [0, 0, 0, 0.34],
    [2, 1.4, 1, 0.25],
    [6, 3.4, 2, 0.2],
    [10, 2.4, 2, 0.17],
    [13, 4.4, 1, 0.12],
    [12, 6.4, 1, 0],
  ]);
  carve(whiskers, gold, [
    [0, 0, 0, 0.3],
    [3, -1.6, 1, 0.21],
    [7, -5.6, 2, 0.18],
    [12, -6.6, 2, 0.14],
    [15, -3.6, 1, 0],
  ]);
  for (const mesh of body.children) mesh.frustumCulled = false;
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
    whiskers.rotation.z = -upper.rotation.z * 1.24;
    body.position.set(x, 0, 0);
    body.children.forEach((mesh, i) => {
      const pos = mesh.geometry.attributes.position,
        base = rest[i];
      for (let j = 0; j < pos.count; j++) {
        const u = Math.max(0, -base[j * 3] - 6);
        const wave = Math.min(1, u / 16);
        pos.setY(
          j,
          base[j * 3 + 1] - 0.32 * u + wave * 7 * Math.sin(t * 2 - u * 0.15),
        );
        pos.setZ(
          j,
          base[j * 3 + 2] - 0.16 * u + wave * 4 * Math.cos(t * 1.3 - u * 0.18),
        );
      }
      pos.needsUpdate = true;
    });
  };
}
