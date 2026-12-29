import * as T from 'three'
import {flightAge} from './flight-clock.mjs?v=film8'
import {flight,entry} from './flight.mjs?v=branch1'
import {closeRobin} from './robin.mjs?v=rail6'
import {paintedRobin} from './painted.mjs?v=rail6'
import {touchdown,leave,end} from './visit.mjs'
import {woodlandPose} from './woodland.mjs?v=two120'

// The film carries the full soundtrack. Sample its timeline directly,
// including after a seek, a target handoff or the two-minute loop.
export function encounter(ar,eye,film){
 const {renderer}=ar
 const opening=new T.Matrix4()
 const oils=new T.TextureLoader().load(new URL('./impasto.webp',import.meta.url).href)
 let bird,painted
 const car=flight(renderer,oils,opening,eye)
 function draw(overlay){
  const {camera,scene}=ar
  if(!overlay){renderer.render(scene,camera);return}
  const elapsed=film.currentTime
  const age=flightAge(elapsed)
  const flying=age>=entry&&age<33
  const u=age-touchdown
  const woodland=woodlandPose(elapsed)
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
 return {draw,dispose(){painted?.dispose()}}
}
