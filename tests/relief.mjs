import assert from 'node:assert/strict'
import {eyeFromPose,vertex,reference,riverDepth,seaDepth} from '../ar/relief.mjs'
import * as T from '../ar/three.module.js'
const project=([x,y,z],eye)=>[(x*eye.z-z*eye.x)/(eye.z-z),(y*eye.z-z*eye.y)/(eye.z-z)]
const centre={x:0,y:0,z:reference}
for(const depth of [0,.01,.045,.079]){
 for(const [x,y] of [[0,0],[.5,.5],[1,1],[.8,.125]]){
  const [u,v]=project(vertex(x,y,depth),centre)
  assert.ok(Math.abs(u-x+.5)<1e-9 && Math.abs(v-(.5-y)*2/3)<1e-9)
 }
}
// Different crop sizes recover exactly the same full-painting viewpoint.
function pose(width,x){
 const plane=new T.Mesh(new T.PlaneGeometry(width,width*2/3))
 plane.scale.setScalar(1/width)
 plane.position.set(-x,.1,-1)
 plane.updateMatrixWorld()
 return eyeFromPose(T,plane)
}
const right=pose(1,.65),left=pose(1,-.65)
assert.ok(right.distanceTo(pose(1/.34,.65))<1e-6)
assert.ok(right.x>0&&left.x<0)
for(const [near,far] of [[riverDepth(350,580),riverDepth(420,256)],[seaDepth(390,816),seaDepth(690,620)]]){
 const shift=(eye,d)=>project(vertex(.5,.5,d),eye)[0]
 assert.ok(near<far)
 assert.ok(shift(right,far)-shift(right,near)>.014)
 assert.ok(shift(left,far)-shift(left,near)<-.014)
}
assert.ok(Math.abs(riverDepth(445,411)-riverDepth(445,440))<1e-5)
assert.ok(Math.abs(riverDepth(380,461)-riverDepth(380,490))<1e-5)
