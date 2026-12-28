// Match the two gallery paintings. Listen for clicks only, so a tap that
// generates both pointer and compatibility mouse events counts once.
export function tripleTap(trigger){
 let previous=-Infinity,count=0
 function reset(){count=0;previous=-Infinity}
 function click(event){
  if(event.button!==0)return
  const gap=event.timeStamp-previous
  count=gap>=0&&gap<=650 ? count+1 : 1
  previous=event.timeStamp
  if(count===3){
   reset()
   trigger()
  }
 }
 return {click,reset}
}

export const triggerTime=30
const delay=4
export const breachTime=triggerTime+delay

// Pod intervals in the two 120-second exports, including their landings.
const pods=[[20.3,26.59],[50.9,57.8],[70.8,76.19],[87.3,94.03],[104.3,109.48]]
export function whaleCue(film,beforeSeek=()=>{}){
 let pending=null
 function update(){
  const t=film.currentTime
  if(!pending||film.seeking||film.paused)return
  const {tap,clear}=pending
  if(t>=tap&&t<clear)return
  // A pause for lost tracking does not consume any of the delay.
  const elapsed=t>=tap?t-tap:(film.duration||120)-tap+t
  pending=null
  beforeSeek()
  film.currentTime=breachTime-Math.max(.94,delay-elapsed)
 }
 function trigger(){
  const t=film.currentTime
  if(pending||(t>=triggerTime&&t<breachTime+11.5*2.27))return
  const pod=pods.find(([a,b])=>t>=a&&t<b)
  pending={tap:t,clear:pod?.[1]??t}
  update()
 }
 return {trigger,update}
}
