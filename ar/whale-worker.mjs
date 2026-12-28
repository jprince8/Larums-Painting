import {whalePainter} from './whale.mjs?v=async1'

// Keep WebGL readback and the many small painted spray strokes off the
// camera thread. A single transferable frame is in flight at any time.
let sheet,draw
self.onmessage=({data})=>{
 if(data.hide){
  sheet=new OffscreenCanvas(720,432)
  draw=whalePainter(sheet,data.paint,data.hide).renderSheet
  draw(0)
  self.postMessage({ready:true})
  return
 }
 draw(data.age,data.view)
 const frame=sheet.transferToImageBitmap()
 self.postMessage({frame,age:data.age},[frame])
}
