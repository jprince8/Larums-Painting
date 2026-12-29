// Corners are clockwise from top left in camera pixels.
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
// In the rectified 900 x 600 painting the centre of the flat green
// stripe sits about 26 units outside the opening. Compare its colour
// with both flanking rails so the detector tolerates warm light.
const paths=new Map()
function linePaths(r){
 if(paths.has(r))return paths.get(r)
 const lines=[],step=r>70?4:2
 for(let l=-r;l<=r;l+=step)for(let m=Math.max(-r,l-r);m<=Math.min(r,l+r);m+=step){
  const offsets=new Uint16Array(36)
  for(let i=0;i<36;i++)offsets[i]=i*(2*r+1)+r+Math.round(l+(m-l)*(i+.5)/36)
  lines.push({l,m,offsets})
 }
 paths.set(r,lines)
 return lines
}
function edge(data,w,h,a,b,map,gilt){
 const length=distance(a,b), nx=(a.y-b.y)/length, ny=(b.x-a.x)/length
 const count=36, r=distance(map(a.x,a.y),map(b.x,b.y))>Math.max(w,h)*.8?120:64, stride=r*2+1, scores=new Float32Array(count*stride)
 const ridges=new Float32Array(scores.length)
 const line=new Float32Array(stride+42),light=new Float32Array(line.length)
 let visible=0
 for(let i=0;i<count;i++){
  const t=(i+.5)/count, x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t
  for(let j=0;j<line.length;j++){
   const d=j-r-14-26,point=map(x+d*nx,y+d*ny)
   const u=Math.round(point.x),v=Math.round(point.y)
   if(!(u>=0&&v>=0&&u<w&&v<h)){light[j]=line[j]=NaN;continue}
   const k=4*(u+w*v),red=data[k],blue=data[k+2]
   light[j]=data[k+1]
   line[j]=(red-blue)/(red+blue+32)
  }
  if(Number.isFinite(line[r+14]))visible++
  for(let j=0;j<stride;j++){
   const k=j+14
   if(gilt){
    // Evening Passage has a continuous dark groove 7 units outside
    // the opening, between two brighter ridges of gilt moulding.
    const g=k+19
    const shadow=(light[g-1]+2*light[g]+light[g+1])/4
    const flank=Math.min(light[g-3],light[g+3])
    const contrast=Math.min(flank-shadow,85-shadow)
    if(contrast>0)scores[i*stride+j]=Math.min(.16,contrast/250)
    continue
   }
   const centre=(line[k-3]+line[k]*2+line[k+3])/4
   const outer=(line[k-14]+line[k-11]+line[k-9])/3
   const inner=(line[k+9]+line[k+11]+line[k+14])/3
   const score=Math.min(inner-centre,outer-centre,.23-centre,.16)
   // A narrow gold highlight followed by the shadow at the opening.
   const j0=k+26
   const crest=light[j0-10],dip=light[j0-2],base=light[j0-18]
   const relief=Math.max(Math.min(crest-dip,crest-base),Math.min(light[j0-12]-dip,light[j0-12]-light[j0-21]))
   if(relief>6&&line[j0-10]>.115)ridges[i*stride+j]=Math.min(1,relief/26)
   if(score>0)scores[i*stride+j]=score
  }
 }

 if(visible<10)return null
 let best=.036,result=null,rail=null,railBest=.55
 for(const {l,m,offsets} of linePaths(r)){
  let sum=0,hits=0,highlight=0
  for(let i=0;i<count;i++){
   const idx=offsets[i]
   const value=scores[idx]
   highlight+=ridges[idx]
   sum+=value
   if(value>.045)hits++
  }
  const support=highlight/visible-.001*(Math.abs(l)+Math.abs(m))
  if(support>railBest&&Math.max(Math.abs(l),Math.abs(m))<=64){
   railBest=support
   rail=[{x:a.x+l*nx,y:a.y+l*ny},{x:b.x+m*nx,y:b.y+m*ny}]
  }
  const score=sum/visible-.00022*(Math.abs(l)+Math.abs(m))
  if(hits>=visible*.58 && score>best){
   best=score
   result=[{x:a.x+l*nx,y:a.y+l*ny},{x:b.x+m*nx,y:b.y+m*ny}]
  }
 }
 return {band:result,rail}
}
function cross(a,b){return a.x*b.y-a.y*b.x}
function sub(a,b){return {x:a.x-b.x,y:a.y-b.y}}
function intersect([a,b],[c,d]){
 const u=sub(b,a),v=sub(d,c),t=cross(sub(c,a),v)/cross(u,v)
 return {x:a.x+t*u.x,y:a.y+t*u.y}
}
export function fit(data,w,h,q,history=null,now=0,gilt=false){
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
 const candidates=rect.map((a,i)=>{
  return edge(data,w,h,a,rect[(i+1)%4],map,gilt)
 })
 // A glint on the outer moulding can resemble the inner trim. When
 // three sides have colour support, leave the remaining side to MindAR.
 const useRails=candidates.filter(e=>e?.band).length<3
 const edges=candidates.map(e=>e?.band||(useRails?e?.rail:null))
 // Store each line in painting coordinates, so camera movement still
 // comes straight from MindAR. Bridge brief misses independently per side.
 if(history)edges.forEach((edge,i)=>{
  const state=history[i]
  if(edge){
   state.seen=now
   state.line=edge
  }else if(now-state.seen<500)edges[i]=state.line
 })

 if(!edges.some(Boolean))return null
 edges.forEach((e,i)=>{if(!e)edges[i]=[rect[i],rect[(i+1)%4]]})
 const result=edges.map((e,i)=>intersect(edges[(i+3)%4],e)).map(p=>map(p.x,p.y))
 return result.every((p,i)=>distance(p,q[i])<Math.min(lengths[i],lengths[(i+3)%4])*.22)?result:null
}
