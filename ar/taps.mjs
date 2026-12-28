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

// Pod intervals in the two 92-second exports, including their landings.
// The films start partway into the gallery clock and loop before it does.
const pods=[[17.3,23.8],[32.8,38.5],[47.9,55.4],[70.8,76.5],[84.3,91.7]]
export function whaleCue(film){
 let pending=null,started=false
 function update(){
  const t=film.currentTime
  if(started&&(t<56||t>=60+11.5*2.27))started=false
  if(!pending||film.seeking||film.paused)return
  const {tap,clear}=pending
  if(t>=tap&&t<clear)return
  // A pause for lost tracking does not consume any of the delay.
  const elapsed=t>=tap?t-tap:92-tap+t
  pending=null
  started=true
  film.currentTime=60-Math.max(.94,4-elapsed)
 }
 function trigger(){
  const t=film.currentTime
  if(pending||started||(t>=60-.94&&t<60+11.5*2.27))return
  const pod=pods.find(([a,b])=>t>=a&&t<b)
  pending={tap:t,clear:pod?.[1]??t}
  update()
 }
 return {trigger,update}
}
