import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

export async function player(scene) {
  const { scene: rig } = await new GLTFLoader().loadAsync("./rocket.glb");
  const rocket = rig.getObjectByName("Rocket");
  let enamel;
  rig.traverse((m) => {
    if (!m.isMesh) return;
    m.material.fog = false;
    if (m.material.name === "Enamel") enamel = m.material;
  });
  scene.add(rig);
  const keys = new Set(),
    stick = document.getElementById("walk"),
    pad = new T.Vector2(),
    direction = new T.Vector2();
  const clear = () => {
    pad.set(0, 0);
    stick.firstElementChild.style.transform = "";
  };
  stick.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    stick.setPointerCapture(e.pointerId);
    stick.onpointermove(e);
  };
  stick.onpointermove = (e) => {
    if (!stick.hasPointerCapture(e.pointerId)) return;
    const b = stick.getBoundingClientRect();
    pad
      .set(e.clientX - b.x - b.width / 2, e.clientY - b.y - b.height / 2)
      .multiplyScalar(1 / 29)
      .clampLength(0, 1);
    stick.firstElementChild.style.transform =
      "translate(" + pad.x * 24 + "px," + pad.y * 24 + "px)";
  };
  stick.onlostpointercapture = clear;
  window.addEventListener("keydown", (e) => {
    if (
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !document.querySelector("dialog[open]")
    )
      keys.add(e.code);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => {
    keys.clear();
    clear();
  });
  const down = (k, a) => Number(keys.has("Key" + k) || keys.has("Arrow" + a));
  let x = 0,
    distance = 0,
    stride = 0,
    travel = 0,
    step = 0,
    last = -10;
  const palette = [
    0xc61328, 0x137778, 0x633fb3, 0x126fc0, 0xc75117, 0xba2360, 0x992113,
    0xf6a51c,
  ];
  return {
    walk(camera, dt, active, reduce, center) {
      if (!active && (keys.size || pad.lengthSq())) {
        keys.clear();
        clear();
      }
      direction
        .set(
          down("D", "Right") - down("A", "Left"),
          down("S", "Down") - down("W", "Up"),
        )
        .add(pad)
        .clampLength(0, 1);
      const speed = 6.3 * Math.min(dt, 0.09);
      const dx = T.MathUtils.clamp(x + speed * direction.x, -2.65, 2.65) - x;
      const dz =
        T.MathUtils.clamp(distance + speed * direction.y, -46, 3) - distance;
      x += dx;
      distance += dz;
      travel += Math.hypot(dx, dz);
      stride = travel * 2.6;
      step = reduce
        ? 0
        : T.MathUtils.damp(step, Math.hypot(dx, dz) > 0.001 ? 1 : 0, 12, dt);
      // Stay inside the open lane between the jeepney and the sidewalk.
      const view = 1 - center;
      camera.position.x = T.MathUtils.lerp(
        camera.position.x,
        x,
        Math.min(1, travel / 2) * view,
      );
      camera.position.z += distance * view;
      camera.position.y +=
        view *
        (step * 0.045 * Math.sin(stride * 2) - Math.min(1, travel / 4) * 0.77);
    },
    hold(camera, time, k, charge, visible, reduce) {
      rig.visible = visible;
      const scale = Math.min(1, camera.aspect * 1.32);
      const reload = T.MathUtils.smoothstep(time - last, 0.23, 0.56);
      rocket.visible = reload > 0;
      rocket.scale.setScalar(0.27 + 0.73 * reload);
      rocket.position.y = -0.77 * (1 - reload) + charge * 0.21;
      enamel.color.set(palette[k]);
      enamel.emissive.set(0xff6118);
      enamel.emissiveIntensity = 0.08 + charge * 0.88;
      const sway = reduce
        ? 0
        : 0.013 * Math.sin(time * 1.9) + step * 0.028 * Math.cos(stride);
      rig.scale.setScalar(0.237 * scale);
      rig.position
        .set(
          0.54 * camera.aspect + sway,
          -0.345 + sway * 0.4 - 0.22 * (1 - reload),
          -1.6,
        )
        .applyQuaternion(camera.quaternion)
        .add(camera.position);
      rig.quaternion.copy(camera.quaternion);
      rig.rotateZ(0.31 + charge * 0.085 + sway);
      rig.rotateX(-0.25);
    },
    launch(time, auto, camera) {
      last = time;
      const body = rocket.clone();
      body.visible = true;
      body.traverse((m) => {
        if (m.material === enamel) m.material = enamel.clone();
      });
      scene.add(body);
      rocket.getWorldPosition(body.position);
      rocket.getWorldQuaternion(body.quaternion);
      if (auto)
        body.position
          .copy(camera.position)
          .add(new T.Vector3(0, -1.4, -2.3).applyQuaternion(camera.quaternion));
      const start = body.position.clone(),
        rotation = body.quaternion.clone(),
        axis = new T.Vector3(0, 1, 0),
        tangent = new T.Vector3();
      return {
        start,
        update(u, end) {
          body.position.lerpVectors(start, end, u);
          body.position.y += Math.sin(Math.PI * u) * 6;
          tangent.subVectors(end, start);
          tangent.y += Math.cos(Math.PI * u) * 6 * Math.PI;
          body.quaternion
            .setFromUnitVectors(axis, tangent.normalize())
            .slerp(rotation, 1 - T.MathUtils.smoothstep(u, 0, 0.23));
          body.scale.setScalar(rig.scale.x + u * 0.5);
        },
        remove() {
          scene.remove(body);
          body.traverse((m) => {
            if (m.material?.name === "Enamel") m.material.dispose();
          });
        },
      };
    },
  };
}
