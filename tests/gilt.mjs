import assert from 'node:assert/strict'
import {fit} from '../ar/frame-fit.mjs'

// A flat control must never pull the painting away from its tracked pose.
const w=1000,h=700,pixels=new Uint8ClampedArray(w*h*4).fill(145)
const input=[{x:62,y:60},{x:942,y:51},{x:950,y:644},{x:50,y:650}]
assert.equal(fit(pixels,w,h,input,null,0,true),null)

// The recess is seven artwork units outside the inner edge on all sides.
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const border=Math.min(x-50,y-50,950-x,650-y)
 if(border>=-8&&border<=-6)pixels.fill(15,4*(w*y+x),4*(w*y+x)+3)
}
const corners=fit(pixels,w,h,input,null,0,true)
assert.ok(corners)
const opening=[[50,50],[950,50],[950,650],[50,650]]
corners.forEach(({x,y},i)=>assert.ok(Math.hypot(x-opening[i][0],y-opening[i][1])<4))

// A switch of tracking target must not carry an old frame offset
// into a close-up or a new view of the painting.
const {giltAlignment}=await import('../ar/frame-fit.mjs')
const blank=new Uint8ClampedArray(pixels.length).fill(145)
let data=pixels
globalThis.document={createElement:()=>({getContext:()=>({
 drawImage(){},getImageData(){return {data}}
})})}
try{
 const refine=giltAlignment(),plane={}
 const sample=(target,time)=>refine(target,null,input,input,time,w,h,w/2,h/2)
 assert.notDeepEqual(sample(plane,1000),input)
 data=blank
 assert.deepEqual(sample({},1200),input)
 data=pixels
 assert.notDeepEqual(sample(plane,1400),input)
 refine(null)
 data=blank
 assert.deepEqual(sample(plane,1600),input)
}finally{delete globalThis.document}
console.log('Gilt frame correction and target reset passed')
