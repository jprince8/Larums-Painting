// Virtual window in units of one painting width. The eye is recovered in
// the full painting's coordinate system, including on a cropped target.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export function eyeFromPose(T,plane){
 const camera=new T.Vector3().applyMatrix4(plane.matrixWorld.clone().invert())
 const width=plane.geometry.parameters.width
 const distance=Math.abs(camera.z)/width
 if(!Number.isFinite(distance)||distance<.02)return null
 const z=clamp(distance,.64,2.2)
 const bounded=(angle,limit)=>limit*Math.tanh(angle/limit)*z
 return new T.Vector3(bounded(camera.x/Math.abs(camera.z),.69),
                      bounded(camera.y/Math.abs(camera.z),.38),z)
}

// Depth is compressed for a shallow relief. The reference eye is 1.1
// painting widths from the opening. Project back through the original ray.
export const reference=1.1
export function vertex(x,y,d){
 return [(x-.5)*(1+d/reference),(.5-y)*(2/3)*(1+d/reference),-d]
}
// The near trees stand in front of the reference plane. Extend their
// banks beyond the aperture, receding toward the valley and waterline.
export const bankMargin=.15
export function birchDepth(u,v,left){
 const x=u*900,y=v*600
 const trunks=left?[44,111+28*clamp(1-y/300,0,1)]:[732,832]
 const bark=Math.min(...trunks.map(center=>Math.abs(center-x)))
 const crown=Math.sin(x*.035+y*.016)*Math.sin(y*.041)
 const across=clamp(((left?x:900-x)-110)/295,0,1)
 const reach=1-across*across*(3-2*across)
 return -.002-.095*reach+.002*crown-.006*Math.exp(-(bark*bark)/800)
}
export function riverDepth(x,y){
 // Stepped river: pool elevations 1.30, .65 and 0, camera height 3.6 m,
 // focal length 820 on the 900 x 600 study. Drops share their lip depth.
 const upper=820*2.30/111,lower=820*2.95/161
 const metres=y<402?Infinity:y<411?820*2.30/(y-300):
  y<300+820*2.95/upper?upper:y<461?820*2.95/(y-300):
  y<300+820*3.60/lower?lower:820*3.60/(y-300)
 if(y>=402)return Math.max(.004,.064-.56/metres)
 const ridge=254+Math.abs(x-415)*.094+4*Math.sin(.044*x)
 const knots=[[ridge-22,.079],[ridge,.072],[310,.062],[358,.055],[402,.064-.56*102/(820*2.30)]]
 for(let i=1;i<knots.length;i++){
  const [a,d]=knots[i-1],[b,e]=knots[i]
  if(y<=b)return d+(e-d)*clamp((y-a)/(b-a),0,1)
 }
 return .034
}
export function seaDepth(x,y){
 const h=y-624-Math.min(17,x*.015)
 // Surface recedes to the horizon. Each hull shares the depth of its wake.
 return .077-.074*clamp((h+18)/296,0,1)
}
