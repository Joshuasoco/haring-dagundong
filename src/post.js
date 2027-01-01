import * as T from "three";
export function post(renderer, scene, camera) {
  const buffer = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
  });
  const bloom = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const quad = new T.PlaneGeometry(2, 2),
    eye = new T.Camera();
  const uniforms = {
    image: { value: buffer.texture },
    glow: { value: bloom.texture },
    stepUV: { value: new T.Vector2() },
    clock: { value: 0 },
    sight: { value: new T.Vector4() },
    heat: { value: 0 },
    strength: { value: 0 },
  };
  function pass(code) {
    return new T.Mesh(
      quad,
      new T.ShaderMaterial({
        uniforms,
        depthWrite: false,
        depthTest: false,
        vertexShader:
          "varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: `varying vec2 coord;uniform sampler2D image,glow;uniform vec2 stepUV;
 uniform vec4 sight;
 uniform float clock,heat,strength;
 void main(){${code}}`,
      }),
    );
  }
  const bright = pass(`
 vec3 c=vec3(0.);
 for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){
 vec3 col=texture2D(image,coord+vec2(float(i),float(j))*stepUV*1.45).rgb;
 c+=max(vec3(0.),col-.34);}
 gl_FragColor=vec4(c/9.,1.);`);
  const grade = pass(`
 vec2 p=coord;
 float glass=1.;
 if(sight.w>0.){
   vec2 delta=coord-vec2(.5,sight.z);
   float radius=length(delta*vec2(stepUV.y/stepUV.x,1.))/sight.w;
   float lens=1.-smoothstep(.99,1.,radius);
   p=mix(p,sight.xy+delta*(.625+.05*radius*radius),lens);
   glass=mix(.22,1.-.54*smoothstep(.68,1.,radius),lens);
 }
 p.x+=heat*.0019*sin(120.*p.y+clock*14.)*sin(45.*p.x-clock*5.);
 vec3 c=texture2D(image,p).rgb;
 vec3 b=vec3(0.);
 for(int i=0;i<8;i++){
 float a=float(i)*.785398;
 vec2 d=vec2(cos(a),sin(a))*stepUV;
 b+=texture2D(glow,p+d*(i%2==0?4.:9.)).rgb;
 }
 c+=b*strength*.125;
 c*=vec3(1.03,.99,1.04)*(1.03-.54*dot(p-.5,p-.5));
 gl_FragColor=vec4(c*glass,1.);
 #include <colorspace_fragment>
 `);
  return (time, quality, kick, reduce, sight) => {
    const { width: w, height: h } = renderer.domElement;
    const samples = quality === 2 ? 2 : 0;
    if (buffer.samples !== samples) {
      buffer.dispose();
      buffer.samples = samples;
    }
    buffer.setSize(w, h);
    bloom.setSize(Math.ceil(w / 5), Math.ceil(h / 5));
    uniforms.stepUV.value.set(1 / w, 1 / h);
    uniforms.sight.value.copy(sight);
    uniforms.clock.value = time;
    uniforms.heat.value = quality === 2 && !reduce ? kick : 0;
    uniforms.strength.value = reduce ? 0.13 : 0.52;
    renderer.setRenderTarget(buffer);
    renderer.render(scene, camera);
    renderer.setRenderTarget(bloom);
    renderer.render(bright, eye);
    renderer.setRenderTarget(null);
    renderer.render(grade, eye);
  };
}
