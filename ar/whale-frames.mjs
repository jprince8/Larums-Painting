// A slow device should skip a frame rather than queue stale poses.
export function whaleFrames(sheet,paint,hide,renderSheet,workerURL){
 let worker,ready=false,busy=false,last=-Infinity,age=-Infinity
 const ctx=sheet.getContext('2d')
 function fallback(){
  worker?.terminate()
  worker=null
  ready=busy=false
 }
 if(typeof OffscreenCanvas!=='undefined'&&typeof createImageBitmap==='function'){
  try{
   worker=new Worker(workerURL,{type:'module'})
   worker.onerror=e=>{e.preventDefault();fallback()}
   worker.onmessage=({data})=>{
    if(data.ready){ready=true;return}
    busy=false
    if(Math.abs(age-data.age)<.3){
     ctx.setTransform(1,0,0,1,0,0)
     ctx.clearRect(0,0,sheet.width,sheet.height)
     ctx.drawImage(data.frame,0,0,sheet.width,sheet.height)
     changed=true
    }
    data.frame.close()
   }
   Promise.all([createImageBitmap(paint),createImageBitmap(hide)]).then(([paint,hide])=>{
    if(worker)worker.postMessage({paint,hide},[paint,hide])
    else{paint.close();hide.close()}
   }).catch(fallback)
  }catch{fallback()}
 }
 let changed=false
 return (t,view)=>{
  age=t
  const now=performance.now()
  if(!busy&&now-last>=(ready?32:45)){
   last=now
   if(ready){
    busy=true
    worker.postMessage({age,view})
   }else{
    // Stay on one renderer if the cue came before worker initialisation.
    fallback()
    renderSheet(t,view)
    changed=true
   }
  }
  const upload=changed
  changed=false
  return upload
 }
}
