import assert from 'node:assert/strict'
import {paintingDown,sprayLens} from '../ar/spray.mjs'
import {arSpray} from '../ar/spill.mjs'

const upright=(u,v)=>[1500*u,1000*v]
const sideways=(u,v)=>[550*(1-v),350+820*u]
assert.deepEqual(paintingDown(upright),[0,1])
assert.deepEqual(paintingDown(sideways),[-1,0])
assert.deepEqual(paintingDown((u,v)=>[v,1-u]),[1,0])
assert.deepEqual(paintingDown((u,v)=>[1-u,1-v]),[0,-1])

// Inclined and foreshortened frame with scale and translation.
for(const angle of [-1.07,-.2,.42,2.1]){
 const c=Math.cos(angle),s=Math.sin(angle)
 const tilted=(u,v)=>{
  const x=(u-.5)*919/(1+.23*v),y=v*640/(1+.23*v)
  return [15+x*c-y*s,70+x*s+y*c]
 }
 const [dx,dy]=paintingDown(tilted)
 assert(Math.abs(dx+s)<1e-9&&Math.abs(dy-c)<1e-9)
}
console.log('Gallery rotation and tilted AR gravity passed.')

// Record only what reaches the lens. The two reusable brushes are separate
// canvases so a cloud of haze can never count as an impact.
const brushes=[]
let mist=0,radii=[],beads=[]
const context={
 createRadialGradient(){return {addColorStop(){}}},
 clearRect(){},fillRect(){},beginPath(){},clip(){},fill(){},stroke(){},
 moveTo(){},lineTo(){},setTransform(){},
 arc(x,y,r){radii.push(r)},
 drawImage(image,x,y,w){
  if(image===brushes[1])beads.push(w)
  if(image===brushes[2])mist++
 }
}
globalThis.devicePixelRatio=1
globalThis.document={body:{append(){}},createElement(){
 const c={style:{},setAttribute(){},getContext(){return context}}
 brushes.push(c)
 return c
}}
const spray=sprayLens()
function sample(t,project=upright){
 radii=[];beads=[];mist=0
 spray.update(t,project,1500,1000)
}
sample(5)
assert(spray.lens.hidden)
// During the mist phase each visible fleck must have its own projected
// launch point. Repeated offsets around one trajectory fly in formation.
const launches=new Set()
sample(7,(u,v)=>{
 if(v>.8)launches.add(u+','+v)
 return upright(u,v)
})
assert.equal(radii.length,launches.size)
assert(mist>0&&radii.length>0&&Math.max(...radii)<3)
assert.equal(beads.length,0)
sample(8)
assert(beads.length>0&&Math.max(...beads)<40)
sample(10)
assert.equal(mist,0)
assert.equal(beads.length,20)
sample(24)
assert(spray.lens.hidden)
console.log('Fine mist, approaching drops, lens count and clearance passed.')

// In AR, count only the airborne strokes which clear the outer moulding
// and remain in view. Rotate the simulated phone a quarter turn as well.
const ar=arSpray()
const airborne=[]
context.canvas=ar.lens
context.getTransform=()=>({a:1})
let tip
context.beginPath=()=>{tip=null}
context.moveTo=(x,y)=>{tip=[x,y]}
context.fill=()=>{if(tip)airborne.push(tip)}
for(const rotated of [false,true]){
 const project=(u,v)=>rotated?[650-500*v,200+750*u]:[200+750*u,150+500*v]
 airborne.length=0
 ar.update(7.55,project,rotated?800:1150,rotated?1150:800)
 const points=airborne.filter((_,i)=>i%2===0).map(([x,y])=>rotated?[y,800-x]:[x,y])
 const visible=points.filter(([x,y])=>x>0&&x<1150&&y>0&&y<800)
 const below=visible.filter(([x,y])=>x>170&&x<980&&y>680)
 const left=visible.filter(([x])=>x<170)
 const right=visible.filter(([x])=>x>980)
 console.log({rotated,below:below.length,left:left.length,right:right.length})
 assert(below.length>=30&&left.length>=12&&right.length>=12)
}
airborne.length=0
ar.update(11,upright,1500,1000)
assert.equal(airborne.length,0)
ar.update(8,null,1500,1000)
assert(ar.lens.hidden)
