import { traceJeep } from "./fire";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { Reflector } from "three/addons/objects/Reflector.js";

export async function plaza(scene, flare) {
  const { scene: kit } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("./plaza.glb");
  traceJeep(kit);
  // Warm windows and cool moonlight in the polished metal.
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, 256);
  ["#334374", "#899bd2", "#20243a", "#120e23"].forEach((s, i) =>
    grad.addColorStop(i / 3, s),
  );
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 37) {
    g.fillStyle = x % 2 ? "#ffb355" : "#ffe3af";
    g.fillRect(x, 86, 24, 36);
    g.fillRect(x, 159, 18, 9);
  }
  g.fillStyle = "#e7ecff";
  g.fillRect(0, 61, 512, 8);
  const env = new T.CanvasTexture(c);
  env.mapping = T.EquirectangularReflectionMapping;
  env.colorSpace = T.SRGBColorSpace;
  scene.environment = env;
  scene.environmentIntensity = 0.43;
  const matrices = {};
  function add(name, x, y, z, angle = 0, size = 1, h = size) {
    const matrix = new T.Matrix4()
      .makeRotationY(angle)
      .scale(new T.Vector3(size, h, size))
      .setPosition(x, y, z);
    (matrices[name] ??= []).push(matrix);
    return matrix;
  }
  const jeep = add("Jeep", -4.09, 0, 6.7, -0.31, 1.09);
  for (const s of [-1, 1]) {
    const lamp = new T.Vector3(0.936 * s, 1.09, 2.9).applyMatrix4(jeep);
    flare(lamp.x, lamp.y, lamp.z, 1.43);
    for (let i = 0; i < 8; i++) {
      const z = 12.8 - i * 9.78 + (s === 1 ? -0.7 : 0),
        h = [0.94, 1.08, 0.82, 1.03, 0.93, 1.12][(i + (s === 1 ? 2 : 0)) % 6];
      add(
        "Casa",
        s * (8.38 + 0.28 * Math.sin(3.5 * i)),
        0.12,
        z,
        (-s * Math.PI) / 2,
        1,
        h,
      );
      add("Parol", s * 6.53, 4.69 * h, z - 1.83, -s * 0.43, 0.86);
      flare(s * 6.53, 4.69 * h, z - 1.59, 3.72);
      if (i < 4) {
        add("Palisade", s * 6.72, 0.16, z - 2.2, i, 1.12);
        add("Palisade", s * 6.66, 0.16, z + 0.44, i + 0.54, 0.76);
      }
    }
  }
  add("Belfry", 3.71, 0, -64, 0.12, 0.87);
  add("Casa", -3.78, 0, -62, 0, 1.48, 1.16);
  const sign = document.createElement("canvas");
  sign.width = 512;
  sign.height = 96;
  const ctx = sign.getContext("2d");
  ctx.fillStyle = "#160d19";
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = "#ffdb82";
  ctx.font = "bold 63px Georgia";
  ctx.textAlign = "center";
  ctx.fillText("DAGUNDONG", 256, 72);
  const route = new T.CanvasTexture(sign);
  route.colorSpace = T.SRGBColorSpace;
  const plate = new T.Mesh(
    new T.PlaneGeometry(1.37, 0.234),
    new T.MeshBasicMaterial({ map: route }),
  );
  plate.position.set(0, 2.16, 1.709);
  plate.applyMatrix4(jeep);
  scene.add(plate);
  for (const part of kit.children) {
    const [model, kind] = part.name.split("_");
    const transforms = matrices[model];
    const metal = kind === "Metal";
    const mat =
      kind === "Lamp"
        ? new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
        : new T.MeshStandardMaterial({
            vertexColors: true,
            metalness: metal ? 0.87 : kind === "Enamel" ? 0.39 : 0.03,
            roughness: metal ? 0.18 : kind === "Enamel" ? 0.25 : 0.79,
            envMapIntensity: metal ? 2.4 : 0.46,
            side: kind === "Leaves" ? T.DoubleSide : T.FrontSide,
          });
    const mesh = new T.InstancedMesh(part.geometry, mat, transforms.length);
    mesh.name = part.name;
    transforms.forEach((m, i) => {
      mesh.setMatrixAt(i, m.clone().multiply(part.matrix));
      if (model === "Casa")
        mesh.setColorAt(
          i,
          new T.Color(
            (kind === "Lamp"
              ? [0xffdbb2, 0x69472d, 0xf9dbbd, 0xd98860, 0xfffbce]
              : [0xc4b5a2, 0x87abbb, 0xffffff, 0xc99069, 0xa8a8bc])[i % 5],
          ),
        );
    });
    scene.add(mesh);
  }
}

export function pavement(scene) {
  const road = new Reflector(new T.PlaneGeometry(185, 185), {
    textureWidth: 768,
    textureHeight: 448,
    multisample: 0,
    clipBias: 0.001,
  });
  road.rotation.x = -Math.PI / 2;
  const material = road.material;
  material.vertexShader = material.vertexShader
    .replace("varying vec4 vUv;", "varying vec4 vUv;varying vec2 street;")
    .replace("vUv =", "street=position.xy;vUv =");
  material.fragmentShader = `
 varying vec4 vUv;varying vec2 street;
 uniform sampler2D tDiffuse;
 float hash(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
 float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 uv=vUv.xy/vUv.w;
 vec2 p=street*vec2(1.45,2.93);p.x+=.5*mod(floor(p.y),2.);
 vec2 d=abs(fract(p)-.5);
 float edge=1.-smoothstep(.404,.508,max(d.x,d.y)+.024*hash(floor(p)));
 float grain=hash(floor(street*125.));
 float wet=smoothstep(.21,.8,noise(street*.62)+.13*noise(street*3.));
 float amount=mix(.08,.021,wet);
 vec2 ripple=vec2(noise(street*27.),noise(street*vec2(9.,41.)))-.5;
 uv+=vec2(.29,1.)*amount*(ripple+grain*.29-.145+(hash(floor(p))-.5)*.35);
 vec3 refl=texture2D(tDiffuse,uv).rgb*.5;
 for(int i=1;i<4;i++){
 vec2 offset=vec2(.0015,amount*.19)*float(i);
 refl+=(texture2D(tDiffuse,uv+offset).rgb+texture2D(tDiffuse,uv-offset).rgb)*.08333;
 }
 vec3 col=vec3(.012,.014,.033)*(.48+grain*.8+hash(floor(p))*.42)+refl*(.18+.66*wet);
 vec2 local=street-vec2(-4.09,-6.7);
 local=mat2(.952,.305,-.305,.952)*local;
 float shadow=smoothstep(.65,1.19,length(local/vec2(1.96,4.56)));
 col*=mix(.16,1.,shadow)*mix(.33,1.,edge);
 col+=vec3(.012,.016,.034)*smoothstep(15.,68.,street.y);
 gl_FragColor=vec4(col,1.);
 }`;
  scene.add(road);
  return road;
}
