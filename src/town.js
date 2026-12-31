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
export function town(scene) {
  scene.fog = new T.FogExp2(0x413862, 0.009);
  scene.add(new T.HemisphereLight(0xb6baff, 0xf98753, 1.05));
  const key = new T.DirectionalLight(0xffdaa8, 1.4);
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
  function star(x, y, z) {
    const v = (i) => [
      x + 0.67 * Math.sin(i * pi * 0.4),
      y + 0.67 * Math.cos(i * pi * 0.4),
      z,
    ];
    for (let i = 0; i < 5; i++) {
      wire(v(i), v(i + 2), 0.052, 0xff611c, 1);
      wire(v(i), [x, y, z], 0.102, 0xffee97, 1);
    }
    for (const s of [-1, 1])
      for (let i = -1; i < 2; i++)
        wire(
          [x + s * 0.38, y - 0.48, z],
          [x + s * 0.45 + 0.06 * i, y - 1 - 0.12 * rand(), z],
          0.041,
          i ? amber : 0xff4224,
          1,
        );
    flare(x, y, z + 0.04, 3.5);
  }
  for (const s of [-1, 1]) {
    box(s * 12, 0.08, -36, 9, 0.16, 116, 0x55475a);
    for (let i = 0; i < 13; i++) {
      const z = 11 - i * 8,
        h = 4.7 + rand() * 2,
        x = s * (10.7 + rand() * 0.75);
      box(
        x,
        h / 2,
        z,
        5,
        h,
        7.7,
        [0xaf7866, 0x765458, 0x71657b, 0xc98c62][i % 4],
      );
      box(x - s * 0.28, h * 0.76, z, 5.3, h * 0.48, 7.85, wood);
      for (const yy of [h * 0.51, h * 0.58, h * 0.92, h])
        box(x - s * 0.35, yy, z, 5.7, 0.13, 8, dark);
      for (let j = -3; j <= 3; j++) {
        const X = x - s * 2.96,
          Y = h * 0.76,
          Z = z + j;
        box(
          X,
          Y,
          Z,
          0.12,
          h * 0.27,
          0.87,
          rand() < 0.22 ? 0x543235 : rand() < 0.6 ? amber : 0xffdc94,
          1,
        );
        for (let l = -1; l <= 1; l++) {
          box(X - 0.09 * s, Y, Z + l * 0.24, 0.05, h * 0.27, 0.035, wood);
          box(X - 0.08 * s, Y + l * 0.34, Z, 0.05, 0.032, 0.94, wood);
        }
        box(x - s * 2.53, 1.55, Z, 0.08, 2.82, 0.85, j % 3 ? dark : wood);
        box(X - s * 0.45, h * 0.515, Z, 0.21, 0.38, 0.14, dark);
      }
      for (const a of [-1, 1]) {
        box(
          x - s * 0.2,
          h + 0.54,
          z + a * 2.2,
          6.7,
          0.18,
          4.75,
          i % 2 ? 0x59304a : 0x3a344e,
          0,
          a * 0.285,
        );
        box(x - s * 2.83, 1.65, z + a * 3.45, 0.42, 3.3, 0.38, 0x855644);
      }
      const pole = s * 6.95;
      box(pole, 2.6, z, 0.1, 5.2, 0.1, dark);
      box(pole - s * 0.54, 5.1, z, 1.17, 0.07, 0.08, dark);
      star(pole - s * 1, 4.33, z);
      box(pole, 2.55, z, 0.28, 0.48, 0.28, amber, 1);
      flare(pole, 2.55, z + 0.2, 2.7);
      if (i % 3 === 0) {
        box(s * 7.42, 4, z, 0.16, 8, 0.16, dark);
        box(s * 7.42, 7.8, z, 1.6, 0.12, 0.12, dark);
        for (const u of [-0.5, 0, 0.5]) {
          const v = (j) => [
            s * 7.42 + u,
            7.94 - 1.1 * Math.sin((j * pi) / 10),
            z - j * 2.4,
          ];
          for (let j = 0; j < 10; j++) wire(v(j), v(j + 1), 0.024, 0x100f1c);
        }
      }
    }
  }
  // Plaza, bell tower and mountain ridges
  for (let i = -9; i <= 9; i++) {
    const x = i * 16;
    const o = new T.Mesh(
      new T.ConeGeometry(38, 46 + rand() * 31, 9),
      new T.MeshBasicMaterial({ color: 0x131635, fog: false }),
    );
    o.position.set(x, -5, -150 - rand() * 28);
    scene.add(o);
  }
  for (let j = 0; j < 3; j++) {
    const w = 7 - j * 1.45;
    box(2, 3 + j * 5, -69, w, 5, w, 0x764953);
    for (const sign of [-1, 1]) {
      box(
        2 + sign * (w * 0.5 - 0.15),
        3 + j * 5,
        -69 + w * 0.5,
        0.34,
        5,
        0.3,
        wood,
      );
      box(
        2 + sign * w * 0.21,
        3 + j * 5,
        -68.94 + w / 2,
        1.02,
        2.84,
        0.16,
        dark,
      );
    }
    box(2, 5 + j * 5, -69, w + 0.2, 0.18, w + 0.2, dark);
    box(2, 5.5 + j * 5, -69, w + 0.6, 0.45, w + 0.6, wood);
    for (const s of [-1, 1])
      box(
        2 + s * w * 0.21,
        3 + j * 5,
        -68.8 + w / 2,
        0.74,
        2.3,
        0.06,
        amber,
        1,
      );
  }
  box(2, 17, -69, 0.22, 3, 0.22, amber, 1);
  box(2, 17.6, -69, 2, 0.22, 0.22, amber, 1);
  const dome = new T.Mesh(
    new T.SphereGeometry(2.3, 16, 12),
    new T.MeshLambertMaterial({ color: 0x405175 }),
  );
  dome.position.set(2, 15.4, -69);
  scene.add(dome);
  box(2, 18.7, -69, 0.24, 3, 0.24, amber, 1);
  box(2, 19, -69, 1.9, 0.2, 0.2, amber, 1);
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const x = s * (4.8 + rand() * 2),
        z = -20 - j * 10;
      box(x, 2, z, 0.32, 4, 0.32, wood);
      for (let i = 0; i < 9; i++) {
        const leaf = new T.Mesh(
          new T.IcosahedronGeometry(1.05),
          new T.MeshLambertMaterial({ color: i % 2 ? 0x224943 : 0x142637 }),
        );
        leaf.position.set(
          x + rand() * 2 - 1,
          3.8 + rand() * 1.7,
          z + rand() * 2 - 1,
        );
        scene.add(leaf);
      }
    }
  }
  for (let i = 0; i < 27; i++) {
    const x = (i - 13) * 0.55,
      y = 5.3 + 0.032 * x * x;
    box(x, y, -9, 0.56, 0.035, 0.04, dark, 0, 0, 0.064 * x);
    box(x, y - 0.13, -9, 0.114, 0.17, 0.114, i % 3 ? 0xffce73 : 0xff6d31, 1);
    if (i % 2) flare(x, y - 0.1, -8.9, 1.1);
  }
  // Painted jeepney
  const jeep = (x, y, z, w, h, d, c, l) =>
    box(x - 4.25, y, z + 6, w, h, d, c, l);
  jeep(0, 0.8, 0, 2.5, 1.05, 6, 0xc32b28);
  jeep(0, 1.75, -0.6, 2.44, 1.12, 4.8, 0x142039);
  jeep(0, 2.39, -0.6, 2.77, 0.18, 5.16, 0x86aeb6);
  jeep(0, 2.22, 1.91, 1.42, 0.25, 0.12, 0xe8ab32);
  jeep(0, 1.77, 1.94, 0.06, 0.94, 0.09, 0xc2a577);
  jeep(0, 1.32, 3.06, 2.56, 0.085, 0.09, 0xf4b464);
  for (let i = 0; i < 5; i++)
    jeep((i - 2) * 0.48, 2.51, 1.86, 0.15, 0.093, 0.12, amber, 1);
  for (let i = -2; i <= 2; i++)
    jeep(0, 2.55, i - 0.45, 2.45, 0.05, 0.055, 0xa5978c);
  jeep(0, 0.58, 3.11, 2.68, 0.22, 0.29, 0xb6b7cb);
  for (let j = -4; j <= 4; j++)
    jeep(j * 0.12, 1, 3.08, 0.064, 0.68, 0.08, 0xe3d9c4);
  for (const s of [-1, 1]) {
    jeep(s * 1.39, 1.76, 1.73, 0.2, 0.36, 0.15, 0x8294a6);
    jeep(s * 1.28, 0.82, 0, 0.05, 0.31, 5.8, 0x1a5782);
    jeep(s * 0.9, 1, 3.06, 0.38, 0.32, 0.1, 0xffecad, 1);
    flare(s * 0.9 - 4.25, 1, 9.18, 1.75);
    for (let j = 0; j < 6; j++)
      jeep(s * 1.24, 1.84, 1.9 - j * 0.96, 0.09, 1, 0.09, amber);
    jeep(s * 1.27, 1.24, 0, 0.04, 0.12, 6, amber, 1);
    for (const z of [-2, 2]) {
      const tire = new T.Mesh(
        new T.CylinderGeometry(0.49, 0.49, 0.33, 18),
        new T.MeshLambertMaterial({ color: dark }),
      );
      tire.rotation.z = pi / 2;
      tire.position.set(s * 1.19 - 4.25, 0.52, z + 6);
      scene.add(tire);
      jeep(s * 1.37, 0.52, z, 0.04, 0.38, 0.38, 0xb6c5d1);
    }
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
  const road = new T.Mesh(
    new T.PlaneGeometry(220, 220),
    new T.ShaderMaterial({
      uniforms: {
        flash: { value: new T.Color(0) },
        source: { value: new T.Vector3() },
      },
      vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p;uniform vec3 flash,source;
 float hash(vec2 p){return fract(sin(dot(p,vec2(47.21,82.9)))*43758.54);}
 void main(){
 vec3 v=normalize(cameraPosition-p);float grain=hash(floor(p.xz*vec2(6.,39.)));
 float n=hash(floor(p.xz*vec2(2.,9.)))*.6+grain*.4;
 vec3 r=vec3(-v.x,v.y,-v.z);r.x+=(n-.5)*.28;r.y+=(grain-.5)*.13;
 vec3 col=vec3(.063,.071,.15)+n*.055;
 for(int i=0;i<12;i++){
 vec3 l=normalize(vec3(sign(p.x)*6.,4.,11.-float(i)*8.)-p);
 col+=vec3(1.,.46,.1)*pow(max(dot(normalize(r),l),0.),235.)*n*.55;
 }
 col+=flash*pow(max(dot(normalize(r),normalize(source-p)),0.),8.)*(.3+n);
 col+=vec3(.19,.12,.26)*pow(1.-v.y,6.);
 if(fract(p.z*1.25)<.035||fract(p.x*.7+.5*floor(p.z*1.25))<.014)col*=.65;
 gl_FragColor=vec4(pow(col,vec3(2.2)),1.);}`,
    }),
  );
  road.rotation.x = -pi / 2;
  scene.add(road);
  return (shots, time, reduce) => {
    lights.forEach((l) => (l.intensity = 0));
    let j = 0;
    const u = road.material.uniforms;
    u.flash.value.set(0);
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
      l.intensity = 2400 * f;
      u.source.value.copy(s.mesh.position);
      u.flash.value.add(l.color.clone().multiplyScalar(f * 0.8));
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
  let i = 0;
  return {
    emit(position, color, time) {
      const cloud = clouds[i++ % clouds.length];
      cloud.origin.copy(position);
      cloud.birth = time;
      cloud.sprite.material.color.set(color).lerp(new T.Color(0xaaaadc), 0.55);
    },
    update(now, reduce) {
      for (const { sprite, origin, birth } of clouds) {
        const t = now - birth;
        sprite.visible = t < 8 && !reduce;
        if (!sprite.visible) continue;
        sprite.position.copy(origin);
        sprite.position.x += t * 1.5;
        sprite.position.y += t * 0.68;
        sprite.scale.set(9 + 6 * t, 8 + 3 * t, 1);
        sprite.material.rotation = 0.3 * t;
        sprite.material.opacity = 0.17 * (1 - Math.exp(-t * 2)) * (1 - t / 8);
      }
    },
  };
}
