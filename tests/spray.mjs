import assert from 'node:assert/strict'
import {paintingDown} from '../ar/spray.mjs'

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
