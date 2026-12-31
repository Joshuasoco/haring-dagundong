import * as T from "three";
export function post(renderer, scene, camera) {
  const buffer = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const bloom = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  const quad = new T.PlaneGeometry(2, 2),
    eye = new T.Camera();
  const uniforms = {
    image: { value: buffer.texture },
    glow: { value: bloom.texture },
    zMap: { value: buffer.depthTexture },
    stepUV: { value: new T.Vector2() },
    clock: { value: 0 },
    heat: { value: 0 },
    focus: { value: 0 },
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
        fragmentShader: `varying vec2 coord;uniform sampler2D image,glow,zMap;uniform vec2 stepUV;
 uniform float clock,heat,focus,strength;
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
 p.x+=heat*.0019*sin(120.*p.y+clock*14.)*sin(45.*p.x-clock*5.);
 vec3 c=texture2D(image,p).rgb;
 float blur=focus*smoothstep(.009,.031,abs(texture2D(zMap,p).x-.961));
 vec3 b=vec3(0.);
 for(int i=0;i<8;i++){
 float a=float(i)*.785398;
 vec2 d=vec2(cos(a),sin(a))*stepUV;
 if(blur>.05)c+=texture2D(image,p+d*blur*5.).rgb;
 b+=texture2D(glow,p+d*(i%2==0?4.:9.)).rgb;
 }
 if(blur>.05)c/=9.;
 c+=b*strength*.125;
 c*=vec3(1.03,.99,1.04)*(1.03-.54*dot(p-.5,p-.5));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 `);
  return (time, quality, intro, kick, reduce) => {
    const { width: w, height: h } = renderer.domElement;
    const samples = quality === 2 ? 2 : 0;
    if (buffer.samples !== samples) {
      buffer.dispose();
      buffer.samples = samples;
    }
    buffer.setSize(w, h);
    bloom.setSize(Math.ceil(w / 5), Math.ceil(h / 5));
    uniforms.stepUV.value.set(1 / w, 1 / h);
    uniforms.clock.value = time;
    uniforms.focus.value = quality === 2 && intro ? 1 : 0;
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
