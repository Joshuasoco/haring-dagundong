let ctx,out,fx,noise
export function unlock(){
 if(ctx)return ctx.resume()
 ctx=new AudioContext()
 out=ctx.createGain();fx=ctx.createGain()
 const compressor=ctx.createDynamicsCompressor()
 fx.connect(out).connect(compressor).connect(ctx.destination)
 noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
}
export function mute(on){unlock();out.gain.value=on?0:.68}
function note(type,f,end,d,v,time,bus=fx){
 const a=ctx.currentTime+time,g=ctx.createGain()
 let src
 if(type==='noise'){
  src=ctx.createBufferSource();src.buffer=noise;src.loop=true
  const filter=ctx.createBiquadFilter();filter.frequency.value=f
  src.connect(filter).connect(g)
 }else{
  src=ctx.createOscillator();src.type=type;src.frequency.setValueAtTime(f,a);src.frequency.exponentialRampToValueAtTime(end,a+d);src.connect(g)
 }
 g.gain.setValueAtTime(.0001,a);g.gain.linearRampToValueAtTime(v,a+Math.min(.018,d/6));g.gain.exponentialRampToValueAtTime(.0001,a+d)
 g.connect(bus);src.start(a);src.stop(a+d+.01)
}
export function launch(){
 note('noise',1400,0,.65,.55,0)
 note('sine',610,2400,1,.11,.04)
}
export function boom(k,pos){
 const t=Math.min(1.2,pos.length()/343)
 const pan=ctx.createPanner()
 pan.positionX.value=pos.x;pan.positionY.value=pos.y;pan.positionZ.value=pos.z;pan.refDistance=65;pan.connect(fx)
 for(const [delay,vol] of [[t,1],[t+.31,.21],[t+.58,.08]]){
 note('sine',121,32,1.6,.8*vol,delay,pan)
 note('noise',460,0,1.4,1.3*vol,delay,pan)
 }
 for(let i=0;i<30;i++)note('noise',5800,0,.09,.11,t+.25+Math.random()*1.5,pan)
 if(!k)for(let i=0;i<5;i++)note('noise',1650,0,.27,.74,t+.18*i,pan)
 if(k===1)for(let i=0;i<5;i++)note('sine',880+i*220,870+i*220,.8,.07,t+i*.1,pan)
}
