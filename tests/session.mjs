import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

let created=0,closed=0
class AudioContext {
 constructor(){created++}
 async resume(){}
 async close(){closed++}
}
const document={createElement:()=>({plays:0,async play(){this.plays++},pause(){}})}
const session=runInNewContext(readFileSync(new URL('../ar/session.js',import.meta.url),'utf8')+'\npaintingSession()', {document,window:{AudioContext}})
session.unlock(false)
assert.equal(session.films[0].plays,0)
session.unlock()
const context=session.context
assert.equal(session.films[1].plays,1)
session.films[0].src='river.mp4'
session.unlock()
assert.equal(session.films[0].plays,1)
assert.equal(session.context,context)
assert.equal(created,1)
session.close()
assert.equal(closed,1)
console.log('Shared context, film activation and teardown passed')
