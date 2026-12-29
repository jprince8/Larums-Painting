import assert from 'node:assert/strict'
import {fleetClock} from '../ar/fleet-clock.mjs'
const clock=fleetClock()
for(const t of [30,34,40,119.9])assert.equal(clock.advance(t),t)
assert.equal(clock.advance(0),120)
assert.equal(clock.advance(1),121)
assert.equal(clock.advance(3,true),121)
console.log('Continuous hull motion across the loop passed')
