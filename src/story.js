import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const ease = T.MathUtils.smoothstep;
export const bite = 5.25;
export async function serpent(scene) {
  const { scene: model } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("./dragon.glb");
  const glow = moonlight(scene),
    wind = { value: 0 };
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
    const hair = mat.name === "Mane";
    mat.customProgramCacheKey = () => (hair ? "silk" : "shell");
    mat.onBeforeCompile = (shader) => {
      if (hair) {
        shader.uniforms.wind = wind;
        shader.vertexShader =
          "uniform float wind;\n" +
          shader.vertexShader.replace(
            "#include <skinning_vertex>",
            `
          #include <skinning_vertex>
          float phase=wind*3.3+transformed.x*.53+transformed.y*.33;
          float tip=smoothstep(6.,19.,-transformed.x);
          transformed.y+=tip*(.88*sin(phase)+.44*sin(phase*1.71));
          transformed.z+=tip*.52*cos(phase);
        `,
          );
      }
      shader.uniforms.reveal = light;
      shader.uniforms.moonEdge = rim;
      shader.fragmentShader =
        "uniform float reveal, moonEdge;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight=mix(vec3(.003,.005,.017),outgoingLight,reveal);
        float facing=max(0.,dot(normal,normalize(vec3(.68,.86,.1))));
        float gloss=pow(facing,7.);
        vec3 cool=vec3(.34,.72,1.);
        outgoingLight+=cool*moonEdge*(edge*(.22+.78*facing)+gloss*.43*reveal);
        outgoingLight+=vec3(1.,.32,.06)*reveal*pow(max(0.,normal.x),4.)*.26;
        outgoingLight+=diffuseColor.rgb*reveal*.14;
        #include <opaque_fragment>`,
        );
    };
  });
  // Local bloom on the amber iris, strongest during the silhouette.
  const irisGlow = new T.Sprite(
    new T.SpriteMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
      color: 0xff900e,
    }),
  );
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d"),
    falloff = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  falloff.addColorStop(0, "white");
  falloff.addColorStop(0.28, "#ffffff83");
  falloff.addColorStop(1, "#ffffff00");
  ctx.fillStyle = falloff;
  ctx.fillRect(0, 0, 64, 64);
  irisGlow.material.map = new T.CanvasTexture(c);
  irisGlow.position.set(0.1, 2.2, 5.8);
  irisGlow.scale.set(8, 5, 1);
  head.add(irisGlow);
  const dust = new T.BufferGeometry();
  const sparks = new T.BufferAttribute(new Float32Array(330 * 3), 3);
  dust.setAttribute("position", sparks);
  const embers = new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0xffbd6d,
      transparent: true,
      depthWrite: false,
      map: irisGlow.material.map,
      size: 0.86,
      blending: T.AdditiveBlending,
      fog: false,
    }),
  );
  embers.frustumCulled = false;
  stage.add(embers);
  return (t, escape, camera, center, reduce) => {
    glow(t, escape, camera, center, reduce);
    wind.value = reduce ? 0 : t;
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
      Math.min(1.63 + 0.16 * open, 0.76 + camera.aspect * 0.55) *
        (1 - 0.21 * (1 - approach) * motion),
    );
    model.position.set(
      -5.7 - (1 - entry) * (reduce ? 6 : 24) - retreat * (reduce ? 10 : 105),
      motion *
        (-22 * (1 - ease(t, 0, 1.9)) +
          (1 - entry) * -6 +
          Math.sin(t * 1.42) * 0.65 +
          9 * retreat),
      4 - 18 * (1 - entry),
    );
    embers.visible = !reduce && t > 4.9;
    if (embers.visible) {
      embers.material.opacity = ease(t, 4.9, 5.6) * (1 - retreat) * 0.84;
      for (let i = 0; i < sparks.count; i++) {
        const u = (i * 0.618034 + t * (0.12 + 0.031 * Math.sin(i))) % 1;
        const angle = i * 2.4 + u * 2.9;
        const radius = (1 - u) * (13 + 22 * (0.5 + 0.5 * Math.sin(i * 1.9)));
        sparks.setXYZ(
          i,
          Math.cos(angle) * radius,
          Math.sin(angle) * radius * 0.72 - 14 * (1 - u),
          Math.sin(i) * 9 + 3,
        );
      }
      sparks.needsUpdate = true;
    }
    model.visible = !reduce || escape < 0.45;
    eyes.emissiveIntensity = 2.7 * ease(t, 0.72, 1.64);
    irisGlow.material.opacity =
      ease(t, 0.72, 1.64) * (0.6 - 0.44 * approach) * (1 - retreat);
    light.value = ease(t, 1.7, 3.96) * (1 - retreat);
    rim.value = 0.32 + 0.43 * open + 0.36 * ease(escape, 0, 0.5);
    head.rotation.set(
      0.08 * motion * Math.sin(t),
      -0.18 - 0.38 * (1 - approach) * motion + 0.08 * Math.cos(t) * motion,
      0.49 * open + 0.055 * motion * Math.sin(t * 1.65) - 0.09 - 0.34 * retreat,
    );
    jaw.rotation.z = -1.34 * open - 0.065;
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

