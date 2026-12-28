import {triggerTime} from './taps.mjs?v=cycle1'

// Count only time with the painting in sight. The river film loops
// every minute, independently of both the flypast and the robin.
export function flightClock({entry,leadIn,duration,soundEnd}){
 let elapsed=0,due=triggerTime,last=null,paused=true
 const visits=[]
 function pause(){paused=true;last=null}
 function resume(){paused=false}
 function launch(at){
  visits.push({start:at,age:entry-leadIn})
  due=at+120
 }
 function trigger(){
  // A new engine may approach during the robin's final seconds.
  if(paused||visits.some(v=>v.age<duration))return
  launch(elapsed)
  last=null
 }
 function advance(now){
  if(paused)return null
  const dt=last===null?0:Math.max(0,now-last)/1000
  last=now
  elapsed+=dt
  if(elapsed>=due)launch(due+120*Math.floor((elapsed-due)/120))
  for(const v of visits)v.age=entry-leadIn+(elapsed-v.start)
  while(visits.length&&visits[0].age>=soundEnd)visits.shift()
  return dt
 }
 return {pause,resume,trigger,advance,visits}
}
