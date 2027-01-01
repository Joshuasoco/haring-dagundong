import * as T from "three";
export const names = [
  "Rocket",
  "Star Lantern",
  "Jasmine",
  "Jeepney",
  "Eagle",
  "Festival Flags",
  "Volcano",
  "Crown",
];
const R = Math.random,
  tau = 2 * Math.PI,
  S = Math.sin,
  C = Math.cos;
export const colors = [
  0xff9c36, 0xff4058, 0xdfebff, 0x42e4ff, 0xffb457, 0xff489e, 0xff6527,
  0xffce45,
];
const gold = 0xffb441,
  cream = 0xfff5c6;
// Sparks follow the actual Blender model, including the wheels, grille and roof rack.
let rails = [],
  length = 0;
export function traceJeep(model) {
  rails = [];
  length = 0;
  for (const mesh of model.children) {
    if (!mesh.name.startsWith("Jeep_")) continue;
    const edges = new T.EdgesGeometry(mesh.geometry, 32);
    const attr = edges.getAttribute("position");
    const vertex = (i) =>
      new T.Vector3().fromBufferAttribute(attr, i).applyMatrix4(mesh.matrix);
    for (let i = 0; i < attr.count; i += 2) {
      const a = vertex(i),
        b = vertex(i + 1);
      if (Math.max(a.x, b.x) < -0.15) continue;
      const d = a.distanceTo(b);
      if (d < 0.054) continue;
      const color =
        mesh.name === "Jeep_Lamp" || mesh.name === "Jeep_Rubber" || a.y < 0.5
          ? gold
          : mesh.name === "Jeep_Enamel"
            ? 0x159cff
            : 0xc7f5ff;
      length += d;
      rails.push({ a, b, color, end: length });
    }
    edges.dispose();
  }
}
function jeepSpark(t) {
  const distance = t * length;
  let lo = 0,
    hi = rails.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (rails[mid].end < distance) lo = mid + 1;
    else hi = mid;
  }
  const { a, b, color, end } = rails[lo];
  const p = b.clone().lerp(a, (end - distance) / a.distanceTo(b));
  return [p.z * 0.32, (p.y - 1.27) * 0.32, p.x * 0.32, color, 0];
}
function sample(k, i) {
  const t = R(),
    a = t * tau,
    s = i % 2 ? 1 : -1;
  if (k === 1) {
    if (i % 5 === 0)
      return [
        s * (0.52 + 0.09 * S(t * 10)),
        -0.28 - t * 0.66,
        0.1 * S(6 * t),
        i % 3 ? gold : 0xff394f,
        1,
      ];
    function vertex(n) {
      const r = n % 2 ? 0.4 : 0.92;
      return [S((n * tau) / 10) * r, C((n * tau) / 10) * r, 0];
    }
    const n = Math.floor(R() * 10),
      p = vertex(n),
      q = i % 3 ? vertex(n + 1) : [0, 0, i % 4 ? 0.26 : -0.26];
    return [...p.map((v, j) => v + (q[j] - v) * t), i % 3 ? gold : 0xff394f, 0];
  }
  if (k === 2) {
    const b = ((i % 5) * tau) / 5,
      r = 0.41 * (1 - C(a)),
      w = 0.285 * S(a) * (i % 4 ? 1 : R());
    return [
      r * S(b) + w * C(b),
      r * C(b) - w * S(b),
      0.23 * C(a) + w * w * 2,
      i % 9 ? 0xe0f3ff : gold,
      0,
    ];
  }
  if (k === 3) {
    if (i % 8 === 0)
      return [
        (0.045 + (i % 16 ? -1.85 : 1.94)) * 0.32 + 0.13 * C(a),
        -0.25 + 0.13 * S(a),
        0.428,
        gold,
        0,
      ];
    return jeepSpark(t);
  }
  if (k === 4) {
    const h = R(),
      j = Math.floor(R() * 20),
      r = j / 20;
    if (i % 4)
      return [
        s * (0.05 + r * 0.85 + t * 0.22),
        0.08 + 0.42 * Math.sin(r * 2.2) - t * (0.62 - 0.42 * r) + 0.018 * h,
        0.24 * S(r * 4),
        i % 7 ? 0xeab16a : cream,
        1,
      ];
    if (i % 8 === 0)
      return [
        (h - 0.5) * (0.12 + t * 0.32),
        -0.13 - 0.46 * t,
        -t * 0.12,
        cream,
        0,
      ];
    if (R() < 0.24) return [0.11 + 0.16 * t, 0.14 - 0.09 * t, 0.19, gold, 0];
    if (R() < 0.4)
      return [
        t * 0.17 - 0.19,
        0.32 - 0.025 * (i % 5) - 0.14 * t,
        0.18,
        cream,
        0,
      ];
    return [
      0.115 * C(a) + 0.04,
      0.12 + 0.17 * S(a),
      0.18,
      i % 5 ? cream : gold,
      0,
    ];
  }
  if (k === 5) {
    const j = i % 9,
      h = R(),
      x = (j - 4) * 0.23 + (h - 0.5) * 0.2 * (1 - t);
    return [
      x,
      s * 0.29 + 0.39 * x * x - 0.26 * t,
      0.21 * S(5 * x),
      [0xff385b, gold, 0x4cedff, 0x4eff9b, 0xff62e9][j % 5],
      0,
    ];
  }
  if (k === 6) {
    if (i % 3 === 0)
      return [
        0.12 * C(a) * (1 + t * 3),
        0.17 + 0.8 * t - 0.57 * t * t,
        0.27 * S(a),
        0xff4819,
        1,
      ];
    const r = 0.065 + 0.9 * t,
      b = ((i % 49) * tau) / 49;
    return [r * C(b), 0.17 - 0.77 * t, r * S(b), i % 4 ? gold : 0xff5314, 0];
  }
  if (k === 7) {
    const n = i % 12,
      b = ((n + t) * tau) / 12;
    if (i % 5 === 0)
      return [0.68 * C(a), -0.32 - R() * 0.11, 0.68 * S(a), gold, 0];
    if (i % 7 === 0)
      return [0.67 * C(a), -0.45 - R() * 1.2, 0.67 * S(a), gold, 2];
    const h = n % 2 ? t : 1 - t;
    return [
      (0.66 + h * 0.18) * C(b),
      -0.29 + (0.68 - 0.22 * S(b)) * h,
      (0.66 + h * 0.18) * S(b),
      i % 4 ? gold : 0xff6826,
      1,
    ];
  }
  const n = i % 128,
    h = 1 - (2 * (n + 0.5)) / 128,
    r = Math.sqrt(1 - h * h),
    b = n * 2.39996;
  if (k < 0 && i % 6 === 0)
    return [
      r * C(b) * 0.58,
      h * 0.58,
      r * S(b) * 0.58,
      k === -2 ? 0xffbf3f : 0x30dcff,
      0,
    ];
  return [
    r * C(b),
    h,
    r * S(b),
    i % 7 ? (k === -2 ? 0xff1945 : gold) : cream,
    0,
  ];
}
const bank = new Map();
function geometry(k, count) {
  const key = k + ":" + count;
  if (bank.has(key)) return bank.get(key);
  const g = new T.BufferGeometry(),
    p = [],
    c = [],
    data = [];
  for (let i = 0; i < count; i++) {
    const [x, y, z, col, part] = sample(k, i);
    p.push(x, y, z);
    c.push(...new T.Color(col).toArray());
    data.push(R(), R(), part);
  }
  for (const [name, arr] of Object.entries({ position: p, tint: c, data }))
    g.setAttribute(name, new T.Float32BufferAttribute(arr, 3));
  bank.set(key, g);
  return g;
}
export function shell(k, count, size) {
  const g = geometry(k, count);
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      age: { value: 0 },
      kind: { value: k },
      scale: { value: size },
      px: { value: 1 },
    },
    vertexShader: `
 attribute vec3 tint,data;
 uniform float age,kind,scale,px;
 varying vec3 light;
 void main(){
 float a=data.x,b=data.y,t=age;
 vec3 p=position;
 float amp=1.;
 if(kind<=0.){
 float u=max(0.,t-.52*a);
 float drag=1.-exp(-1.95*u);
 p*=drag*(1.+.075*sin(position.x*60.));
 p.y-=.22*u*u;
 amp=(1.-.9*a)*smoothstep(0.,.18,u)*(1.-smoothstep(.9,2.05,u+b*.3));
 if(kind==0. && b<.32){
 float j=floor(b*15.);
 float v=max(0.,t-j*.18);
 p=vec3(sin(j*5.)*.63,cos(j*5.)*.5,0.)+position*.35*(1.-exp(-4.*v));
 amp=smoothstep(0.,.07,v)*(1.-smoothstep(.2,.8,v));
 }
 }else{
 if(kind==1.){
 float angle=.54*sin(t*2.6);
 if(data.z>0.)p.x+=.095*sin(10.*p.y+6.*t);
 p.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xz;
 }
 if(kind==2.){p.xy*=.45+.55*smoothstep(0.,.85,t);p.y-=.15*t;p.z+=.16*sin(t*3.+p.x);float spin=t*.57;p.xy=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p.xy;}
 if(kind==3.){
   amp*=smoothstep(0.,.09,t-.32*(p.x+1.))*.74;
   float angle=.09+.59*smoothstep(.38,2.45,t);
   p.xz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xz;
   p.x+=.51*(t-1.34);p.y+=.023*sin(t*11.);
 }
 if(kind==4.){if(data.z>0.)p.y+=abs(p.x)*.35*sin(t*6.);p.y+=.1*t;p.z+=.15*t;
   float bank=.22*sin(t*3.);p.xy=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*p.xy;}
 if(kind==5.){amp*=smoothstep(0.,.1,t-.38*(p.x+1.));p.y+=sin(t*5.+p.x*6.)*.05;}
 if(kind==6.){if(data.z>0.){float v=fract(a+t*.73);p.x*=v;p.y=.17+2.55*v-2.2*v*v;}else p.y+=.04*sin(17.*t+a*6.);}
 if(kind==7.){float b1=t*.53;p.xz=mat2(cos(b1),sin(b1),-sin(b1),cos(b1))*p.xz;p.y+=.16*p.z;if(data.z>1.){p.y=-.41-1.3*fract(a+.6*t);amp*=smoothstep(.55,1.6,t);}}
 float u=max(0.,t-1.95-.42*b);
 p*=1.-exp(-8.*max(0.,t));
 p+=vec3(.12+.22*sin(b*75.),-.4*u-.26*a,cos(a*28.)*.22)*u;
 amp*=smoothstep(0.,.33,t)*(1.-smoothstep(0.,1.15,u))*.54;
 }
 // The outer sparks form a spherical shock front around the shaped core.
 if(kind>=0. && data.y>.84){
   float z=2.*fract(data.y*6.25)-1.;
   float az=a*6.283185;
   vec3 dir=vec3(sqrt(1.-z*z)*vec2(cos(az),sin(az)),z);
   float flight=max(0.,t-.11*fract(a*39.));
   p=dir*(1.-exp(-flight*3.4))*(1.12+.16*sin(az*18.));
   p.y-=flight*flight*.24;
   amp=(1.-smoothstep(.22,1.05,flight))*.68;
 }else if(kind>0. && kind!=3. && kind!=7.){
   p.z+=.085*sin(a*115.)+.08*cos(b*73.);
   float turn=.34*sin(1.85*t);
   p.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p.xz;
 }
 p.x+=.036*t*t;
 p+=.009*vec3(sin(a*144.),cos(b*77.),sin(b*92.));
 vec4 mv=modelViewMatrix*vec4(p*scale,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=px*(2.+4.*b)*clamp(65./-mv.z,.5,2.);
 light=mix(tint,vec3(1.,.83,.48),.8*(1.-smoothstep(0.,.16,t)))*amp*(.72+.28*sin(age*15.+b*50.));
 }`,
    fragmentShader: `varying vec3 light;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(light*(exp(-d*d*5.)+1.8*exp(-d*d*34.)),1.);}`,
  });
  const points = new T.Points(g, mat);
  points.frustumCulled = false;
  return points;
}
