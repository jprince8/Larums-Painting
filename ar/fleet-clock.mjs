// Integrate playback, excluding jumps to the whale cue. The sea film loops
// every two minutes, but the hulls and cloth keep their own continuous phase.
export function fleetClock(){
 let last=0,elapsed=0,cut=-Infinity
 function seek(){last=null;cut=elapsed}
 function advance(time,seeking){
  if(seeking)return elapsed
  if(last!==null){
   const delta=time-last
   elapsed+=delta< -60?delta+120:Math.max(0,delta)
  }
  last=time
  return elapsed
 }
 function blend(){
  const u=Math.min(1,(elapsed-cut)/1.2)
  return u*u*(3-2*u)
 }
 return {advance,seek,blend}
}
