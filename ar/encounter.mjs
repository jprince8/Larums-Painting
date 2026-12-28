import * as T from 'three'
import {flight,entry,leadIn} from './flight.mjs'
import {flightSounds,soundEnd} from './flight-sounds.mjs'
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
 let car,bird,audio,synth,next,age=null,last=null,paused=true
 const sources=new Set()
 function silence(){
  for(const source of sources)source.stop()
  sources.clear()
 }
 function pause(){
  paused=true
  last=null
  silence()
  next=null
 }
 function resume(){
  paused=false
  last=null
  if(audio)audio.resume().catch(()=>{})
 }
 function trigger(){
  if(paused || age!==null)return
  age=entry-leadIn
  last=null
  try{
   audio??=new AudioContext()
   audio.resume().catch(()=>{})
   synth=flightSounds()
  }catch{} // The visual encounter can still play without Web Audio.
 }
 function sound(){
  if(audio?.state!=='running'||!synth)return
  if(next==null||next<audio.currentTime)next=audio.currentTime
  while(next<audio.currentTime+.36){
   const t=age+next-audio.currentTime
   if(t>=soundEnd)break
   const buffer=audio.createBuffer(2,8000,32000)
   synth(buffer.getChannelData(0),buffer.getChannelData(1),t)
   const source=audio.createBufferSource()
   source.buffer=buffer
   source.connect(audio.destination)
   sources.add(source)
   source.onended=()=>sources.delete(source)
   source.start(next)
   next+=buffer.duration
  }
 }
 function draw(now,overlay,plane){
  if(paused||age===null||!overlay)return
  const dt=last===null?0:(now-last)*.001
  last=now
  age+=dt
  if(age>=soundEnd){age=null;silence();return}
  sound()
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
