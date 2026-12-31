import * as T from 'three'
export const names=['Kwitis','Parol','Sampaguita','Jeepney','Agila','Banderitas','Mayon','Korona']
const R=Math.random, tau=2*Math.PI, S=Math.sin,C=Math.cos
export const colors=[0xff9c36,0xff4058,0xdfebff,0x42e4ff,0xffb457,0xff489e,0xff6527,0xffce45]
const gold=0xffb441,cream=0xfff5c6
function sample(k,i){
 const t=R(),a=t*tau,s=i%2?1:-1
 if(k===1){
  if(i%5===0)return [s*(.52+.09*S(t*10)),-.28-t*.66,.1*S(6*t),i%3?gold:0xff394f,1]
  function vertex(n){const r=n%2?.4:.92;return [S(n*tau/10)*r,C(n*tau/10)*r,0]}
  const n=Math.floor(R()*10),p=vertex(n),q=i%3?vertex(n+1):[0,0,i%4?.26:-.26]
  return [...p.map((v,j)=>v+(q[j]-v)*t),i%3?gold:0xff394f,0]
 }
 if(k===2){
 const b=(i%5)*tau/5,r=.41*(1-C(a)),w=.285*S(a)*(i%4?1:R())
 return [r*S(b)+w*C(b),r*C(b)-w*S(b),.23*C(a)+w*w*2,i%9?0xe0f3ff:gold,0]
 }
 if(k===3){
 const wheel=i%5===0
 if(wheel)return [s*.55+.145*C(a),-.24+.145*S(a),.14,gold,0]
 const lines=[
 [-.94,-.22,.91,-.22],[.91,-.22,.91,.03],[.91,.03,.57,.09],[.57,.09,.43,.35],[-.98,.35,.49,.35],[-.94,.35,-.94,-.22],[-.94,.06,.56,.06],[-.94,-.09,.87,-.09],[-.95,.43,.42,.43],
 ...Array.from({length:6},(_,j)=>[j*.23-.8,.07,j*.23-.8,.34])]
 const [x,y,u,v]=lines[Math.floor(R()*lines.length)]
 return [x+(u-x)*t,y+(v-y)*t,.08,i%3?0xd7faff:0x3ecaff,0]
 }
 if(k===4){
 const h=R(),j=Math.floor(R()*20),r=j/20
 if(i%4)return [s*(.05+r*.85+t*.22),.08+.42*Math.sin(r*2.2)-t*(.62-.42*r)+.018*h,.24*S(r*4),i%7?0xeab16a:cream,1]
 if(i%8===0)return [(h-.5)*(.12+t*.32),-.13-.46*t,-t*.12,cream,0]
 if(R()<.24)return [.11+.16*t,.14-.09*t,.19,gold,0]
 if(R()<.4)return [t*.17-.19,.32-.025*(i%5)-.14*t,.18,cream,0]
 return [.115*C(a)+.04,.12+.17*S(a),.18,i%5?cream:gold,0]
 }
 if(k===5){
 const j=i%9,h=R(),x=(j-4)*.23+(h-.5)*.2*(1-t)
 return [x,s*.29+.39*x*x-.26*t,.21*S(5*x),[0xff385b,gold,0x4cedff,0x4eff9b,0xff62e9][j%5],0]
 }
 if(k===6){
 if(i%3===0)return [.12*C(a)*(1+t*3),.17+.8*t-.57*t*t,.27*S(a),0xff4819,1]
 const r=.065+.9*t,b=(i%49)*tau/49
 return [r*C(b),.17-.77*t,r*S(b),i%4?gold:0xff5314,0]
 }
 if(k===7){
 const n=i%12,b=(n+t)*tau/12
 if(i%5===0)return [.68*C(a),-.32-R()*.11,.68*S(a),gold,0]
 if(i%7===0)return [.67*C(a),-.45-R()*1.2,.67*S(a),gold,2]
 const h=n%2?t:1-t
 return [(.66+h*.18)*C(b),-.29+(.68-.22*S(b))*h,(.66+h*.18)*S(b),i%4?gold:0xff6826,1]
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
 if(kind==2.){p.xy*=.45+.55*smoothstep(0.,.85,t);p.y-=.15*t;p.z+=.16*sin(t*3.+p.x);}
 if(kind==3.){amp*=smoothstep(0.,.09,t-.38*(p.x+1.));p.x+=.46*(t-1.3);p.y+=.035*sin(t*11.);}
 if(kind==4.){if(data.z>0.)p.y+=abs(p.x)*.35*sin(t*6.);p.y+=.1*t;}
 if(kind==5.){amp*=smoothstep(0.,.1,t-.38*(p.x+1.));p.y+=sin(t*5.+p.x*6.)*.05;}
 if(kind==6.){if(data.z>0.){float v=fract(a+t*.73);p.x*=v;p.y=.17+2.55*v-2.2*v*v;}else p.y+=.04*sin(17.*t+a*6.);}
 if(kind==7.){float b1=t*.53;p.xz=mat2(cos(b1),sin(b1),-sin(b1),cos(b1))*p.xz;p.y+=.16*p.z;if(data.z>1.){p.y=-.41-1.3*fract(a+.6*t);amp*=smoothstep(.55,1.6,t);}}
 float u=max(0.,t-1.95-.42*b);
 p*=1.-exp(-8.*max(0.,t));
 p+=vec3(.12+.22*sin(b*75.),-.4*u-.26*a,cos(a*28.)*.22)*u;
 amp*=smoothstep(0.,.33,t)*(1.-smoothstep(0.,1.15,u))*.54;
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
