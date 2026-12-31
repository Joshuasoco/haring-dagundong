import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const ease = T.MathUtils.smoothstep;
export const bite = 5.25;
export async function serpent(scene) {
  const { scene: model } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("./dragon.glb");
  const stage = new T.Group();
  scene.add(stage);
  stage.add(model);
  stage.visible = false;
  const bone = (name) => model.getObjectByName(name);
  const head = bone("Skull"),
    jaw = bone("Jaw"),
    silk = bone("Silk"),
    mane = bone("Frill"),
    beard = bone("Beard");
  const spine = Array.from({ length: 22 }, (_, i) => bone("Vertebra" + i));
  spine[0].position.z = -5.1;
  const light = { value: 0 },
    rim = { value: 0 };
  let eyes;
  model.traverse((m) => {
    if (!m.isSkinnedMesh) return;
    m.frustumCulled = false;
    const mat = m.material;
    mat.fog = false;
    if (mat.name === "Iris") {
      mat.emissive.set(0xff850b);
      eyes = mat;
      return;
    }
    // Cool grazing light catches the contours even in the eclipse silhouette.
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.reveal = light;
      shader.uniforms.moonEdge = rim;
      shader.fragmentShader =
        "uniform float reveal, moonEdge;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight=mix(vec3(.003,.005,.017),outgoingLight,reveal);
        outgoingLight+=vec3(.26,.55,.93)*edge*moonEdge*(.32+.68*max(0.,normal.y));
        #include <opaque_fragment>`,
        );
    };
  });
  const dust = new T.BufferGeometry();
  const sparks = new T.BufferAttribute(new Float32Array(144 * 3), 3);
  dust.setAttribute("position", sparks);
  const embers = new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0xffbd6d,
      transparent: true,
      depthWrite: false,
      size: 0.43,
      blending: T.AdditiveBlending,
      fog: false,
    }),
  );
  embers.frustumCulled = false;
  stage.add(embers);
  return (t, escape, camera, center, reduce) => {
    stage.visible = t >= 0 && escape < 2.4;
    if (!stage.visible) return;
    const entry = ease(t, 0, 4.95),
      approach = ease(t, 1.8, 4.96),
      retreat = ease(escape, 0.32, 2.32);
    const motion = reduce ? 0 : 1;
    const open = Math.max(
      ease(t, 3.15, 4.65) * (1 - ease(t, 5.05, 5.69)),
      ease(escape, 0, 0.39),
    );
    stage.position.copy(center);
    stage.quaternion.copy(camera.quaternion);
    stage.scale.setScalar(
      Math.min(1.68, 0.78 + camera.aspect * 0.52) *
        (1 - 0.21 * (1 - approach) * motion),
    );
    model.position.set(
      -5.7 - (1 - entry) * (reduce ? 6 : 24) - retreat * (reduce ? 10 : 105),
      motion * ((1 - entry) * -6 + Math.sin(t * 1.42) * 0.65 + 9 * retreat),
      4 - 18 * (1 - entry),
    );
    embers.visible = !reduce && t > 4.9;
    if (embers.visible) {
      embers.material.opacity = ease(t, 4.9, 5.6) * (1 - retreat) * 0.84;
      for (let i = 0; i < sparks.count; i++) {
        const u = (i * 0.618 + t * 0.18) % 1;
        sparks.setXYZ(
          i,
          ((i % 13) - 6) * 6 * (1 - u) + Math.sin(i + t) * 2,
          -31 * (1 - u) + Math.sin(5 * i) * 5,
          10 + Math.cos(i) * 5,
        );
      }
      sparks.needsUpdate = true;
    }
    model.visible = !reduce || escape < 0.45;
    eyes.emissiveIntensity = 2.7 * ease(t, 0.72, 1.64);
    light.value = ease(t, 1.7, 3.96) * (1 - retreat);
    rim.value = 0.26 + 0.45 * open + 0.36 * ease(escape, 0, 0.5);
    head.rotation.set(
      0.08 * motion * Math.sin(t),
      -0.18 - 0.38 * (1 - approach) * motion + 0.08 * Math.cos(t) * motion,
      0.54 * open + 0.055 * motion * Math.sin(t * 1.65) - 0.09 - 0.34 * retreat,
    );
    jaw.rotation.z = -1.34 * open - 0.045;
    silk.rotation.z = -0.87 * open + 0.09 * motion * Math.sin(t * 2.56);
    mane.rotation.z = -0.37 * open + 0.11 * motion * Math.sin(t * 2.3 - 0.7);
    beard.rotation.z = 0.64 * open + 0.12 * motion * Math.sin(t * 2.14);
    let prev = 0,
      depth = 0;
    spine.forEach((joint, i) => {
      const angle =
        0.27 +
        motion *
          (0.63 * Math.sin(1.49 * t - i * 0.46) * ease(i, 0, 5) +
            0.25 * retreat);
      const yaw = -0.16 + 0.18 * Math.sin(t - i * 0.28) * motion;
      joint.rotation.z = angle - prev;
      joint.rotation.y = yaw - depth;
      prev = angle;
      depth = yaw;
    });
  };
}
