import * as T from 'three'
import {flightClock} from './flight-clock.mjs'
import {flight,entry,leadIn,duration} from './flight.mjs?v=budget1'
import {flightSounds,soundEnd} from './flight-sounds.mjs?v=budget1'
import {closeRobin} from './robin.mjs'
import {touchdown} from './visit.mjs'
import {eyeFromPose,reference} from './relief.mjs?v=banks1'

// One clock for the flypast, propeller, landing and robin. The river film
// loops independently and may wrap while the visit is in progress.
export function encounter(ar,parallax){
 const {renderer}=ar
 const opening=new T.Matrix4(),eye=new T.Vector3(0,0,reference)
 const flat=new T.Vector3(0,0,reference)
 const oils=new T.TextureLoader().load(new URL('./impasto.webp',import.meta.url).href)
 let car,bird,audio
 const sources=new Set()
 // Unlock Web Audio on Start camera, while the user gesture is active.
 function unlock(){
  try{
   audio??=new AudioContext()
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
 function trigger(){
  unlock()
  clock.trigger()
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
 function draw(now,overlay,plane){
  if(!overlay)return
  const dt=clock.advance(now)
  if(dt===null||!visits.length)return
  for(const visit of visits)sound(visit)
  const {age}=visits[0]
  const pose=eyeFromPose(T,plane)
  if(pose)eye.lerp(pose,dt===0?1:1-Math.exp(-dt/.11))
  opening.multiplyMatrices(ar.camera.projectionMatrix,overlay.matrix)
  if(age<entry||age>=33&&age<touchdown)return
  const clear=renderer.autoClear
  renderer.autoClear=false
  try{
   renderer.clearDepth()
   if(age<33){
    car??=flight(renderer,oils,opening,parallax?eye:flat)
    car(age)
   }else{
    bird??=closeRobin(renderer,oils,opening,eye)
    bird(age-touchdown)
   }
  }finally{renderer.autoClear=clear}
 }
 return {trigger,draw,resume,pause,dispose(){pause();audio?.close().catch(()=>{})}}
}
