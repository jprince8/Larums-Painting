// Corners are clockwise from top left in camera pixels.
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
function edge(data,w,h,a,b,scale,map){
 const length=distance(a,b), nx=(a.y-b.y)/length, ny=(b.x-a.x)/length
 // The pair of gold beads is centred ~14 px outside the opening
 // in a rectified 900 px wide photograph. Search parallel profiles.
 const inset=14*scale, r=Math.ceil(34*scale), gap=Math.max(2,Math.round(3*scale))
 const count=40, stride=2*r+1, scores=new Float32Array(count*stride)
 for(let i=0;i<count;i++){
  const t=(i+.5)/count, x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t
  const line=new Float32Array(stride+6*gap)
  for(let j=0;j<line.length;j++){
   const d=j-r-3*gap-inset, point=map(x+d*nx,y+d*ny),u=Math.round(point.x),v=Math.round(point.y)
   if(u<0||v<0||u>=w||v>=h){line[j]=NaN;continue}
   const k=4*(u+w*v)
   line[j]=(data[k]+data[k+1])/2
  }
  for(let j=0;j<stride;j++){
   const k=j+3*gap
   const peak=(line[k-gap]+line[k+gap])*.5
   const contrast=peak-(line[k-2*gap]+line[k+2*gap]+line[k]) / 3
   scores[i*stride+j]=Number.isFinite(contrast)?Math.max(0,Math.min(34,contrast)):0
  }
 }
 let best=0, result=null
 for(let l=-r;l<=r;l++)for(let m=Math.max(-r,l-r);m<=Math.min(r,l+r);m++){
  let sum=0,hits=0
  for(let i=0;i<count;i++){
   const value=scores[i*stride+r+Math.round(l+(m-l)*(i+.5)/count)]
   sum+=value
   if(value>7)hits++
  }
  const score=sum/count-6*(Math.abs(l)+Math.abs(m))/r
  if(hits>=23 && score>best && score>6){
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
export function fit(data,w,h,q){
 if(q.some(p=>!(p.x>0&&p.x<w&&p.y>0&&p.y<h)))return null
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
  return edge(data,w,h,a,rect[(i+1)%4],1,map)
 })
 if(edges.filter(Boolean).length<3)return null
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
export function frameAssist(T,ar,paint){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
 // Three flips face winding for a reflected model matrix. The clip-space
 // transform already accounts for the image y axis, so draw either winding.
 paint.side=T.DoubleSide
 const overlay=new T.Mesh(new T.PlaneGeometry(1,1),paint)
 overlay.matrixAutoUpdate=overlay.frustumCulled=overlay.visible=false
 ar.scene.add(overlay)
 const local=new T.Matrix4().set(1,0,0,.5, 0,-1,0,.5, 0,0,1,0, 0,0,0,1)
 let prior=null,correction=null,last=0
 return (plane,now)=>{
  overlay.visible=false
  if(!plane){prior=null;correction=null;return}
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
  if(prior!==plane||now-last>300)correction=null
  if(q.some(p=>!(p.x>0&&p.x<w&&p.y>0&&p.y<h))){correction=null;return}
  if(prior!==plane||now-last>=65){
   prior=plane;last=now
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   ctx.drawImage(video,0,0,w,h)
   const measured=fit(ctx.getImageData(0,0,w,h).data,w,h,q)
   if(measured){
    const offsets=measured.map((p,i)=>sub(p,q[i]))
    correction=offsets.map((p,i)=>correction?{x:.6*p.x+.4*correction[i].x,y:.6*p.y+.4*correction[i].y}:p)
   }else correction=null
  }
  if(!correction)return
  const points=q.map((p,i)=>({x:(p.x+correction[i].x-w/2)/sx,y:(h/2-p.y-correction[i].y)/sy}))
  overlay.matrix.copy(ar.camera.projectionMatrixInverse).multiply(quad(T,points)).multiply(local)
  overlay.matrixWorldNeedsUpdate=true
  overlay.visible=true
  plane.visible=false
 }
}
