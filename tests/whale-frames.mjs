import assert from 'node:assert/strict'
import {whaleFrames} from '../ar/whale-frames.mjs'
let worker,uploads=0,closed=0,fallback=0
const queue=[]
globalThis.OffscreenCanvas=class {}
globalThis.createImageBitmap=async()=>({})
globalThis.Worker=class {
 constructor(){worker=this}
 postMessage(msg){queue.push(msg)}
 terminate(){this.terminated=true}
}
const sheet={getContext:()=>({setTransform(){},clearRect(){},drawImage(){uploads++}})}
const draw=whaleFrames(sheet,{}, {},()=>fallback++,'worker')
await new Promise(resolve=>setTimeout(resolve,0))
assert.ok(queue.shift().hide)
worker.onmessage({data:{ready:true}})
const frame={close(){closed++}}
for(let i=0;i<50;i++)draw(i/100)
assert.equal(queue.length,1)
worker.onmessage({data:{frame,age:queue.shift().age}})
assert.equal(uploads,0)
await new Promise(resolve=>setTimeout(resolve,50))
draw(.5)
worker.onmessage({data:{frame,age:queue.shift().age}})
assert.equal(draw(.51),true)
assert.equal(uploads,1)
assert.equal(closed,2)
worker.onerror({preventDefault(){}})
await new Promise(resolve=>setTimeout(resolve,55))
assert.equal(draw(.6),true)
assert.equal(fallback,1)
assert.ok(worker.terminated)
console.log('Worker backpressure, stale frame disposal and synchronous fallback passed')
