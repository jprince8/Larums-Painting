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
