import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../ar/three.module.js'
import {riverScene} from '../ar/rivers.mjs'
const read=file=>readFileSync(new URL('../'+file,import.meta.url))
const scenes=[]
for(const n of [1,2]){
 const loaded=[]
 class Loader {async loadAsync(url){loaded.push(url);return {}}}
 const r=await riverScene({...T,TextureLoader:Loader},n,null,()=>({x:0,y:0,z:1}))
 assert.deepEqual(loaded,[`./river${n}-paintLayer.webp`,`./river${n}-motion.webp`,`./river${n}-far.webp`])
 const page=read('river'+n+'.html').toString()
 assert(page.includes(read('ar/river'+n+'-paintLayer.webp').toString('base64')))
 assert(!page.includes(read('ar/river'+(3-n)+'-paintLayer.webp').toString('base64')))
 assert.equal(r.group.children[0].material.side,T.DoubleSide,"AR must render both projected face orientations")
 assert.equal(r.group.children[0].material.forceSinglePass,true)
 scenes.push(r)
}
const [a,b]=scenes
assert.notEqual(a.group.children[0].geometry,b.group.children[0].geometry)
const time=s=>s.group.children[0].material.uniforms.t.value
a.update({},0,1);a.update({},1000,1);a.pause()
b.update({},2000,1);b.update({},4500,1);b.pause()
assert.equal(time(a),1)
assert.equal(time(b),2.5)
a.update({},12000,1);a.update({},13000,1)
assert.equal(time(a),2)
assert.equal(time(b),2.5)
assert(!read('index.html').toString().includes('rivers.html'))
console.log('Independent offline assets, geometry, pause, switch and resume passed')
