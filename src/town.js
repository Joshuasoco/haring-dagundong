import * as T from 'three'
const rand=T.MathUtils.seededRandom,pi=Math.PI
export function texture(size,paint){
 const c=document.createElement('canvas');c.width=c.height=size
 paint(c.getContext('2d'),size)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
export function town(scene){
 scene.fog=new T.FogExp2(0x413862,.009)
 scene.add(new T.HemisphereLight(0xb6baff,0xf98753,1.05))
 const key=new T.DirectionalLight(0xffdaa8,1.4);key.position.set(-8,8,8);scene.add(key)
 const lights=Array.from({length:4},()=>{const l=new T.PointLight(0,0,140,1.45);scene.add(l);return l})
 const blocks=[[],[]],wood=0x542f35,dark=0x231928,amber=0xffb74e
 function box(x,y,z,w,h,d,color,lit=0,rx=0,rz=0){
 const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,0,rz))
 m.scale(new T.Vector3(w,h,d));m.setPosition(x,y,z);blocks[lit].push([m,color])
 }
 function wire(a,b,width,col,lit=0){
 const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p)
 const m=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()))
 m.scale(new T.Vector3(width,v.length(),width));m.setPosition(p.lerp(q,.5));blocks[lit].push([m,col])
 }
 const glow=texture(128,g=>{
 const grad=g.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#fff');grad.addColorStop(.13,'#ffcc73aa');grad.addColorStop(.5,'#ff902932');grad.addColorStop(1,'#ff551100')
 g.fillStyle=grad;g.fillRect(0,0,128,128)
 })
 const beams=new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 function flare(x,y,z,r){const o=new T.Sprite(beams);o.position.set(x,y,z);o.scale.setScalar(r);scene.add(o)}
 function star(x,y,z){
 const v=i=>[x+.67*Math.sin(i*pi*.4),y+.67*Math.cos(i*pi*.4),z]
 for(let i=0;i<5;i++){
 wire(v(i),v(i+2),.052,0xff611c,1)
 wire(v(i),[x,y,z],.102,0xffee97,1)
 }
 for(const s of [-1,1])for(let i=-1;i<2;i++)wire([x+s*.38,y-.48,z],[x+s*.45+.06*i,y-1-.12*rand(),z],.041,i?amber:0xff4224,1)
 flare(x,y,z+.04,3.5)
 }
 for(const s of [-1,1]){
 box(s*12,.08,-36,9,.16,116,0x55475a)
 for(let i=0;i<13;i++){
 const z=11-i*8,h=4.7+rand()*2,x=s*(10.7+rand()*.75)
 box(x,h/2,z,5,h,7.7,[0xaf7866,0x765458,0x71657b,0xc98c62][i%4])
 box(x-s*.28,h*.76,z,5.3,h*.48,7.85,wood)
 for(const yy of [h*.51,h*.58,h*.92,h])box(x-s*.35,yy,z,5.7,.13,8,dark)
 for(let j=-3;j<=3;j++){
 const X=x-s*2.96,Y=h*.76,Z=z+j
 box(X,Y,Z,.12,h*.27,.87,rand()<.22?0x543235:rand()<.6?amber:0xffdc94,1)
 for(let l=-1;l<=1;l++){
 box(X-.09*s,Y,Z+l*.24,.05,h*.27,.035,wood)
 box(X-.08*s,Y+l*.34,Z,.05,.032,.94,wood)
 }
 box(x-s*2.53,1.55,Z,.08,2.82,.85,j%3?dark:wood)
 box(X-s*.45,h*.515,Z,.21,.38,.14,dark)
 }
 for(const a of [-1,1]){
 box(x-s*.2,h+.54,z+a*2.2,6.7,.18,4.75,i%2?0x59304a:0x3a344e,0,a*.285)
 box(x-s*2.83,1.65,z+a*3.45,.42,3.3,.38,0x855644)
 }
 const pole=s*6.95
 box(pole,2.6,z, .1,5.2,.1,dark)
 box(pole-s*.54,5.1,z,1.17,.07,.08,dark)
 star(pole-s*1,4.33,z)
 box(pole,2.55,z,.28,.48,.28,amber,1);flare(pole,2.55,z+.2,2.7)
 if(i%3===0){
 box(s*7.42,4,z,.16,8,.16,dark);box(s*7.42,7.8,z,1.6,.12,.12,dark)
 for(const u of [-.5,0,.5]){
 const v=j=>[s*7.42+u,7.94-1.1*Math.sin(j*pi/10),z-j*2.4]
 for(let j=0;j<10;j++)wire(v(j),v(j+1),.024,0x100f1c)
 }
 }
 }
 }
 // Plaza, bell tower and mountain ridges
 for(let i=-9;i<=9;i++){
 const x=i*16
 const o=new T.Mesh(new T.ConeGeometry(38,46+rand()*31,9),new T.MeshBasicMaterial({color:0x131635,fog:false}))
 o.position.set(x,-5,-150-rand()*28);scene.add(o)
 }
 for(let j=0;j<3;j++){
 const w=7-j*1.45
 box(2,3+j*5,-69,w,5,w,0x764953)
 for(const sign of [-1,1]){
 box(2+sign*(w*.5-.15),3+j*5,-69+w*.5,.34,5,.3,wood)
 box(2+sign*w*.21,3+j*5,-68.94+w/2,1.02,2.84,.16,dark)
 }
 box(2,5+j*5,-69,w+.2,.18,w+.2,dark);box(2,5.5+j*5,-69,w+.6,.45,w+.6,wood)
 for(const s of [-1,1])box(2+s*w*.21,3+j*5,-68.8+w/2,.74,2.3,.06,amber,1)
 }
 box(2,17,-69,.22,3,.22,amber,1);box(2,17.6,-69,2,.22,.22,amber,1)
 const dome=new T.Mesh(new T.SphereGeometry(2.3,16,12),new T.MeshLambertMaterial({color:0x405175}))
 dome.position.set(2,15.4,-69);scene.add(dome)
 box(2,18.7,-69,.24,3,.24,amber,1);box(2,19,-69,1.9,.2,.2,amber,1)
 for(const s of [-1,1]){
 for(let j=0;j<5;j++){
 const x=s*(4.8+rand()*2),z=-20-j*10
 box(x,2,z,.32,4,.32,wood)
 for(let i=0;i<9;i++){
 const leaf=new T.Mesh(new T.IcosahedronGeometry(1.05),new T.MeshLambertMaterial({color:i%2?0x224943:0x142637}))
 leaf.position.set(x+rand()*2-1,3.8+rand()*1.7,z+rand()*2-1);scene.add(leaf)
 }
 }
 }
 for(let i=0;i<27;i++){
 const x=(i-13)*.55,y=5.3+.032*x*x
 box(x,y,-9,.56,.035,.04,dark,0,0,.064*x)
 box(x,y-.13,-9,.114,.17,.114,i%3?0xffce73:0xff6d31,1)
 if(i%2)flare(x,y-.1,-8.9,1.1)
 }
 // Painted jeepney
 const jeep=(x,y,z,w,h,d,c,l)=>box(x-4.25,y,z+6,w,h,d,c,l)
 jeep(0,.8,0,2.5,1.05,6,0xc32b28)
 jeep(0,1.75,-.6,2.44,1.12,4.8,0x142039)
 jeep(0,2.39,-.6,2.77,.18,5.16,0x86aeb6)
 jeep(0,.58,3.11,2.68,.22,.29,0xb6b7cb)
 for(let j=-4;j<=4;j++)jeep(j*.12,1,3.08,.064,.68,.08,0xe3d9c4)
 for(const s of [-1,1]){
 jeep(s*.9,1,3.06,.38,.32,.1,0xffecad,1);flare(s*.9-4.25,1,9.18,1.75)
 for(let j=0;j<6;j++)jeep(s*1.24,1.84,1.9-j*.96,.09,1,.09,amber)
 jeep(s*1.27,1.24,0,.04,.12,6,amber,1)
 for(const z of [-2,2]){
 const tire=new T.Mesh(new T.CylinderGeometry(.49,.49,.33,18),new T.MeshLambertMaterial({color:dark}))
 tire.rotation.z=pi/2;tire.position.set(s*1.19-4.25,.52,z+6);scene.add(tire)
 jeep(s*1.37,.52,z,.04,.38,.38,0xb6c5d1)
 }
 }
 blocks.forEach((list,i)=>{
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),i?new T.MeshBasicMaterial():new T.MeshLambertMaterial(),list.length)
 list.forEach(([matrix,c],j)=>{mesh.setMatrixAt(j,matrix);mesh.setColorAt(j,new T.Color(c))})
 scene.add(mesh)
 })
 const road=new T.Mesh(new T.PlaneGeometry(220,220),new T.ShaderMaterial({
 uniforms:{flash:{value:new T.Color(0)},source:{value:new T.Vector3()}},
 vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 p;uniform vec3 flash,source;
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
 gl_FragColor=vec4(col,1.);}`
 }))
 road.rotation.x=-pi/2;scene.add(road)
 return (shots,time,reduce)=>{
 lights.forEach(l=>l.intensity=0)
 let j=0
 const u=road.material.uniforms;u.flash.value.set(0)
 for(const s of shots){
 if(s.pos||j>=lights.length)continue
 const t=time-s.start,f=(1-Math.exp(-t*10))*Math.exp(-t*1.8)*(reduce?.19:1)
 const l=lights[j++];l.position.copy(s.mesh.position);l.position.y*=.55
 l.color.set(s.mesh.material.uniforms.kind.value===-2?0xff3761:s.color);l.intensity=2400*f
 u.source.value.copy(s.mesh.position);u.flash.value.add(l.color.clone().multiplyScalar(f*.8))
 }
 }
}
