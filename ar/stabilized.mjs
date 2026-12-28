import {motionFilter} from './motion.mjs'
// Corners are clockwise from top left in camera pixels.
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
// In the rectified 900 x 600 painting the centre of the flat green
// stripe sits about 26 units outside the opening. Compare its colour
// with both flanking rails so the detector tolerates warm light.
function edge(data,w,h,a,b,map){
 const length=distance(a,b), nx=(a.y-b.y)/length, ny=(b.x-a.x)/length
 const count=36, r=36, stride=r*2+1, scores=new Float32Array(count*stride)
 const line=new Float32Array(stride+28)
 let visible=0
 for(let i=0;i<count;i++){
  const t=(i+.5)/count, x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t
  for(let j=0;j<line.length;j++){
   const d=j-r-14-26,point=map(x+d*nx,y+d*ny)
   const u=Math.round(point.x),v=Math.round(point.y)
   if(!(u>=0&&v>=0&&u<w&&v<h)){line[j]=NaN;continue}
   const k=4*(u+w*v),red=data[k],blue=data[k+2]
   line[j]=(red-blue)/(red+blue+32)
  }
  if(Number.isFinite(line[r+14]))visible++
  for(let j=0;j<stride;j++){
   const k=j+14
   const centre=(line[k-3]+line[k]*2+line[k+3])/4
   const outer=(line[k-14]+line[k-11]+line[k-9])/3
   const inner=(line[k+9]+line[k+11]+line[k+14])/3
   const score=Math.min(inner-centre,outer-centre,.23-centre,.16)
   if(score>0)scores[i*stride+j]=score
  }
 }
 if(visible<17)return null
 let best=.045,result=null
 for(let l=-r;l<=r;l+=2)for(let m=Math.max(-r,l-r);m<=Math.min(r,l+r);m+=2){
  let sum=0,hits=0
  for(let i=0;i<count;i++){
   const value=scores[i*stride+r+Math.round(l+(m-l)*(i+.5)/count)]
   sum+=value
   if(value>.045)hits++
  }
  const score=sum/visible-.0004*(Math.abs(l)+Math.abs(m))
  if(hits>=visible*.62 && score>best){
   best=score
   result=[{x:a.x+l*nx,y:a.y+l*ny},{x:b.x+m*nx,y:b.y+m*ny}]
  }
 }
 return result
}
function cross(a,b){return a.x*b.y-a.y*b.x}
function sub(a,b){return {x:a.x-b.x,y:a.y-b.y}}
function intersect([a,b],[c,d]){
 const u=sub(b,a),v=sub(d,c),t=cross(sub(c,a),v)/cross(u,v)
 return {x:a.x+t*u.x,y:a.y+t*u.y}
}
export function fit(data,w,h,q,history=null,now=0){
 if(q.some(p=>!Number.isFinite(p.x+p.y)))return null
 const lengths=q.map((a,i)=>distance(a,q[(i+1)%4]))
 if(Math.min(...lengths)<130)return null
 const [a,b,c,d]=q,u=sub(b,c),v=sub(d,c),z=sub(sub(a,b),sub(d,c))
 const g=cross(z,v)/cross(u,v), k=cross(u,z)/cross(u,v)
 function map(x,y){
  x/=900;y/=600
  const w=1+g*x+k*y
  return {x:(a.x*(1-x-y)+b.x*(1+g)*x+d.x*(1+k)*y)/w,
          y:(a.y*(1-x-y)+b.y*(1+g)*x+d.y*(1+k)*y)/w}
 }
 const rect=[{x:0,y:0},{x:900,y:0},{x:900,y:600},{x:0,y:600}]
 const edges=rect.map((a,i)=>{
  return edge(data,w,h,a,rect[(i+1)%4],map)
 })
 // Store each line in painting coordinates, so camera movement still
 // comes straight from MindAR. Bridge brief misses independently per side.
 if(history)edges.forEach((edge,i)=>{
  const state=history[i]
  if(edge){
   state.seen=now
   state.line=edge
  }else if(now-state.seen<280)edges[i]=state.line
 })
 if(!edges.some(Boolean))return null
 edges.forEach((e,i)=>{if(!e)edges[i]=[rect[i],rect[(i+1)%4]]})
 const result=edges.map((e,i)=>intersect(edges[(i+3)%4],e)).map(p=>map(p.x,p.y))
 return result.every((p,i)=>distance(p,q[i])<Math.min(lengths[i],lengths[(i+3)%4])*.09)?result:null
}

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
export function frameAssist(T,ar,paint,useBand=true){
 const smooth=motionFilter()
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
 // Three flips face winding for a reflected model matrix. The clip-space
 // transform already accounts for the image y axis, so draw either winding.
 paint.side=T.DoubleSide
 const overlay=new T.Mesh(new T.PlaneGeometry(1,1),paint)
 overlay.matrixAutoUpdate=overlay.frustumCulled=overlay.visible=false
 ar.scene.add(overlay)
 const local=new T.Matrix4().set(1,0,0,.5, 0,-1,0,.5, 0,0,1,0, 0,0,0,1)
 const history=Array.from({length:4},()=>({seen:-Infinity,line:null}))
 let prior=null,last=0,updated=0,goal=null,correction=null
 function reset(){
  history.forEach(state=>{state.seen=-Infinity;state.line=null})
  goal=correction=null
  last=updated=0
 }
 return (plane,now)=>{
  overlay.visible=false
  if(!plane){smooth(null);prior=null;reset();return}
  plane.visible=true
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
  if(now-updated>350)reset()
  if(prior!==plane)last=0
  prior=plane
  const dt=Math.min(50,now-updated)
  updated=now
  // Skip pixel readback when the visible camera area is all canvas.
  if(useBand&&(!last||now-last>=110)){
   last=now
   const near=q.some((p,i)=>{
    const b=q[(i+1)%4]
    return Math.min(p.x,b.x)<w+48 && Math.max(p.x,b.x)>-48 &&
           Math.min(p.y,b.y)<h+48 && Math.max(p.y,b.y)>-48
   })
   let measured=null
   if(near){
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    ctx.drawImage(video,0,0,w,h)
    measured=fit(ctx.getImageData(0,0,w,h).data,w,h,q,history,now)
   }
   goal=measured?.map((p,i)=>sub(p,q[i]))
  }
  const stable=smooth(q,now,plane.parent.matrix,Math.min(w,h))
  if(!correction)correction=q.map(()=>({x:0,y:0}))
  const alpha=1-Math.exp(-dt/(goal?145:220))
  correction.forEach((p,i)=>{
   const x=(goal?.[i].x??0)-p.x,y=(goal?.[i].y??0)-p.y
   const gain=Math.min(alpha,.09*dt/Math.max(.001,Math.hypot(x,y)))
   p.x+=gain*x;p.y+=gain*y
  })
  if(!goal&&correction.every(p=>Math.hypot(p.x,p.y)<.2)){correction=null}
  const points=stable.map((p,i)=>({x:(p.x+(correction?.[i].x??0)-w/2)/sx,y:(h/2-p.y-(correction?.[i].y??0))/sy}))
  overlay.matrix.copy(ar.camera.projectionMatrixInverse).multiply(quad(T,points)).multiply(local)
  overlay.matrixWorldNeedsUpdate=true
  overlay.visible=true
  plane.visible=false
 }
}
