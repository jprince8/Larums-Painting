import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=file=>readFileSync(new URL('../'+file,import.meta.url))
const home=read('index.html').toString()
assert.match(home,/<h1>Larums Paintings<\/h1>/)
assert.equal(home.match(/class="camera"/g)?.length,1)
assert.match(home,/href="\.\/ar\//)
for(const name of ['autumn','evening','river1','river2','caravan']){
 assert(home.includes('href="'+name+'.html'))
 const artwork=read(name+'.html').toString()
 assert(artwork.includes('id="painting"'))
 assert(!artwork.includes('id="ar-link"'))
 assert(!artwork.includes('class="gallery"'))
 assert(read('gallery/'+name+'.jpg').length>0)
}
// MindAR v2 MessagePack dataList with three sets of eight and two sets of four targets.
const data=read('ar/gallery.mind')
assert.equal(data.subarray(0,13).toString('hex'),'82a17602a8646174614c697374')
assert.equal(data[13],0xdc)
assert.equal(data.readUInt16BE(14),32)
console.log('Standalone paintings, gallery links and shared camera targets passed')
