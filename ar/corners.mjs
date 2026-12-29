import {motionFilter} from './motion.mjs?v=2'

// Use the actual visible viewport, since the video can extend beyond it.
export function visibleMotion(){
 const smooth=motionFilter()
 return (q,now,sample,w,h,sx,sy)=>{
  if(!q){smooth(null);return}
  const visible=q.map(p=>Math.abs(p.x-w/2)<=sx&&Math.abs(p.y-h/2)<=sy)
  if(visible.every(Boolean)){
   smooth(null)
   return q
  }
  // The unseen far end of a large projected painting can move a long
  // way on a tiny rotation. Avoid interpreting that as a fast pan.
  const span=Math.min(w,h)
  if(!visible.some(Boolean)||Math.max(distance(q[0],q[3]),distance(q[1],q[2]))<span)return smooth(q,now,sample,span)
  const reach=Math.max(...q.map(p=>Math.hypot((p.x-w/2)/sx,(p.y-h/2)/sy)))
  return smooth(q,now,sample,span,Math.min(3,Math.max(1,reach/1.5)))
 }
}
// Corners are clockwise from top left in camera pixels.
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
function cross(a,b){return a.x*b.y-a.y*b.x}
function sub(a,b){return {x:a.x-b.x,y:a.y-b.y}}
// Project the unit square to the measured quadrilateral in clip space.
// Retain homogeneous w so the video interpolates correctly across both triangles.
export function quad(T,[a,b,c,d]){
 const u=sub(b,c),v=sub(d,c),z=sub(sub(a,b),sub(d,c))
 const g=cross(z,v)/cross(u,v), k=cross(u,z)/cross(u,v)
 return new T.Matrix4().set(
  b.x*(1+g)-a.x,d.x*(1+k)-a.x,0,a.x,
  b.y*(1+g)-a.y,d.y*(1+k)-a.y,0,a.y,
  0,0,1,0,
  g,k,0,1)
}

// MindAR centres a cover-sized camera feed behind the WebGL canvas.
// Keep measurements in the uncropped camera frame until the final projection.
export function trackPainting(T,ar,relief,refine=null){
 const smooth=visibleMotion()
 const overlay=relief.group
 overlay.matrixAutoUpdate=overlay.frustumCulled=overlay.visible=false
 ar.scene.add(overlay)
 const local=new T.Matrix4().set(1,0,0,.5, 0,-1,0,.5, 0,0,1,0, 0,0,0,1)
 return (plane,now,opacity)=>{
  overlay.visible=false
  if(!plane){smooth(null);refine?.(null);return}
  const video=ar.video
  if(video.readyState<2)return
  const w=Math.min(960,video.videoWidth),h=Math.round(w*video.videoHeight/video.videoWidth)
  const scale=Math.max(ar.container.clientWidth/w,ar.container.clientHeight/h)
  const sx=ar.container.clientWidth/(2*scale),sy=ar.container.clientHeight/(2*scale)
  plane.updateWorldMatrix(true,false)
  const {width,height}=plane.geometry.parameters
  const q=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([x,y])=>{
   const p=new T.Vector3(x*width/2,y*height/2,0).applyMatrix4(plane.matrixWorld).project(ar.camera)
   return {x:w/2+p.x*sx,y:h/2-p.y*sy}
  })
  const stable=smooth(q,now,plane.parent.matrix,w,h,sx,sy)
  const aligned=refine?refine(plane,video,q,stable,now,w,h,sx,sy):stable
  const points=aligned.map(p=>({x:(p.x-w/2)/sx,y:(h/2-p.y)/sy}))
  overlay.matrix.copy(ar.camera.projectionMatrixInverse).multiply(quad(T,points)).multiply(local)
  relief.update(plane,now,opacity)
  overlay.matrixWorldNeedsUpdate=true
  overlay.visible=true
  return overlay
 }
}
