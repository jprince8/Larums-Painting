document.title='Larums Paintings · AR'
document.body.innerHTML=`<style>
body{margin:0;background:#101b19;color:#fff8e4;font:16px/1.45 system-ui;text-align:center}
#view,main,header{position:fixed;inset:0;overflow:hidden}
#view{isolation:isolate}
#view>video{z-index:0!important}
#view>canvas{z-index:1;visibility:hidden}
#view.show-art>canvas{visibility:visible}
main{display:grid;align-content:center;justify-items:center;padding:20px;background:#101b19}
main[hidden],header[hidden]{display:none}
main a{color:inherit;padding:12px}
p{max-width:340px}
button,span{font:600 15px system-ui;color:inherit;background:#0b191ae6;border:1px solid #ffffff55;border-radius:30px;padding:12px 20px}
button{cursor:pointer;background:#f6e7c5;color:#162520}
header{bottom:auto;top:max(18px,env(safe-area-inset-top));padding:8px;pointer-events:none}
span{display:inline-block}
#view,#view *{touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent}
</style>
<div id="view"></div>
<header role="status"><span>Opening camera…</span></header>
<main hidden><p role="alert"></p><button>Try again</button><a href="../">Back to gallery</a></main>
`
const session=window.cameraSession||paintingSession()

