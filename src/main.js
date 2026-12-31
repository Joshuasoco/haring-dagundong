import {cracker,serpent} from './story'
import {town,texture} from './town'
import {morph} from './morph'
import './style.css'
import * as T from 'three'
import {shell,names,colors} from './fire'
import * as audio from './sound'
const $=id=>document.getElementById(id),canvas=$('world'),R=Math.random
function fail(){
 $('loading').style.display='grid'
 $('loading').innerHTML='The plaza needs WebGL 2. Enable graphics acceleration or try another browser.<button onclick="location.reload()">Try again</button>'
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()})
if(!canvas.getContext('webgl2')){fail();throw Error('WebGL2 unavailable')}
const renderer=new T.WebGLRenderer({canvas}),scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.1,550)
const lightTown=town(scene)
const moon=new T.Sprite(new T.SpriteMaterial({fog:false,map:texture(512,g=>{
 const halo=g.createRadialGradient(256,256,48,256,256,256)
 halo.addColorStop(0,'#b9dfff77');halo.addColorStop(1,'#8aafff00')
 g.fillStyle=halo;g.fillRect(0,0,512,512)
 g.beginPath();g.arc(256,256,67,0,7);g.fillStyle='#fff5dd';g.fill();g.clip()
 for(let i=0;i<280;i++){g.beginPath();g.arc(180+R()*150,180+R()*150,R()**3*18,0,7);g.fillStyle='#817b990f';g.fill()}
}),depthWrite:false,transparent:true}))
moon.scale.setScalar(69);scene.add(moon)
const sky=document.createElement('canvas');sky.width=2048;sky.height=1200
const pen=sky.getContext('2d'),gradient=pen.createLinearGradient(0,0,0,1200)
;['#03061b','#10194a','#543867','#17152e'].forEach((c,i)=>gradient.addColorStop([0,.43,.77,1][i],c))
pen.fillStyle=gradient;pen.fillRect(0,0,2048,1200)
for(let i=0;i<2500;i++){
 pen.fillStyle='rgba(212,229,255,'+R()*.76+')';pen.beginPath();pen.arc(R()*2048,R()*950,.25+R()**5*1.55,0,7);pen.fill()
}
scene.background=new T.CanvasTexture(sky);scene.background.colorSpace=T.SRGBColorSpace
camera.position.set(0,3,20);camera.rotation.order='YXZ';camera.rotation.x=.27
let now=0,mode='menu',auto=false,choice=0,points=0,last=-1,next=0,held=null,orbit=false,yaw=0,lastX=0
let finish=0,began=0,eclipse=-1,escape=-1
const hero=cracker(scene),dragon=serpent(scene),story=$('story')
document.fonts.load('30px "Noto Sans Tagalog"','ᜑᜇᜒᜅ᜔')
const shots=[],pointers=new Set()
const reduced=$('reduce');reduced.checked=matchMedia('(prefers-reduced-motion: reduce)').matches
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight,false)
}
onresize=resize;resize()
function point(x,y,d=66){
 return new T.Vector3((2*x-1)*d*.577*camera.aspect,(1-2*y)*d*.577,-d).applyQuaternion(camera.quaternion).add(camera.position)
}
function burst(k,pos,size){
 const mesh=shell(k,6500,size);mesh.position.copy(pos);scene.add(mesh)
 mesh.rotation.y=yaw;mesh.rotation.x=.16;shots.push({mesh,start:now,k,color:colors[k]||colors[0]})
 if(k>=0)audio.signature(k)
 if(k>=0)audio.boom(k,pos.clone().sub(camera.position))
}
function remove(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose()}
function fire(x,y,q){
 const k=choice
 const pos=k===7?point(.5,.32):point(.5+(x-.5)*.72,.23+.32*y-.09*q)
 const mesh=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({color:0xffca65,size:.24,blending:T.AdditiveBlending}))
 const coords=new Float32Array(300*3)
 mesh.geometry.setAttribute('position',new T.BufferAttribute(coords,3));mesh.frustumCulled=false
 scene.add(mesh);shots.push({mesh,k,start:now,pos,size:(12+q*7)*Math.min(1,camera.aspect*1.3)})
 audio.launch()
 points=Math.min(8,points+(last===k?.65:1));last=k;$('meter').value=points
 if(k===7){escape=now+.95;mode='rescue';finish=now+3.6;$('hud').hidden=true}
 else if(points===8){
 eclipse=now+2;mode='eclipse';$('hud').hidden=true;
 $('bar').lastChild.disabled=false;select(7)
 $('hint').textContent='Korona unlocked · Launch to rescue the moon'
 }
 next=now+(auto?3.4:.58)
}
function select(k){
 if(k<0||k>=names.length||k===7&&points<8||points===8&&k!==7)return
 choice=k;Array.from($('bar').children).forEach((b,i)=>b.classList.toggle('on',i===k))
}
names.forEach((n,k)=>{let b=document.createElement('button');b.disabled=k===7;b.textContent=n;b.onclick=()=>select(k);$('bar').append(b)})
select(0)
$('mute').onclick=()=>audio.mute($('mute').classList.toggle('on'))
function start(watch){
 audio.unlock();audio.fuse();began=now;mode='intro';auto=watch;last=-1;$('menu').hidden=true;document.querySelector('footer').hidden=true
 $('hud').hidden=true;next=now
 shots.forEach(s=>remove(s.mesh));shots.length=0
}
$('start').onclick=()=>start(false);$('show').onclick=()=>start(true)
onkeydown=e=>{if(+e.key)select(+e.key-1)}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(mode!=='play'||auto)return
 canvas.setPointerCapture(e.pointerId);pointers.add(e.pointerId)
 orbit=e.button===2||pointers.size>1;lastX=e.clientX
 held=orbit?null:now;canvas.onpointermove(e)
}
let aim=[.5,.35]
canvas.onpointermove=e=>{
 if(orbit){yaw-=(e.clientX-lastX)*.004;lastX=e.clientX}
 else aim=[e.clientX/innerWidth,e.clientY/innerHeight]
}
canvas.onpointerup=e=>{
 pointers.delete(e.pointerId)
 if(held!==null&&now>=next)fire(...aim,Math.min(1,now-held))
 held=null;if(!pointers.size)orbit=false
}
canvas.onpointercancel=()=>{pointers.clear();held=null;orbit=false}
function frame(ms){
 now=ms/1000
 const elapsed=now-began
 if(mode!=='menu')audio.score()
 hero(mode==='intro'?elapsed:-1)
 if(mode==='intro'&&elapsed>=3){
 mode='reveal';burst(0,new T.Vector3(0,6,5),4.8);shots.at(-1).slow=true
 }
 if(mode==='reveal'&&elapsed>6.2){mode='play';$('hud').hidden=auto;next=now}
 if(mode==='eclipse'&&now>=eclipse+3.1){mode='play';$('hud').hidden=auto;next=now+(auto?1.4:0)}
 if(mode==='rescue'&&now>escape+.22&&now<escape+1&&!moon.visible)audio.crowd()
 let message=''
 if(mode==="intro")message='Hatinggabi · '+Math.ceil(3-elapsed)
 if(mode==='reveal')message='Make noise to save the moon'
 if(mode==='eclipse'&&now>eclipse)message='Bakunawa!'
 if(auto&&mode==='play'&&points===8)message='Korona · Free the moon'
 story.hidden=!message;story.textContent=message
 const pull=reduced.checked&&elapsed>3?1:Math.min(1,Math.max(0,(elapsed-3)/2.65))
 const progress=pull*pull*(3-2*pull)
 camera.position.y=mode==='menu'?3:1.39+1.61*progress
 camera.rotation.x=mode==='menu'?.27:.27*progress
 camera.rotation.y=yaw
 camera.position.z=mode==="menu"&&!reduced.checked?20+Math.sin(now*.19)*1.7:mode==="menu"?20:15.58+4.42*progress
 if(mode==='rescue'&&now>=finish){mode='name';morph(reduced.checked);finish=now+3.2}
 if(mode==='name'&&now>=finish){
 mode='end';$('menu').hidden=false
 $('actions').innerHTML='<div id="ending">Todo dagundong, walang masasaktan.</div><button id="start">Play again</button>'
 $('start').onclick=()=>location.reload()
 }
 if((mode==='menu'||mode==='end')&&now>=next){
 const side=last===-2?-1:1;last=side===1?-2:-1
 burst(last,point(.5+side*.35,.27+R()*.12),Math.min(19,camera.aspect*20))
 next=now+(reduced.checked?4:1.05)
 }
 if(mode==='play'&&auto&&now>=next){select(points===8?7:Math.floor(points)%7);fire(.22+.56*R(),.55,.85)}
 $('target').hidden=held===null
 if(held!==null)$('target').style.cssText='left:'+aim[0]*100+'%;top:'+aim[1]*100+'%;transform:translate(-50%,-50%) scale('+(1+Math.min(1,now-held))+')'
 for(let i=shots.length-1;i>=0;i--){
 const {mesh,k,start,pos,size}=shots[i],t=(now-start)*(shots[i].slow?.46:1)
 if(t>(pos?.91:3.7)){
 remove(mesh);shots.splice(i,1);if(pos)burst(k,pos,size)
 }else if(pos){
 const buf=mesh.geometry.attributes.position
 for(let j=0;j<buf.count;j++){
 const u=Math.max(0,(t-j*.00084)/.91),r=.23*j/buf.count
 buf.setXYZ(j,pos.x*u+r*(R()-.5),1+(pos.y-1)*u+Math.sin(u*Math.PI)*4,pos.z*u+r*(R()-.5))
 }
 buf.needsUpdate=true
 }else{
 mesh.material.uniforms.age.value=t;mesh.material.uniforms.px.value=renderer.getPixelRatio()*(innerWidth<600?.7:1)
 }
 }
 const swallowed=eclipse<0?-1:now-eclipse,free=escape<0?-1:now-escape
 const center=Math.min(1,Math.max(0,swallowed/1.8))*Math.max(0,1-Math.max(0,free-1)*.55)
 const mx=.71-.21*center,my=.155+.146*center
 moon.position.copy(point(mx,my,183))
 moon.visible=swallowed<2.32||free>.22
 const scale=Math.min(1,Math.max(.02,(2.48-swallowed)*4),1)
 moon.scale.setScalar(69*(free>0?Math.min(1,free*3):scale))
 dragon(swallowed,free,camera,point(mx,my,108))
 lightTown(shots,now,reduced.checked)
 renderer.render(scene,camera)
 requestAnimationFrame(frame)
}
$('loading').querySelector('progress').value=80
document.fonts.ready.then(()=>{$('loading').style.display='none'})
requestAnimationFrame(frame)
