export const triggerTime=30
export const repeatInterval=120
const breachTime=triggerTime+4

// The two-minute ocean film contains one breach. Keep the whale, hull motion
// and lens spray on the same clock, including across the film loop.
export function breachAge(seconds){
 const offset=seconds-breachTime
 return offset-repeatInterval*Math.floor((offset+repeatInterval/2)/repeatInterval)
}
