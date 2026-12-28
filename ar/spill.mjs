import {sprayLens} from './spray.mjs?v=spill1'

// The low, heavy part of the crown passes over the gilt and falls
// short of the lens. Its dimensions follow the tracked painting.
export function arSpray(){
 let seed=7259
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const water=Array.from({length:780},()=>{
  const side=2*random()-1
  const high=random()
  const lateral=.055+.36*random()**1.6
  return {
   u:.46+.178*side+.08*(random()-.5),v:.85+.056*random(),
   launch:5.45+.26*Math.abs(side)+1.38*random()**1.45,
   vx:side*lateral+.11*(random()-.5),
   lift:.17+.72*high,forward:.15+.27*random(),
   radius:.00085+.0034*random()**2,
   glint:.45+.54*random(),haze:random()<.19
  }
 })
 return sprayLens((ctx,t,project,unit,gx,gy,mist)=>{
  if(t<5.45||t>10.7)return
  const [left,top]=project(.08,.88),[right,bottom]=project(.92,.88)
  const [cx,cy]=project(.5,.88),[hx,hy]=project(.5,.28)
  const spanX=(right-left)/.84,spanY=(bottom-top)/.84
  const height=Math.hypot(cx-hx,cy-hy)/.6
  if(!Number.isFinite(height+spanX+spanY)||height<1)return
  const size=Math.min(unit,height)
  const scale=ctx.getTransform().a
  const width=ctx.canvas.width/scale,h=ctx.canvas.height/scale
  for(const d of water){
   const age=t-d.launch
   if(age<=0||age>=3.5)continue
   // Project the launch inside the aperture, then follow the arc on
   // the camera layer, free of the clipping plane at the painting edge.
   const [x,y]=project(d.u,d.v)
   const zoom=1+d.forward*age
   const fall=height*age*(.395*age-d.lift)
   const advance=age*d.vx
   const px=cx+(x-cx+spanX*advance)*zoom+gx*fall
   const py=cy+(y-cy+spanY*advance)*zoom+gy*fall
   if(px<-.12*unit||py<-.12*unit||px>width+.12*unit||py>h+.12*unit)continue
   const opacity=d.glint*Math.min(1,age*4,(3.5-age)*2)
   if(d.haze){
    const s=size*(.045+.023*age)
    ctx.globalAlpha=.062*opacity
    ctx.drawImage(mist,px-s,py-s,2*s,2*s)
   }
   // Short, warm brush marks lengthen with speed on the descent.
   const reach=(.008+.012*d.glint)*(1+age*.22)
   const vx=d.vx*(2*zoom-1),vy=height*(.79*age-d.lift)
   const dx=reach*((x-cx)*d.forward+spanX*vx+gx*vy)
   const dy=reach*((y-cy)*d.forward+spanY*vx+gy*vy)
   const r=size*d.radius*zoom
   // Taper the airborne paint into the trailing tip. Put a cool edge
   // only on the shaded side so it reads on both dark and pale walls.
   const length=Math.max(.01,Math.hypot(dx,dy))
   const nx=-dy*r/length,ny=dx*r/length
   const bx=px+dx*r/length,by=py+dy*r/length
   ctx.beginPath()
   ctx.moveTo(px-dx,py-dy)
   ctx.lineTo(px+nx,py+ny)
   ctx.lineTo(bx+.58*nx,by+.58*ny)
   ctx.lineTo(bx-nx,by-ny)
   ctx.globalAlpha=opacity*.55
   ctx.fillStyle='#827e73'
   ctx.fill()
   ctx.beginPath()
   ctx.moveTo(px-dx,py-dy)
   ctx.lineTo(px+.66*nx,py+.66*ny)
   ctx.lineTo(bx,by)
   ctx.lineTo(px-.85*nx,py-.85*ny)
   ctx.globalAlpha=opacity
   ctx.fillStyle=d.haze?'#fffdf0':'#fff0d1'
   ctx.fill()
  }
  ctx.globalAlpha=1
 })
}
