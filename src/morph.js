export function morph(reduce){
 const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
 document.body.append(canvas);canvas.width=innerWidth;canvas.height=innerHeight
 const w=canvas.width,h=canvas.height
 function raster(bay){
 g.clearRect(0,0,w,h);g.textAlign='center';g.fillStyle='white'
 g.font=bay?Math.min(w*.093,h*.11)+'px "Noto Sans Tagalog"':'800 '+Math.min(w*.12,h*.14)+'px Cinzel'
 if(bay)g.fillText('ᜑᜇᜒᜅ᜔ ᜇᜄᜓᜈ᜔ᜇᜓᜅ᜔',w/2,h*.45)
 else {g.fillText('HARING',w/2,h*.35);g.fillText('DAGUNDONG',w/2,h*.51)}
 const d=g.getImageData(0,0,w,h).data,pts=[]
 for(let i=3;i<d.length;i+=4)if(d[i]>75)pts.push([(i>>2)%w,Math.floor((i>>2)/w)])
 return pts
 }
 const from=raster(true),to=raster(false);raster(true)
 const start=performance.now()
 function animate(ms){
 const t=Math.min(1,(ms-start-1700)/1500)
 if(t>=1){canvas.remove();return}
 if(t>0&&!reduce&&from.length&&to.length){
 g.clearRect(0,0,w,h);g.fillStyle='#ffdf96'
 const v=t*t*(3-2*t)
 for(let i=0;i<18000;i++){
 const [x,y]=from[(i*173)%from.length],[u,l]=to[(i*227)%to.length]
 g.fillRect(x+(u-x)*v,y+(l-y)*v+Math.sin(i*30)*Math.sin(t*3.14)*35,1.7,1.7)
 }
 }
 requestAnimationFrame(animate)
 }
 requestAnimationFrame(animate)
}
