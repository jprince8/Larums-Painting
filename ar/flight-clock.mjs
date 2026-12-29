import {triggerTime,repeatInterval} from './timing.mjs?v=two120'

// Count only time with the painting in sight. The river film loops
// every minute, independently of both the flypast and the robin.
export function flightClock({entry,leadIn,duration,soundEnd}){
 let elapsed=0,due=triggerTime,last=null,paused=true
 const visits=[]
 function pause(){paused=true;last=null}
 function resume(){paused=false}
 function launch(at){
  visits.push({start:at,age:entry-leadIn})
  due=at+repeatInterval
 }
 function advance(now,loopMs=0){
  if(paused)return null
  // Unwrap the minute-long film. A repeated frame contributes no time.
  const delta=last===null?0:now-last
  const dt=Math.max(0,delta+(delta < -loopMs/2 ? loopMs : 0))/1000
  last=now
  elapsed+=dt
  if(elapsed>=due)launch(due+repeatInterval*Math.floor((elapsed-due)/repeatInterval))
  for(const v of visits)v.age=entry-leadIn+(elapsed-v.start)
  while(visits.length&&visits[0].age>=soundEnd)visits.shift()
  return dt
 }
 return {pause,resume,advance,visits,get elapsed(){return elapsed}}
}
