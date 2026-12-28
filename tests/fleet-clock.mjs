import assert from 'node:assert/strict'
import {fleetClock} from '../ar/fleet-clock.mjs'
import {whaleCue} from '../ar/taps.mjs'

for(const at of [1,11,22,29.8,70,106,119.9]){
 const film={currentTime:at}
 const clock=fleetClock()
 const cue=whaleCue(film,clock.seek)
 assert.equal(clock.advance(at),at)
 assert.equal(clock.blend(),1)
 cue.trigger()
 if(film.currentTime===at){
  assert.equal(clock.blend(),1)
  film.currentTime=at===22?26.6:109.5
  clock.advance(film.currentTime)
  cue.update()
 }
 const before=clock.advance(film.currentTime,true)
 assert.equal(clock.blend(),0)
 assert.equal(clock.advance(film.currentTime),before)
 assert.equal(clock.advance(film.currentTime+2),before+2)
 assert.equal(clock.blend(),1)
}
const clock=fleetClock()
for(const t of [30,34,40,119.9])assert.equal(clock.advance(t),t)
assert.equal(clock.advance(0),120)
assert.equal(clock.advance(1),121)
console.log('Continuous fleet through forward and backward whale cues, dolphin waits and loop')
