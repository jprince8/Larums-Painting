import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const src=readFileSync(new URL('../ar/rivers.mjs',import.meta.url),'utf8').split('export async')[0]
for(const number of [1,2]){
 const ctx=new Proxy({},{get:(obj,key)=>obj[key]??(()=>{})})
 const sandbox={Path2D:class{},document:{createElement:()=>({getContext:()=>ctx})},T:{CanvasTexture:class{}},number}
 const {view,duck,landing,takeoff,when,start,finish,period,update,impacts,cadence,paddle,surface,feedingTime,anchors}=vm.runInNewContext(src.replace('return {texture,update}','return {view,duck,landing,takeoff,when,start,finish,period,update,impacts,cadence,paddle,surface,feedingTime,anchors}')+';passagePainter(T,number)',sandbox)
 assert(finish+4.8<period)
 // Test the actual packed GPU uniforms. A wave centre must stay put
 // after the moving object leaves the contact point.
 function hasWave(t,x,y,age){
  update(t)
  const found=impacts.some((a,i)=>i%4===0&&impacts[i+3]>0&&Math.hypot(a-x,impacts[i+1]-y,impacts[i+2]-age)<.001)
  assert(found,'Missing wave at '+[t,x,y,age])
 }
 const catchAt=(2*Math.PI*(number===1?11:5)+Math.acos(.25))/cadence
 for(const side of number===1?[-1]:[-1,1]){
  const blade=paddle(catchAt,side)
  assert(Math.abs(blade[2])<1e-9)
  const xy=surface(view(catchAt),...blade)
  for(const age of [.04,.65,1.4])hasWave(catchAt+age,...xy,age)
  const mid=catchAt+(Math.PI-Math.acos(.25))/cadence
  for(const t of [mid,2*mid-catchAt]){
   const hit=surface(view(t),...paddle(t,side))
   hasWave(t+.2,...hit,.2)
  }
 }
 update(0)
 for(const i of [0,1]){
  for(const at of [landing(i)]){
   const d=duck(at,i)
   for(const age of [.04,.65,1.4])hasWave(at+age,d.x,d.y,age)
  }
  for(const k of [0,3,7]){
   const at=takeoff(i)+.235*k,d=duck(at,i)
   hasWave(at+.12,d.x-3*d.dir,d.y+(k%2?1:-1),.12)
  }
  const swim=Array.from({length:60},(_,j)=>duck(landing(i)+j*(takeoff(i)-landing(i))/60,i))
  if(number===2&&i===1)assert(swim.every(d=>d.facing>0))
  else assert(swim.some(d=>d.facing<-.9)&&swim.some(d=>d.facing>.9))
  assert(Math.max(...swim.map(d=>d.y))-Math.min(...swim.map(d=>d.y))>7)
  update(.1)
  assert(impacts.every(x=>x===0))
  assert.equal(duck(landing(i),i).alt,0)
  assert.equal(duck(landing(i)+1,i).reach,0)
  assert(takeoff(i)>15&&takeoff(i)<(number===1?46:28))
  assert(duck(takeoff(i)+1,i).alt<6&&duck(takeoff(i)+3,i).alt>40)
  assert(duck(0,i).x<0||duck(0,i).x>880)
  assert(duck(period,i).x<0||duck(period,i).x>880)

 }
 // Compare the two birds across repeat visits. They must have quiet
 // stretches, different feeding times and a stable departure position.
 const launch=[0,1].map(i=>duck(takeoff(i),i))
 let lastRoute
 for(let visit=0;visit<5;visit++){
  update(period*visit+9)
  const feeder=number===1?0:1
  const at=feedingTime(feeder)
  if(visit%4===3)assert(!Number.isFinite(at))
  else{
   assert.equal(duck(at-.01,feeder).tip,0)
   assert.equal(duck(at+.85,feeder).tip,1)
   assert.equal(duck(at+1.8,feeder).tip,0)
   const contact=duck(at+.37,feeder)
   update(visit*period+at+.47)
   assert(impacts.some((v,i)=>i%4===0&&Math.abs(v-contact.x-8*contact.dir*contact.facing)<.01&&Math.abs(impacts[i+2]-.1)<.001))
  }
  let simultaneous=0,quiet=0,closest=Infinity
  const route=[]
  for(let t=landing(1);t<takeoff(0)-.3;t+=.05){
   const a=duck(t,0),b=duck(t,1)
   closest=Math.min(closest,Math.hypot(a.x-b.x,a.y-b.y))
   if(a.dip>.4&&b.dip>.4)simultaneous++
   if(a.dip===0&&b.dip===0)quiet++
   route.push(a.x,b.x)
  }
  assert(closest>25,'birds overlap '+closest)
  assert(quiet>route.length*.27)
  assert(simultaneous<5)
  if(lastRoute&&lastRoute.length===route.length)assert(route.some((x,j)=>Math.abs(x-lastRoute[j])>2))
  lastRoute=route
  for(const i of [0,1]){
   const d=duck(takeoff(i),i)
   const expectedX=visit%2?(number===1?1062:546)-launch[i].x:launch[i].x
   assert(Math.hypot(d.x-expectedX,d.y-launch[i].y)<.001)
   let prev=duck(landing(i),i),longest=0,rest=0
   for(let t=landing(i);t<takeoff(i);t+=.05){
    const cur=duck(t,i)
    assert(Math.hypot(cur.x-prev.x,cur.y-prev.y)<2.1)
    rest=cur.dip===0?rest+.05:0
    longest=Math.max(longest,rest)
    prev=cur
   }
   assert(longest>(number===1?5:3))
  }
 }
 update(9)
 const prev=[null,null]
 for(let v=0;v<6;v++){
  update(v*period+8)
  for(const i of [0,1]){
   const land=landing(i),rise=takeoff(i)
   const at=duck(land,i)
   if(prev[i])assert.equal(at.dir,-prev[i].dir)
   const previous=v?(number===2?28:v%2?57.7:53.8)-period:5.25
   assert(Math.abs(land-previous-4-.95*i)<1e-6)
   assert(duck(land-.05,i).alt>0&&at.alt===0)
   assert(feedingTime(i)>land+2)
   prev[i]=duck(rise,i)
   let clearance=Infinity,near
   for(let t=land-4.2;t<rise+7;t+=.025){
    const local=(period+t)%period
    if(local<start||local>=finish)continue
    const a=view(local),d=duck(t,i)
    const x=d.x-a.x,z=(d.y-a.y)/.31
    const along=x*a.along+z*a.deep,across=z*a.along-x*a.deep
    const dist=Math.hypot(Math.max(0,Math.abs(along)-a.s*(number===1?99:80)),Math.max(0,Math.abs(across)-a.s*23),Math.max(d.alt-30*a.s,0))
    if(dist<clearance){clearance=dist;near=t}
   }
   assert(clearance>25, `River ${number} visit ${v} bird ${i} too near hull at ${near}`)
   const exit=duck(rise+6.9,i),entry=duck(land-4.2,i)
   assert(at.dir>0 ? entry.x<0&&exit.x>880 : entry.x>880&&exit.x<0)
   update(v*period+land+.05)
   const j=i===0?6:3
   assert(Math.abs(anchors[j]-duck(land+.05,i).x)<.001)
   assert(impacts.some((x,k)=>k%4===0&&Math.abs(x-at.x)<.01&&Math.abs(impacts[k+2]-.05)<.001))
  }
 }
 update(9)
 {
  for(const boundary of [period,2*period]){
   update(boundary-.001)
   const before=anchors.slice(3)
   update(boundary+.001)
   assert(before.every((x,i)=>Math.abs(x-anchors[3+i])<.1))
   assert(anchors[4]>500&&anchors[7]>500)
  }
  const handoff=number===2?23.6:49.65
  for(const time of [handoff-.001,handoff+.001,period+handoff-.001,period+handoff+.001]){
   update(time)
   for(const j of [3,6])assert(anchors[j]<-30||anchors[j]>910)
  }
 }
 update(9)
 const far=view(when(number===1?9:25))
 assert(far.x>(number===1?720:120)&&far.x<(number===1?800:262))
 assert(view(number===1?finish-.1:start+.1).y>800)
 const speed=t=>{
  const a=view(t-.05),b=view(t+.05)
  return Math.hypot(b.x-a.x,b.y-a.y)*10
 }
 // Check screen travel including the turn under each bridge, not just y.
 let prior=speed(start+.15)
 for(let t=start+.25;t<finish-.1;t+=.1){
  const v=view(t),next=view(t+.05),now=speed(t)
  assert.equal(Math.sign(next.y-v.y),number===1?1:-1)
  assert(Math.hypot(v.along,v.deep)>.99)
  assert((number===1?now-prior:prior-now)>-.05,`speed reversed at ${t}`)
  prior=now
 }
 if(number===1)for(let t=7;t<=22;t+=.1)assert(speed(t)<3.1)
 if(number===2)for(let t=when(22);t<finish-.1;t+=.1)assert(Math.abs(speed(t)/(29*view(t).s**.74)-1/3)<.003)
 const distant=speed(when(number===1?9:27)),foreground=speed(when(number===1?24:13))
 assert(distant<11&&foreground<35&&foreground>distant*3)
 console.log('River',number,'near, distant px/s',foreground.toFixed(1),distant.toFixed(1),'arrival, clearance, heading and monotonic pace passed')
}
