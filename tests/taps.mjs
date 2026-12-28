import assert from 'node:assert/strict'
import {tripleTap,whaleCue} from '../ar/taps.mjs'
let count=0
const taps=tripleTap(()=>count++)
const tap=(timeStamp,button=0)=>taps.click({timeStamp,button})
tap(0);tap(150);tap(200,2)
assert.equal(count,0)
tap(801)
assert.equal(count,0)
tap(1000);tap(1650)
assert.equal(count,1)
tap(1850);tap(2000);taps.reset();tap(2050)
assert.equal(count,1)
tap(2120);tap(2180)
assert.equal(count,2)
for(const t of [0,12,31,56.5,58.9,91.9]){
 const film={currentTime:t}
 const cue=whaleCue(film)
 cue.trigger()
 assert.equal(film.currentTime,56)
 film.currentTime=57
 cue.trigger()
 assert.equal(film.currentTime,57)
 film.currentTime=87
 cue.update()
 cue.trigger()
 assert.equal(film.currentTime,87)
}
for(const t of [59.06,59.8,61,74,86.1]){
 const film={currentTime:t}
 whaleCue(film).trigger()
 assert.equal(film.currentTime,t)
}
for(const [tap,end] of [[19,23.8],[22.7,23.8],[35,38.5],[51,55.4],[54,55.4],[86.11,91.7]]){
 const film={currentTime:tap}
 const cue=whaleCue(film)
 cue.trigger()
 assert.equal(film.currentTime,tap)
 film.currentTime=end-.1
 cue.trigger()
 cue.update()
 assert.equal(film.currentTime,end-.1)
 film.currentTime=end
 film.paused=true
 cue.update()
 assert.equal(film.currentTime,end)
 film.paused=false
 cue.update()
 assert(Math.abs((end-tap)+(60-film.currentTime)-Math.max(4,end-tap+.94))<1e-8)
}
console.log('AR triple tap, delayed breach, pod clearance and replay passed.')
