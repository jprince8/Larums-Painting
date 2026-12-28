import assert from 'node:assert/strict'
import {spine} from '../ar/humpback.mjs'

// The curvature can change, but the backbone must not stretch.
for(let i=0;i<=320;i++){
 const stations=spine(i/100)
 assert.equal(stations.length,171)
 for(let j=1;j<stations.length;j++){
  const a=stations[j-1],b=stations[j]
  assert(Math.abs(Math.hypot(a.x-b.x,a.y-b.y)-1)<1e-9)
  assert(Math.abs(a.d-b.d)<.03)
  assert(Math.abs(a.roll-b.roll)<.005)
 }
}
// y increases downwards. The head clears the surface before the flukes,
// then pitches down while they are still rising.
const rise=spine(1),crest=spine(1.8),pitch=spine(2.22),hit=spine(2.4)
assert(rise[170].y<0 && rise[0].y>0)
assert(crest[0].d<-.5 && crest[170].d>0)
assert(pitch[0].y<crest[0].y && pitch[170].y>crest[170].y)
assert(hit[170].y>0 && hit[0].y<0)
assert(spine(3.2).every(s=>s.y>22))
console.log('Humpback curvature, arc length, pitch and waterline passed.')
