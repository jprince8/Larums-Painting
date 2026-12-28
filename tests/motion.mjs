import {motionFilter} from '../ar/motion.mjs'
import assert from 'node:assert/strict'
const square=x=>[0,400,400,0].map((dx,i)=>({x:x+dx,y:i<2?0:300}))
for(const hz of [12,24,30,60]){
 const smooth=motionFilter()
 let now=0
 const sample=(x,id={})=>smooth(square(x),now+=1000/hz,id,720)[0].x
 assert.equal(sample(0),0)
 const glitch={}
 assert.equal(sample(100,glitch),0)
 assert.equal(sample(100,glitch),0)
 assert.equal(sample(0),0)
 let sum=0
 for(let i=0;i<30;i++)sum+=Math.abs(sample(i%2?4:-4))
 assert.ok(sum/30<3.8)
 for(let i=0;i<12;i++)sample(0)
 const pan=Array.from({length:10},(_,i)=>sample((i+1)*40))
 assert.ok(Math.abs(pan.at(-1)-400)<12)
 assert.ok(pan.every((x,i)=>!i||x>=pan[i-1]))
 for(let i=0;i<8;i++)assert.ok(Math.abs(sample(400)-400)<14)
 assert.ok(Math.abs(sample(270)-400)<3)
 console.log(hz,'Hz, mean jitter',sum/30,'pan end',pan.at(-1))
 smooth(null)
 assert.equal(sample(50),50)
 now+=500
 assert.equal(sample(240),240)
}
// Apply identical camera shake and pan at different apparent distances.
function range(height){
 const filter=motionFilter()
 let now=0
 const sample=x=>filter(square(x).map(p=>({x:p.x,y:p.y*height/300})),now+=33,{},720)[0].x
 sample(0)
 let jitter=0
 for(let i=0;i<60;i++)jitter+=Math.abs(sample(i%2?4:-4))
 for(let i=0;i<30;i++)sample(0)
 const first=sample(30)
 const end=Array.from({length:10},(_,i)=>sample(60+i*30)).at(-1)
 console.log({height,jitter:jitter/60,first,end})
 return {jitter,first,end}
}
const far=range(360),mid=range(720),near=range(1080)
assert.ok(far.jitter>mid.jitter && mid.jitter>near.jitter)
assert.ok(far.first>near.first+15)
assert.ok(Math.abs(near.end-330)<15)

import {visibleMotion} from '../ar/corners.mjs'
const view=visibleMotion()
const camera=x=>view(square(x),time+=33,{},960,720,480,360)
let time=0
camera(50)
assert.deepEqual(camera(300),square(300))
assert.deepEqual(camera(14),square(14))
camera(-100)
assert.deepEqual(camera(-220),square(-100))
assert.deepEqual(camera(80),square(80))
// A covered camera feed extends beyond the visible browser window.
view(square(50),time+=33,{},960,720,300,360)
assert.deepEqual(view(square(10),time+=33,{},960,720,300,360),square(50))

const corner=visibleMotion()
const enlarged=x=>square(0).map(p=>({x:p.x*5+x,y:p.y*5+50}))
corner(enlarged(50),0,{},960,720,480,360)
const jitter=corner(enlarged(65),33,{},960,720,480,360)
assert.ok(jitter[0].x<56)
assert.deepEqual(corner(square(200),66,{},960,720,480,360),square(200))
