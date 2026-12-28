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
for(const t of [0,12,20,26.6,29.99,60.11,68,86.11,87.2,95,113,119.9]){
 const film={currentTime:t}
 const cue=whaleCue(film)
 cue.trigger()
 assert.equal(film.currentTime,30)
 film.currentTime=31
 cue.trigger()
 assert.equal(film.currentTime,31)
 film.currentTime=88
 cue.update()
 cue.trigger()
 assert.equal(film.currentTime,88)
}
for(const t of [30,31,33.06,34,45,55,60.1]){
 const film={currentTime:t}
 whaleCue(film).trigger()
 assert.equal(film.currentTime,t)
}
for(const [tap,end] of [[21,26.59],[24.7,26.59],[72,76.19],[88,94.03],[92,94.03],[105,109.48],[108,109.48]]){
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
 assert(Math.abs((end-tap)+(34-film.currentTime)-Math.max(4,end-tap+.94))<1e-8)
}
console.log('AR triple tap, delayed breach, pod clearance and replay passed.')
