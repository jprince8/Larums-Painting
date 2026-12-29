import assert from 'node:assert/strict'
import {woodlandPose,launchPoint} from '../ar/woodland.mjs'
import {vertex,birchDepth} from '../ar/relief.mjs'
const u=166/900,v=368/600
assert.deepEqual(launchPoint,vertex(u,v,birchDepth(u,v,true)).map(n=>900*n))
for(const t of [0,7,22,67,82])assert.equal(woodlandPose(t),null)
for(const offset of [0,60,120,180]){
 assert.ok(woodlandPose(offset+8.2).wings>.9)
 assert.deepEqual(woodlandPose(offset+9).pos,woodlandPose(9).pos)
 assert.deepEqual(woodlandPose(offset+12).pos,launchPoint)
 if(offset%120===0)assert.ok(woodlandPose(offset+14.2).wings>.9)
 else for(const t of [14.2,15.149,15.15])assert.deepEqual(woodlandPose(offset+t).pos,launchPoint)
}
assert.ok(woodlandPose(14.2).wings>.9)
assert.ok(woodlandPose(16).pos[0]>0)
