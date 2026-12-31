import * as T from 'three'
export const names=['Kwitis','Parol']
const R=Math.random, tau=2*Math.PI, S=Math.sin,C=Math.cos
export const colors=[0xff9c36,0xff4058]
const gold=0xffb441,cream=0xfff5c6
function sample(k,i){
 const t=R(),a=t*tau,s=i%2?1:-1
 if(k===1){
  if(i%5===0)return [s*(.52+.09*S(t*10)),-.28-t*.66,.1*S(6*t),i%3?gold:0xff394f,1]
  function vertex(n){const r=n%2?.4:.92;return [S(n*tau/10)*r,C(n*tau/10)*r,0]}
  const n=i%10,p=vertex(n),q=i%3?vertex(n+1):[0,0,i%4?.26:-.26]
  return [...p.map((v,j)=>v+(q[j]-v)*t),i%3?gold:0xff394f,0]
 }
 const n=i%128,h=1-2*(n+.5)/128,r=Math.sqrt(1-h*h),b=n*2.39996
 return [r*C(b),h,r*S(b),i%7?k===-2?0xff344e:gold:cream,0]
}
export function shell(k,count,size){
 const g=new T.BufferGeometry(),p=[],c=[],data=[]
 for(let i=0;i<count;i++){
  const [x,y,z,col,part]=sample(k,i)
  p.push(x,y,z);c.push(...new T.Color(col).toArray());data.push(R(),R(),part)
 }
 for(const [name,arr] of Object.entries({position:p,tint:c,data}))g.setAttribute(name,new T.Float32BufferAttribute(arr,3))
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{age:{value:0},kind:{value:k},scale:{value:size},px:{value:1}},
 vertexShader:`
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
 float u=max(0.,t-1.95-.42*b);
 p*=1.-exp(-8.*max(0.,t));
 p+=vec3(.12+.22*sin(b*75.),-.4*u-.26*a,cos(a*28.)*.22)*u;
 amp=smoothstep(0.,.33,t)*(1.-smoothstep(0.,1.15,u))*.54;
 }
 p.x+=.036*t*t;
 p+=.009*vec3(sin(a*144.),cos(b*77.),sin(b*92.));
 vec4 mv=modelViewMatrix*vec4(p*scale,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=px*(2.+4.*b)*clamp(65./-mv.z,.5,2.);
 light=tint*amp*(.72+.28*sin(age*15.+b*50.));
 }`,
 fragmentShader:`varying vec3 light;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(light*(exp(-d*d*5.)+1.8*exp(-d*d*34.)),1.);}`})
 const points=new T.Points(g,mat);points.frustumCulled=false;return points
}
