// Keep the hulls and sails moving continuously across the two-minute loop.
export function fleetClock(){
 let last=0,elapsed=0
 function advance(time,seeking){
  if(seeking)return elapsed
  const delta=time-last
  elapsed+=delta< -60?delta+120:Math.max(0,delta)
  last=time
  return elapsed
 }
 return {advance}
}