// Backlit cloud layers scatter light around the moon. A tiled noise map
// keeps the fragment work bounded on phones.
function moonlight(scene) {
  const data = new Uint8Array(256 * 256);
  for (let i = 0; i < data.length; i++)
    data[i] = T.MathUtils.seededRandom() * 256;
  const noise = new T.DataTexture(data, 256, 256, T.RedFormat);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.minFilter = noise.magFilter = T.LinearFilter;
  noise.needsUpdate = true;
  const uniforms = {
    field: { value: noise },
    time: { value: 0 },
    intensity: { value: 0 },
    shadow: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms,
    vertexShader: `varying vec2 coord;
    void main(){coord=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 coord;
    uniform sampler2D field;
    uniform float time,intensity,shadow;
    float mist(vec2 uv){
      float sum=0.,w=.56;
      for(int i=0;i<5;i++){
        sum+=texture2D(field,uv/256.).r*w;
        uv=mat2(1.63,1.24,-1.24,1.63)*uv;
        w*=.51;
      }
      return sum;
    }
    void main(){
      float r=length(coord);
      vec2 dir=coord/max(.001,r);
      vec2 p=coord*vec2(5.,9.)+vec2(.23,-.072)*time;
      float d=mist(p+mist(p*.74)*1.5);
      float ray=mist(dir*13.+vec2(time*.17,0.));
      float veil=smoothstep(.31,.86,d);
      float gap=abs(r-.14);
      float halo=exp(-r*5.)*(.34+ray*ray*1.9);
      vec3 silver=vec3(.32,.64,1.);
      vec3 gold=vec3(1.,.42,.11);
      vec3 light=mix(silver,gold,shadow);
      vec3 sky=vec3(.11,.23,.56)*veil*veil+light*(.1+veil)*halo;
      sky+=light*exp(-gap*90.)*shadow*(.45+ray);
      gl_FragColor=vec4(sky,intensity*(1.-smoothstep(.42,1.,r)));
    }`,
  });
  const glow = new T.Mesh(new T.PlaneGeometry(152, 152), material);
  scene.add(glow);
  return (t, escape, camera, center, reduce) => {
    glow.visible = t >= 0 && escape < 2.35;
    if (!glow.visible) return;
    glow.position.lerpVectors(camera.position, center, 151 / 108);
    glow.quaternion.copy(camera.quaternion);
    uniforms.time.value = reduce ? 0 : t;
    uniforms.intensity.value =
      ease(t, 0, 2) * (1 - ease(escape, 0.42, 2.35)) * (reduce ? 0.47 : 1);
    uniforms.shadow.value =
      ease(t, bite - 0.28, bite + 0.48) * (1 - ease(escape, 0, 0.53));
  };
}
