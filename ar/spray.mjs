// Measure gravity through the same projection that places the waterline.
// This also covers a sideways gallery and a rolled AR camera.
export function paintingDown(project){
 const [x,y]=project(.5,.25),[bx,by]=project(.5,.75)
 const length=Math.hypot(bx-x,by-y)
 return Number.isFinite(length)&&length>1e-6?[(bx-x)/length,(by-y)/length]:[0,1]
}
export function sprayLens(spill){
 const lens=document.createElement('canvas')
 lens.setAttribute('aria-hidden','true')
 lens.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:50'
 lens.hidden=true
 document.body.append(lens)
 const ctx=lens.getContext('2d')
 const bead=document.createElement('canvas')
 bead.width=bead.height=100
 const g=bead.getContext('2d')
 const circle=(x,y,r,paint)=>{
  g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=paint;g.fill()
 }
 // A dark meniscus, a lower caustic and a pair of reflected highlights.
 const rim=g.createRadialGradient(50,54,0,50,50,42)
 for(const [f,c] of [[0,'#bddaea0c'],[.64,'#abc0c522'],[.89,'#19283863'],[.97,'#14263594'],[1,'#f1faff32']])
  rim.addColorStop(f,c)
 g.shadowColor='#051c2c99';g.shadowBlur=6;g.shadowOffsetY=4
 circle(50,50,42,rim)
 g.shadowColor='transparent'
 g.clip()
 const light=g.createRadialGradient(58,85,1,58,85,33)
 light.addColorStop(0,'#fffdeac9')
 light.addColorStop(1,'#deedf500')
 circle(58,85,33,light)
 g.strokeStyle='#f3fafcd4';g.lineWidth=4;g.lineCap='round'
 g.beginPath();g.arc(50,50,36,3.66,4.57);g.stroke()
 circle(31,26,5,'#ffffffed');circle(42,22,2,'#ffffffbc')
 let seed=4983
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 // Soft scatter at the base of the plume. Reuse a small brush instead
 // of blurring the entire camera layer on every frame.
 const mist=document.createElement('canvas')
 mist.width=mist.height=48
 const m=mist.getContext('2d')
 const haze=m.createRadialGradient(24,24,0,24,24,24)
 haze.addColorStop(0,'#fff7e2')
 haze.addColorStop(.42,'#f2eee49c')
 haze.addColorStop(1,'#e6eff600')
 m.fillStyle=haze
 m.fillRect(0,0,48,48)
 // A single launch and trajectory for each airborne fleck. Only the first
 // twenty have enough forward momentum to reach the glass.
 const drops=Array.from({length:420},(_,i)=>{
  const size=i<7?.55+.45*rand():.15+.36*rand()**2
  return {u:.29+.36*rand(),v:.85+.04*rand(),x:rand(),y:rand(),
   launch:5.42+.78*rand(),flight:2.65+1.05*rand(),height:.145+.32*rand(),
   size,sticks:i<20,delay:.2+rand()*3,rate:.04+.115*size,phase:rand()*7}
 })
 // Vary the glints independently of their paths and keep the broader
 // haze soft enough to overlap as the plume expands.
 for(const d of drops){
  d.grain=.32+.68*rand()**1.6
  d.light=.42+.48*rand()
  d.fade=.64+.32*rand()
 }
 let last=-1
 const clear=()=>{lens.hidden=true;last=-1}
 function update(t,project,width=innerWidth,height=innerHeight){
  if(!(t>5.42&&t<24)||!project)return clear()
  const scale=Math.min(2,devicePixelRatio,1800/Math.max(width,height))
  const w=Math.round(width*scale),h=Math.round(height*scale)
  if(w!==lens.width||h!==lens.height){lens.width=w;lens.height=h;last=-1}
  const [gx,gy]=paintingDown(project)
  const fall=Math.hypot(width*gx,height*gy)
  const reset=last<0||t<last
  last=t
  lens.hidden=false
  ctx.setTransform(scale,0,0,scale,0,0)
  ctx.clearRect(0,0,width,height)
  const unit=Math.min(width,height)
  spill?.(ctx,t,project,unit,gx,gy,mist)
  const cap=x=>Math.min(1,Math.max(0,x))
  for(const d of drops){
   const elapsed=t-d.launch
   if(elapsed<0)continue
   const p=elapsed/d.flight
   const r=unit*.024*d.size
   const x=d.x*width,y=d.y*height
   if(!d.sticks&&p>=d.fade)continue
   if(reset)d.travel=0
   if(p<1){
    const [sx,sy]=project(d.u,d.v)
    // Perspective compresses most of the flight into fine mist.
    // Follow the same projected arc up to the instant of lens contact.
    const k=p/(3.4-2.4*p)
    const a=4*fall*d.height
    const arc=a*k*(1-k)
    const px=sx+k*(x-sx)-gx*arc,py=sy+k*(y-sy)-gy*arc
    const near=d.sticks?cap((p-.64)/.36):0
    const focus=near*near*(3-2*near)
    const opacity=cap(p*6)*(d.sticks?1:cap((d.fade-p)*4))
    const scatter=opacity*(1-focus)
    if(d.grain<.5){
     const spread=unit*(.048+.095*k)
     ctx.globalAlpha=.022*scatter
     ctx.drawImage(mist,px-spread,py-spread,2*spread,2*spread)
    }
    const grain=Math.max(.6,unit*.0017)*d.grain*(1+1.18*k)
    ctx.globalAlpha=scatter*d.light
    ctx.fillStyle='#fff4da'
    ctx.beginPath()
    ctx.arc(px,py,grain,0,Math.PI*2)
    ctx.fill()
    if(focus>0){
     const size=r*(.08+.92*k*k)
     ctx.globalAlpha=opacity*focus*(.63+.34*d.size)
     ctx.setTransform(scale*gy,-scale*gx,scale*gx,scale*gy,scale*px,scale*py)
     ctx.drawImage(bead,-size,-size,2*size,2*size)
     ctx.setTransform(scale,0,0,scale,0,0)
    }
    continue
   }
   if(!d.sticks)continue
   const age=elapsed-d.flight
   const drain=Math.max(0,age-d.delay)
   // Accumulate only new travel along gravity. A small change in tracked
   // angle must never swing the entire previous path across the glass.
   const travel=d.rate*drain*drain/(drain+2.3)
   if(!d.travel){d.travel=0;d.dx=0;d.dy=0;d.distance=0}
   const step=fall*(travel-d.travel)
   d.travel=travel
   d.dx+=gx*step;d.dy+=gy*step;d.distance+=step
   const distance=d.distance
   const tail=Math.min(distance,9*r)
   const drift=a=>r*.47*(Math.sin(d.phase+.021*a)-Math.sin(d.phase))
   // Draw the trail, elongated bead and highlights in painting coordinates.
   ctx.setTransform(scale*gy,-scale*gx,scale*gx,scale*gy,scale*(x+d.dx),scale*(y+d.dy))
   const opacity=cap((24-t)/2)*(.63+.34*d.size)
   if(tail>2){
    ctx.lineCap='round'
    ctx.lineWidth=.52*r
    ctx.strokeStyle='#caedff'
    for(let i=0;i<9;i++){
     ctx.globalAlpha=.19*opacity*(1-i/9)
     const a=distance-tail*i/9,b=a-tail/9
     ctx.beginPath();ctx.moveTo(drift(a),a-distance);ctx.lineTo(drift(b),b-distance);ctx.stroke()
    }
   }
   const rx=r*(1+.42*Math.exp(-age*14)),ry=r*(1+.55*cap(drain))
   ctx.globalAlpha=opacity
   ctx.drawImage(bead,drift(distance)-rx,-ry,2*rx,2*ry)
   ctx.setTransform(scale,0,0,scale,0,0)
  }
  ctx.globalAlpha=1
 }
 return {lens,update,clear}
}
