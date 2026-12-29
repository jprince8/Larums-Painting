import * as T from 'three'
import {flightClock} from './flight-clock.mjs?v=sync7'
import {flight,entry,leadIn,duration} from './flight.mjs?v=branch1'
import {flightSounds,soundEnd} from './flight-sounds.mjs?v=branch1'
import {closeRobin} from './robin.mjs?v=rail6'
import {paintedRobin} from './painted.mjs?v=rail6'
import {touchdown,leave,end} from './visit.mjs'
import {woodlandPose} from './woodland.mjs?v=two120'

// One clock for the flypast, propeller, landing and robin. The river film
// loops independently and may wrap while the visit is in progress.
export function encounter(ar,eye,film,shared){
 const {renderer}=ar
 const opening=new T.Matrix4()
 const oils=new T.TextureLoader().load(new URL('./impasto.webp',import.meta.url).href)
 let car,bird,painted,audio,river
 const sources=new Set()
 // A suspended context gets another resume attempt on the sound gesture.
 function unlock(){
  try{
   // Keep the ambient track and engine in one mobile audio session.
   // Connect the film before play(), well before the first engine sample.
   if(!audio){
    const context=shared||new AudioContext()
    try{
     river=context.createMediaElementSource(film)
     river.connect(context.destination)
     audio=context
    }catch{
     if(!shared)context.close().catch(()=>{})
     return
    }
   }
   audio.resume().catch(()=>{})
  }catch{} // The visual encounter can still play without Web Audio.
 }
 unlock()
 const clock=flightClock({entry,leadIn,duration,soundEnd})
 const {visits}=clock
 function pause(){
  clock.pause()
  for(const source of sources)source.stop()
  sources.clear()
  for(const visit of visits)visit.next=null
 }
 function resume(){
  clock.resume()
  if(audio)audio.resume().catch(()=>{})
 }
 function sound(visit){
  if(audio?.state!=='running')return
  visit.synth??=flightSounds()
  // Use a fixed deadline. Chasing the moving audio clock can starve
  // tracking indefinitely when synthesis is slower than playback.
  const now=audio.currentTime
  if(visit.next==null||visit.next<now)visit.next=now
  if(visit.next<now+.24){
   const t=visit.age+visit.next-now
   if(t>=soundEnd)return
   const buffer=audio.createBuffer(2,4096,32000)
   visit.synth(buffer.getChannelData(0),buffer.getChannelData(1),t)
   const source=audio.createBufferSource()
   source.buffer=buffer
   source.connect(audio.destination)
   sources.add(source)
   source.onended=()=>sources.delete(source)
   source.start(visit.next)
   visit.next+=buffer.duration
  }
 }
 function draw(overlay){
  const {camera,scene}=ar
  const dt=overlay ? clock.advance(film.currentTime*1000,60000) : null
  if(dt===null){renderer.render(scene,camera);return}
  const visit=visits[0]
  if(visit&&dt>0)sound(visit)
  const age=visit?.age
  const flying=age>=entry&&age<33
  const u=age-touchdown
  const woodland=woodlandPose(clock.elapsed)
  const near=u>=leave&&u<end
  opening.multiplyMatrices(camera.projectionMatrix,overlay.matrix)
  const clear=renderer.autoClear,mask=camera.layers.mask
  try{
   // Normal frames draw the whole painting together. During the flight
   // the car sits between the valley and the same live birch meshes.
   camera.layers.set(0)
   if(!flying)camera.layers.enable(1)
   renderer.render(scene,camera)
   renderer.autoClear=false
   if(flying){
    renderer.clearDepth()
    car??=flight(renderer,oils,opening,eye)
    car(age)
    camera.layers.set(1)
    if(age>16)camera.layers.enable(2)
    renderer.render(scene,camera)
   }
   if(woodland||near){
    renderer.clearDepth()
    if(near){
     bird??=closeRobin(renderer,oils,opening,eye)
     bird(u)
    }else{
     painted??=paintedRobin(renderer,opening,eye)
     painted(woodland)
    }
   }
  }finally{
   camera.layers.mask=mask
   renderer.autoClear=clear
  }
 }
 return {draw,resume,pause,soundBlocked:()=>audio?.state==='suspended',dispose(){pause();painted?.dispose();river?.disconnect();if(!shared)audio?.close().catch(()=>{})}}
}
