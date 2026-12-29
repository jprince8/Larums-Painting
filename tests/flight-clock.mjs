import assert from 'node:assert/strict'
import {flightAge} from '../ar/flight-clock.mjs'
import {entry,leadIn} from '../ar/flight.mjs'
import {touchdown,leave,end} from '../ar/visit.mjs'
import {woodlandPose} from '../ar/woodland.mjs'

const near=(x,y)=>assert(Math.abs(x-y)<1e-8,x+' != '+y)
// Media time is absolute: seeking or reacquiring must not restart the flight.
for(const loop of [0,120,240]){
 near(flightAge(loop+30),entry-leadIn)
 near(flightAge(loop+40),entry)
 near(flightAge(loop+46),entry+6)
 near(flightAge(loop+46),entry+6)
 near(flightAge(loop+75.15),touchdown+leave)
 assert(woodlandPose(loop+75.14))
 assert(flightAge(loop+90)>touchdown+end)
 near(flightAge(loop+120),entry-leadIn-30)
}
near(flightAge(46),entry+6)
console.log('Media-locked AR flypast, branch departure, seek and loop passed')
