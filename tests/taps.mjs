import assert from 'node:assert/strict'
import {tripleTap,breach} from '../ar/taps.mjs'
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
for(const t of [0,58.9,86.11,91.9]){
 const film={currentTime:t}
 breach(film)
 assert.equal(film.currentTime,59.22)
}
for(const t of [59.06,59.8,61,74,86.1]){
 const film={currentTime:t}
 breach(film)
 assert.equal(film.currentTime,t)
}
