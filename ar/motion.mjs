// Filter the four projected corners as a single observation. A new render
// of the same tracker sample must never count as evidence for a jump.
const delta=(a,b)=>a.map((p,i)=>({x:p.x-b[i].x,y:p.y-b[i].y}))
const size=v=>Math.max(...v.map(p=>Math.hypot(p.x,p.y)))
const add=(a,v,k)=>a.map((p,i)=>({x:p.x+k*v[i].x,y:p.y+k*v[i].y}))
export function motionFilter(){
 let position,observed,velocity,last,token,pending,scale
 return (points,time,sample,span,reach=1)=>{
  if(!points){position=null;return}
  const dt=time-last
  if(!position||dt>300||scale!==span){
   position=observed=points
   velocity=delta(points,points)
   scale=span
   pending=null
   last=time
   token=sample
   return points
  }
  if(token===sample||dt<=0)return position
  token=sample
  last=time
  // Estimate range from the accepted full painting, even on detail
  // anchors. Use the nearer side so foreshortening cannot mimic distance.
  const height=Math.max(...[0,1].map(i=>Math.hypot(
   position[i].x-position[3-i].x,position[i].y-position[3-i].y)))
  const t=Math.min(1,Math.max(0,(height/span-.6)/.8))
  const near=t*t*(3-2*t)
  const tolerance=(.018+.00026*dt)*(1.85-1.25*near)
  const predicted=add(position,velocity,Math.min(dt,70))
  const residual=delta(points,predicted)
  const error=size(residual)/(span*reach)
  // Allow more travel between slow tracker updates. A second reading
  // close to the candidate or continuing in its direction confirms a pan.
  const movement=size(delta(points,observed))/(span*reach)
  if(error>tolerance && movement>.019-.010*near && error>size(velocity)*dt*1.05/(span*reach)){
   const step=delta(points,position)
   const consistent=pending && size(delta(points,pending))<.8*size(step)
   if(!consistent){
    pending=points
    position=add(position,velocity,Math.min(dt,40)*.5)
    velocity=velocity.map(p=>({x:p.x*.4,y:p.y*.4}))
    return position
   }
  }
  observed=points
  pending=null
  const tau=6+7*near+(66+90*near)/(1+(error/(.010+.007*near))**2)
  const gain=1-Math.exp(-dt/tau)
  const next=add(predicted,residual,gain)
  const speed=delta(next,position)
  const factor=Math.min(1/Math.max(dt,12),span*.004/Math.max(.001,size(speed)))
  velocity=speed.map((p,i)=>({x:.45*velocity[i].x+.55*p.x*factor,y:.45*velocity[i].y+.55*p.y*factor}))
  position=next
  return position
 }
}
