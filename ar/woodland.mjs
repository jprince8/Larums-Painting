import {birchDepth,vertex} from './relief.mjs?v=banks1'
import {repeatInterval} from './timing.mjs?v=minute1'

// Foot positions in the original 900 x 600 painting, shared by the
// woodland visit and the takeoff towards the viewer.
const left=[156,363],tip=[166,368],right=[682,387]
const ramp=t=>Math.min(1,Math.max(0,t))
const ease=t=>t*t*(3-2*t)
function branch([x,y]){
 const u=x/900,v=y/600
 return vertex(u,v,birchDepth(u,v,x<450)).map(n=>n*900)
}
export const launchPoint=branch(tip)
function flight(points,t,age){
 const u=.47*t+.53*ease(t),v=1-u
 const pos=points[0].map((_,i)=>v**3*points[0][i]+3*v*v*u*points[1][i]+3*v*u*u*points[2][i]+u**3*points[3][i])
 const wings=ease(ramp(t*9))*ease(ramp((1-t)*9))
 return {pos,wings,phase:2*Math.PI*10.4*age+.26*Math.sin(12*age)}
}
export function woodlandPose(elapsed){
 const a=elapsed%repeatInterval-7.7
 if(a<0||a>=13.5)return null
 if(a<.78)return flight([branch([-90,307]),branch([68,275]),branch([85,380]),branch(left)],a/.78,a)
 // On the first pass the normal bird crosses to the east tree. Once
 // the car is visiting, the same bird stays at the tip until takeoff.
 if(elapsed<repeatInterval&&a>=6.1){
  if(a<7.53)return flight([launchPoint,branch([308,273]),branch([572,391]),branch(right)],(a-6.1)/1.43,a)
  if(a>=12.85)return flight([branch(right),branch([727,330]),branch([863,330]),branch([1000,238])],(a-12.85)/.65,a)
  return {pos:branch(right),wings:0,phase:5*a}
 }
 const h=ramp((a-3.6)/.22)
 const pos=branch([left[0]+10*h,left[1]+5*h])
 pos[1]+=13*4*h*(1-h)
 return {pos,wings:0,phase:5*a}
}