const $=s=>document.querySelector(s),hint=$('header')
$('button').onclick=()=>location.reload()
const scenes=new Map()
let ar,active,closed=false
function status(message){
 hint.hidden=!message
 $('header span').textContent=message||''
}
function pause(scene){
 scene.playing=false
 scene.request=null
 clearInterval(scene.monitor)
 scene.film?.pause()
 scene.rivers?.pause()
 scene.foley?.pause()
 scene.last=null
 scene.download?.abort()
 scene.spray?.clear()
}
function release(){
 if(!active)return
 const {scene}=active
 clearTimeout(active.loss)
 active=null
 ar.container.classList.remove('show-art')
 scene.track?.(null)
 scene.opacity=0
 pause(scene)
 status('Point at a painting')
}
function stop(){
 closed=true
 release()
 for(const scene of scenes.values()){scene.visit?.dispose();if(scene.local)URL.revokeObjectURL(scene.local);scene.foley?.close()}
 session.close()
 ar?.renderer.setAnimationLoop(null)
 ar?.controller?.stopProcessVideo()
 ar?.video?.srcObject?.getTracks().forEach(t=>t.stop())
}
addEventListener('pagehide',stop)
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
function fail(message){
 stop()
 $('main').hidden=false
 $('p').textContent=message
 status(null)
}
function resume(scene){
 if(active?.scene!==scene||!scene.track||document.hidden||closed)return
 if(scene.clock){
  scene.foley?.unlock()
  status(scene.foley?.blocked()?'Tap anywhere for sound':null)
  return
 }
 if(scene.rivers){
  status(null)
  const request=scene.request={}
  if(session.context?.state!=='running'){
   scene.needsSound=true
   status("Tap anywhere for sound")
   session.context?.resume().then(()=>{if(scene.request===request&&session.context.state==="running")resume(scene)}).catch(()=>{})
   return
  }
  scene.rivers.enableSound(session.context).then(()=>{
   if(scene.request!==request||active?.scene!==scene)return
   scene.needsSound=!scene.rivers.hasSound()
   status(scene.needsSound?'Tap anywhere for sound':null)
  })
  return
 }
 const {film,visit}=scene
 const request=scene.request={}
 scene.retryAt=null
 scene.playing=true
 if(visit){
  clearInterval(scene.monitor)
  let last=film.currentTime,changed=performance.now()
  scene.monitor=setInterval(()=>{
   if(scene.request!==request||closed||document.hidden)return
   if(film.currentTime!==last&&!film.seeking){
    last=film.currentTime
    changed=performance.now()
    scene.started=true
    return
   }
   if(!scene.started||performance.now()-changed<3500)return
   recover(scene,last)
  },500)
 }
 film.play().then(()=>{
  if(scene.request!==request)return
  scene.started=true
  scene.needsSound=film.muted
  status(scene.needsSound?'Tap anywhere for sound':null)
 }).catch(e=>{
  if(scene.request!==request||e.name==='AbortError')return
  if(visit&&(e.name!=='NotAllowedError'||film.muted))return retryPrompt(scene,film.currentTime)
  if(e.name!=='NotAllowedError'||film.muted)return fail('Unable to play the animation. Please try again.')
  film.muted=true
  resume(scene)
 })
}
// Keep tracking while replacing a stalled network stream with a complete
// local file. Never tear down the camera because a painting stopped.
function retryPrompt(scene,time){
 pause(scene)
 scene.retryAt=time
 status('Tap to resume Autumn Water')
}
async function recover(scene,time){
 pause(scene)
 if(scene.local)return retryPrompt(scene,time)
 const controller=scene.download=new AbortController()
 status('Buffering Autumn Water…')
 try{
  const response=await fetch(scene.film.src,{signal:controller.signal})
  if(!response.ok)throw Error('Film unavailable')
  const blob=await response.blob()
  if(controller.signal.aborted)return
  scene.local=URL.createObjectURL(blob)
  scene.film.src=scene.local
  scene.film.currentTime=time
  resume(scene)
 }catch{
  if(!controller.signal.aborted)retryPrompt(scene,time)
 }
}
$('#view').addEventListener('click',()=>{
 const scene=active?.scene
 const blocked=scene?.foley?.blocked()
 session.unlock()
 for(const film of session.films)if(film.paused)film.muted=false
 if(scene?.foley){
  if(blocked)scene.foley.unlock()
  else scene.foley.toggle()
  status(null)
  return
 }
 if(scene?.retryAt!=null){
  const time=scene.retryAt
  scene.retryAt=null
  scene.film.load()
  scene.film.currentTime=time
  resume(scene)
  return
 }
 if(!scene?.needsSound)return
 if(scene.rivers){resume(scene);return}
 scene.film.muted=false
 resume(scene)
})
document.addEventListener('visibilitychange',()=>{
 if(!active)return
 if(document.hidden)pause(active.scene)
 else resume(active.scene)
})
// Direct AR entry has no gallery gesture. Reuse this context on the first tap.
session.unlock(false)
try{
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Open this link in Safari or Chrome to use the camera.')
 const [{trackPainting},{breachAge},T,{MindARThree},{makeRelief}]=await Promise.all([
  import('./corners.mjs?v=gilt1'),import('./timing.mjs?v=two120'),
  import('three'),import('./mindar-image-three.prod.js'),import('./parallax.mjs?v=film8')
 ])
 ar=new MindARThree({container:$('#view'),imageTargetSrc:'./gallery.mind?v=caravan32',maxTrack:1,warmupTolerance:2,missTolerance:3,filterBeta:100,uiLoading:'no',uiScanning:'no',uiError:'no'})
 ar.renderer.setClearColor(0,0)
 ar.renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,1440/Math.max(innerWidth,innerHeight)))
 // Fetch the matching artwork on first sight. Retain its paused position
 // when changing paintings or briefly losing a detail.
 function sceneFor(evening){
  if(scenes.has(evening))return scenes.get(evening)
  const film=session.films[Number(evening)]
  film.loop=film.playsInline=true
  film.preload='auto'
  film.src=evening?'./ocean.mp4?v=two120':'./river.mp4?v=film8'
  const texture=new T.VideoTexture(film)
  texture.colorSpace=T.SRGBColorSpace
  const scene={film,texture,opacity:0}
  // A mobile audio interruption can pause the film without a tracking
  // loss. Retry once per interruption, never on Back or a deliberate pause.
  film.addEventListener('pause',()=>{
   if(!scene.playing||!film.paused||film.error||scene.retrying)return
   scene.retrying=true
   resume(scene)
  })
  film.addEventListener('playing',()=>{scene.retrying=false})
  scenes.set(evening,scene)
  scene.ready=Promise.all([makeRelief(evening,texture),
   evening?import('./spill.mjs'):import('./encounter.mjs?v=film8'),
   evening?import('./frame-fit.mjs?v=gilt1'):null
  ]).then(([relief,effect,frame])=>{
   if(closed)return
   if(evening)scene.spray=effect.arSpray()
   else scene.visit=effect.encounter(ar,relief.eye,film)
   scene.track=trackPainting(T,ar,relief,frame?.giltAlignment())
  })
  return scene
 }
 // Each of the first two groups of gallery.mind contains the full painting and seven crops.
 const regions=[[0,0,1],[0,0,.6],[.4,0,.6],[0,.4,.6],[.4,.4,.6],[.2,.2,.6],[0,.4,.5],[.34,.57,.34]]
 for(const evening of [false,true])regions.forEach(([x,y,size],index)=>{
  const anchor=ar.addAnchor(index+(evening?regions.length:0))
  const plane=new T.Mesh(new T.PlaneGeometry(1/size,2/(3*size)))
  plane.position.set((.5-x-size/2)/size,(y+size/2-.5)*2/(3*size),0)
  plane.visible=false
  anchor.group.add(plane)
  anchor.onTargetFound=()=>{
   if(closed)return
   const scene=sceneFor(evening)
   if(active?.scene===scene){clearTimeout(active.loss);active.plane=plane;return}
   release()
   active={scene,plane}
   status(evening?'Opening Evening Passage…':'Opening Autumn Water…')
   scene.ready.then(()=>{
    if(active?.scene!==scene)return
    window.dispatchEvent(new CustomEvent('film-ready',{detail:scene.film}))
    resume(scene)
   }).catch(()=>{if(active?.scene===scene)fail('Unable to load the painting. Check your connection and try again.')})
  }
  anchor.onTargetLost=()=>{
   if(active?.plane!==plane)return
   if(evening)return release()
   // MindAR can switch between a detail and the full canvas. Hide the
   // overlay immediately, but avoid restarting the decoder on short gaps.
   active.plane=null
   ar.container.classList.remove('show-art')
   active.loss=setTimeout(release,350)
  }
 })
 const details=[[0,0,1],[0,0,.64],[.36,.08,.64],[.18,.36,.64]]
 for(const side of [0,1])details.forEach(([x,y,size],index)=>{
  const anchor=ar.addAnchor(16+4*side+index)
  const plane=new T.Mesh(new T.PlaneGeometry(1/size,.75/size))
  plane.position.set((.5-x-size/2)/size,(y+size/2-.5)*.75/size,0)
  plane.visible=false
  plane.userData.side=side
  anchor.group.add(plane)
  anchor.onTargetFound=()=>{
   if(closed)return
   const key='river'+(side+1)
   let scene=scenes.get(key)
   if(!scene){
    scene={opacity:0}
    scenes.set(key,scene)
    scene.ready=Promise.all([import('./rivers.mjs?v=current1'),import('./relief.mjs?v=banks1')])
     .then(([{riverScene},{eyeFromPose}])=>riverScene(T,side+1,null,eyeFromPose))
     .then(relief=>{
      if(closed)return
      scene.rivers=relief
      scene.track=trackPainting(T,ar,relief)
     })
   }
   if(active?.scene===scene){active.plane=plane;return}
   release()
   active={scene,plane}
   status('Opening River '+(side+1)+'…')
   scene.ready.then(()=>resume(scene)).catch(()=>{
    if(active?.scene===scene)fail('Unable to open the painting. Check your connection and try again.')
   })
  }
  anchor.onTargetLost=()=>{if(active?.plane===plane)release()}
 })

 const caravanRegions=[...regions.slice(0,7),[.48,.17,.5]]
 caravanRegions.forEach(([x,y,size],index)=>{
  const anchor=ar.addAnchor(24+index)
  const plane=new T.Mesh(new T.PlaneGeometry(1/size,.5/size))
  plane.position.set((.5-x-size/2)/size,(y+size/2-.5)*.5/size,0)
  plane.visible=false
  anchor.group.add(plane)
  anchor.onTargetFound=()=>{
   if(closed)return
   let scene=scenes.get('caravan')
   if(!scene){
    scene={opacity:0,last:null}
    scenes.set('caravan',scene)
    import('./caravan-sound.mjs?v=session1').then(({caravanSound})=>{
     if(closed)return
     scene.foley=caravanSound(session.context)
     if(scene.track)resume(scene)
    }).catch(()=>{})
    scene.ready=import('./caravan-depth.mjs?v=walk4').then(m=>m.makeCaravan(T)).then(relief=>{
     if(closed)return
     scene.clock=relief.uniforms.time
     scene.track=trackPainting(T,ar,relief)
    })
   }
   if(active?.scene===scene){active.plane=plane;return}
   release()
   active={scene,plane}
   status('Opening Gypsy Caravan…')
   scene.ready.then(()=>resume(scene)).catch(()=>{
    if(active?.scene===scene)fail('Unable to open the painting. Check your connection and try again.')
   })
  }
  anchor.onTargetLost=()=>{if(active?.plane===plane)release()}
 })

 await ar.start()
 if(closed)stop()
 else if(!active)status('Point at a painting')
 if(!closed)ar.renderer.setAnimationLoop(()=>{
  const scene=active?.scene
  // Leave the live camera unobstructed while scanning. A cleared
  // full-screen WebGL surface can composite as black on mobile.
  if(!active?.plane||!scene.track||document.hidden||(scene.film&&scene.film.readyState<2)){
   ar.container.classList.toggle('show-art',false)
   return
  }
  const {film,texture,visit,spray}=scene
  scene.opacity=Math.min(1,scene.opacity+.05)
  // Some mobile decoders stop delivering video frame callbacks under
  // load. Refresh from the playback clock if the texture falls behind.
  const frame=film&&Math.floor(film.currentTime*30)
  if(film&&frame!==scene.frame){scene.frame=frame;texture.needsUpdate=true}
  const now=performance.now()
  if(scene.clock){
   if(scene.last!==null)scene.clock.value+=(now-scene.last)/1000
   scene.last=now
   if(scene.foley){
    scene.foley.frame(scene.clock.value)
    if(!scene.foley.blocked()&&!hint.hidden)status(null)
   }
  }
  const overlay=scene.track(active.plane,now,scene.opacity)
  if(visit)visit.draw(overlay)
  else ar.renderer.render(ar.scene,ar.camera)
  ar.container.classList.toggle('show-art',!!overlay?.visible)
  if(spray)spray.update(breachAge(film.currentTime),overlay?.visible&&((u,v)=>{
   const point=new T.Vector3(u-.5,.5-v,0).applyMatrix4(overlay.matrix).project(ar.camera)
   return [(1+point.x)*innerWidth/2,(1-point.y)*innerHeight/2]
  }))
 })
}catch(e){
 fail(e?.message||'Allow camera access for this site in your browser, then try again.')
}
