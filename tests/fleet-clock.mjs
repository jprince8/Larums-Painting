import assert from 'node:assert/strict'
import {fleetClock} from '../ar/fleet-clock.mjs'
const clock=fleetClock()
for(const t of [30,34,40,119.9])assert.equal(clock.advance(t),t)
assert.equal(clock.advance(0),120)
assert.equal(clock.advance(1),121)
assert.equal(clock.advance(3,true),121)
console.log('Continuous hull motion across the loop passed')

import {breachAge} from '../ar/timing.mjs'
for(const cue of [30,150,270]){
 for(const delta of [-1,0,3.06,4,9.45,27,30]){
  const age=breachAge((cue+delta)%120)
  assert(Math.abs(age-(delta-4))<1e-8)
 }
}
assert.ok(Math.abs(breachAge(94))>50)
console.log('Whale approach, breach, splash and runoff repeat every two minutes')
